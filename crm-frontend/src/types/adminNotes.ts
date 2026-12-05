export type AdminNoteType = 'reminder' | 'info' | 'task' | 'alert';

export type AdminNotesScope = 'all' | 'for_me' | 'mine';

export type AdminNoteAudienceRole = 'admin' | 'teacher' | 'manager';

export interface AdminNoteUser {
  id: number;
  name: string;
  email?: string | null;
}

export interface AdminNote {
  id: number;
  title: string | null;
  body: string;
  type: AdminNoteType;
  color: string | null;
  is_pinned: boolean;
  audience_roles?: AdminNoteAudienceRole[];
  audience_user_ids?: number[];
  audience_users?: AdminNoteUser[];
  created_by?: AdminNoteUser | null;
  tagged_admins?: AdminNoteUser[];
  created_at: string;
  updated_at: string;
}

export interface AdminNotesPagination {
  total: number;
  last_page: number;
  current_page: number;
  per_page?: number;
  from?: number | null;
  to?: number | null;
  data: AdminNote[];
}

export interface AdminNotesQueryParams {
  page: number;
  search?: string;
  type?: AdminNoteType | 'all';
  scope?: AdminNotesScope;
  pinned_only?: boolean;
}

export interface AdminNoteFormPayload {
  title?: string | null;
  body: string;
  type: AdminNoteType;
  color?: string | null;
  is_pinned?: boolean;
  audience_roles?: AdminNoteAudienceRole[];
  audience_user_ids?: number[];
}

export interface AdminNoteFormValues {
  title: string;
  body: string;
  type: AdminNoteType;
  color: string;
  is_pinned: boolean;
  audience_roles: AdminNoteAudienceRole[];
  audience_users: AdminNoteUser[];
  audience_user_ids: number[];
}
