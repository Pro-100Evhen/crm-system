<?php

namespace App\Services\Chat;

use App\Models\Chat;
use App\Models\Message;
use App\Models\User;
use App\Support\ChatKinds;
use App\Support\HomeworkMediaRules;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ChatMessageMediaService
{
    /** @var list<string> */
    private const VIDEO_MIMES = [
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'video/x-msvideo',
        'video/x-matroska',
    ];

    public function assertUploadAllowed(Chat $chat, UploadedFile $file): string
    {
        abort_unless($chat->isTopicChat(), 422, 'Завантаження файлів доступне лише в топіках.');

        $topicType = $chat->topic_type ?? ChatKinds::TOPIC_CUSTOM;
        $mime = (string) $file->getMimeType();

        if ($topicType === ChatKinds::TOPIC_VIDEO) {
            abort_unless(
                in_array($mime, self::VIDEO_MIMES, true),
                422,
                'У топік «Відео» можна завантажувати лише відеофайли.',
            );

            return Message::TYPE_VIDEO;
        }

        if ($topicType === ChatKinds::TOPIC_HOMEWORK_PERSONAL) {
            abort_unless(
                HomeworkMediaRules::isAllowed($file),
                422,
                'Недопустимий тип файлу для ДЗ.',
            );

            return str_starts_with($mime, 'video/') ? Message::TYPE_VIDEO : Message::TYPE_FILE;
        }

        abort(422, 'Завантаження файлів у цьому топіку не підтримується.');
    }

    public function store(Chat $chat, User $user, UploadedFile $file, ?string $caption): Message
    {
        $type = $this->assertUploadAllowed($chat, $file);

        $safeName = Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME));
        $extension = $file->getClientOriginalExtension() ?: $file->extension();
        $filename = ($safeName !== '' ? $safeName : 'file').'-'.Str::random(8).'.'.$extension;

        $directory = match ($chat->topic_type) {
            ChatKinds::TOPIC_VIDEO => 'chat-media/video/'.$chat->id,
            ChatKinds::TOPIC_HOMEWORK_PERSONAL => 'chat-media/homework/'.$chat->id,
            default => 'chat-media/other/'.$chat->id,
        };

        $path = $file->storeAs($directory, $filename, 'public');

        return Message::create([
            'chat_id' => $chat->id,
            'user_id' => $user->id,
            'message' => $caption !== null && trim($caption) !== '' ? trim($caption) : $file->getClientOriginalName(),
            'type' => $type,
            'file_path' => $path,
            'file_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType(),
        ]);
    }

    public function publicUrl(?string $path): ?string
    {
        if ($path === null || $path === '') {
            return null;
        }

        return Storage::disk('public')->url($path);
    }
}
