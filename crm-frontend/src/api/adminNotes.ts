import { api } from '@/lib/http/client';
import type { ApiSuccessResponse } from '@/types/auth';
import type {
  AdminNote,
  AdminNoteFormPayload,
  AdminNoteUser,
  AdminNotesPagination,
  AdminNotesQueryParams,
  AdminNoteAudienceRole,
} from '@/types/adminNotes';

export async function fetchAdminNotes(params: AdminNotesQueryParams) {
  const query: Record<string, string | number | boolean> = { page: params.page };

  if (params.search?.trim()) {
    query.search = params.search.trim();
  }
  if (params.type && params.type !== 'all') {
    query.type = params.type;
  }
  if (params.scope && params.scope !== 'all') {
    query.scope = params.scope;
  }
  if (params.pinned_only) {
    query.pinned_only = true;
  }

  return api.get<ApiSuccessResponse<AdminNotesPagination>>('/api/admin/notes', { params: query });
}

export async function fetchPinnedAdminNotes(limit = 5) {
  return api.get<ApiSuccessResponse<AdminNote[]>>('/api/admin/notes/pinned', {
    params: { limit },
  });
}

export async function fetchAdminNotesCount() {
  return api.get<ApiSuccessResponse<{ count: number }>>('/api/admin/notes/count');
}

export async function searchAdminNoteRecipients(
  query: string,
  roles: AdminNoteAudienceRole[] = [],
) {
  const { data } = await api.get<ApiSuccessResponse<AdminNoteUser[]>>(
    '/api/admin/note-recipients/search',
    {
      params: {
        q: query.trim() || undefined,
        roles: roles.length > 0 ? roles : undefined,
      },
    },
  );

  return data.data ?? [];
}

export async function createAdminNote(payload: AdminNoteFormPayload) {
  return api.post<ApiSuccessResponse<AdminNote>>('/api/admin/notes', payload);
}

export async function updateAdminNote(noteId: number, payload: Partial<AdminNoteFormPayload>) {
  return api.patch<ApiSuccessResponse<AdminNote>>(`/api/admin/notes/${noteId}`, payload);
}

export async function deleteAdminNote(noteId: number) {
  return api.delete<ApiSuccessResponse<null>>(`/api/admin/notes/${noteId}`);
}
