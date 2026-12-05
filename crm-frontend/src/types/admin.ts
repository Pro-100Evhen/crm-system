import type { User } from './auth';

/** Статус групи (БД + API): узгоджено з `groups.status` на бекенді. */
export type GroupStatus = 'pending' | 'active' | 'finished';

/** Користувач з `/api/admin/users` (ролі як об'єкти Spatie + групи). */
export interface StaffListUser extends User {
  groups?: Array<{
    id: number;
    name: string;
    students_count?: number;
    max_students?: number;
    progress?: number;
    status?: GroupStatus;
  }>;
}

export interface Group {
  id: string;
  name: string;
  studentsCount: number;
  maxStudents: number;
  progress: number;
  status: GroupStatus;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  role: string;
  weeklyLoad: number;
  load: string;
  groups: Group[];
  totalStudents: number;
  hoursThisWeek: number;
}

export interface AdminGroupStudent {
  id: number;
  name: string;
  email?: string | null;
  grade?: number | null;
}

/** Група з `/api/admin/groups` (архів). */
export interface AdminGroup {
  id: number;
  name: string;
  status: GroupStatus;
  archived_at?: string | null;
  students_count: number;
  max_students?: number;
  progress?: number;
  roster_complete?: boolean;
  can_schedule?: boolean;
  teacher_id?: number;
  teacher?: {
    id: number;
    name: string;
  };
  students?: AdminGroupStudent[];
}

export interface AdminGroupDetail extends AdminGroup {
  students: AdminGroupStudent[];
}

export type AdminGroupFormPayload = {
  name: string;
  teacher_id: number;
  max_students: number;
  status: 'pending' | 'active';
  student_ids: number[];
};

export interface ArchivedGroup extends AdminGroup {
  archived_at: string;
}

export type GroupsStatusFilter = 'all' | 'active' | 'pending' | 'unassigned';

export type GroupsSort = 'nameAsc' | 'nameDesc' | 'studentsDesc' | 'studentsAsc' | 'teacherAsc';

export type GroupsTeacherFilter = 'all' | number;

export interface GroupsPageStats {
  total: number;
  active: number;
  pending: number;
  unassigned: number;
  totalStudents: number;
}

export interface GroupsListPagination {
  page: number;
  lastPage: number;
  total: number;
  pageSize: number;
}

export type TeachersFilter = 'all' | 'withGroups' | 'withoutGroups';

export type TeachersSort = 'name' | 'nameDesc' | 'groupsDesc' | 'loadDesc' | 'hoursDesc';

export interface TeachersPageStats {
  teachersCount: number;
  activeGroups: number;
  totalStudents: number;
  hoursThisWeek: number;
  unassignedLessons: number;
}

/** Відповідь `data.teacher_stats` з `GET /api/admin/stats`. */
export interface TeacherStats {
  total_students: number;
  active_students: number;
  new_students_this_month: number;
  active_groups: number;
  total_income: number;
  total_expenses?: number;
  total_profit?: number;
  income_trend: number;
  profit_trend?: number;
  finance_mode?: 'simulated' | 'payments';
  attendance_rate: number | null;
}

export interface DashboardCardData {
  val: string;
  up: string;
}

export interface DashboardTopTeacher {
  id: number;
  name: string;
  specialization: string | null;
  groupsCount: number;
  weeklyHours: number;
  monthlyHours: number;
}

export type TopTeachersSortBy = 'groups' | 'weekly_hours' | 'monthly_hours';

export interface DashboardRecentActivity {
  newStudents: number;
  activeNow: number;
}

export interface DashboardFinanceSummary {
  revenue: number;
  expenses: number;
  profit: number;
  mode: 'simulated' | 'payments';
  profitTrend: number;
}

/** Сира відповідь `GET /api/admin/stats` → `data`. */
export interface AdminStatsApiPayload {
  teacher_stats?: TeacherStats;
  chartData?: Array<Record<string, unknown>>;
  main_stats?: Array<{
    label: string;
    value: string | number;
    trend: string;
    trendUp: boolean;
    icon: string;
  }>;
  top_teachers?: Array<{
    id?: number;
    name: string;
    specialization?: string | null;
    groups_count?: number;
    weekly_hours?: number;
    monthly_hours?: number;
  }>;
  recent_activity?: {
    new_students?: number;
    active_now?: number;
  };
}

/** Дані для карток і графіка на адмін-дашборді (UI-модель). */
export interface DashboardStats {
  students: DashboardCardData;
  activeStudents: DashboardCardData;
  newStudentsThisMonth: DashboardCardData;
  groups: DashboardCardData;
  revenue: DashboardCardData;
  attendance: DashboardCardData;
  chartData: Array<Record<string, unknown>>;
}

export interface Student {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}
