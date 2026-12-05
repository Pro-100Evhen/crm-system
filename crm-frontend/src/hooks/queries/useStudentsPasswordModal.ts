import { useForcedStudentPasswordChange } from '@/hooks/queries/useStudentPasswordChange';

export function useStudentsPasswordModal() {
  return useForcedStudentPasswordChange();
}
