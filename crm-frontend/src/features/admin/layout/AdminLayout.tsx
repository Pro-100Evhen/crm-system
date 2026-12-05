import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, LogOut, Menu, X, ChevronRight, Home, Search } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { TranslateBtn } from '@/components/TranslateBtn';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/context/AuthContext';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import TopProgressBar from '@/components/ui/TopProgressBar';
import { motionSidebar } from '@/styles/motion';
import ShellCrossfade from '@/components/ui/ShellCrossfade';
import AdminNotificationBell from '@/features/admin/components/notifications/AdminNotificationBell';
import AdminStudentSearchModal from '@/features/admin/components/students/AdminStudentSearchModal';
import UserPresenceMenu from '@/components/users/UserPresenceMenu';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import type { LoadingShellState } from '@/hooks/useFirstVisitSkeleton';
import { useKeyboardShortcut } from '@/hooks/ui/useKeyboardShortcut';
import { useRegistrationRequests } from '@/hooks/queries/useRegistrationRequests';
import {
  header,
  navItem,
  navItemActive,
  overlay,
  page,
  sectionTitle,
  sidebar,
  badge,
  btnSecondary,
  muted,
  textPrimary,
  textSecondary,
} from '@/styles/theme';

export interface AdminMenuItem {
  name: string;
  path: string;
  desc?: string;
  icon?: React.ReactNode;
  badge?: string;
  underDevelopment?: boolean;
  counter?: boolean | null;
}

export interface AdminMenuSection {
  title: string;
  items: AdminMenuItem[];
}

interface AdminLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  sectionTitle?: string;
  logout: () => void;
  menuConfig: AdminMenuSection[];
  shellSkeleton?: LoadingShellState | null;
}

