export type GroupCourseCompletionStatus =
  | 'in_progress'
  | 'ready_for_archive'
  | 'has_cancelled_lessons'
  | 'archived';

export interface AdminGroupCourse {
  id: number;
  group_id: number;
  course_id: number;
  starts_on?: string | null;
  ends_on?: string | null;
  archived_at?: string | null;
  completion_status: GroupCourseCompletionStatus;
  is_ready_for_archive: boolean;
  has_cancelled_lessons: boolean;
  lessons_count?: number | null;
  group?: {
    id: number;
    name: string;
    teacher_id?: number | null;
  };
  course?: {
    id: number;
    name: string;
    code?: string | null;
    category?: string;
    level?: string;
  };
}

/** @deprecated Використовуйте AdminGroupCourse */
export interface AdminCourseGroup {
  id: number;
  name: string;
  lessons_count?: number | null;
}

export interface AdminCourse {
  id: number;
  name: string;
  category: string;
  level: string;
  code?: string | null;
  description?: string | null;
  color?: string | null;
  teacher_id?: number | null;
  teacher?: {
    id: number;
    name: string;
  } | null;
  groups_count?: number;
  lessons_count?: number | null;
  can_delete?: boolean;
  groups?: AdminCourseGroup[];
  group_courses?: AdminGroupCourse[];
}

export interface AdminCourseFormPayload {
  name: string;
  category: string;
  level: string;
  code?: string;
  description?: string;
  color?: string;
  teacher_id?: number | null;
  group_ids?: number[];
}

export type CoursesStatusFilter = 'all' | 'active' | 'inactive' | 'withoutGroup';

export type CoursesSort = 'nameAsc' | 'nameDesc' | 'groupsDesc' | 'groupsAsc';

export interface CoursesStatisticCardsProps {
  templates_total: number;
  group_courses_active: number;
  group_courses_archived: number;
  ready_for_archive: number;
  with_groups: number;
}

export const EMPTY_COURSES_STATS: CoursesStatisticCardsProps = {
  templates_total: 0,
  group_courses_active: 0,
  group_courses_archived: 0,
  ready_for_archive: 0,
  with_groups: 0,
};
