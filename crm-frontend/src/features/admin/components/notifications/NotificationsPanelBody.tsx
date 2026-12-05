import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import UserNotificationPreviewRow from '@/features/admin/components/notifications/UserNotificationPreviewRow';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import type { useNotificationsPanel } from '@/features/admin/hooks/useNotificationsPanel';
import { SkeletonLayout, SkeletonWidgetList } from '@/components/ui/Skeleton';
import { motionStaggerItem, staggerStyle } from '@/styles/motion';
import { btnSecondary } from '@/styles/theme';

type PanelState = ReturnType<typeof useNotificationsPanel>;

function MarkAllReadButton({ state }: { state: PanelState }) {
  const { t } = useTranslation();

  if (state.unreadCount <= 0) {
    return null;
  }

  return (
    <button
      type='button'
      onClick={() => {
        state.logMarkAllRead?.();
        void state.markAllRead.mutateAsync();
      }}
      disabled={state.markAllRead.isPending}
      className={`${btnSecondary} h-8 px-2 text-xs`}
    >
      {state.markAllRead.isPending ? (
        <Loader2 size={14} className='animate-spin' />
      ) : (
        <CheckCheck size={14} />
      )}
      {t('Notifications.markAllRead')}
    </button>
  );
}

function FooterLinks({
  state,
  onFooterNavigate,
}: {
  state: PanelState;
  onFooterNavigate?: () => void;
}) {
  const { t } = useTranslation();

  if (!state.hasChats && !state.hasNotes) {
    return null;
  }

  return (
    <>
      {state.hasChats ? (
        <Link
          to='/communication'
          onClick={onFooterNavigate}
          className='text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
        >
          {t('Notifications.viewMessages')}
        </Link>
      ) : null}
      {state.hasNotes ? (
        <Link
          to={ADMIN_ROUTES.notes}
          onClick={onFooterNavigate}
          className='text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
        >
          {t('Notifications.viewNotes')}
        </Link>
      ) : null}
    </>
  );
}

function NotificationRows({
  state,
  compact,
  inline,
}: {
  state: PanelState;
  compact: boolean;
  inline?: boolean;
}) {
  const { t } = useTranslation();

  if (state.isLoading) {
    return compact ? (
      <SkeletonLayout variant='dashboard-widget-list' />
    ) : (
      <SkeletonWidgetList rows={4} />
    );
  }

  if (state.isError || state.preview.length === 0) {
    return (
      <p
        className={
          inline
            ? 'px-2 py-8 text-center text-sm text-[var(--color-text-muted)]'
            : 'rounded-lg border border-dashed border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] px-4 py-8 text-center text-sm text-[var(--color-text-muted)]'
        }
      >
        {t('Notifications.empty')}
      </p>
    );
  }

  return (
    <div className='space-y-2'>
      {state.preview.map((item, index) => (
        <div key={item.key} className={motionStaggerItem} style={staggerStyle(index)}>
          <UserNotificationPreviewRow
            item={item}
            onClick={(entry) => void state.openNotification(entry)}
            compact={compact}
          />
        </div>
      ))}
    </div>
  );
}

export function NotificationsCardBody({ state }: { state: PanelState }) {
  const { t } = useTranslation();

  return (
    <>
      <div className='mb-4 flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h3 className='flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]'>
            <Bell size={16} className='text-blue-600 dark:text-blue-400' />
            {t(state.titleKey)}
            {state.unreadCount > 0 ? (
              <span className='rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white'>
                {state.unreadCount > 9 ? '9+' : state.unreadCount}
              </span>
            ) : null}
          </h3>
          <p className='text-xs text-[var(--color-text-muted)]'>{t(state.hintKey)}</p>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <MarkAllReadButton state={state} />
          <FooterLinks state={state} />
        </div>
      </div>
      <NotificationRows state={state} compact />
    </>
  );
}

export function NotificationsDropdownBody({
  state,
  onClose,
}: {
  state: PanelState;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <div className='flex items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3'>
        <div>
          <p className='text-sm font-semibold text-[var(--color-text-primary)]'>
            {t('Notifications.title')}
          </p>
          {state.unreadCount > 0 ? (
            <p className='text-xs text-[var(--color-text-muted)]'>
              {t('Notifications.unreadCount', { count: state.unreadCount })}
            </p>
          ) : null}
        </div>
        <MarkAllReadButton state={state} />
      </div>

      <div className='max-h-80 overflow-y-auto px-2 py-2'>
        <NotificationRows state={state} compact={false} inline />
      </div>

      <div className='flex flex-wrap items-center gap-3 border-t border-[var(--color-border-subtle)] px-4 py-3'>
        <FooterLinks state={state} onFooterNavigate={onClose} />
      </div>
    </>
  );
}
