<?php

namespace Tests\Feature\Services;

use App\Models\Chat;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\Message;
use App\Models\User;
use App\Services\Chat\GroupChatProvisioningService;
use App\Services\Chat\LessonsTopicWelcomeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class LessonsTopicWelcomeServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_stale_empty_welcome_is_hidden_when_group_has_upcoming_lessons(): void
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'German B2', 'code' => 'DE-B2']);

        app(GroupChatProvisioningService::class)->ensureClassChat($group, $teacher);

        $lessonsTopic = Chat::query()
            ->where('group_id', $group->id)
            ->where('topic_slug', 'lessons')
            ->firstOrFail();

        $this->assertTrue(
            Message::query()
                ->where('chat_id', $lessonsTopic->id)
                ->where('message', 'like', '%ще не заплановані%')
                ->exists(),
        );

        Lesson::withoutEvents(function () use ($group, $course, $teacher) {
            Lesson::query()->create([
                'group_id' => $group->id,
                'course_id' => $course->id,
                'teacher_id' => $teacher->id,
                'start_time' => Carbon::now()->addMinutes(45),
                'end_time' => Carbon::now()->addMinutes(45)->addMinutes(90),
                'status' => Lesson::STATUS_SCHEDULED,
                'is_closed' => false,
            ]);
        });

        Sanctum::actingAs($teacher);

        $response = $this->getJson("/api/chats/{$lessonsTopic->id}/messages");

        $response->assertOk();

        $bodies = collect($response->json('data.messages'))->pluck('message');

        $this->assertFalse(
            $bodies->contains(fn (?string $body) => is_string($body) && str_contains($body, 'ще не заплановані')),
        );
    }

    public function test_remove_stale_empty_welcome_deletes_message_from_topic(): void
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'German B2', 'code' => 'DE-B2']);

        app(GroupChatProvisioningService::class)->ensureClassChat($group, $teacher);

        $lessonsTopic = Chat::query()
            ->where('group_id', $group->id)
            ->where('topic_slug', 'lessons')
            ->firstOrFail();

        Lesson::withoutEvents(function () use ($group, $course, $teacher) {
            Lesson::query()->create([
                'group_id' => $group->id,
                'course_id' => $course->id,
                'teacher_id' => $teacher->id,
                'start_time' => Carbon::now()->addMinutes(45),
                'end_time' => Carbon::now()->addMinutes(45)->addMinutes(90),
                'status' => Lesson::STATUS_SCHEDULED,
                'is_closed' => false,
            ]);
        });

        $removed = app(LessonsTopicWelcomeService::class)->removeStaleEmptyWelcomeMessages($group->id);

        $this->assertSame(1, $removed);
        $this->assertFalse(
            Message::query()
                ->where('chat_id', $lessonsTopic->id)
                ->where('message', 'like', '%ще не заплановані%')
                ->exists(),
        );
    }
}
