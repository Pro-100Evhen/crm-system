import { describe, expect, it } from 'vitest';

import {
  filterGroupsByStatus,
  filterGroupsByTeacher,
  paginateGroups,
  sortGroups,
} from '@/features/admin/lib/groupsList';
import type { AdminGroup } from '@/types/admin';

const sampleGroups: AdminGroup[] = [
  {
    id: 1,
    name: 'Alpha',
    status: 'active',
    students_count: 10,
    teacher: { id: 1, name: 'Bob' },
  },
  {
    id: 2,
    name: 'Beta',
    status: 'pending',
    students_count: 5,
    teacher: { id: 2, name: 'Anna' },
  },
  {
    id: 3,
    name: 'Gamma',
    status: 'active',
    students_count: 12,
  },
];

describe('groupsList', () => {
  it('filters groups by status', () => {
    expect(filterGroupsByStatus(sampleGroups, 'active')).toHaveLength(2);
    expect(filterGroupsByStatus(sampleGroups, 'unassigned')).toEqual([sampleGroups[2]]);
  });

  it('filters groups by teacher', () => {
    expect(filterGroupsByTeacher(sampleGroups, 2)).toEqual([sampleGroups[1]]);
  });

  it('sorts groups by students descending', () => {
    const sorted = sortGroups(sampleGroups, 'studentsDesc');
    expect(sorted.map((group) => group.id)).toEqual([3, 1, 2]);
  });

  it('paginates groups', () => {
    const { items, pagination } = paginateGroups(sampleGroups, 1, 2);
    expect(items).toHaveLength(2);
    expect(pagination.lastPage).toBe(2);
    expect(pagination.total).toBe(3);
  });
});
