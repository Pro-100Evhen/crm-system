import ListPagination from '@/components/ui/ListPagination';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { useTranslation } from 'react-i18next';
import { STUDENT_HISTORY_PAGE_SIZE } from '@/features/admin/config/groupManagementConfig';
import {
  formatGroupHistoryDate,
  groupMembershipBadgeClass,
  groupMembershipCardClass,
  groupMembershipLabel,
} from '@/features/admin/lib/groupMembershipDisplay';
import {
  attendanceStatusClassName,
  attendanceStatusLabel,
  formatMoney,
  paymentStatusClassName,
  paymentStatusLabel,
} from '@/features/admin/lib/groupRosterDisplay';
import { useClientPagination } from '@/hooks/useClientPagination';
import type { GroupStudentProfilePayload } from '@/types/groupManagement';
import { useAuth } from '@/context/AuthContext';
import { studentAdminDisplayName } from '@/features/admin/lib/studentDisplayName';
import { userCanManageSubscriptions } from '@/lib/roleAccess';
import { motionRow, motionStaggerItem, staggerStyle } from '@/styles/motion';
import { card, muted, textSecondary } from '@/styles/theme';

interface StudentProfileViewProps {
  data: GroupStudentProfilePayload | undefined;
  isLoading: boolean;
  isError: boolean;
  compact?: boolean;
  embedded?: boolean;
  hideHeader?: boolean;
}

