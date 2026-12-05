import { useEffect, useMemo, useState } from 'react';

import { ADMIN_NOTE_TYPES } from '@/features/admin/config/adminNotesConfig';
import { useAdminNoteMutations, useAdminNotes } from '@/hooks/queries/useAdminNotes';
import { createLogger } from '@/lib/logger';
import type {
  AdminNote,
  AdminNoteFormValues,
  AdminNotesScope,
  AdminNoteType,
} from '@/types/adminNotes';

const SEARCH_DEBOUNCE_MS = 350;
const notesLog = createLogger('AdminNotes');

export function useAdminNotesPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<AdminNoteType | 'all'>('all');
  const [scopeFilter, setScopeFilter] = useState<AdminNotesScope>('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<AdminNote | null>(null);
  const [deletingNote, setDeletingNote] = useState<AdminNote | null>(null);

  const mutations = useAdminNoteMutations();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      page,
      search: searchQuery || undefined,
      type: typeFilter,
      scope: scopeFilter,
      pinned_only: pinnedOnly || undefined,
    }),
    [page, searchQuery, typeFilter, scopeFilter, pinnedOnly],
  );

  const { data, isLoading, isFetching, isPending } = useAdminNotes(queryParams);

  const notes = data?.notes ?? [];
  const pagination = data?.pagination ?? null;

  const hasActiveFilters =
    searchQuery !== '' || typeFilter !== 'all' || scopeFilter !== 'all' || pinnedOnly;

  const clearFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setTypeFilter('all');
    setScopeFilter('all');
    setPinnedOnly(false);
    setPage(1);
  };

  const openCreate = () => {
    notesLog.info('open create form');
    setEditingNote(null);
    setFormOpen(true);
  };

  const openEdit = (note: AdminNote) => {
    notesLog.info('open edit form', { noteId: note.id });
    setEditingNote(note);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingNote(null);
  };

  const submitForm = async (values: AdminNoteFormValues) => {
    const payload = {
      title: values.title.trim() || null,
      body: values.body.trim(),
      type: values.type,
      color: values.color,
      is_pinned: values.is_pinned,
      audience_roles: values.audience_roles,
      audience_user_ids: values.audience_user_ids,
    };

    if (editingNote) {
      await mutations.update.mutateAsync({ noteId: editingNote.id, payload });
      notesLog.info('note updated', { noteId: editingNote.id, type: payload.type });
    } else {
      await mutations.create.mutateAsync(payload);
      notesLog.info('note created', { type: payload.type });
    }

    closeForm();
  };

  const confirmDelete = async () => {
    if (!deletingNote) {
      return;
    }

    await mutations.remove.mutateAsync(deletingNote.id);
    notesLog.info('note deleted', { noteId: deletingNote.id });
    setDeletingNote(null);
  };

  return {
    page,
    setPage,
    searchInput,
    setSearchInput,
    typeFilter,
    setTypeFilter: (value: AdminNoteType | 'all') => {
      setTypeFilter(value);
      setPage(1);
    },
    scopeFilter,
    setScopeFilter: (value: AdminNotesScope) => {
      setScopeFilter(value);
      setPage(1);
    },
    pinnedOnly,
    setPinnedOnly: (value: boolean) => {
      setPinnedOnly(value);
      setPage(1);
    },
    typeOptions: ADMIN_NOTE_TYPES,
    notes,
    pagination,
    isLoading,
    isFetching,
    isInitialLoading: isPending && notes.length === 0,
    hasActiveFilters,
    clearFilters,
    formOpen,
    editingNote,
    openCreate,
    openEdit,
    closeForm,
    submitForm,
    isSubmitting: mutations.create.isPending || mutations.update.isPending,
    deletingNote,
    setDeletingNote,
    confirmDelete,
    isDeleting: mutations.remove.isPending,
  };
}

export type UseAdminNotesPageReturn = ReturnType<typeof useAdminNotesPage>;
