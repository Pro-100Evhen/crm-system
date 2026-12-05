import { describe, expect, it } from 'vitest';
import { createPasswordSchema, createProfileSchema } from '@/features/admin/schemas/profileSchemas';

const t = (key: string) => key;

describe('admin/profileSchemas', () => {
  const profileSchema = createProfileSchema(t);
  const passwordSchema = createPasswordSchema(t);

  it('profileSchema accepts valid profile', () => {
    expect(
      profileSchema.safeParse({
        name: 'Alex',
        email: 'a@test.com',
        presence_status: 'available',
      }).success,
    ).toBe(true);
  });

  it('profileSchema rejects short name', () => {
    expect(profileSchema.safeParse({ name: 'A', email: 'a@test.com' }).success).toBe(false);
  });

  it('passwordSchema requires matching confirmation', () => {
    const ok = passwordSchema.safeParse({
      current_password: 'old-pass',
      password: 'new-pass12',
      password_confirmation: 'new-pass12',
    });
    const bad = passwordSchema.safeParse({
      current_password: 'old-pass',
      password: 'new-pass12',
      password_confirmation: 'different',
    });
    expect(ok.success).toBe(true);
    expect(bad.success).toBe(false);
  });
});
