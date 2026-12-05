import type { User } from '@/types/auth';

const PRESENCE_VIEWER_ROLES = new Set(['admin', 'teacher', 'manager']);

export function userCanViewPresence(user: User | null | undefined): boolean {
  if (!user) {
    return false;
  }

  const roles = user.roles?.map((role) => role.name) ?? [];

  if (roles.includes('student') && !roles.some((role) => PRESENCE_VIEWER_ROLES.has(role))) {
    return false;
  }

  return roles.some((role) => PRESENCE_VIEWER_ROLES.has(role));
}

export function userCanSetPresence(user: User | null | undefined): boolean {
  return userCanViewPresence(user);
}

export function userCanAccessTeamDirectory(user: User | null | undefined): boolean {
  return userCanViewPresence(user);
}

export interface PresenceSubject {
  presence_status?: string | null;
  presence_note?: string | null;
}

export function resolvePresenceStatus(subject: PresenceSubject | null | undefined): string {
  return subject?.presence_status ?? 'available';
}
