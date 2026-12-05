import { describe, expect, it } from 'vitest';

import { countStudentNotes, groupStudentNotesByType } from '@/config/studentNotesConfig';
import type { StudentNote } from '@/types/studentNotes';

const sampleNote = (id: number, type: StudentNote['type']): StudentNote => ({
  id,
  body: `Note ${id}`,
  type,
  color: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

describe('studentNotesConfig', () => {
  it('fills missing note types with empty arrays', () => {
    const grouped = groupStudentNotesByType({
      info: [sampleNote(1, 'info')],
      alert: [sampleNote(2, 'alert')],
    });

    expect(grouped.info).toHaveLength(1);
    expect(grouped.alert).toHaveLength(1);
    expect(grouped.reminder).toEqual([]);
    expect(grouped.task).toEqual([]);
  });

  it('counts notes across all types', () => {
    const grouped = groupStudentNotesByType({
      info: [sampleNote(1, 'info')],
      task: [sampleNote(2, 'task'), sampleNote(3, 'task')],
    });

    expect(countStudentNotes(grouped)).toBe(3);
  });
});
