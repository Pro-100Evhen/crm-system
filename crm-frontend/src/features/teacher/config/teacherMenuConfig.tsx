import type { LucideIcon } from 'lucide-react';
import { Calendar, Users } from 'lucide-react';
import type { TFunction } from 'i18next';

import { TEACHER_ROUTES } from '@/features/teacher/config/teacherConstants';

export type TeacherMenuKey = 'schedule' | 'groups';

export interface TeacherMenuItem {
  key: TeacherMenuKey;
  path: string;
  icon: LucideIcon;
}

export const TEACHER_MENU_ITEMS: TeacherMenuItem[] = [
  { key: 'schedule', path: TEACHER_ROUTES.root, icon: Calendar },
  { key: 'groups', path: TEACHER_ROUTES.groups, icon: Users },
];

const TEACHER_TAB_ROUTES: { prefix: string; labelKey: TeacherMenuKey | 'settings' | 'notes' }[] = [
  { prefix: TEACHER_ROUTES.groups, labelKey: 'groups' },
  { prefix: TEACHER_ROUTES.settings, labelKey: 'settings' },
  { prefix: TEACHER_ROUTES.notes, labelKey: 'notes' },
];

export function isTeacherSchedulePath(pathname: string): boolean {
  return (
    pathname === TEACHER_ROUTES.root ||
    pathname === `${TEACHER_ROUTES.root}/` ||
    pathname === TEACHER_ROUTES.schedule
  );
}

export function isTeacherMenuItemActive(pathname: string, item: TeacherMenuItem): boolean {
  if (item.key === 'schedule') {
    return isTeacherSchedulePath(pathname);
  }
  return pathname.startsWith(item.path);
}

export function resolveTeacherActiveTab(pathname: string, t: TFunction): string {
  for (const route of TEACHER_TAB_ROUTES) {
    if (pathname.startsWith(route.prefix)) {
      return t(`TeacherLayout.${route.labelKey}`);
    }
  }
  return t('TeacherLayout.schedule');
}

export function getTeacherNavIconClass(isActive: boolean): string {
  if (isActive) {
    return 'shrink-0 text-blue-600';
  }
  return 'shrink-0 text-slate-400';
}

export function getTeacherSidebarClass(isMobileMenuOpen: boolean): string {
  if (isMobileMenuOpen) {
    return 'left-0';
  }
  return '-left-full md:left-0';
}
