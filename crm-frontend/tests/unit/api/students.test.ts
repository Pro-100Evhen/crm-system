import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fetchStudents } from '@/api/students';

vi.mock('@/lib/http/client', () => ({
  api: {
    get: vi.fn(),
  },
}));

import { api } from '@/lib/http/client';

describe('api/students', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });

  it('fetchStudents parses wrapped success response', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        status: 'success',
        data: [{ id: 1, first_name: 'Ann', last_name: 'Lee', email: 'a@test.com' }],
      },
    });

    const students = await fetchStudents();
    expect(students).toHaveLength(1);
    expect(students[0].first_name).toBe('Ann');
  });

  it('fetchStudents parses raw array response', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: [{ id: 2, first_name: 'Bob', last_name: 'Ray', email: 'b@test.com' }],
    });

    const students = await fetchStudents();
    expect(students[0].email).toBe('b@test.com');
  });

  it('fetchStudents returns empty array for unexpected payload', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { status: 'error' } });
    expect(await fetchStudents()).toEqual([]);
  });
});
