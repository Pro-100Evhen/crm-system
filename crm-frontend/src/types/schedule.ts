import type { ApiSuccessResponse } from './auth';

export type LessonStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'closed';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface ScheduleCourse {
  id: number;
  name: string;
  code?: string | null;
  color?: string | null;
  description?: string | null;
  category?: string | null;
  level?: string | null;
}

export interface ScheduleGroupCourse {
  id: number;
  group_id: number;
  course_id: number;
  group?: ScheduleGroupRef;
  course?: ScheduleCourse;
}

export interface ScheduleGroupRef {
  id: number;
  name: string;
  teacher_id?: number | null;
  status?: 'pending' | 'active' | 'finished';
  default_lesson_url?: string | null;
}

export interface ScheduleTeacherRef {
  id: number;
  name: string;
  email?: string;
}

export interface ScheduleStudentRef {
  id: number;
  name: string;
  email?: string;
}

export interface AttendanceRecord {
  id: number;
  lesson_id: number;
  student_id: number;
  status: AttendanceStatus;
  grade: number | null;
  notes: string | null;
  student?: ScheduleStudentRef;
}

export interface Lesson {
  id: number;
  group_id: number;
  course_id: number;
  group_course_id?: number | null;
  lesson_number: number | null;
  teacher_id: number | null;
  start_time: string;
  end_time: string;
  status: LessonStatus;
  cancelled: boolean;
  meeting_url?: string | null;
  group?: ScheduleGroupRef;
  course?: ScheduleCourse;
  teacher?: ScheduleTeacherRef | null;
  attendance_records?: AttendanceRecord[];
  attendance_journal?: {
    filled: number;
    expected: number;
    is_complete: boolean;
  };
}

export interface LessonsListPagination {
  current_page?: number;
  per_page: number;
  total: number;
  last_page?: number;
  offset?: number;
  has_more_older?: boolean;
  has_more_newer?: boolean;
}

export interface LessonsListPayload {
  lessons: Lesson[];
  pagination: LessonsListPagination;
}

export interface LessonFilters {
  group_id?: number;
  group_course_id?: number;
  teacher_id?: number;
  course_id?: number;
  status?: LessonStatus;
  from?: string;
  to?: string;
  lesson_date?: string;
  sort?: 'asc' | 'desc';
  only_past?: boolean;
  exclude_cancelled?: boolean;
  per_page?: number;
  page?: number;
  offset?: number;
}

export interface TeacherJournalFilters {
  group_id?: number;
  lesson_date?: string;
  offset: number;
  per_page?: number;
}

export interface StoreLessonPayload {
  group_course_id?: number;
  group_id: number;
  course_id: number;
  teacher_id?: number | null;
  start_time: string;
  end_time: string;
  cancelled?: boolean;
}

export interface StoreLessonsBulkPayload extends StoreLessonPayload {
  repeat: {
    frequency?: 'daily' | 'weekly';
    count?: number;
    interval?: number;
    by_weekdays?: number[];
    end_date?: string;
    period?: 'month';
  };
}

export interface BulkLessonPreviewSlot {
  start_time: string;
  end_time: string;
  has_conflict: boolean;
}

export interface BulkLessonPreviewPayload {
  slots: BulkLessonPreviewSlot[];
  total: number;
  conflicts: number;
}

export interface AttendanceRecordInput {
  student_id: number;
  status: AttendanceStatus;
  grade?: number | null;
  notes?: string | null;
}

export type CoursesApiResponse = ApiSuccessResponse<ScheduleCourse[]>;
export type LessonsListApiResponse = ApiSuccessResponse<LessonsListPayload>;
export type LessonApiResponse = ApiSuccessResponse<Lesson>;
export type LessonsBulkApiResponse = ApiSuccessResponse<Lesson[]>;
