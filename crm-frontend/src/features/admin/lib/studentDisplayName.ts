import type { User } from '@/types/auth';
import { userCanAccessAdminPanel } from '@/lib/roleAccess';

interface StudentNameFields {
  name: string;
  admin_display_name?: string | null;
}

export function studentAdminDisplayName(student: StudentNameFields, viewer?: User | null): string {
  if (userCanAccessAdminPanel(viewer) && student.admin_display_name) {
    return student.admin_display_name;
  }

  return student.name;
}
