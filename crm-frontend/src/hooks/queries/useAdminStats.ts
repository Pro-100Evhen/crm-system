import { useQuery } from '@tanstack/react-query';
import { fetchAdminStats } from '@/api/admin';
import {
  extractFinanceSummary,
  extractMainStats,
  extractRecentActivity,
  extractTopTeachers,
  mapAdminStatsToDashboard,
  type AdminMainStat,
} from '@/features/admin/lib/mapAdminDashboardData';
import type {
  DashboardFinanceSummary,
  DashboardRecentActivity,
  DashboardStats,
  DashboardTopTeacher,
} from '@/types/admin';
import { adminKeys } from './adminQueryKeys';

export type AdminStatsQueryData = {
  dashboard: DashboardStats | null;
  mainStats: AdminMainStat[];
  topTeachers: DashboardTopTeacher[];
  recentActivity: DashboardRecentActivity | null;
  financeSummary: DashboardFinanceSummary | null;
};

const emptyAdminStats: AdminStatsQueryData = {
  dashboard: null,
  mainStats: [],
  topTeachers: [],
  recentActivity: null,
  financeSummary: null,
};

export function useAdminStats(options?: { enabled?: boolean }) {
  return useQuery<AdminStatsQueryData>({
    queryKey: adminKeys.stats(),
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const response = await fetchAdminStats();
      if (response.data?.status !== 'success' || !response.data.data) {
        return emptyAdminStats;
      }
      const raw = response.data.data;
      return {
        dashboard: mapAdminStatsToDashboard(raw),
        mainStats: extractMainStats(raw),
        topTeachers: extractTopTeachers(raw),
        recentActivity: extractRecentActivity(raw),
        financeSummary: extractFinanceSummary(raw),
      };
    },
  });
}
