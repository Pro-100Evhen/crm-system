import type { AdminNoteType } from '@/types/adminNotes';

export type StudentNoteType = AdminNoteType;

export type StudentNoteAudienceRole = 'admin' | 'teacher' | 'manager';

export interface StudentNoteUser {
  id: number;
  name: string;
  email?: string | null;
  roles?: string[];
}

export interface StudentNote {
  id: number;
  body: string;
  type: StudentNoteType;
  color: string | null;
  is_active: boolean;
  audience_roles: StudentNoteAudienceRole[];
  audience_user_ids: number[];
  audience_users?: StudentNoteUser[];
  created_by?: StudentNoteUser | null;
  created_at: string;
  updated_at: string;
}

export type StudentNotesGrouped = Record<StudentNoteType, StudentNote[]>;

export interface StudentNotesMeta {
  active_count: number;
}

export interface StudentNoteFormPayload {
  body: string;
  type: StudentNoteType;
  color?: string | null;
  is_active?: boolean;
  audience_roles?: StudentNoteAudienceRole[];
  audience_user_ids?: number[];
}

export interface StudentNoteFormValues {
  body: string;
  type: StudentNoteType;
  color: string;
  is_active: boolean;
  audience_roles: StudentNoteAudienceRole[];
  audience_user_ids: number[];
  audience_users: StudentNoteUser[];
}

export interface StudentNoteRecipientSearchResult {
  id: number;
  name: string;
  email?: string | null;
  roles: string[];
}
