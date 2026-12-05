<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewStudentRegistrationNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private readonly User $student,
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
        return (new MailMessage)
            ->subject('Нова заявка на реєстрацію студента')
            ->greeting('Вітаємо!')
            ->line('Надійшла нова заявка на реєстрацію студента.')
            ->line('Ім\'я: '.$this->student->name)
            ->line('Email: '.$this->student->email)
            ->line('Телефон: '.($this->student->phone ?: '—'))
            ->action('Переглянути заявки', url('/admin/administration/registration-requests'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'registration_request',
            'title' => 'Нова заявка студента',
            'subtitle' => $this->student->name,
            'href' => '/admin/administration/registration-requests',
            'meta' => [
                'user_id' => $this->student->id,
                'email' => $this->student->email,
                'role' => 'student',
            ],
        ];
    }
}
