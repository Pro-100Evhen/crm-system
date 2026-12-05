<?php

use App\Http\Controllers\Api\Admin\ActivityLogController;
use App\Http\Controllers\Api\Admin\AdminNoteController;
use App\Http\Controllers\Api\Admin\AdminNoteNotificationController;
use App\Http\Controllers\Api\Admin\AttendanceAnalyticsController;
use App\Http\Controllers\Api\Admin\CourseController as AdminCourseController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\GroupController as AdminGroupController;
use App\Http\Controllers\Api\Admin\GroupCourseController as AdminGroupCourseController;
use App\Http\Controllers\Api\Admin\GroupRosterController;
use App\Http\Controllers\Api\Admin\JobApplicationController as AdminJobApplicationController;
use App\Http\Controllers\Api\Admin\JobVacancyController as AdminJobVacancyController;
use App\Http\Controllers\Api\Admin\ProfitAnalyticsController;
use App\Http\Controllers\Api\Admin\RegistrationRequestController;
use App\Http\Controllers\Api\Admin\StudentLifecycleController;
use App\Http\Controllers\Api\Admin\StudentPasswordController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\AssistantController;
use App\Http\Controllers\Api\ChatController;
use App\Http\Controllers\Api\ClassChatController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\FriendshipController;
use App\Http\Controllers\Api\GroupCourseController;
use App\Http\Controllers\Api\JobApplicationController;
use App\Http\Controllers\Api\JobVacancyController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\RegistrationManagerController;
use App\Http\Controllers\Api\ScheduleController;
use App\Http\Controllers\Api\Student\StudentController;
use App\Http\Controllers\Api\Student\StudentDashboardController;
use App\Http\Controllers\Api\StudentNoteController;
use App\Http\Controllers\Api\Teacher\GroupController;
use App\Http\Controllers\Api\TeacherWorkloadController;
use App\Http\Controllers\Api\TeamDirectoryController;
use App\Http\Controllers\Api\UserNotificationController;
use Illuminate\Broadcasting\BroadcastController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('vacancies', [JobVacancyController::class, 'index']);
Route::get('vacancies/{vacancy}', [JobVacancyController::class, 'show']);
Route::post('vacancies/{vacancy}/applications', [JobApplicationController::class, 'store'])
    ->middleware('throttle:10,1');
Route::get('register/managers/search', [RegistrationManagerController::class, 'search'])
    ->middleware('throttle:30,1');

