# Перевірка модуля «Розклад» через Tinker

Перед запуском переконайтесь, що виконані міграції та сидер:

```bash
cd crm-backend
php artisan migrate
php artisan db:seed --class=CourseSeeder
# або повний сидер: php artisan db:seed
```

## Скрипт у Tinker (група ID = 1)

```bash
php artisan tinker
```

```php
use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\Student;
use Illuminate\Support\Carbon;

$group = Group::with('students', 'teacher')->findOrFail(1);
$course = Course::query()->firstOrFail();
$teacherId = $group->teacher_id ?? $group->teacher?->id;

$lesson = Lesson::create([
    'group_id' => $group->id,
    'course_id' => $course->id,
    'teacher_id' => $teacherId,
    'start_time' => Carbon::now()->addDay()->setTime(10, 0),
    'end_time' => Carbon::now()->addDay()->setTime(11, 30),
    'status' => Lesson::STATUS_SCHEDULED,
    'is_closed' => false,
]);

$student = $group->students->first();
if ($student === null) {
    throw new RuntimeException('У групи #1 немає студентів. Додайте студента через group_student.');
}

$record = AttendanceRecord::create([
    'lesson_id' => $lesson->id,
    'student_id' => $student->id,
    'status' => AttendanceRecord::STATUS_PRESENT,
    'grade' => 88.5,
    'notes' => 'Tinker test',
]);

// Перевірка звʼязків
$lesson->load(['group.students', 'course', 'teacher', 'attendanceRecords.student']);

[
    'lesson_id' => $lesson->id,
    'group_name' => $lesson->group->name,
    'course_name' => $lesson->course->name,
    'teacher_name' => $lesson->teacher?->name,
    'records_count' => $lesson->attendanceRecords->count(),
    'first_record_student' => $lesson->attendanceRecords->first()?->student?->name,
];
```

Очікування: масив без помилок, `records_count` ≥ 1, імена групи/курсу/студента заповнені.

## Очищення тестових даних (за потреби)

```php
AttendanceRecord::where('lesson_id', $lesson->id)->delete();
$lesson->delete();
```
