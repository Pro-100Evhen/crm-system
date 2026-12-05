import type {
  AdminGroup,
  GroupsListPagination,
  GroupsPageStats,
  GroupsSort,
  GroupsStatusFilter,
  GroupsTeacherFilter,
} from '@/types/admin';

import { GROUPS_PAGE_SIZE } from '@/features/admin/config/groupsPageConfig';

export interface TeacherFilterOption {
  id: number;
  name: string;
}

export function computeGroupsPageStats(groups: AdminGroup[]): GroupsPageStats {
  return groups.reduce<GroupsPageStats>(
    (stats, group) => {
      stats.total += 1;
      stats.totalStudents += group.students_count ?? 0;

      if (!group.teacher?.id) {
        stats.unassigned += 1;
      }

      if (group.status === 'active') {
        stats.active += 1;
      } else if (group.status === 'pending') {
        stats.pending += 1;
      }

      return stats;
    },
    {
      total: 0,
      active: 0,
      pending: 0,
      unassigned: 0,
      totalStudents: 0,
    },
  );
}

export function buildTeacherFilterOptions(groups: AdminGroup[]): TeacherFilterOption[] {
  const teachers = new Map<number, string>();

  for (const group of groups) {
    if (group.teacher?.id) {
      teachers.set(group.teacher.id, group.teacher.name);
    }
  }

  return [...teachers.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name, 'uk'));
}

export function filterGroupsByStatus(
  groups: AdminGroup[],
  statusFilter: GroupsStatusFilter,
): AdminGroup[] {
  switch (statusFilter) {
    case 'active':
      return groups.filter((group) => group.status === 'active');
    case 'pending':
      return groups.filter((group) => group.status === 'pending');
    case 'unassigned':
      return groups.filter((group) => !group.teacher?.id);
    case 'all':
    default:
      return groups;
  }
}

export function filterGroupsByTeacher(
  groups: AdminGroup[],
  teacherFilter: GroupsTeacherFilter,
): AdminGroup[] {
  if (teacherFilter === 'all') {
    return groups;
  }

  return groups.filter((group) => group.teacher?.id === teacherFilter);
}

export function sortGroups(groups: AdminGroup[], sort: GroupsSort): AdminGroup[] {
  const sorted = [...groups];

  sorted.sort((left, right) => {
    switch (sort) {
      case 'nameDesc':
        return right.name.localeCompare(left.name, 'uk');
      case 'studentsDesc':
        return (
          (right.students_count ?? 0) - (left.students_count ?? 0) ||
          left.name.localeCompare(right.name, 'uk')
        );
      case 'studentsAsc':
        return (
          (left.students_count ?? 0) - (right.students_count ?? 0) ||
          left.name.localeCompare(right.name, 'uk')
        );
      case 'teacherAsc': {
        const leftTeacher = left.teacher?.name ?? 'zzz';
        const rightTeacher = right.teacher?.name ?? 'zzz';
        return (
          leftTeacher.localeCompare(rightTeacher, 'uk') || left.name.localeCompare(right.name, 'uk')
        );
      }
      case 'nameAsc':
      default:
        return left.name.localeCompare(right.name, 'uk');
    }
  });

  return sorted;
}

export function paginateGroups(
  groups: AdminGroup[],
  page: number,
  pageSize = GROUPS_PAGE_SIZE,
): { items: AdminGroup[]; pagination: GroupsListPagination } {
  const total = groups.length;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), lastPage);
  const start = (safePage - 1) * pageSize;

  return {
    items: groups.slice(start, start + pageSize),
    pagination: {
      page: safePage,
      lastPage,
      total,
      pageSize,
    },
  };
}

export function hasGroupsListFilters(params: {
  searchQuery: string;
  statusFilter: GroupsStatusFilter;
  teacherFilter: GroupsTeacherFilter;
}): boolean {
  return (
    params.searchQuery.trim().length > 0 ||
    params.statusFilter !== 'all' ||
    params.teacherFilter !== 'all'
  );
}