Route::middleware([
    'auth:sanctum',
    \App\Http\Middleware\EnsureAccountIsActive::class,
    \App\Http\Middleware\EnsurePasswordIsReset::class,
    \App\Http\Middleware\TouchUserLastSeen::class,
])->group(function () {

    Route::get('/user', function (Request $request) {
        return response()->json([
            'status' => 'success',
            'data' => $request->user()->load('roles'),
        ]);
    });

    Route::post('assistant/chat', [AssistantController::class, 'chat'])
        ->middleware('throttle:15,1');

    Route::middleware(['role:admin|teacher|manager'])->group(function () {
        Route::get('team/directory', [TeamDirectoryController::class, 'index']);
        Route::get('student-note-recipients/search', [StudentNoteController::class, 'searchRecipients']);
        Route::get('students/{student}/notes', [StudentNoteController::class, 'index']);
        Route::post('students/{student}/notes', [StudentNoteController::class, 'store']);
        Route::patch('students/{student}/notes/{note}', [StudentNoteController::class, 'update'])
            ->scopeBindings();
        Route::delete('students/{student}/notes/{note}', [StudentNoteController::class, 'destroy'])
            ->scopeBindings();
        Route::apiResource('students', StudentController::class);
        Route::get('students/{id}/lifecycle', [StudentLifecycleController::class, 'show']);
        Route::patch('students/{id}/lifecycle', [StudentLifecycleController::class, 'update']);
    });

    Route::middleware('role:student')->group(function () {
        Route::get('student/{id}/dashboard', [StudentDashboardController::class, 'show']);
        Route::patch('student/{id}/profile', [StudentDashboardController::class, 'updateProfile']);
        Route::post('student/{id}/avatar', [StudentDashboardController::class, 'updateAvatar']);
        Route::delete('student/{id}/avatar', [StudentDashboardController::class, 'destroyAvatar']);
    });

    Route::get('/profile/data', [ProfileController::class, 'show']);
    Route::put('/profile/data', [ProfileController::class, 'update']);
    Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar']);
    Route::delete('/profile/avatar', [ProfileController::class, 'destroyAvatar']);
    Route::put('/profile/password', [ProfileController::class, 'updatePassword']);
    Route::patch('users/{user}/password', [StudentPasswordController::class, 'updatePassword']);

    Route::get('notifications/unread-count', [UserNotificationController::class, 'unreadCount']);
    Route::post('notifications/read-all', [UserNotificationController::class, 'markAllAsRead']);
    Route::get('notifications', [UserNotificationController::class, 'index']);
    Route::post('notifications/read', [UserNotificationController::class, 'markAsRead']);

    Route::middleware(['role:admin|manager'])->group(function () {
        Route::get('admin/groups', [AdminGroupController::class, 'index']);
        Route::get('admin/groups/{group}', [AdminGroupController::class, 'show']);

        Route::get('admin/groups/{group}/management', [GroupRosterController::class, 'show']);
        Route::get('admin/groups/{group}/students/{student}/profile', [GroupRosterController::class, 'studentProfile']);
        Route::patch('admin/groups/{group}/students/{student}', [GroupRosterController::class, 'updateStudent']);
        Route::post('admin/groups/{group}/students/{student}/transfer', [GroupRosterController::class, 'transfer']);
        Route::post('admin/groups/{group}/students/{student}/archive', [GroupRosterController::class, 'archive']);
        Route::post('admin/groups/{group}/waitlist', [GroupRosterController::class, 'storeWaitlist']);
        Route::delete('admin/groups/{group}/waitlist/{student}', [GroupRosterController::class, 'destroyWaitlist']);
        Route::post('admin/groups/{group}/waitlist/{student}/enroll', [GroupRosterController::class, 'enrollFromWaitlist']);

        Route::get('admin/notes/pinned', [AdminNoteController::class, 'pinned']);
        Route::get('admin/notes/count', [AdminNoteController::class, 'count']);
        Route::get('admin/note-recipients/search', [AdminNoteController::class, 'searchRecipients']);
        Route::get('admin/notes', [AdminNoteController::class, 'index']);
        Route::post('admin/notes', [AdminNoteController::class, 'store']);
        Route::get('admin/notes/{adminNote}', [AdminNoteController::class, 'show']);
        Route::patch('admin/notes/{adminNote}', [AdminNoteController::class, 'update']);
        Route::delete('admin/notes/{adminNote}', [AdminNoteController::class, 'destroy']);

        Route::get('admin/note-notifications/unread-count', [AdminNoteNotificationController::class, 'unreadCount']);
        Route::post('admin/note-notifications/read-all', [AdminNoteNotificationController::class, 'markAllAsRead']);
        Route::get('admin/note-notifications', [AdminNoteNotificationController::class, 'index']);
        Route::post('admin/note-notifications/{adminNoteNotification}/read', [AdminNoteNotificationController::class, 'markAsRead']);
    });

    Route::middleware('role:admin')->group(function () {
        Route::apiResource('admin/users', AdminUserController::class);
        Route::put('admin/users/{user}/role', [AdminUserController::class, 'updateRole']);

        Route::get('admin/registration-requests', [RegistrationRequestController::class, 'index']);
        Route::post('admin/registration-requests/{user}/approve', [RegistrationRequestController::class, 'approve']);
        Route::post('admin/registration-requests/{user}/reject', [RegistrationRequestController::class, 'reject']);

        Route::get('admin/vacancies', [AdminJobVacancyController::class, 'index']);
        Route::post('admin/vacancies', [AdminJobVacancyController::class, 'store']);
        Route::patch('admin/vacancies/{vacancy}', [AdminJobVacancyController::class, 'update']);
        Route::delete('admin/vacancies/{vacancy}', [AdminJobVacancyController::class, 'destroy']);

        Route::get('admin/job-applications', [AdminJobApplicationController::class, 'index']);
        Route::post('admin/job-applications/{application}/approve', [AdminJobApplicationController::class, 'approve']);
        Route::post('admin/job-applications/{application}/reject', [AdminJobApplicationController::class, 'reject']);
        Route::get('admin/job-applications/{application}/cv', [AdminJobApplicationController::class, 'downloadCv']);

        Route::get('/admin/stats', [DashboardController::class, 'getStats']);
        Route::get('admin/analytics/profit', ProfitAnalyticsController::class);
        Route::get('admin/analytics/attendance', AttendanceAnalyticsController::class);

        Route::get('admin/logs', [ActivityLogController::class, 'index']);
        Route::get('admin/logs/{type}/{id}', [ActivityLogController::class, 'showByModel']);
        Route::post('admin/logs/clean', [ActivityLogController::class, 'clean']);

        Route::post('admin/groups', [AdminGroupController::class, 'store']);
        Route::patch('admin/groups/{group}', [AdminGroupController::class, 'update']);
        Route::post('admin/groups/{group}/restore', [AdminGroupController::class, 'restore']);
        Route::post('admin/groups/{group}/archive', [AdminGroupController::class, 'archive']);
        Route::delete('admin/groups/{group}', [AdminGroupController::class, 'destroy']);

        Route::post('admin/groups/{group}/students/bulk', [GroupRosterController::class, 'bulk']);

        Route::get('admin/courses/statistics', [AdminCourseController::class, 'statistics']);
        Route::get('admin/courses', [AdminCourseController::class, 'index']);
        Route::post('admin/courses', [AdminCourseController::class, 'store']);
        Route::get('admin/courses/{course}', [AdminCourseController::class, 'show']);
        Route::patch('admin/courses/{course}', [AdminCourseController::class, 'update']);
        Route::delete('admin/courses/{course}', [AdminCourseController::class, 'destroy']);

        Route::get('admin/group-courses', [AdminGroupCourseController::class, 'index']);
        Route::post('admin/group-courses', [AdminGroupCourseController::class, 'store']);
        Route::get('admin/group-courses/{groupCourse}', [AdminGroupCourseController::class, 'show']);
        Route::patch('admin/group-courses/{groupCourse}', [AdminGroupCourseController::class, 'update']);
        Route::post('admin/group-courses/{groupCourse}/archive', [AdminGroupCourseController::class, 'archive']);
        Route::post('admin/group-courses/{groupCourse}/restore', [AdminGroupCourseController::class, 'restore']);
        Route::delete('admin/group-courses/{groupCourse}', [AdminGroupCourseController::class, 'destroy']);

        Route::get('admin/schedule/workload', [TeacherWorkloadController::class, 'workload']);
        Route::get('admin/schedule/salary-preview', [TeacherWorkloadController::class, 'salaryPreview']);

        Route::post('lessons/bulk/preview', [ScheduleController::class, 'previewBulk']);
        Route::post('lessons/bulk', [ScheduleController::class, 'storeBulk']);
        Route::apiResource('lessons', ScheduleController::class)->except(['index', 'show']);
    });

    Route::middleware(['role:admin|teacher|manager|student'])->group(function () {
        Route::get('lessons', [ScheduleController::class, 'index']);
        Route::get('lessons/{lesson}', [ScheduleController::class, 'show']);
    });

    Route::middleware(['role:admin|teacher|manager'])->group(function () {
        Route::get('courses', [CourseController::class, 'index']);
        Route::get('group-courses', [GroupCourseController::class, 'index']);
    });

    Route::get('chats', [ChatController::class, 'index']);
    Route::get('chats/{chat}', [ChatController::class, 'show']);
    Route::get('class-chats/groups/search', [ClassChatController::class, 'searchGroups']);
    Route::post('groups/{group}/class-chat', [ClassChatController::class, 'storeForGroup']);
    Route::get('chats/{chat}/topics', [ClassChatController::class, 'topics']);
    Route::post('chats/{chat}/topics', [ClassChatController::class, 'storeTopic']);
    Route::patch('chats/{topic}/topic', [ClassChatController::class, 'updateTopic']);
    Route::delete('chats/{topic}/topic', [ClassChatController::class, 'destroyTopic']);
    Route::patch('chats/{chat}/members/{member}/role', [ClassChatController::class, 'updateMemberRole']);
    Route::patch('chats/{chat}/staff-participation', [ClassChatController::class, 'updateStaffParticipation']);
    Route::post('chats', [ChatController::class, 'store']);
    Route::delete('chats/{chat}/destroy-group', [ChatController::class, 'destroyGroup']);
    Route::post('chats/{chat}/mute-user', [ChatController::class, 'muteUser']);
    Route::post('chats/{chat}/unmute-user', [ChatController::class, 'unmuteUser']);
    Route::post('chats/{chat}/kick-user', [ChatController::class, 'kickUser']);
    Route::post('chats/{chat}/rejoin', [ChatController::class, 'rejoin']);
    Route::post('chats/{chat}/participants', [ChatController::class, 'addParticipants']);
    Route::get('chats/{chat}/messages', [ChatController::class, 'messages']);
    Route::post('chats/{chat}/read', [ChatController::class, 'markAsRead']);
    Route::post('chats/{chat}/clear-history', [ChatController::class, 'clearHistory']);
    Route::post('chats/{chat}/leave', [ChatController::class, 'leave']);
    Route::post('chats/{chat}/join', [ChatController::class, 'join']);
    Route::post('chats/{chat}/messages', [ChatController::class, 'sendMessage']);
    Route::post('chats/{chat}/messages/media', [ChatController::class, 'sendMedia']);
    Route::patch('chats/{chat}/messages/{message}', [MessageController::class, 'update']);
    Route::delete('chats/{chat}/messages/{message}', [MessageController::class, 'destroy']);
    Route::post('chats/{chat}/messages/{message}/reactions', [MessageController::class, 'toggleReaction']);

    Route::get('friends', [FriendshipController::class, 'index']);
    Route::get('friends/pending', [FriendshipController::class, 'pending']);
    Route::get('friends/discover', [FriendshipController::class, 'discover']);
    Route::post('friends/request', [FriendshipController::class, 'sendRequest']);
    Route::post('friends/accept', [FriendshipController::class, 'accept']);

    Route::post('broadcasting/auth', [BroadcastController::class, 'authenticate']);

    Route::middleware('role:teacher')->group(function () {
        Route::get('teacher/groups', [GroupController::class, 'index']);
        Route::get('teacher/groups/{group}', [GroupController::class, 'show']);
        Route::patch('teacher/groups/{group}', [GroupController::class, 'update']);
        Route::patch('teacher/groups/{group}/students/{student}/grade', [GroupController::class, 'updateGrade']);

        Route::post('teacher/lessons/{lesson}/attendance', [ScheduleController::class, 'markAttendance']);
        Route::patch('teacher/lessons/{lesson}/meeting-link', [ScheduleController::class, 'updateMeetingUrl']);
    });
});
