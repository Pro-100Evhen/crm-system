import { describe, expect, it } from 'vitest';

import { createGroupFormSchema } from '@/features/admin/schemas/groupFormSchema';

const t = (key: string) => key;

describe('groupFormSchema', () => {
  const schema = createGroupFormSchema(t);

  it('accepts pending group with partial roster', () => {
    const result = schema.safeParse({
      name: 'French A2',
      teacher_id: 3,
      max_students: 10,
      status: 'pending',
      student_ids: [1, 2],
    });

    expect(result.success).toBe(true);
  });

  it('rejects active group without full roster', () => {
    const result = schema.safeParse({
      name: 'French A2',
      teacher_id: 3,
      max_students: 5,
      status: 'active',
      student_ids: [1, 2],
    });

    expect(result.success).toBe(false);
  });

  it('rejects duplicate capacity overflow', () => {
    const result = schema.safeParse({
      name: 'French A2',
      teacher_id: 3,
      max_students: 2,
      status: 'pending',
      student_ids: [1, 2, 3],
    });

    expect(result.success).toBe(false);
  });
});
