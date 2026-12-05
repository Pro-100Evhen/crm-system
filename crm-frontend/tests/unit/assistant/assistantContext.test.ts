import { describe, expect, it } from 'vitest';
import { buildAssistantContext } from '@/features/assistant/lib/assistantContext';
import type { User } from '@/types/auth';

const user: User = {
  id: 1,
  name: 'Test User',
  email: 'test@example.com',
  email_verified_at: null,
  status: 'active',
  specialization: null,
  weekly_load: 0,
  roles: [{ id: 1, name: 'admin' }],
};

describe('buildAssistantContext', () => {
  it('builds context from pathname, user roles, and locale', () => {
    expect(buildAssistantContext('/admin/schedule', user, 'uk')).toEqual({
      pathname: '/admin/schedule',
      roles: ['admin'],
      locale: 'uk',
    });
  });

  it('handles missing user', () => {
    expect(buildAssistantContext('/', null, 'en')).toEqual({
      pathname: '/',
      roles: [],
      locale: 'en',
    });
  });
});
