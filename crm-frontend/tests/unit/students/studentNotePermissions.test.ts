import { describe, expect, it } from 'vitest';

import {
  canUserEditStudentNote,
  canUserManageStudentNotes,
  isAdminUser,
} from '@/lib/students/studentNotePermissions';
import type { User } from '@/types/auth';
import type { StudentNote } from '@/types/studentNotes';

const adminUser: User = {
  id: 1,
  name: 'Admin',
  email: 'admin@test.com',
  email_verified_at: null,
  status: 'active',
  specialization: null,
  weekly_load: 0,
  roles: [{ id: 1, name: 'admin' }],
};

const teacherUser: User = {
  ...adminUser,
  id: 2,
  roles: [{ id: 2, name: 'teacher' }],
};

const managerUser: User = {
  ...adminUser,
  id: 3,
  roles: [{ id: 3, name: 'manager' }],
};

const note = (createdById: number): StudentNote => ({
  id: 10,
  body: 'Test',
  type: 'info',
  color: null,
  created_by: { id: createdById, name: 'Author' },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

describe('studentNotePermissions', () => {
  it('detects admin role', () => {
    expect(isAdminUser(adminUser)).toBe(true);
    expect(isAdminUser(teacherUser)).toBe(false);
  });

  it('allows admin to edit any note', () => {
    expect(canUserEditStudentNote(adminUser, note(99))).toBe(true);
  });

  it('allows teacher to edit only own notes', () => {
    expect(canUserEditStudentNote(teacherUser, note(teacherUser.id))).toBe(true);
    expect(canUserEditStudentNote(teacherUser, note(99))).toBe(false);
  });

  it('allows manager to create notes and edit own notes only', () => {
    expect(canUserManageStudentNotes(managerUser)).toBe(true);
    expect(canUserEditStudentNote(managerUser, note(managerUser.id))).toBe(true);
    expect(canUserEditStudentNote(managerUser, note(99))).toBe(false);
  });

  it('blocks edits in read-only mode', () => {
    expect(canUserEditStudentNote(adminUser, note(1), true)).toBe(false);
  });
});
