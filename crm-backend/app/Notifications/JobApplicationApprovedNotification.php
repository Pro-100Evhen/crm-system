<?php

namespace App\Notifications;

use App\Models\JobApplication;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class JobApplicationApprovedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private readonly JobApplication $application,
        private readonly User $teacher,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $vacancyTitle = $this->application->vacancy?->title ?? 'вакансію';

        return (new MailMessage)
            ->subject('Вашу заявку схвалено')
            ->greeting('Вітаємо, '.$this->application->name.'!')
            ->line('Ваш відгук на «'.$vacancyTitle.'» схвалено.')
            ->line('Для вас створено обліковий запис викладача.')
            ->line('Email для входу: '.$this->teacher->email)
            ->action('Увійти в систему', url('/login'))
            ->line('При першому вході вам потрібно буде встановити новий пароль.');
    }
}
