import type { User } from '@/types/auth';
import type { StudentNote } from '@/types/studentNotes';
import { userIsManager } from '@/lib/roleAccess';

export function isAdminUser(user: User | null | undefined): boolean {
  return user?.roles?.some((role) => role.name === 'admin') ?? false;
}

export function canUserManageStudentNotes(
  user: User | null | undefined,
  readOnly = false,
): boolean {
  if (readOnly || !user) {
    return false;
  }

  return (
    isAdminUser(user) ||
    userIsManager(user) ||
    user.roles?.some((role) => role.name === 'teacher') === true
  );
}

export function canUserEditStudentNote(
  user: User | null | undefined,
  note: StudentNote,
  readOnly = false,
): boolean {
  if (readOnly) {
    return false;
  }

  if (isAdminUser(user)) {
    return true;
  }

  if (userIsManager(user)) {
    return note.created_by?.id === user?.id;
  }

  return note.created_by?.id === user?.id;
}
