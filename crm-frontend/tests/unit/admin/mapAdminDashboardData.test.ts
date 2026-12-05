import { describe, expect, it } from 'vitest';
import {
  extractFinanceSummary,
  extractMainStats,
  extractRecentActivity,
  extractTopTeachers,
  mapAdminStatsToDashboard,
  mapStaffUsersToTeachers,
} from '@/features/admin/lib/mapAdminDashboardData';
import type { AdminStatsApiPayload, StaffListUser } from '@/types/admin';

describe('admin/mapAdminDashboardData', () => {
  it('maps teacher_stats into dashboard cards', () => {
    const raw: AdminStatsApiPayload = {
      teacher_stats: {
        total_students: 10,
        active_students: 8,
        new_students_this_month: 2,
        active_groups: 3,
        total_income: 2000,
        total_expenses: 500,
        total_profit: 1500,
        income_trend: -3,
        profit_trend: -5,
        finance_mode: 'simulated',
        attendance_rate: 88,
      },
      chartData: [{ month: 'Jan' }],
    };

    const result = mapAdminStatsToDashboard(raw);

    expect(result.students.val).toBe('10');
    expect(result.revenue.val).toContain('1');
    expect(result.revenue.up).toBe('-5%');
    expect(result.attendance.val).toBe('88%');
    expect(result.chartData).toHaveLength(1);
  });

  it('handles missing teacher_stats with zeros', () => {
    const result = mapAdminStatsToDashboard({});
    expect(result.students.val).toBe('0');
    expect(result.attendance.val).toBe('—');
  });

  it('extractMainStats returns empty array when absent', () => {
    expect(extractMainStats({})).toEqual([]);
  });

  it('extractMainStats returns main_stats array', () => {
    const stats = [{ label: 'A', value: 1, trend: '+1', trendUp: true, icon: 'users' }];
    expect(extractMainStats({ main_stats: stats })).toEqual(stats);
  });

  it('extractTopTeachers maps workload metrics', () => {
    const teachers = extractTopTeachers({
      top_teachers: [
        {
          id: 5,
          name: 'Anna',
          specialization: 'Math',
          groups_count: 3,
          weekly_hours: 8.5,
          monthly_hours: 24,
        },
      ],
    });
    expect(teachers).toEqual([
      {
        id: 5,
        name: 'Anna',
        specialization: 'Math',
        groupsCount: 3,
        weeklyHours: 8.5,
        monthlyHours: 24,
      },
    ]);
  });

  it('extractRecentActivity maps snapshot fields', () => {
    expect(extractRecentActivity({ recent_activity: { new_students: 4, active_now: 20 } })).toEqual(
      { newStudents: 4, activeNow: 20 },
    );
  });

  it('extractFinanceSummary maps teacher_stats finance fields', () => {
    expect(
      extractFinanceSummary({
        teacher_stats: {
          total_students: 1,
          active_students: 1,
          new_students_this_month: 0,
          active_groups: 1,
          total_income: 3000,
          total_expenses: 800,
          total_profit: 2200,
          income_trend: 10,
          profit_trend: 12,
          finance_mode: 'simulated',
          attendance_rate: 90,
        },
      }),
    ).toEqual({
      revenue: 3000,
      expenses: 800,
      profit: 2200,
      mode: 'simulated',
      profitTrend: 12,
    });
  });

  it('mapStaffUsersToTeachers filters non-teachers and maps groups', () => {
    const users: StaffListUser[] = [
      {
        id: 1,
        name: 'Admin',
        email: 'a@test.com',
        email_verified_at: null,
        status: 'active',
        specialization: null,
        weekly_load: 0,
        roles: [{ id: 1, name: 'admin' }],
      },
      {
        id: 2,
        name: 'Teacher',
        email: 't@test.com',
        email_verified_at: null,
        status: 'active',
        specialization: 'English',
        weekly_load: 18,
        roles: [{ id: 2, name: 'teacher' }],
        groups: [
          {
            id: 10,
            name: 'G1',
            students_count: 8,
            max_students: 12,
            progress: 70,
            status: 'active',
          },
        ],
      },
    ];

    const teachers = mapStaffUsersToTeachers(users);
    expect(teachers).toHaveLength(1);
    expect(teachers[0].name).toBe('Teacher');
    expect(teachers[0].weeklyLoad).toBe(18);
    expect(teachers[0].load.startsWith('18')).toBe(true);
    expect(teachers[0].email).toBe('t@test.com');
    expect(teachers[0].totalStudents).toBe(8);
    expect(teachers[0].groups[0].studentsCount).toBe(8);
  });
});
