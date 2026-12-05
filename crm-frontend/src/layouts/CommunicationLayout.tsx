import { useCallback, useState } from 'react';
import { LogOut, Menu, X, ArrowLeft, Home } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { TranslateBtn } from '@/components/TranslateBtn';
import { ThemeToggle } from '@/components/ThemeToggle';
import UserPresenceMenu from '@/components/users/UserPresenceMenu';
import {
  COMMUNICATION_NAV_GROUPS,
  findCommunicationNavItem,
} from '@/features/communication/config/communicationHubConfig';
import {
  clearCommunicationEntryReferrer,
  getCommunicationEntryReferrer,
} from '@/features/communication/communicationNavigation';
import { motionSidebar } from '@/styles/motion';
import {
  badge,
  header,
  navItem,
  navItemActive,
  overlay,
  page,
  sectionTitle,
  sidebar,
  muted,
  textPrimary,
} from '@/styles/theme';

interface CommunicationLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  activeDescription?: string;
  logout: () => void;
}

export default function CommunicationLayout({
  children,
  activeTab,
  activeDescription,
  logout,
}: CommunicationLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const handleBack = useCallback(() => {
    const referrer = getCommunicationEntryReferrer();
    clearCommunicationEntryReferrer();
    navigate(referrer);
  }, [navigate]);

  const navigateTo = (path: string) => {
    navigate(path);
    setIsMobileMenuOpen(false);
  };

  const currentItem = findCommunicationNavItem(location.pathname);

  return (
    <div className={`${page} flex w-full`}>
      <aside
        className={`${motionSidebar} fixed z-50 h-screen md:relative ${
          isMobileMenuOpen ? 'left-0' : '-left-full md:left-0'
        } w-64 ${sidebar} flex shrink-0 flex-col overflow-y-auto`}
      >
        <div className='border-b border-[var(--color-border-subtle)] p-4'>
          <div className='mb-1 flex items-center gap-2'>
            <button
              type='button'
              onClick={handleBack}
              className='flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-blue-600 dark:hover:text-blue-400'
              aria-label={t('Communication.layout.back')}
            >
              <ArrowLeft size={18} />
            </button>
            <div className='min-w-0'>
              <span className={`block text-base font-bold leading-tight ${textPrimary}`}>
                {t('Communication.layout.title')}
              </span>
              <span className={`text-xs ${muted}`}>{t('Communication.layout.subtitle')}</span>
            </div>
          </div>
        </div>

        <nav className='flex-1 space-y-5 p-3'>
          {COMMUNICATION_NAV_GROUPS.map((group) => (
            <div key={group.id}>
              <h3 className={`${sectionTitle} mb-2 px-1`}>{t(group.labelKey)}</h3>
              <div className='space-y-0.5'>
                {group.items.map((item) => {
                  const isActive =
                    location.pathname === item.path ||
                    (item.id === 'direct' && location.pathname.startsWith('/communication/chats'));
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.path}
                      type='button'
                      onClick={() => navigateTo(item.path)}
                      className={isActive ? navItemActive : navItem}
                      title={t(item.descKey)}
                    >
                      <span
                        className={
                          isActive
                            ? 'shrink-0 text-blue-600 dark:text-blue-400'
                            : `shrink-0 ${muted}`
                        }
                      >
                        <Icon size={18} />
                      </span>
                      <span className='min-w-0 flex-1 truncate text-left'>{t(item.labelKey)}</span>
                      {!item.available ? (
                        <span className={`shrink-0 ${badge} px-1.5 py-0.5 text-[9px] uppercase`}>
                          {t('Communication.hub.soonBadge')}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className='space-y-0.5 border-t border-[var(--color-border-subtle)] p-3'>
          <Link
            to='/'
            className={`${navItem} no-underline`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Home size={18} className={`shrink-0 ${muted}`} />
            <span>{t('Communication.layout.home')}</span>
          </Link>
          <button
            type='button'
            onClick={logout}
            className={`${navItem} w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300`}
          >
            <LogOut size={18} />
            <span>{t('AdminLayout.span')}</span>
          </button>
        </div>
      </aside>

      <div className='flex h-screen min-w-0 flex-1 flex-col overflow-hidden'>
        <header className={`${header} flex items-center justify-between gap-4 px-4 py-3 sm:px-6`}>
          <div className='flex min-w-0 items-center gap-3'>
            <button
              type='button'
              className='rounded-lg border border-[var(--color-border)] p-2 text-[var(--color-text-secondary)] md:hidden'
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className='min-w-0'>
              <h1 className={`truncate text-lg font-bold ${textPrimary}`}>{activeTab}</h1>
              <p className={`truncate text-xs ${muted}`}>
                {activeDescription ?? (currentItem ? t(currentItem.descKey) : '')}
              </p>
            </div>
          </div>
          <div className='flex shrink-0 items-center gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/40 p-1'>
            {user ? (
              <>
                <UserPresenceMenu variant='profile' profileLayout='compact' showRole />
                <span
                  className='hidden h-6 w-px bg-[var(--color-border-subtle)] sm:block'
                  aria-hidden
                />
              </>
            ) : null}
            <ThemeToggle />
            <TranslateBtn />
          </div>
        </header>

        <main className='flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--color-surface-muted)]/35 p-2 sm:p-4 md:p-6'>
          {children}
        </main>
      </div>

      {isMobileMenuOpen ? (
        <button
          type='button'
          className={`${overlay} md:hidden`}
          onClick={() => setIsMobileMenuOpen(false)}
          aria-label={t('Communication.layout.closeMenu')}
        />
      ) : null}
    </div>
  );
}
