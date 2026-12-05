<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class TeacherRegistrationApprovedNotification extends Notification implements ShouldQueue
{
    use Queueable;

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
            ->subject('Ваш акаунт викладача схвалено')
            ->greeting('Вітаємо, '.$notifiable->name.'!')
            ->line('Адміністратор схвалив вашу заявку на реєстрацію.')
            ->line('Тепер ви можете увійти в систему.')
            ->action('Увійти', url('/login'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'registration_approved',
            'title' => 'Реєстрацію схвалено',
            'subtitle' => 'Ви можете увійти в систему',
            'href' => '/login',
            'meta' => [],
        ];
    }
}
