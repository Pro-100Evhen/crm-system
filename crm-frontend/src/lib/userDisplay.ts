import type { User } from '@/types/auth';

export function userHasRole(user: User | null | undefined, role: string): boolean {
  return user?.roles?.some((item) => item.name === role) ?? false;
}

export function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}
