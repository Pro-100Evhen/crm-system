import type { User } from '@/types/auth';

export function userHasRole(user: User | null | undefined, role: string): boolean {
  return user?.roles?.some((entry) => entry.name === role) ?? false;
}

export function userIsAdmin(user: User | null | undefined): boolean {
  return userHasRole(user, 'admin');
}

export function userIsManager(user: User | null | undefined): boolean {
  return userHasRole(user, 'manager');
}

export function userIsStudent(user: User | null | undefined): boolean {
  return userHasRole(user, 'student');
}

export function userCanAccessAdminPanel(user: User | null | undefined): boolean {
  return userIsAdmin(user) || userIsManager(user);
}

export function userIsManagerOnly(user: User | null | undefined): boolean {
  return userIsManager(user) && !userIsAdmin(user);
}

export function userCanViewAccounting(user: User | null | undefined): boolean {
  return userIsAdmin(user);
}

export function userCanManageSubscriptions(user: User | null | undefined): boolean {
  return userIsAdmin(user);
}

export function userCanAccessAdminNotes(user: User | null | undefined): boolean {
  return userIsAdmin(user) || userIsManager(user);
}

export function userCanManageGroupRoster(user: User | null | undefined): boolean {
  return userIsAdmin(user) || userIsManager(user);
}

export function userCanViewSchedule(user: User | null | undefined): boolean {
  return (
    userIsAdmin(user) || userIsManager(user) || userHasRole(user, 'teacher') || userIsStudent(user)
  );
}

export function userCanManageSchedule(user: User | null | undefined): boolean {
  return userIsAdmin(user);
}

const MANAGER_ADMIN_PATH_PREFIXES = [
  '/admin/groups',
  '/admin/schedule',
  '/admin/settings',
  '/admin/team',
  '/admin/notes',
] as const;

export function isManagerAllowedAdminPath(pathname: string): boolean {
  return MANAGER_ADMIN_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
