import { Loader2, Pencil, Search, ShieldUser, Trash2, UserPlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import EditStaffUserModal from '@/features/admin/components/administartion/EditStaffUserModal';
import SettingsConfirmationModal from '@/features/admin/components/SettingsConfirmationModal';
import { UserPresenceWithNote } from '@/components/users/UserPresenceBadge';
import UserAvatar from '@/components/users/UserAvatar';
import Pagination from '@/components/ui/Pagination';
import type { useUserManagement } from '@/features/admin/hooks/useUserManagement';
import PasswordInput from '@/components/ui/PasswordInput';
import {
  badge,
  btnPrimary,
  card,
  input,
  muted,
  pageSubtitle,
  panelInset,
  textPrimary,
  textSecondary,
} from '@/styles/theme';
import DropdownSelect from '@/components/ui/DropdownSelect';

type SettingsStaffSectionProps = Pick<
  ReturnType<typeof useUserManagement>,
  | 'searchQuery'
  | 'searchInputRef'
  | 'searchFocused'
  | 'paginatedUsers'
  | 'userPagination'
  | 'filteredTotal'
  | 'totalUsers'
  | 'isAdminSelected'
  | 'isTeacherSelected'
  | 'isManagerSelected'
  | 'isStudentSelected'
  | 'setIsStudentSelected'
  | 'setIsAdminSelected'
  | 'setIsTeacherSelected'
  | 'setIsManagerSelected'
  | 'onSearchChange'
  | 'onSearchFocus'
  | 'onSearchBlur'
  | 'canEditProfile'
  | 'modal'
  | 'createUser'
  | 'editUser'
>;

export default function AdministrationComponent({
  searchQuery,
  searchInputRef,
  searchFocused,
  paginatedUsers,
  userPagination,
  filteredTotal,
  totalUsers,
  isAdminSelected,
  isTeacherSelected,
  isManagerSelected,
  isStudentSelected,
  setIsAdminSelected,
  setIsTeacherSelected,
  setIsManagerSelected,
  setIsStudentSelected,
  onSearchChange,
  onSearchBlur,
  onSearchFocus,
  canEditProfile,
  modal,
  createUser,
  editUser,
}: SettingsStaffSectionProps) {
  const { t } = useTranslation();

  const STAFF_ROLES = ['admin', 'teacher', 'manager', 'student'] as const;

  const roleSelectOptions = STAFF_ROLES.map((value) => ({
    value,
    label: t(`Settings.roles.${value}`),
  }));

  const getRoleLabel = (role: string) =>
    roleSelectOptions.find((option) => option.value === role)?.label ?? role;

  const hasRoleFilter =
    isAdminSelected || isTeacherSelected || isManagerSelected || isStudentSelected;

  const emptyMessage = (() => {
    if (totalUsers === 0) {
      return {
        title: t('Settings.noUsersInSystem'),
        hint: t('Settings.noUsersInSystemHint'),
      };
    }

    if (searchQuery || hasRoleFilter) {
      return {
        title: t('Settings.noUsersFound'),
        hint: t('Settings.tryAnotherQuery'),
      };
    }

    return {
      title: t('Settings.noUsersFound'),
      hint: t('Settings.tryAnotherQuery'),
    };
  })();

  return (
    <>
      <section className={`${card} overflow-hidden`}>
        <div className='flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border-subtle)] p-6'>
          <div className='flex items-center gap-4'>
            <div className='rounded-xl border border-blue-200 bg-blue-50 p-3 text-blue-600 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300'>
              <ShieldUser size={24} />
            </div>
            <div>
              <h2 className={`text-xl font-semibold ${textPrimary}`}>
                {t('AdminMenu.administration')}
              </h2>
              <p className={pageSubtitle}>{t('AdminMenu.administrationDesc')}</p>
            </div>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <span className={`${badge} px-3 py-1 text-xs tabular-nums`}>
              {t('Settings.usersShown', {
                shown: filteredTotal,
                total: totalUsers,
                defaultValue: `${filteredTotal} / ${totalUsers}`,
              })}
            </span>
          </div>
        </div>

        <div className='grid grid-cols-1 xl:grid-cols-12'>
          <div className='flex flex-col border-[var(--color-border-subtle)] xl:col-span-8 xl:border-r'>
            <div className='relative shrink-0 space-y-3 border-b border-[var(--color-border-subtle)] p-5'>
              {searchFocused ? (
                <X
                  size={16}
                  onClick={onSearchBlur}
                  className={`absolute right-8 top-8 cursor-pointer ${muted} hover:text-[var(--color-text-primary)]`}
                />
              ) : (
                <Search
                  size={16}
                  onClick={onSearchFocus}
                  className={`absolute right-8 top-8 cursor-pointer ${muted} hover:text-[var(--color-text-primary)]`}
                />
              )}
              <input
                value={searchQuery}
                onChange={onSearchChange}
                onFocus={onSearchFocus}
                type='text'
                ref={searchInputRef}
                placeholder={t('Settings.searchUsers')}
                className={input}
              />
              <div className='flex flex-wrap gap-2'>
                <button
                  type='button'
                  onClick={() => setIsAdminSelected(!isAdminSelected)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    isAdminSelected
                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300'
                      : `border-transparent ${textSecondary} hover:bg-[var(--color-hover-surface)]`
                  }`}
                >
                  {t('Settings.filterAdmins')}
                </button>
                <button
                  type='button'
                  onClick={() => setIsTeacherSelected(!isTeacherSelected)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    isTeacherSelected
                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300'
                      : `border-transparent ${textSecondary} hover:bg-[var(--color-hover-surface)]`
                  }`}
                >
                  {t('Settings.filterTeachers')}
                </button>
                <button
                  type='button'
                  onClick={() => setIsManagerSelected(!isManagerSelected)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    isManagerSelected
                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300'
                      : `border-transparent ${textSecondary} hover:bg-[var(--color-hover-surface)]`
                  }`}
                >
                  {t('Settings.filterManagers')}
                </button>
                <button
                  type='button'
                  onClick={() => setIsStudentSelected(!isStudentSelected)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    isStudentSelected
                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300'
                      : `border-transparent ${textSecondary} hover:bg-[var(--color-hover-surface)]`
                  }`}
                >
                  {t('Settings.filterStudents')}
                </button>
              </div>
            </div>

            <div className='space-y-3 p-5'>
              {paginatedUsers.length > 0 ? (
                paginatedUsers.map((staffUser) => (
                  <div
                    key={staffUser.id}
                    className='group flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-4 transition-colors hover:border-blue-200 dark:hover:border-blue-400/30'
                  >
                    <div className='flex min-w-0 items-center gap-4'>
                      <UserAvatar
                        name={staffUser.name}
                        avatarUrl={staffUser.avatar_url}
                        size='lg'
                        presenceStatus={staffUser.presence_status}
                        showPresence
                      />
                      <div className='min-w-0'>
                        <p className={`truncate text-sm font-semibold ${textPrimary}`}>
                          {staffUser.name}
                        </p>
                        <p className={`truncate text-sm ${muted}`}>{staffUser.email}</p>
                        <div className='mt-2'>
                          <UserPresenceWithNote
                            status={staffUser.presence_status}
                            note={staffUser.presence_note}
                            compact
                          />
                        </div>
                        <p className={`mt-1 text-xs ${muted}`}>
                          {getRoleLabel(staffUser.role)}
                          {staffUser.status === 'inactive'
                            ? ` · ${t('Settings.statusInactive')}`
                            : ''}
                          {staffUser.role === 'teacher' && staffUser.specialization
                            ? ` · ${staffUser.specialization}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <div className='flex shrink-0 items-center gap-2'>
                      {canEditProfile(staffUser) ? (
                        <button
                          type='button'
                          onClick={() => modal.openProfileEdit(staffUser)}
                          className='p-1.5 text-slate-400 transition-colors hover:text-blue-600'
                          aria-label={t('Settings.editUserTitle')}
                        >
                          <Pencil size={16} />
                        </button>
                      ) : null}
                      {staffUser.role !== 'admin' ? (
                        <>
                          <DropdownSelect
                            id={staffUser.id.toString()}
                            value={staffUser.role}
                            onChange={(value) =>
                              modal.onRoleSelectChange(staffUser.id, staffUser.role, value)
                            }
                            options={roleSelectOptions}
                            clearable={false}
                            fullWidth={false}
                            triggerClassName='min-w-[7.5rem] py-1.5 text-xs'
                          />
                          <button
                            type='button'
                            onClick={() => modal.openDelete(staffUser.id)}
                            className='p-1.5 text-slate-400 transition-colors hover:text-red-600'
                            aria-label={t('Settings.deleteUserTitle')}
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))
              ) : (
                <div className='flex flex-col items-center justify-center py-16 text-center'>
                  <Search size={28} className={`mb-3 ${muted}`} />
                  <p className={`text-base font-medium ${textSecondary}`}>{emptyMessage.title}</p>
                  <p className={`mt-2 text-sm ${muted}`}>{emptyMessage.hint}</p>
                </div>
              )}
            </div>

            <Pagination
              page={userPagination.page}
              lastPage={userPagination.lastPage}
              total={userPagination.total}
              onPageChange={userPagination.setPage}
              totalLabel={t('Settings.usersPaginationTotal')}
              rangeLabel={
                userPagination.total > 0
                  ? t('common.paginationRange', {
                      from: userPagination.from,
                      to: userPagination.to,
                      total: userPagination.total,
                    })
                  : undefined
              }
              showWhenSinglePage={userPagination.total > 0}
            />
          </div>

          <div className={`flex flex-col ${panelInset} p-6 xl:col-span-4 xl:p-8`}>
            <div className='mb-6 flex items-center gap-3'>
              <div className='rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-600 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300'>
                <UserPlus size={20} />
              </div>
              <div>
                <h3 className={`text-base font-semibold ${textPrimary}`}>
                  {t('Settings.newUser')}
                </h3>
                <p className={`text-xs ${muted}`}>{t('Settings.newUserHint')}</p>
              </div>
            </div>
            <form onSubmit={createUser.handleSubmit(createUser.onSubmit)} className='space-y-4'>
              {createUser.success ? (
                <p className='text-xs font-medium text-emerald-600'>{createUser.success}</p>
              ) : null}
              <input
                {...createUser.register('name')}
                placeholder={t('Settings.namePlaceholderShort')}
                className={input}
              />
              {createUser.errors.name ? (
                <p className='text-xs text-red-600'>{createUser.errors.name.message}</p>
              ) : null}
              <input
                {...createUser.register('email')}
                placeholder={t('Settings.emailPlaceholderShort')}
                className={input}
              />
              {createUser.errors.email ? (
                <p className='text-xs text-red-600'>{createUser.errors.email.message}</p>
              ) : null}
              <div>
                <PasswordInput
                  id='settings-create-user-password'
                  label={t('Settings.passwordPlaceholder')}
                  autoComplete='new-password'
                  placeholder={t('Settings.passwordPlaceholder')}
                  {...createUser.register('password')}
                />
                {createUser.errors.password ? (
                  <p className='mt-1 text-xs text-red-600'>{createUser.errors.password.message}</p>
                ) : null}
              </div>
              <DropdownSelect
                id='settings-create-user-role'
                label={t('Settings.selectRole')}
                value={createUser.role ?? ''}
                onChange={(value) =>
                  createUser.setValue(
                    'role',
                    value as 'admin' | 'teacher' | 'manager' | 'student',
                    {
                      shouldValidate: true,
                    },
                  )
                }
                options={roleSelectOptions}
                placeholder={t('Settings.selectRole')}
                clearable={false}
              />
              {createUser.errors.role ? (
                <p className='text-xs text-red-600'>{createUser.errors.role.message}</p>
              ) : null}
              {createUser.role === 'teacher' ? (
                <>
                  <input
                    {...createUser.register('specialization')}
                    placeholder={t('Settings.specializationPlaceholder')}
                    className={input}
                  />
                  {createUser.errors.specialization ? (
                    <p className='text-xs text-red-600'>
                      {createUser.errors.specialization.message}
                    </p>
                  ) : null}
                  <input
                    {...createUser.register('weekly_load', { valueAsNumber: true })}
                    type='number'
                    min={0}
                    max={168}
                    placeholder={t('Settings.weeklyLoadPlaceholder')}
                    className={input}
                  />
                  {createUser.errors.weekly_load ? (
                    <p className='text-xs text-red-600'>{createUser.errors.weekly_load.message}</p>
                  ) : null}
                </>
              ) : null}
              <button
                disabled={createUser.loading}
                type='submit'
                className={`${btnPrimary} w-full`}
              >
                {createUser.loading ? <Loader2 size={16} className='animate-spin' /> : null}
                {createUser.loading ? t('Settings.creating') : t('Settings.createUser')}
              </button>
            </form>
          </div>
        </div>
      </section>

      <EditStaffUserModal
        open={modal.state === 'profile' && modal.isOpen}
        user={modal.userToEdit}
        onClose={modal.close}
        register={editUser.register}
        watch={editUser.watch}
        setValue={editUser.setValue}
        handleSubmit={editUser.handleSubmit}
        errors={editUser.errors}
        loading={editUser.loading}
        apiError={editUser.apiError}
        onSubmit={editUser.onSubmit}
      />

      {modal.state === 'delete' ? (
        <SettingsConfirmationModal
          isOpen={modal.isOpen && modal.userToEdit != null}
          onClose={modal.close}
          onConfirm={() => {
            if (modal.userToEdit != null) {
              void modal.confirmDelete(modal.userToEdit.id);
            }
            modal.close();
          }}
          title={
            <p>
              {t('Settings.deleteUserTitle')}{' '}
              <span className='font-bold'>{modal.userToEdit?.name}</span>
            </p>
          }
          message={
            <p className='text-slate-500'>
              {t('Settings.deleteUserMessage')}{' '}
              <span className='font-semibold text-slate-700'>{modal.userToEdit?.name}</span>?
            </p>
          }
        />
      ) : null}

      {modal.state === 'edit' ? (
        <SettingsConfirmationModal
          isOpen={modal.isOpen && modal.userToEdit != null && modal.pendingRoleChange != null}
          onClose={modal.close}
          onConfirm={async () => {
            if (modal.userToEdit != null && modal.pendingRoleChange != null) {
              await modal.confirmRoleChange(modal.userToEdit.id, modal.pendingRoleChange.newRole);
            }
            modal.close();
          }}
          title={
            <p>
              {t('Settings.changeRoleTitle')}{' '}
              <span className='font-bold'>{modal.userToEdit?.name}</span>
            </p>
          }
          message={
            <p className='text-slate-500'>
              {t('Settings.changeRoleMessage')}{' '}
              <span className='font-semibold text-slate-700'>{modal.userToEdit?.name}</span>{' '}
              {t('Settings.changeRoleFrom')}{' '}
              <span className='font-semibold'>{getRoleLabel(modal.userToEdit?.role ?? '')}</span>{' '}
              {t('Settings.changeRoleTo')}{' '}
              <span className='font-semibold'>
                {getRoleLabel(modal.pendingRoleChange?.newRole ?? '')}
              </span>
              ?
            </p>
          }
        />
      ) : null}
    </>
  );
}
