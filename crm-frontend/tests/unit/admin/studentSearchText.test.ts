import { describe, expect, it } from 'vitest';

import { buildStudentSearchText } from '@/features/admin/lib/studentSearchText';
import type { StudentListItem } from '@/api/students';

describe('buildStudentSearchText', () => {
  it('joins searchable student fields', () => {
    const student: StudentListItem = {
      id: 1,
      name: 'Ann Lee',
      first_name: 'Ann',
      last_name: 'Lee',
      email: 'ann@example.com',
      phone: '+380501112233',
      status: 'active',
    };

    expect(buildStudentSearchText(student)).toBe('Ann Lee Ann Lee ann@example.com +380501112233');
  });

  it('skips empty fields', () => {
    const student: StudentListItem = {
      id: 2,
      name: 'Bob',
      status: 'active',
    };

    expect(buildStudentSearchText(student)).toBe('Bob');
  });
});
