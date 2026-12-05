/** Маршрути вкладок адмін-панелі */
export const ADMIN_ROUTES = {
  root: '/admin',
  dashboard: '/admin/dashboard',
  teachers: '/admin/teachers',
  groups: '/admin/groups',
  schedule: '/admin/schedule',
  settings: '/admin/settings',
  logs: '/admin/logs',
  notes: '/admin/notes',
  courses: '/admin/courses',
  attendance: '/admin/attendance',
  profit: '/admin/profit',
  team: '/admin/team',
  administration: '/admin/administration',
  vacancies: '/admin/administration/vacancies',
  jobApplications: '/admin/administration/job-applications',
  registrationRequests: '/admin/administration/registration-requests',
} as const;

export const ADMIN_DASHBOARD_DEFAULT_TAB = 'students';

export const DEFAULT_DASHBOARD_CHART_LABELS = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
] as const;

export const DASHBOARD_CHART_TICK_DIVISIONS = 4;
export const DASHBOARD_PERIOD_BADGE = 'за період';
