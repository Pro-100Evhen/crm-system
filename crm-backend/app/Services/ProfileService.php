<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class ProfileService
{
    public function update(User $user, array $data): User
    {
        $allowed = ['name', 'email', 'phone', 'presence_status', 'presence_note'];

        if ($user->hasRole('teacher')) {
            $allowed[] = 'specialization';
            $allowed[] = 'weekly_load';
        }

        $payload = array_intersect_key($data, array_flip($allowed));

        if (array_key_exists('weekly_load', $payload) && $payload['weekly_load'] === null) {
            $payload['weekly_load'] = 0;
        }

        if (array_key_exists('presence_note', $payload) && is_string($payload['presence_note'])) {
            $payload['presence_note'] = trim($payload['presence_note']) ?: null;
        }

        $user->fill($payload);
        $user->save();

        return $user->fresh()->load('roles');
    }

    public function uploadAvatar(User $user, UploadedFile $file): User
    {
        $this->deleteAvatarFile($user);

        $path = $file->store('avatars/'.$user->id, 'public');
        $user->update(['avatar_path' => $path]);

        return $user->fresh()->load('roles');
    }

    public function removeAvatar(User $user): User
    {
        $this->deleteAvatarFile($user);
        $user->update(['avatar_path' => null]);

        return $user->fresh()->load('roles');
    }

    private function deleteAvatarFile(User $user): void
    {
        if ($user->avatar_path === null) {
            return;
        }

        Storage::disk('public')->delete($user->avatar_path);
    }
}
