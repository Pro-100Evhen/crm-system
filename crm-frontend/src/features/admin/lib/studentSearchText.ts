import type { StudentListItem } from '@/api/students';

export function buildStudentSearchText(student: StudentListItem): string {
  return [student.name, student.first_name, student.last_name, student.email, student.phone]
    .filter(Boolean)
    .join(' ');
}
