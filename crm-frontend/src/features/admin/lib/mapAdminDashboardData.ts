import i18n from '@/i18n';
import type {
  AdminStatsApiPayload,
  DashboardFinanceSummary,
  DashboardRecentActivity,
  DashboardStats,
  DashboardTopTeacher,
  GroupStatus,
  StaffListUser,
  Teacher,
  TeacherStats,
} from '@/types/admin';

export type AdminMainStat = NonNullable<AdminStatsApiPayload['main_stats']>[number];

export function mapAdminStatsToDashboard(raw: AdminStatsApiPayload): DashboardStats {
  const ts = (raw.teacher_stats ?? {}) as Partial<TeacherStats>;
  const charts = raw.chartData ?? [];

  return {
    students: {
      val: (ts.total_students ?? 0).toString(),
      up: i18n.t('Admin.dashboard.badges.inDatabase'),
    },
    activeStudents: {
      val: (ts.active_students ?? 0).toString(),
      up: i18n.t('Admin.dashboard.badges.days30'),
    },
    newStudentsThisMonth: {
      val: (ts.new_students_this_month ?? 0).toString(),
      up: i18n.t('Admin.dashboard.badges.perMonth'),
    },
    groups: {
      val: (ts.active_groups ?? 0).toString(),
      up: 'Live',
    },
    revenue: {
      val: `${(ts.total_profit ?? ts.total_income ?? 0).toLocaleString()} ₴`,
      up: `${(ts.profit_trend ?? ts.income_trend ?? 0) >= 0 ? '+' : ''}${ts.profit_trend ?? ts.income_trend ?? 0}%`,
    },
    attendance: {
      val: ts.attendance_rate != null ? `${ts.attendance_rate}%` : '—',
      up: 'Avg',
    },
    chartData: Array.isArray(charts) ? charts : [],
  };
}

export function extractMainStats(raw: AdminStatsApiPayload): AdminMainStat[] {
  return Array.isArray(raw.main_stats) ? raw.main_stats : [];
}

export function extractTopTeachers(raw: AdminStatsApiPayload): DashboardTopTeacher[] {
  if (!Array.isArray(raw.top_teachers)) {
    return [];
  }

  return raw.top_teachers.map((teacher, index) => ({
    id: teacher.id ?? index,
    name: teacher.name,
    specialization: teacher.specialization ?? null,
    groupsCount: teacher.groups_count ?? 0,
    weeklyHours: teacher.weekly_hours ?? 0,
    monthlyHours: teacher.monthly_hours ?? 0,
  }));
}

export function extractRecentActivity(raw: AdminStatsApiPayload): DashboardRecentActivity | null {
  if (!raw.recent_activity) {
    return null;
  }

  return {
    newStudents: raw.recent_activity.new_students ?? 0,
    activeNow: raw.recent_activity.active_now ?? 0,
  };
}

export function extractFinanceSummary(raw: AdminStatsApiPayload): DashboardFinanceSummary | null {
  const ts = raw.teacher_stats;
  if (!ts) {
    return null;
  }

  return {
    revenue: ts.total_income ?? 0,
    expenses: ts.total_expenses ?? 0,
    profit: ts.total_profit ?? ts.total_income ?? 0,
    mode: ts.finance_mode === 'payments' ? 'payments' : 'simulated',
    profitTrend: ts.profit_trend ?? ts.income_trend ?? 0,
  };
}

export function mapStaffUsersToTeachers(users: StaffListUser[]): Teacher[] {
  return users
    .filter((u) => u.roles.some((role) => role.name === 'teacher'))
    .map((user) => {
      const groups = (user.groups ?? []).map((g) => ({
        id: g.id.toString(),
        name: g.name,
        studentsCount: g.students_count ?? 0,
        maxStudents: g.max_students ?? 15,
        progress: g.progress ?? 0,
        status: (g.status as GroupStatus) || 'active',
      }));

      return {
        id: user.id.toString(),
        name: user.name,
        email: user.email,
        role: user.specialization || i18n.t('Admin.dashboard.badges.defaultTeacher'),
        weeklyLoad: user.weekly_load ?? 0,
        load: `${user.weekly_load ?? 0} ${i18n.t('Admin.load')}`,
        groups,
        totalStudents: groups.reduce((sum, group) => sum + group.studentsCount, 0),
        hoursThisWeek: 0,
      };
    });
}
