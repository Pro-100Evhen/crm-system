<?php

namespace App\Services\Chat;

use App\Events\ChatMembersUpdated;
use App\Events\UserChatMembershipChanged;
use App\Http\Resources\ChatResource;
use App\Http\Resources\ChatUserResource;
use App\Models\Chat;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\ChatService;
use App\Support\ChatKinds;
use App\Support\LessonChatDisplay;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GroupChatProvisioningService
{
    public function __construct(
        private readonly ChatService $chatService,
        private readonly ChatMembershipService $membershipService,
    ) {}

    public function userCanManageGroupChat(User $user, Group $group): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('teacher') && (int) $group->teacher_id === (int) $user->id;
    }

    /**
     * @return Collection<int, Group>
     */
    public function searchGroupsForChat(User $user, ?string $search = null, int $limit = 20): Collection
    {
        $query = Group::query()
            ->notArchived()
            ->where('status', Group::STATUS_ACTIVE)
            ->with('teacher:id,name')
            ->orderBy('name');

        if (! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where('teacher_id', $user->id);
        }

        if ($search !== null && $search !== '') {
            $term = '%'.addcslashes($search, '%_\\').'%';
            $query->where('name', 'like', $term);
        }

        return $query->limit($limit)->get();
    }

    /**
     * Створити або повернути class-chat для навчальної групи + дефолтні топіки.
     */
    public function ensureClassChat(Group $group, User $creator): Chat
    {
        if (! $this->userCanManageGroupChat($creator, $group)) {
            abort(403, 'Немає прав створити чат для цієї групи.');
        }

        return DB::transaction(function () use ($group, $creator) {
            $classChat = Chat::query()
                ->where('group_id', $group->id)
                ->where('kind', ChatKinds::CLASS_ROOM)
                ->whereNull('parent_chat_id')
                ->first();

            if ($classChat === null) {
                $classChat = Chat::create([
                    'title' => $group->name,
                    'is_group' => true,
                    'kind' => ChatKinds::CLASS_ROOM,
                    'group_id' => $group->id,
                    'created_by' => $creator->id,
                ]);
            }

            $this->ensureDefaultTopics($classChat, $group);
            $this->ensurePersonalHomeworkTopics($classChat, $group, $creator);
            $this->syncClassChatMembers($classChat, $group);
            $this->seedLessonsTopicWelcomeIfNeeded($classChat, $group);

            return $classChat->fresh(['topics', 'group']);
        });
    }

    /**
     * Синхронізувати class-chat групи з актуальним складом (якщо чат існує).
     */
    public function syncClassChatForGroup(Group $group): void
    {
        $classChat = Chat::query()
            ->where('group_id', $group->id)
            ->where('kind', ChatKinds::CLASS_ROOM)
            ->whereNull('parent_chat_id')
            ->first();

        if ($classChat === null) {
            return;
        }

        $group = $group->fresh() ?? $group;
        $classChat->update(['title' => $group->name]);

        $creator = User::query()->find($group->teacher_id)
            ?? User::query()->find($classChat->created_by);

        $prunedUserIds = $this->pruneOrphanPersonalHomeworkTopics($classChat, $group);

        if ($creator !== null) {
            $this->ensurePersonalHomeworkTopics($classChat, $group, $creator);
        }

        $membershipChanges = $this->syncClassChatMembers($classChat, $group);
        if ($prunedUserIds !== []) {
            $membershipChanges['removed'] = array_values(array_unique([
                ...$membershipChanges['removed'],
                ...$prunedUserIds,
            ]));
        }

        $this->broadcastClassChatMembershipChanges($classChat, $membershipChanges);
    }

    /**
     * @return array{added: list<int>, removed: list<int>}
     */
    public function syncClassChatMembers(Chat $classChat, Group $group): array
    {
        if ($classChat->kind !== ChatKinds::CLASS_ROOM || $classChat->group_id === null) {
            return ['added' => [], 'removed' => []];
        }

        $now = Carbon::now();
        $teacherId = (int) $group->teacher_id;
        $memberIds = collect([$teacherId])
            ->merge($group->activeStudents()->pluck('users.id'))
            ->filter(fn (int $id) => $id > 0)
            ->unique()
            ->values();

        $allowedIds = $memberIds->all();
        $removedUserIds = $this->removeRosterParticipantsNotIn($classChat, $allowedIds, $now);

        $addedUserIds = [];
        foreach ($memberIds as $userId) {
            $userId = (int) $userId;
            if ($this->participantNeedsRosterJoin($classChat, $userId)) {
                $addedUserIds[] = $userId;
            }

            $role = $userId === $teacherId ? 'owner' : 'member';
            $this->upsertParticipant($classChat, $userId, $role, false, 'roster_sync', $now);
        }

        $topics = Chat::query()
            ->where('parent_chat_id', $classChat->id)
            ->where('kind', ChatKinds::TOPIC)
            ->get();

        foreach ($topics as $topic) {
            if (($topic->topic_type ?? null) === ChatKinds::TOPIC_HOMEWORK_PERSONAL) {
                $topicRemovedIds = $this->syncPersonalHomeworkTopic($topic, $group, $now);
                $removedUserIds = array_values(array_unique([...$removedUserIds, ...$topicRemovedIds]));

                continue;
            }

            $topicRemovedIds = $this->removeRosterParticipantsNotIn($topic, $allowedIds, $now);
            $removedUserIds = array_values(array_unique([...$removedUserIds, ...$topicRemovedIds]));

            foreach ($memberIds as $userId) {
                $userId = (int) $userId;
                $role = $userId === $teacherId ? 'owner' : 'member';
                $this->upsertParticipant($topic, $userId, $role, false, 'roster_sync', $now);
            }
            $this->syncSilentObservers($topic);
        }

        $this->syncSilentObservers($classChat);

        return [
            'added' => array_values(array_unique($addedUserIds)),
            'removed' => array_values(array_unique($removedUserIds)),
        ];
    }

    public function createTopic(Chat $classChat, User $creator, string $title, ?string $slug = null): Chat
    {
        $this->assertClassChat($classChat);
        $this->ensureChatManager($classChat, $creator);

        $sortOrder = ((int) $classChat->topics()->max('sort_order')) + 10;

        $topic = Chat::create([
            'title' => trim($title),
            'topic_slug' => $slug ?? 'custom-'.Str::random(8),
            'topic_type' => ChatKinds::TOPIC_CUSTOM,
            'is_system' => false,
            'is_group' => true,
            'kind' => ChatKinds::TOPIC,
            'group_id' => $classChat->group_id,
            'parent_chat_id' => $classChat->id,
            'created_by' => $creator->id,
            'sort_order' => $sortOrder,
        ]);

        $group = Group::query()->find($classChat->group_id);
        if ($group !== null) {
            $this->syncClassChatMembers($classChat, $group);
        }

        return $topic->fresh();
    }

    public function updateTopic(Chat $topic, User $actor, string $title): Chat
    {
        $this->assertTopic($topic);
        $classChat = $this->parentClassChat($topic);
        $this->ensureChatManager($classChat, $actor);

        $topic->update(['title' => trim($title)]);

        return $topic->fresh(['latestMessage.user', 'student:id,name']);
    }

    public function deleteTopic(Chat $topic, User $actor): void
    {
        $this->assertTopic($topic);

        if (($topic->topic_type ?? null) === ChatKinds::TOPIC_HOMEWORK_PERSONAL) {
            abort(422, 'Персональні вкладки ДЗ не можна видалити.');
        }

        $classChat = $this->parentClassChat($topic);
        $this->ensureChatManager($classChat, $actor);

        $sharedTopicsRemaining = Chat::query()
            ->where('parent_chat_id', $classChat->id)
            ->where('kind', ChatKinds::TOPIC)
            ->where('topic_type', '!=', ChatKinds::TOPIC_HOMEWORK_PERSONAL)
            ->where('id', '!=', $topic->id)
            ->count();

        if ($sharedTopicsRemaining === 0) {
            abort(422, 'Не можна видалити останній топік.');
        }

        $topic->delete();
    }

    /**
     * Топіки, до яких користувач має доступ (через chat_user).
     *
     * @return Collection<int, Chat>
     */
    public function listTopicsForUser(Chat $classChat, User $user): Collection
    {
        abort_unless($classChat->isClassChat(), 404);

        $isClassMember = $user->chats()
            ->where('chats.id', $classChat->id)
            ->wherePivotNull('left_at')
            ->exists();

        abort_unless($isClassMember, 403, 'Немає доступу до чату.');

        return $user->chats()
            ->where('chats.parent_chat_id', $classChat->id)
            ->where('chats.kind', ChatKinds::TOPIC)
            ->withPivot([
                'unread_count',
                'last_read_at',
                'left_at',
                'is_owner',
                'role',
                'is_silent',
            ])
            ->with(['latestMessage.user', 'student:id,name', 'visibleUsers', 'group:id,name,default_lesson_url'])
            ->orderBy('chats.sort_order')
            ->orderBy('chats.id')
            ->get();
    }

    public function updateMemberRole(Chat $chat, User $actor, User $target, string $role): void
    {
        if (! in_array($role, ['admin', 'member'], true)) {
            abort(422, 'Недопустима роль.');
        }

        $this->ensureChatManager($chat, $actor);

        $targetPivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $target->id)
            ->whereNull('left_at')
            ->first();

        if ($targetPivot === null || (bool) $targetPivot->is_silent) {
            abort(422, 'Користувача не знайдено серед учасників.');
        }

        if ($targetPivot->role === 'owner') {
            abort(422, 'Не можна змінити роль власника.');
        }

        DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $target->id)
            ->update([
                'role' => $role,
                'is_owner' => false,
                'updated_at' => now(),
            ]);
    }

    public function ensureChatManager(Chat $chat, User $user): void
    {
        $pivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->first();

        if ($pivot === null) {
            abort(403, 'Немає доступу до чату.');
        }

        if ((bool) $pivot->is_silent && ! $user->hasAnyRole(['admin', 'manager'])) {
            abort(403, 'Спостерігачі не можуть керувати чатом.');
        }

        if ($user->hasAnyRole(['admin', 'manager'])) {
            return;
        }

        if ($this->userIsAssignedGroupTeacher($chat, $user)) {
            return;
        }

        $role = $pivot->role ?? ((bool) $pivot->is_owner ? 'owner' : 'member');
        if (! in_array($role, ['owner', 'admin'], true)) {
            abort(403, 'Цю дію може виконати лише адміністратор чату.');
        }
    }

    private function userIsAssignedGroupTeacher(Chat $chat, User $user): bool
    {
        if (! $user->hasRole('teacher') || $chat->group_id === null) {
            return false;
        }

        $teacherId = Group::query()->whereKey($chat->group_id)->value('teacher_id');

        return $teacherId !== null && (int) $teacherId === (int) $user->id;
    }

    public function isObserverPivot(object $pivot): bool
    {
        $role = $pivot->role ?? 'member';

        return (bool) ($pivot->is_silent ?? false) || $role === 'observer';
    }

    /**
     * Адмін/менеджер перемикає режим перегляду ↔ участь у чаті групи.
     *
     * @return \Illuminate\Support\Collection<int, Chat>
     */
    public function setStaffParticipation(Chat $classChat, User $user, bool $participate): Collection
    {
        abort_unless($classChat->isClassChat(), 404);

        if (! $user->hasAnyRole(['admin', 'manager'])) {
            abort(403, 'Лише адміністратори та менеджери можуть змінити режим перегляду.');
        }

        $isMember = DB::table('chat_user')
            ->where('chat_id', $classChat->id)
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->exists();

        abort_unless($isMember, 403, 'Немає доступу до чату.');

        $now = Carbon::now();
        $role = $participate ? 'member' : 'observer';
        $isSilent = ! $participate;
        $source = $participate ? 'staff_participant' : 'system';

        $chatIds = Chat::query()
            ->where(function ($query) use ($classChat): void {
                $query->where('id', $classChat->id)
                    ->orWhere('parent_chat_id', $classChat->id);
            })
            ->pluck('id');

        foreach ($chatIds as $chatId) {
            $row = DB::table('chat_user')
                ->where('chat_id', $chatId)
                ->where('user_id', $user->id)
                ->first();

            if ($row === null) {
                continue;
            }

            $payload = [
                'role' => $role,
                'is_silent' => $isSilent,
                'source' => $source,
                'is_owner' => false,
                'updated_at' => $now,
            ];

            if ($participate && (bool) ($row->is_silent ?? false)) {
                $payload['visible_since'] = $now;
            }

            DB::table('chat_user')->where('id', $row->id)->update($payload);

            $chat = Chat::query()->find($chatId);
            if ($chat !== null) {
                $chat->load(['visibleUsers']);
                broadcast(new ChatMembersUpdated(
                    $chat->id,
                    ChatUserResource::collection($chat->visibleUsers)->resolve(),
                ));
            }
        }

        return $this->listTopicsForUser($classChat, $user);
    }

    private function assertClassChat(Chat $chat): void
    {
        if ($chat->kind !== ChatKinds::CLASS_ROOM || $chat->parent_chat_id !== null) {
            abort(422, 'Топіки можна створювати лише в чаті групи.');
        }
    }

    private function ensureDefaultTopics(Chat $classChat, Group $group): void
    {
        foreach (ChatKinds::DEFAULT_TOPIC_DEFINITIONS as $definition) {
            $exists = Chat::query()
                ->where('parent_chat_id', $classChat->id)
                ->where('topic_slug', $definition['slug'])
                ->exists();

            if ($exists) {
                continue;
            }

            Chat::create([
                'title' => $definition['title'],
                'topic_slug' => $definition['slug'],
                'topic_type' => $definition['topic_type'],
                'is_system' => true,
                'is_group' => true,
                'kind' => ChatKinds::TOPIC,
                'group_id' => $classChat->group_id,
                'parent_chat_id' => $classChat->id,
                'created_by' => $group->teacher_id ?? $classChat->created_by,
                'sort_order' => $definition['sort_order'],
            ]);
        }
    }

    private function seedLessonsTopicWelcomeIfNeeded(Chat $classChat, Group $group): void
    {
        $topic = Chat::query()
            ->where('parent_chat_id', $classChat->id)
            ->where('topic_slug', 'lessons')
            ->first();

        if ($topic === null) {
            return;
        }

        $this->seedLessonsTopicWelcome($topic, $group);
    }

    private function seedLessonsTopicWelcome(Chat $topic, Group $group): void
    {
        if ($topic->messages()->exists()) {
            return;
        }

        $teacher = User::query()->find($group->teacher_id);
        if ($teacher === null) {
            return;
        }

        $this->chatService->sendMessage(
            $topic,
            $teacher,
            $this->buildLessonsTopicWelcomeMessage($group),
        );
    }

    private function buildLessonsTopicWelcomeMessage(Group $group): string
    {
        $lines = [
            LessonsTopicWelcomeService::WELCOME_HEADER_PREFIX.' «'.$group->name.'»',
            '',
        ];

        $upcoming = Lesson::query()
            ->with('course:id,name')
            ->where('group_id', $group->id)
            ->where('start_time', '>=', Carbon::now())
            ->where('status', '!=', Lesson::STATUS_CANCELLED)
            ->where('is_closed', false)
            ->orderBy('start_time')
            ->limit(8)
            ->get();

        if ($upcoming->isEmpty()) {
            $lines[] = LessonsTopicWelcomeService::EMPTY_SCHEDULE_LINE;
        } else {
            $lines[] = 'Найближчі заняття:';
            foreach ($upcoming as $lesson) {
                $title = $lesson->course?->name ?? $group->name;
                $when = $lesson->start_time !== null
                    ? LessonChatDisplay::formatDateTime($lesson->start_time)
                    : '—';
                $lines[] = '• '.$when.' — '.$title;
            }
        }

        $lines[] = '';
        $lines[] = 'Повний календар — у розділі «Розклад» CRM (кнопка зверху в цьому топіку).';

        return implode("\n", $lines);
    }

    /**
     * Видалити персональні вкладки ДЗ для студентів, яких більше немає в активному складі групи.
     *
     * @return list<int>
     */
    private function pruneOrphanPersonalHomeworkTopics(Chat $classChat, Group $group): array
    {
        $activeStudentIds = $group->activeStudents()
            ->pluck('users.id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $query = Chat::query()
            ->where('parent_chat_id', $classChat->id)
            ->where('kind', ChatKinds::TOPIC)
            ->where('topic_type', ChatKinds::TOPIC_HOMEWORK_PERSONAL);

        if ($activeStudentIds !== []) {
            $query->where(function ($builder) use ($activeStudentIds): void {
                $builder->whereNotIn('student_id', $activeStudentIds)
                    ->orWhereNull('student_id');
            });
        }

        $removedUserIds = [];

        foreach ($query->get() as $topic) {
            $studentId = (int) ($topic->student_id ?? 0);
            if ($studentId > 0) {
                $removedUserIds[] = $studentId;
            }

            $topic->delete();
        }

        return array_values(array_unique($removedUserIds));
    }

    private function ensurePersonalHomeworkTopics(Chat $classChat, Group $group, User $creator): void
    {
        $sortBase = 100;

        foreach ($group->activeStudents()->orderBy('users.name')->get() as $index => $student) {
            $slug = 'homework-'.$student->id;

            $exists = Chat::query()
                ->where('parent_chat_id', $classChat->id)
                ->where('topic_slug', $slug)
                ->exists();

            if ($exists) {
                continue;
            }

            Chat::create([
                'title' => 'ДЗ: '.$student->name,
                'topic_slug' => $slug,
                'topic_type' => ChatKinds::TOPIC_HOMEWORK_PERSONAL,
                'student_id' => $student->id,
                'is_system' => true,
                'is_group' => true,
                'kind' => ChatKinds::TOPIC,
                'group_id' => $classChat->group_id,
                'parent_chat_id' => $classChat->id,
                'created_by' => $creator->id,
                'sort_order' => $sortBase + ($index * 5),
            ]);
        }
    }

    /**
     * @return list<int>
     */
    private function syncPersonalHomeworkTopic(Chat $topic, Group $group, Carbon $now): array
    {
        $studentId = (int) ($topic->student_id ?? 0);
        if ($studentId <= 0) {
            return [];
        }

        $teacherId = (int) $group->teacher_id;
        $allowedIds = collect([$teacherId, $studentId])->filter(fn (int $id) => $id > 0)->all();
        $removedIds = [];

        if ($teacherId > 0) {
            $this->upsertParticipant($topic, $teacherId, 'owner', false, 'roster_sync', $now);
        }

        $isActiveStudent = $group->activeStudents()->where('users.id', $studentId)->exists();
        if ($isActiveStudent) {
            $this->upsertParticipant($topic, $studentId, 'member', false, 'roster_sync', $now);
        } else {
            $wasActive = DB::table('chat_user')
                ->where('chat_id', $topic->id)
                ->where('user_id', $studentId)
                ->where('is_silent', false)
                ->whereNull('left_at')
                ->exists();

            if ($wasActive) {
                $removedIds[] = $studentId;
            }

            DB::table('chat_user')
                ->where('chat_id', $topic->id)
                ->where('user_id', $studentId)
                ->where('is_silent', false)
                ->update(['left_at' => $now, 'updated_at' => $now]);
        }

        $this->syncSilentObservers($topic);

        $extraRemovedIds = DB::table('chat_user')
            ->where('chat_id', $topic->id)
            ->where('is_silent', false)
            ->whereNotIn('user_id', $allowedIds)
            ->whereNull('left_at')
            ->pluck('user_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if ($extraRemovedIds !== []) {
            DB::table('chat_user')
                ->where('chat_id', $topic->id)
                ->where('is_silent', false)
                ->whereIn('user_id', $extraRemovedIds)
                ->whereNull('left_at')
                ->update(['left_at' => $now, 'updated_at' => $now]);

            $removedIds = array_values(array_unique([...$removedIds, ...$extraRemovedIds]));
        }

        return $removedIds;
    }

    private function assertTopic(Chat $topic): void
    {
        if (! $topic->isTopicChat()) {
            abort(422, 'Це не топік.');
        }
    }

    private function parentClassChat(Chat $topic): Chat
    {
        $classChat = Chat::query()->find($topic->parent_chat_id);
        if ($classChat === null || ! $classChat->isClassChat()) {
            abort(422, 'Батьківський чат групи не знайдено.');
        }

        return $classChat;
    }

    private function syncSilentObservers(Chat $chat): void
    {
        $now = Carbon::now();

        User::query()
            ->where('status', User::STATUS_ACTIVE)
            ->whereHas('roles', fn ($q) => $q->whereIn('name', ['admin', 'manager']))
            ->pluck('id')
            ->each(function (int $userId) use ($chat, $now): void {
                $existing = DB::table('chat_user')
                    ->where('chat_id', $chat->id)
                    ->where('user_id', $userId)
                    ->first();

                if (
                    $existing !== null
                    && $existing->source === 'staff_participant'
                    && ! (bool) ($existing->is_silent ?? false)
                ) {
                    return;
                }

                $this->upsertParticipant($chat, $userId, 'observer', true, 'system', $now);
            });
    }

    private function upsertParticipant(
        Chat $chat,
        int $userId,
        string $role,
        bool $isSilent,
        string $source,
        Carbon $now,
    ): void {
        $row = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $userId)
            ->first();

        $payload = [
            'role' => $role,
            'is_silent' => $isSilent,
            'source' => $source,
            'is_owner' => $role === 'owner',
            'left_at' => null,
            'updated_at' => $now,
        ];

        if ($row === null) {
            DB::table('chat_user')->insert([
                ...$payload,
                'chat_id' => $chat->id,
                'user_id' => $userId,
                'last_read_at' => $now,
                'unread_count' => 0,
                'history_cleared_at' => null,
                'visible_since' => $now,
                'muted_until' => null,
                'created_at' => $now,
            ]);

            return;
        }

        if ($row->left_at !== null && ! $isSilent) {
            $payload['visible_since'] = $now;
            $payload['unread_count'] = 0;
            $payload['last_read_at'] = $now;
        }

        DB::table('chat_user')->where('id', $row->id)->update($payload);
    }

    /**
     * @param  list<int>  $allowedIds
     * @return list<int>
     */
    private function removeRosterParticipantsNotIn(Chat $chat, array $allowedIds, Carbon $now): array
    {
        $query = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('is_silent', false)
            ->whereNull('left_at')
            ->where(function ($q): void {
                $q->where('source', 'roster_sync')
                    ->orWhereNull('source')
                    ->orWhereNotIn('source', ['system', 'staff_participant']);
            });

        if ($allowedIds !== []) {
            $query->whereNotIn('user_id', $allowedIds);
        } else {
            $query->whereNotNull('user_id');
        }

        $removedIds = $query
            ->pluck('user_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if ($removedIds === []) {
            return [];
        }

        DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('is_silent', false)
            ->whereIn('user_id', $removedIds)
            ->whereNull('left_at')
            ->update(['left_at' => $now, 'updated_at' => $now]);

        return $removedIds;
    }

    private function participantNeedsRosterJoin(Chat $chat, int $userId): bool
    {
        $row = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $userId)
            ->first();

        return $row === null || $row->left_at !== null;
    }

    /**
     * @param  array{added: list<int>, removed: list<int>}  $membershipChanges
     */
    private function broadcastClassChatMembershipChanges(Chat $classChat, array $membershipChanges): void
    {
        $chatIds = Chat::query()
            ->where('id', $classChat->id)
            ->orWhere('parent_chat_id', $classChat->id)
            ->pluck('id');

        foreach ($chatIds as $chatId) {
            $chat = Chat::query()->find($chatId);
            if ($chat === null) {
                continue;
            }

            $chat->load(['visibleUsers']);
            broadcast(new ChatMembersUpdated(
                $chat->id,
                ChatUserResource::collection($chat->visibleUsers)->resolve(),
            ));
        }

        foreach ($membershipChanges['added'] as $userId) {
            $recipient = User::query()->find($userId);
            if ($recipient === null) {
                continue;
            }

            $chatForRecipient = $this->membershipService->reloadChatForUser($classChat, $recipient);
            broadcast(new UserChatMembershipChanged(
                $userId,
                UserChatMembershipChanged::ACTION_ADDED,
                $classChat->id,
                (new ChatResource($chatForRecipient))->resolve(),
            ));
        }

        foreach ($membershipChanges['removed'] as $userId) {
            broadcast(new UserChatMembershipChanged(
                $userId,
                UserChatMembershipChanged::ACTION_REMOVED,
                $classChat->id,
                null,
            ));
        }
    }
}
