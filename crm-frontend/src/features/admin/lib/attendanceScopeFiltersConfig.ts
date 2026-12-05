import type { AttendanceScopeLabels } from '@/features/admin/lib/attendancePageLabels';

export type AttendanceScopeFilterKey = 'group' | 'teacher' | 'course';

export interface AttendanceScopeFilterField {
  key: AttendanceScopeFilterKey;
  label: (labels: AttendanceScopeLabels) => string;
  placeholder: (labels: AttendanceScopeLabels) => string;
  hint?: (labels: AttendanceScopeLabels) => string;
}

export const ATTENDANCE_SCOPE_FILTER_FIELDS: AttendanceScopeFilterField[] = [
  {
    key: 'group',
    label: (labels) => labels.group,
    placeholder: (labels) => labels.allGroups,
  },
  {
    key: 'teacher',
    label: (labels) => labels.teacher,
    placeholder: (labels) => labels.allTeachers,
  },
  {
    key: 'course',
    label: (labels) => labels.course,
    placeholder: (labels) => labels.allCourses,
    hint: (labels) => labels.courseHint,
  },
];
