/** Роль Spatie Permission з бекенду (модель `roles`). */
export interface Role {
  id: number;
  name: string;
  guard_name?: string;
}

/**
 * Користувач з GET /api/user (Laravel User + зв'язок roles).
 */
export interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  status: string;
  phone?: string | null;
  presence_status?: string | null;
  presence_note?: string | null;
  avatar_path?: string | null;
  avatar_url?: string | null;
  specialization: string | null;
  weekly_load: number;
  roles: Role[];
  is_password_reset_required?: boolean;
  created_at?: string;
  updated_at?: string;
}

const SYSTEM_ACCESS_STATUSES = new Set(['active', 'trial']);

export function userCanAccessSystem(user: User | null | undefined): boolean {
  if (!user) {
    return false;
  }

  const status = user.status || 'active';

  return SYSTEM_ACCESS_STATUSES.has(status);
}

/** Обгортка успішної відповіді API (уніфікований формат бекенду). */
export interface ApiSuccessResponse<T> {
  status: 'success';
  data: T;
  message?: string;
}

export type RegisterResult = { outcome: 'authenticated' };
