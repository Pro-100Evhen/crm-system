<?php

namespace App\Notifications;

use App\Models\JobApplication;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewJobApplicationNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private readonly JobApplication $application,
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
        $vacancyTitle = $this->application->vacancy?->title ?? 'вакансію';
        $coverPreview = filled($this->application->cover_letter)
            ? mb_strimwidth((string) $this->application->cover_letter, 0, 200, '…')
            : '—';

        return (new MailMessage)
            ->subject('Новий відгук на вакансію')
            ->greeting('Вітаємо!')
            ->line('Надійшов новий відгук на «'.$vacancyTitle.'».')
            ->line('Кандидат: '.$this->application->name)
            ->line('Email: '.$this->application->email)
            ->line('Супровідний лист: '.$coverPreview)
            ->action('Переглянути відгуки', url('/admin/administration/job-applications'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $vacancyTitle = $this->application->vacancy?->title ?? 'Вакансія';

        return [
            'type' => 'job_application',
            'title' => 'Новий відгук на вакансію',
            'subtitle' => $this->application->name.' · '.$vacancyTitle,
            'href' => '/admin/administration/job-applications',
            'meta' => [
                'application_id' => $this->application->id,
                'vacancy_id' => $this->application->job_vacancy_id,
                'email' => $this->application->email,
            ],
        ];
    }
}
