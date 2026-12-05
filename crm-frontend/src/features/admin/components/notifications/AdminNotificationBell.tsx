import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { NotificationsDropdownBody } from '@/features/admin/components/notifications/NotificationsPanelBody';
import { useNotificationsPanel } from '@/features/admin/hooks/useNotificationsPanel';
import { motionDropdownPop, motionToggle } from '@/styles/motion';

export default function AdminNotificationBell() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const state = useNotificationsPanel('dashboard', 5, 15, () => setOpen(false));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className='relative' ref={dropdownRef}>
      <button
        type='button'
        onClick={() => setOpen((value) => !value)}
        className={`${motionToggle} relative flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-hover-surface)] ${
          open ? 'border-blue-300 bg-[var(--color-accent-soft)] dark:border-blue-500/40' : ''
        }`}
        aria-label={t('Notifications.title')}
        aria-expanded={open}
      >
        <Bell size={18} className='text-blue-600 dark:text-blue-400' />
        {state.unreadCount > 0 ? (
          <span className='absolute -right-1 -top-1 flex h-5 min-w-5 animate-pulse items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white'>
            {state.unreadCount > 9 ? '9+' : state.unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className={`${motionDropdownPop} absolute right-0 z-[100] mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-lg dark:shadow-slate-950/50`}
        >
          <NotificationsDropdownBody state={state} onClose={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}
