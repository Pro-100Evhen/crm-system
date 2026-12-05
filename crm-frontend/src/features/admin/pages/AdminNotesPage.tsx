import { Plus, StickyNote } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import AdminNoteCard from '@/features/admin/components/notes/AdminNoteCard';
import AdminNoteDeleteModal from '@/features/admin/components/notes/AdminNoteDeleteModal';
import AdminNoteFormModal from '@/features/admin/components/notes/AdminNoteFormModal';
import AdminNotesFilters from '@/features/admin/components/notes/AdminNotesFilters';
import { useAdminNotesPage } from '@/features/admin/hooks/useAdminNotesPage';
import Pagination from '@/components/ui/Pagination';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { handleApiError } from '@/errors';
import { toast } from '@/utils/notify';
import { motionStaggerItem, staggerStyle } from '@/styles/motion';
import { btnPrimary, card, muted, pageSubtitle, pageTitle } from '@/styles/theme';

export default function AdminNotesPage() {
  const { t } = useTranslation();
  const notesPage = useAdminNotesPage();

  const pagination = notesPage.pagination;
  const rangeLabel =
    pagination?.from != null && pagination?.to != null && pagination.total != null
      ? t('common.paginationRange', {
          from: pagination.from,
          to: pagination.to,
          total: pagination.total,
        })
      : undefined;

  const handleSubmit = async (values: Parameters<typeof notesPage.submitForm>[0]) => {
    try {
      await notesPage.submitForm(values);
      toast.success(
        notesPage.editingNote ? t('AdminNotes.updateSuccess') : t('AdminNotes.createSuccess'),
      );
    } catch (error) {
      handleApiError(error, t('AdminNotes.saveError'));
    }
  };

  const handleDelete = async () => {
    try {
      await notesPage.confirmDelete();
      toast.success(t('AdminNotes.deleteSuccess'));
    } catch (error) {
      handleApiError(error, t('AdminNotes.deleteError'));
    }
  };

  return (
    <div className='space-y-6 pb-10'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
        <div>
          <h2 className={`flex items-center gap-2 ${pageTitle}`}>
            <StickyNote className='text-blue-600 dark:text-blue-400' />
            {t('AdminNotes.title')}
          </h2>
          <p className={pageSubtitle}>{t('AdminNotes.subtitle')}</p>
        </div>
        <button
          type='button'
          onClick={notesPage.openCreate}
          className={`${btnPrimary} w-full sm:w-auto`}
        >
          <Plus size={16} />
          {t('AdminNotes.create')}
        </button>
      </div>

      {notesPage.isInitialLoading ? (
        <SkeletonLayout variant='admin-notes' />
      ) : (
        <>
          <AdminNotesFilters
            search={notesPage.searchInput}
            onSearchChange={notesPage.setSearchInput}
            typeFilter={notesPage.typeFilter}
            onTypeFilterChange={notesPage.setTypeFilter}
            scopeFilter={notesPage.scopeFilter}
            onScopeFilterChange={notesPage.setScopeFilter}
            pinnedOnly={notesPage.pinnedOnly}
            onPinnedOnlyChange={notesPage.setPinnedOnly}
            resultCount={pagination?.total ?? notesPage.notes.length}
            hasActiveFilters={notesPage.hasActiveFilters}
            onClearFilters={notesPage.clearFilters}
          />

          {notesPage.notes.length === 0 ? (
            <div className={`${card} px-6 py-16 text-center`}>
              <p className={`text-sm ${muted}`}>
                {notesPage.hasActiveFilters ? t('AdminNotes.emptyFiltered') : t('AdminNotes.empty')}
              </p>
            </div>
          ) : (
            <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
              {notesPage.notes.map((note, index) => (
                <div key={note.id} className={motionStaggerItem} style={staggerStyle(index)}>
                  <AdminNoteCard
                    note={note}
                    onEdit={notesPage.openEdit}
                    onDelete={notesPage.setDeletingNote}
                  />
                </div>
              ))}
            </div>
          )}

          {pagination && pagination.last_page > 1 ? (
            <Pagination
              page={pagination.current_page}
              lastPage={pagination.last_page}
              total={pagination.total}
              loading={notesPage.isFetching}
              onPageChange={notesPage.setPage}
              rangeLabel={rangeLabel}
              showWhenSinglePage
            />
          ) : null}
        </>
      )}

      <AdminNoteFormModal
        open={notesPage.formOpen}
        note={notesPage.editingNote}
        submitting={notesPage.isSubmitting}
        onClose={notesPage.closeForm}
        onSubmit={handleSubmit}
      />

      <AdminNoteDeleteModal
        note={notesPage.deletingNote}
        deleting={notesPage.isDeleting}
        onClose={() => notesPage.setDeletingNote(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
