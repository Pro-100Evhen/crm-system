import type { CoursesSort, CoursesStatusFilter } from '@/types/courses';

export const COURSES_STATUS_FILTERS: CoursesStatusFilter[] = [
  'all',
  'active',
  'inactive',
  'withoutGroup',
];

export const COURSES_SORT_OPTIONS: CoursesSort[] = [
  'nameAsc',
  'nameDesc',
  'groupsDesc',
  'groupsAsc',
];

export const COURSE_COLOR_OPTIONS = [
  { value: '#3B82F6', labelKey: 'CoursesTab.form.colors.blue' },
  { value: '#22C55E', labelKey: 'CoursesTab.form.colors.green' },
  { value: '#EAB308', labelKey: 'CoursesTab.form.colors.yellow' },
  { value: '#F97316', labelKey: 'CoursesTab.form.colors.orange' },
  { value: '#EF4444', labelKey: 'CoursesTab.form.colors.red' },
  { value: '#A855F7', labelKey: 'CoursesTab.form.colors.purple' },
  { value: '#06B6D4', labelKey: 'CoursesTab.form.colors.cyan' },
  { value: '#64748B', labelKey: 'CoursesTab.form.colors.slate' },
] as const;

export const DEFAULT_COURSE_COLOR = COURSE_COLOR_OPTIONS[0].value;
