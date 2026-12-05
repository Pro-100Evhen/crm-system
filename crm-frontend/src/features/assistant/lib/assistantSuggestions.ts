import {
  Calendar,
  ClipboardList,
  GraduationCap,
  MessageCircle,
  Search,
  Settings,
  StickyNote,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import type { User } from '@/types/auth';

export const ASSISTANT_ADMIN_SUGGESTION_KEYS = [
  'clientSearch',
  'groups',
  'transfer',
  'schedule',
  'profit',
  'notes',
] as const;

export const ASSISTANT_TEACHER_SUGGESTION_KEYS = [
  'schedule',
  'attendance',
  'studentNotes',
  'grades',
  'groups',
  'chats',
] as const;

export const ASSISTANT_STUDENT_SUGGESTION_KEYS = [
  'schedule',
  'grades',
  'payments',
  'chats',
  'password',
  'support',
] as const;

export type AssistantRoleCategory = 'admin' | 'teacher' | 'student';

export type AssistantAdminSuggestionKey = (typeof ASSISTANT_ADMIN_SUGGESTION_KEYS)[number];
export type AssistantTeacherSuggestionKey = (typeof ASSISTANT_TEACHER_SUGGESTION_KEYS)[number];
export type AssistantStudentSuggestionKey = (typeof ASSISTANT_STUDENT_SUGGESTION_KEYS)[number];

export type AssistantSuggestionKey =
  | AssistantAdminSuggestionKey
  | AssistantTeacherSuggestionKey
  | AssistantStudentSuggestionKey;

export const ASSISTANT_SUGGESTION_ICONS: Record<AssistantSuggestionKey, LucideIcon> = {
  clientSearch: Search,
  groups: Users,
  transfer: Users,
  schedule: Calendar,
  profit: Wallet,
  notes: StickyNote,
  attendance: ClipboardList,
  studentNotes: StickyNote,
  grades: GraduationCap,
  chats: MessageCircle,
  payments: Wallet,
  password: Settings,
  support: MessageCircle,
};

export function resolveAssistantRoleCategory(user: User | null): AssistantRoleCategory {
  const roles = user?.roles?.map((role) => role.name) ?? [];

  if (roles.includes('admin')) {
    return 'admin';
  }

  if (roles.includes('teacher')) {
    return 'teacher';
  }

  return 'student';
}

export function getAssistantSuggestionKeys(user: User | null): readonly AssistantSuggestionKey[] {
  const category = resolveAssistantRoleCategory(user);

  switch (category) {
    case 'admin':
      return ASSISTANT_ADMIN_SUGGESTION_KEYS;
    case 'teacher':
      return ASSISTANT_TEACHER_SUGGESTION_KEYS;
    default:
      return ASSISTANT_STUDENT_SUGGESTION_KEYS;
  }
}

export function assistantSuggestionTranslationKey(
  user: User | null,
  key: AssistantSuggestionKey,
): string {
  const category = resolveAssistantRoleCategory(user);
  return `Assistant.suggestions.${category}.${key}`;
}