export default function StudentProfileView({
  data,
  isLoading,
  isError,
  compact = false,
  embedded = false,
  hideHeader = false,
}: StudentProfileViewProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const showFinance = userCanManageSubscriptions(user);

  const attendancePagination = useClientPagination(
    data?.attendance_history ?? [],
    STUDENT_HISTORY_PAGE_SIZE,
    data?.student.id,
  );

  const paymentPagination = useClientPagination(
    data?.payment_history ?? [],
    STUDENT_HISTORY_PAGE_SIZE,
    data?.student.id,
  );

  if (isLoading) {
    return <SkeletonLayout variant='admin-profile' />;
  }

  if (isError || !data) {
    return <p className='text-sm text-red-600'>{t('GroupsTab.management.profileLoadError')}</p>;
  }

  const parentContacts = data.student.parent_contacts ?? [];
  const referralManager = data.student.referral_manager ?? null;
  const displayName = studentAdminDisplayName(data.student, user);

  const historyRowClass = embedded
    ? 'flex-col items-start'
    : 'flex-col items-start sm:flex-row sm:items-center sm:justify-between';

  const historySectionClass =
    embedded || compact
      ? 'rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]'
      : card;

  const metricTileClass =
    embedded || compact
      ? 'min-w-0 rounded-lg border border-[var(--color-border)] bg-white/90 px-3 py-3 shadow-sm dark:bg-[var(--color-surface-elevated)] sm:px-4'
      : 'min-w-0 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] px-3 py-3 sm:px-4';

  return (
    <div className={compact ? 'space-y-4' : 'space-y-6'}>
      {!hideHeader ? (
        <div className={`${card} p-4 sm:p-6`}>
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div className='min-w-0'>
              <h2 className='truncate text-xl font-bold sm:text-2xl'>{displayName}</h2>
              <p className={`mt-1 text-sm ${textSecondary}`}>{data.student.email ?? '—'}</p>
              {data.student.phone ? (
                <p className={`mt-1 text-sm ${textSecondary}`}>{data.student.phone}</p>
              ) : null}
            </div>
            <div className='flex flex-wrap gap-2'>
              {showFinance ? (
                <span
                  className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${paymentStatusClassName(data.metrics.payment_status)}`}
                >
                  {paymentStatusLabel(data.metrics.payment_status, t)}
                </span>
              ) : null}
            </div>
          </div>

          <div className='mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4'>
            {showFinance ? (
              <>
                <div className='rounded-lg border border-[var(--color-border-subtle)] px-4 py-3'>
                  <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
                    {t('GroupsTab.management.colFee')}
                  </p>
                  <p className='mt-1 text-lg font-bold tabular-nums'>
                    {formatMoney(data.metrics.monthly_fee)}
                  </p>
                </div>
                <div className='rounded-lg border border-[var(--color-border-subtle)] px-4 py-3'>
                  <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
                    {t('GroupsTab.management.colBalance')}
                  </p>
                  <p className='mt-1 text-lg font-bold tabular-nums'>
                    {formatMoney(data.metrics.balance)}
                  </p>
                </div>
              </>
            ) : null}
            <div className='rounded-lg border border-[var(--color-border-subtle)] px-4 py-3'>
              <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
                {t('GroupsTab.management.colAttendance')}
              </p>
              <p className='mt-1 text-lg font-bold tabular-nums'>
                {data.metrics.attendance_rate != null ? `${data.metrics.attendance_rate}%` : '—'}
              </p>
            </div>
            <div className='rounded-lg border border-[var(--color-border-subtle)] px-4 py-3'>
              <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
                {t('GroupsTab.management.colAbsences')}
              </p>
              <p className='mt-1 text-lg font-bold tabular-nums'>{data.metrics.absences_count}</p>
            </div>
          </div>
        </div>
      ) : null}

      {(parentContacts.length > 0 || referralManager) && (
        <section className={`${card} space-y-4 p-4 sm:p-6`}>
          {referralManager ? (
            <div>
              <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
                {t('StudentProfile.referralManager')}
              </p>
              <p className='mt-1 text-sm font-semibold'>
                {referralManager.name}
                <span className='ml-2 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700 dark:border-blue-400/30 dark:bg-blue-500/10 dark:text-blue-200'>
                  {referralManager.abbreviation}
                </span>
              </p>
            </div>
          ) : null}

          {parentContacts.length > 0 ? (
            <div className='space-y-3'>
              <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
                {t('StudentProfile.parentContacts')}
              </p>
              <ul className='space-y-2'>
                {parentContacts.map((contact, index) => (
                  <li
                    key={`${contact.full_name}-${index}`}
                    className='rounded-lg border border-[var(--color-border-subtle)] px-3 py-3 text-sm'
                  >
                    <p className='font-semibold'>{contact.full_name}</p>
                    <p className={`mt-1 text-xs ${muted}`}>{contact.relationship}</p>
                    <p className='mt-1 tabular-nums'>{contact.phone}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      )}

      {!hideHeader ? null : (
        <div
          className={`grid gap-3 ${embedded || compact ? 'grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'}`}
        >
          {[
            ...(showFinance
              ? [
                  {
                    label: t('GroupsTab.management.colFee'),
                    value: formatMoney(data.metrics.monthly_fee),
                  },
                  {
                    label: t('GroupsTab.management.colBalance'),
                    value: formatMoney(data.metrics.balance),
                  },
                ]
              : []),
            {
              label: t('GroupsTab.management.colAttendance'),
              value:
                data.metrics.attendance_rate != null ? `${data.metrics.attendance_rate}%` : '—',
            },
            {
              label: t('GroupsTab.management.colAbsences'),
              value: String(data.metrics.absences_count),
            },
          ].map((metric, index) => (
            <div
              key={metric.label}
              className={`${motionStaggerItem} ${metricTileClass}`}
              style={staggerStyle(index)}
            >
              <p
                className={`text-[10px] font-semibold uppercase leading-snug sm:text-[11px] ${muted}`}
              >
                {metric.label}
              </p>
              <p className='mt-1 text-base font-bold tabular-nums sm:text-lg'>{metric.value}</p>
            </div>
          ))}
        </div>
      )}

      <section
        className={`${motionStaggerItem} ${historySectionClass} space-y-3 p-4 sm:p-5`}
        style={staggerStyle(0)}
      >
        <h3 className='text-sm font-semibold'>{t('GroupsTab.management.groupHistory')}</h3>
        {(data.group_history ?? []).length === 0 ? (
          <p className={`text-sm ${muted}`}>{t('GroupsTab.management.groupHistoryEmpty')}</p>
        ) : (
          <ul className='space-y-2'>
            {(data.group_history ?? []).map((row) => (
              <li
                key={row.id}
                className={`rounded-lg border px-3 py-3 sm:px-4 ${groupMembershipCardClass(row.is_current)}`}
              >
                <div className='flex min-w-0 flex-wrap items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-semibold'>{row.name}</p>
                    {row.teacher?.name ? (
                      <p className={`mt-1 text-xs ${muted}`}>
                        {t('GroupsTab.management.groupHistoryTeacher', { name: row.teacher.name })}
                      </p>
                    ) : null}
                  </div>
                  <span
                    className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${groupMembershipBadgeClass(row.is_current)}`}
                  >
                    {groupMembershipLabel(row.is_current, t)}
                  </span>
                </div>
                <div className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs ${muted}`}>
                  <span>
                    {t('GroupsTab.management.groupHistoryEnrolled')}:{' '}
                    {formatGroupHistoryDate(row.enrolled_at)}
                  </span>
                  {!row.is_current ? (
                    <span>
                      {t('GroupsTab.management.groupHistoryLeft')}:{' '}
                      {formatGroupHistoryDate(row.left_at)}
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div
        className={`grid gap-4 ${embedded || compact ? 'grid-cols-1' : showFinance ? 'sm:gap-6 lg:grid-cols-2' : 'sm:gap-6'}`}
      >
        <section
          className={`${motionStaggerItem} ${historySectionClass} space-y-3 p-4 sm:p-5`}
          style={staggerStyle(1)}
        >
          <h3 className='text-sm font-semibold'>{t('GroupsTab.management.attendanceHistory')}</h3>
          {data.attendance_history.length === 0 ? (
            <p className={`text-sm ${muted}`}>{t('GroupsTab.management.emptyHistory')}</p>
          ) : (
            <>
              <ul className='space-y-2'>
                {attendancePagination.items.map((row) => (
                  <li
                    key={`${row.lesson_id}-${row.start_time}`}
                    className={`${motionRow} flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/70 px-3 py-2 text-sm hover:border-[var(--color-border)] ${historyRowClass}`}
                  >
                    <div className='min-w-0'>
                      <p className='break-words'>{row.lesson_title ?? `#${row.lesson_id}`}</p>
                      <p className={`text-xs ${muted}`}>{row.start_time?.slice(0, 10) ?? '—'}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${attendanceStatusClassName(row.status)}`}
                    >
                      {attendanceStatusLabel(row.status, t)}
                    </span>
                  </li>
                ))}
              </ul>
              <ListPagination
                page={attendancePagination.page}
                lastPage={attendancePagination.lastPage}
                total={attendancePagination.total}
                from={attendancePagination.from}
                to={attendancePagination.to}
                onPageChange={attendancePagination.setPage}
              />
            </>
          )}
        </section>

        {showFinance ? (
          <section
            className={`${motionStaggerItem} ${historySectionClass} space-y-3 p-4 sm:p-5`}
            style={staggerStyle(2)}
          >
            <h3 className='text-sm font-semibold'>{t('GroupsTab.management.paymentHistory')}</h3>
            {data.payment_history.length === 0 ? (
              <p className={`text-sm ${muted}`}>{t('GroupsTab.management.emptyHistory')}</p>
            ) : (
              <>
                <ul className='space-y-2'>
                  {paymentPagination.items.map((row) => (
                    <li
                      key={row.id}
                      className='flex min-w-0 items-center justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/70 px-3 py-2 text-sm'
                    >
                      <span className='shrink-0 tabular-nums'>{formatMoney(row.amount)}</span>
                      <span className={muted}>{row.paid_at?.slice(0, 10) ?? '—'}</span>
                    </li>
                  ))}
                </ul>
                <ListPagination
                  page={paymentPagination.page}
                  lastPage={paymentPagination.lastPage}
                  total={paymentPagination.total}
                  from={paymentPagination.from}
                  to={paymentPagination.to}
                  onPageChange={paymentPagination.setPage}
                />
              </>
            )}
          </section>
        ) : null}
      </div>

      <section
        className={`${motionStaggerItem} ${historySectionClass} space-y-3 p-4 sm:p-5`}
        style={staggerStyle(3)}
      >
        <h3 className='text-sm font-semibold'>{t('GroupsTab.management.enrollmentHistory')}</h3>
        {data.enrollment_history.length === 0 ? (
          <p className={`text-sm ${muted}`}>{t('GroupsTab.management.emptyHistory')}</p>
        ) : (
          <ul className='space-y-2'>
            {data.enrollment_history.map((row) => (
              <li
                key={row.id}
                className='min-w-0 rounded-lg border border-[var(--color-border-subtle)] px-3 py-2 text-sm'
              >
                <div className='flex min-w-0 items-center justify-between gap-2'>
                  <span className='text-[10px] font-bold uppercase tracking-wide'>
                    {row.action}
                  </span>
                  <span className={`text-xs ${muted}`}>{row.occurred_at?.slice(0, 10) ?? '—'}</span>
                </div>
                <p className={`mt-1 break-words text-xs ${textSecondary}`}>
                  {row.from_group?.name ?? '—'} → {row.to_group?.name ?? '—'}
                </p>
                {row.performed_by ? (
                  <p className={`mt-1 text-xs ${muted}`}>
                    {t('GroupsTab.management.changedBy', { name: row.performed_by.name })}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
