import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createAdminNote,
  deleteAdminNote,
  fetchAdminNotes,
  updateAdminNote,
} from '@/api/adminNotes';
import type { AdminNoteFormPayload, AdminNotesQueryParams } from '@/types/adminNotes';
import { adminKeys } from './adminQueryKeys';
import { userNotificationKeys } from './useUserNotifications';

export function useAdminNotes(params: AdminNotesQueryParams) {
  return useQuery({
    queryKey: adminKeys.notes(params),
    queryFn: async () => {
      const response = await fetchAdminNotes(params);
      if (response.data?.status !== 'success' || !response.data.data) {
        return { notes: [], pagination: null };
      }

      const payload = response.data.data;

      return {
        notes: payload.data ?? [],
        pagination: payload,
      };
    },
  });
}

export function useAdminNoteMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [...adminKeys.all, 'notes'] }),
      queryClient.invalidateQueries({ queryKey: adminKeys.notesCount() }),
      queryClient.invalidateQueries({ queryKey: [...adminKeys.all, 'notes', 'pinned'] }),
      queryClient.invalidateQueries({ queryKey: userNotificationKeys.all }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: AdminNoteFormPayload) => createAdminNote(payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ noteId, payload }: { noteId: number; payload: Partial<AdminNoteFormPayload> }) =>
      updateAdminNote(noteId, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (noteId: number) => deleteAdminNote(noteId),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}
