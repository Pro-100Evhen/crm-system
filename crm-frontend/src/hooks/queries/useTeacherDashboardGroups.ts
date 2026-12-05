import { useQuery } from '@tanstack/react-query';
import { fetchTeacherGroups } from '@/api/teacher';
import type { GroupStatus } from '@/types/admin';

export interface TeacherDashboardStudent {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  email: string;
  active_notes_count?: number;
  pivot: { grade: number };
}

export interface TeacherDashboardGroup {
  id: number;
  name: string;
  status: GroupStatus;
  progress: number;
  students: TeacherDashboardStudent[];
}

export const teacherDashboardKeys = {
  groups: () => ['teacher', 'dashboard', 'groups'] as const,
};

export function useTeacherDashboardGroups() {
  return useQuery({
    queryKey: teacherDashboardKeys.groups(),
    queryFn: async (): Promise<TeacherDashboardGroup[]> => {
      const response = await fetchTeacherGroups();
      if (response.data?.status === 'success' && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      if (Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    },
  });
}
