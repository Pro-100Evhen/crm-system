import type { GroupsSort, GroupsStatusFilter } from '@/types/admin';

export const GROUPS_PAGE_SIZE = 15;

export const GROUPS_STATUS_FILTERS: GroupsStatusFilter[] = [
  'all',
  'active',
  'pending',
  'unassigned',
];

export const GROUPS_SORT_OPTIONS: GroupsSort[] = [
  'nameAsc',
  'nameDesc',
  'studentsDesc',
  'studentsAsc',
  'teacherAsc',
];
