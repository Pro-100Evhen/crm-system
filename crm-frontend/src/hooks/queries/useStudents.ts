import { useQuery } from '@tanstack/react-query';
import { fetchStudents } from '@/api/students';
import { adminKeys } from './adminQueryKeys';

export function useStudents() {
  return useQuery({
    queryKey: adminKeys.students(),
    queryFn: fetchStudents,
  });
}
