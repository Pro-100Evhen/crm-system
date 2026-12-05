import type { Teacher } from '@/types/admin';

export function formatTeacherHours(hours: number): string {
  if (Number.isInteger(hours)) {
    return String(hours);
  }
  return hours.toFixed(1);
}

export function groupFillPercent(studentsCount: number, maxStudents: number): number {
  if (maxStudents <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((studentsCount / maxStudents) * 100));
}

export function countActiveGroups(teacher: Teacher): number {
  return teacher.groups.filter((group) => group.status === 'active').length;
}