export default function AdminLayout({
  children,
  activeTab,
  sectionTitle: activeSection,
  logout,
  menuConfig,
  shellSkeleton,
}: AdminLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [studentSearchOpen, setStudentSearchOpen] = useState(false);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const shell = shellSkeleton ?? null;
  const useShell = shell !== null;

  useKeyboardShortcut('k', () => setStudentSearchOpen(true));

  const navigateTo = (path: string) => {
    navigate(
      path,
      path.startsWith('/communication') ? { state: { from: location.pathname } } : undefined,
    );
    setIsMobileMenuOpen(false);
  };

  const { data: registrationRequests = [] } = useRegistrationRequests();
  const pendingRegistrationCount = registrationRequests.length;

  const sidebarContent = (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='shrink-0 border-b border-[var(--color-border-subtle)] p-4'>
        <Link
          to='/'
          className='group flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-[var(--color-hover-surface)]'
        >
          <div className='flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 shadow-sm'>
            <ShieldCheck size={20} className='text-white' />
          </div>
          <div>
            <span
              className={`block text-base font-bold leading-tight text-[var(--color-text-primary)]`}
            >
              CRM LMS
            </span>
            <span className={`text-xs text-[var(--color-text-muted)]`}>
              {t('AdminLayout.panelTitle')}
            </span>
          </div>
        </Link>
      </div>

      <nav className='crm-scroll flex-1 p-3 space-y-6 overflow-y-auto min-h-0'>
        {menuConfig.map((section) => (
          <div key={section.title}>
            <h3 className={`${sectionTitle} mb-2`}>{section.title}</h3>
            <div className='space-y-0.5'>
              {section.items.map((item) => {
                const isActive =
                  location.pathname === item.path ||
                  (item.path === ADMIN_ROUTES.administration &&
                    (location.pathname === ADMIN_ROUTES.administration ||
                      location.pathname.startsWith(`${ADMIN_ROUTES.administration}/`)));
                return (
                  <button
                    key={item.path}
                    type='button'
                    onClick={() => navigateTo(item.path)}
                    className={isActive ? navItemActive : navItem}
                    title={item.desc}
                  >
                    <span
                      className={
                        isActive ? 'shrink-0 text-blue-600 dark:text-blue-400' : `shrink-0 ${muted}`
                      }
                    >
                      {item.icon}
                    </span>
                    <span className='flex-1 text-left truncate'>{item.name}</span>
                    {item.badge || item.underDevelopment ? (
                      <span
                        className={`shrink-0 ${badge} px-1.5 py-0.5 text-[10px] uppercase tracking-wide`}
                      >
                        {item.badge ?? t('AdminMenu.underDevelopmentBadge')}
                      </span>
                    ) : null}
                    {item.counter && pendingRegistrationCount > 0 ? (
                      <span className='relative flex h-5 min-w-5 animate-pulse items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white'>
                        {pendingRegistrationCount > 9 ? '9+' : pendingRegistrationCount}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className='shrink-0 border-t border-[var(--color-border-subtle)] p-3'>
        <button
          type='button'
          onClick={logout}
          className='w-full flex items-center gap-3 px-3 py-2.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors text-sm font-medium'
        >
          <LogOut size={18} />
          <span>{t('AdminLayout.span')}</span>
        </button>
      </div>
    </div>
  );

  const headerContent = (
    <div className='flex w-full min-w-0 flex-col gap-2.5'>
      <div className='flex min-w-0 items-center justify-between gap-3'>
        <nav
          className={`flex min-w-0 items-center gap-1.5 text-xs ${muted}`}
          aria-label={t('common.breadcrumb')}
        >
          <Link
            to='/'
            className='inline-flex shrink-0 items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400'
          >
            <Home size={12} />
            <span className='hidden sm:inline'>{t('AdminLayout.breadcrumbHome')}</span>
          </Link>
          {activeSection ? (
            <>
              <ChevronRight size={12} className={`shrink-0 ${muted}`} />
              <span className='truncate'>{activeSection}</span>
            </>
          ) : null}
          <ChevronRight size={12} className={`shrink-0 ${muted}`} />
          <span className={`truncate font-medium ${textSecondary}`}>{activeTab}</span>
        </nav>

        <button
          type='button'
          className={`${btnSecondary} shrink-0 p-2 md:hidden`}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label={t('AdminLayout.menuAria')}
        >
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div className='flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
        <h1 className={`min-w-0 truncate text-lg font-bold sm:text-xl ${textPrimary}`}>
          {activeTab}
        </h1>

        <div className='flex min-w-0 max-w-full items-center gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/40 p-1 sm:gap-1 sm:self-start lg:self-auto'>
          <button
            type='button'
            onClick={() => setStudentSearchOpen(true)}
            className={`${btnSecondary} max-w-full gap-2 border-0 bg-transparent px-2.5 py-1.5 text-xs shadow-none hover:bg-[var(--color-hover-surface)] sm:px-3`}
            title={t('AdminStudentSearch.shortcut')}
            aria-label={t('AdminStudentSearch.title')}
          >
            <Search size={16} className='shrink-0' />
            <span className='hidden sm:inline'>{t('AdminStudentSearch.trigger')}</span>
            <kbd className='hidden rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-text-muted)] lg:inline'>
              Ctrl+K
            </kbd>
          </button>

          <span
            className='hidden h-6 w-px shrink-0 bg-[var(--color-border-subtle)] sm:block'
            aria-hidden
          />

          <div className='flex shrink-0 items-center gap-1'>
            <ThemeToggle />
            <AdminNotificationBell />
            <TranslateBtn />
          </div>

          {user ? (
            <>
              <span
                className='hidden h-6 w-px shrink-0 bg-[var(--color-border-subtle)] lg:block'
                aria-hidden
              />
              <UserPresenceMenu
                variant='profile'
                profileLayout='compact'
                showRole
                className='shrink-0'
              />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <div className={`${page} flex w-full overflow-x-hidden`}>
      {useShell && shell ? (
        <TopProgressBar visible={shell.showProgressBar} complete={shell.progressComplete} fixed />
      ) : null}

      <aside
        className={`${motionSidebar} fixed md:relative z-50 h-screen ${
          isMobileMenuOpen ? 'left-0' : '-left-full md:left-0'
        } w-64 ${sidebar} flex flex-col overflow-hidden shrink-0`}
      >
        {sidebarContent}
      </aside>

      <div className='flex-1 flex flex-col min-w-0 h-screen overflow-hidden'>
        <header className={`${header} px-4 sm:px-6 py-3 shrink-0`}>
          {useShell && shell ? (
            <ShellCrossfade
              {...shell}
              skeleton={<SkeletonLayout variant='admin-header' />}
              className='relative w-full min-h-[4.75rem]'
            >
              {headerContent}
            </ShellCrossfade>
          ) : (
            headerContent
          )}
        </header>

        <main className='crm-scroll min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8'>
          <div className='mx-auto w-full min-w-0 max-w-7xl'>{children}</div>
        </main>
      </div>

      {isMobileMenuOpen ? (
        <button
          type='button'
          className={`${overlay} md:hidden`}
          onClick={() => setIsMobileMenuOpen(false)}
          aria-label={t('AdminLayout.closeMenuAria')}
        />
      ) : null}

      <AdminStudentSearchModal
        open={studentSearchOpen}
        onClose={() => setStudentSearchOpen(false)}
      />
    </div>
  );
}
