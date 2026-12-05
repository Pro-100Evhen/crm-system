<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewTeacherRegistrationNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private readonly User $teacher,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $commentPreview = filled($this->teacher->registration_comment)
            ? mb_strimwidth((string) $this->teacher->registration_comment, 0, 200, '…')
            : '—';

        return (new MailMessage)
            ->subject('Нова заявка на реєстрацію викладача')
            ->greeting('Вітаємо!')
            ->line('Надійшла нова заявка на реєстрацію викладача.')
            ->line('Ім\'я: '.$this->teacher->name)
            ->line('Email: '.$this->teacher->email)
            ->line('Коментар / досвід: '.$commentPreview)
            ->action('Переглянути заявки', url('/admin/administration/registration-requests'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'registration_request',
            'title' => 'Нова заявка викладача',
            'subtitle' => $this->teacher->name,
            'href' => '/admin/administration/registration-requests',
            'meta' => [
                'user_id' => $this->teacher->id,
                'email' => $this->teacher->email,
            ],
        ];
    }
}
