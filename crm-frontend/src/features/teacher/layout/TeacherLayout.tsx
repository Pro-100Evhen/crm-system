import { useState } from 'react';
import {
  GraduationCap,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  StickyNote,
  UserIcon,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TranslateBtn } from '@/components/TranslateBtn';
import { ThemeToggle } from '@/components/ThemeToggle';
import AdminNotificationBell from '@/features/admin/components/notifications/AdminNotificationBell';
import { useAuth } from '@/context/AuthContext';
import { TEACHER_ROUTES } from '@/features/teacher/config/teacherConstants';
import {
  getTeacherNavIconClass,
  getTeacherSidebarClass,
  isTeacherMenuItemActive,
  TEACHER_MENU_ITEMS,
} from '@/features/teacher/config/teacherMenuConfig';
import { motionSidebar } from '@/styles/motion';
import {
  btnSecondary,
  header,
  muted,
  navItem,
  navItemActive,
  overlay,
  page,
  sidebar,
  textPrimary,
  textSecondary,
} from '@/styles/theme';

interface TeacherLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  logout: () => void;
}

export default function TeacherLayout({ children, activeTab, logout }: TeacherLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const navigateTo = (path: string) => {
    navigate(
      path,
      path.startsWith('/communication') ? { state: { from: location.pathname } } : undefined,
    );
    setIsMobileMenuOpen(false);
  };

  const closeMobileMenu = () => setIsMobileMenuOpen(false);
  const toggleMobileMenu = () => setIsMobileMenuOpen((open) => !open);
  const sidebarClassName = getTeacherSidebarClass(isMobileMenuOpen);
  const MobileMenuIcon = isMobileMenuOpen ? X : Menu;

  return (
    <div className={`${page} flex w-full`}>
      <aside
        className={`${motionSidebar} fixed z-50 h-screen md:relative ${sidebarClassName} w-64 ${sidebar} flex shrink-0 flex-col overflow-y-auto`}
      >
        <div className='border-b border-slate-100 p-4 dark:border-slate-800'>
          <Link
            to={TEACHER_ROUTES.root}
            className='group flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60'
            onClick={closeMobileMenu}
          >
            <div className='flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 shadow-sm'>
              <GraduationCap size={20} className='text-white' />
            </div>
            <div>
              <span className='block text-base font-bold leading-tight text-slate-900 dark:text-slate-100'>
                CRM LMS
              </span>
              <span className='text-xs text-slate-500 dark:text-slate-400'>
                {t('TeacherLayout.subtitle')}
              </span>
            </div>
          </Link>
        </div>

        <nav className='flex-1 space-y-0.5 p-3'>
          {TEACHER_MENU_ITEMS.map((item) => {
            const isActive = isTeacherMenuItemActive(location.pathname, item);
            const Icon = item.icon;
            const itemClassName = isActive ? navItemActive : navItem;

            return (
              <button
                key={item.path}
                type='button'
                onClick={() => navigateTo(item.path)}
                className={itemClassName}
                title={t(`TeacherLayout.${item.key}Desc`)}
              >
                <span className={getTeacherNavIconClass(isActive)}>
                  <Icon size={18} />
                </span>
                <span className='flex-1 text-left'>{t(`TeacherLayout.${item.key}`)}</span>
              </button>
            );
          })}
        </nav>

        <div className='space-y-0.5 border-t border-slate-100 p-3 dark:border-slate-800'>
          <Link to='/' className={`${navItem} no-underline`} onClick={closeMobileMenu}>
            <Home size={18} className='shrink-0 text-slate-400' />
            <span>{t('TeacherLayout.home')}</span>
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
              className={`${btnSecondary} p-2 md:hidden`}
              onClick={toggleMobileMenu}
              aria-label={t('TeacherLayout.menuAria')}
            >
              <MobileMenuIcon size={20} />
            </button>
            <div className='min-w-0'>
              <h1 className={`truncate text-lg font-bold sm:text-xl ${textPrimary}`}>
                {activeTab}
              </h1>
              {user?.email ? (
                <p className={`truncate text-xs ${textSecondary}`}>{user.email}</p>
              ) : null}
            </div>
          </div>

          <div className='flex shrink-0 items-center gap-2 sm:gap-3'>
            <button
              type='button'
              onClick={() => navigateTo('/communication/chats')}
              className='hidden rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-blue-600 sm:inline-flex dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400'
              aria-label={t('TeacherLayout.chats')}
              title={t('TeacherLayout.chats')}
            >
              <MessageCircle size={18} />
            </button>
            <button
              type='button'
              onClick={() => navigateTo(TEACHER_ROUTES.notes)}
              className='hidden rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-blue-600 sm:inline-flex dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400'
              aria-label={t('TeacherLayout.notes')}
              title={t('TeacherLayout.notes')}
            >
              <StickyNote size={18} />
            </button>
            <ThemeToggle />
            <AdminNotificationBell />
            <TranslateBtn />
            {user ? (
              <Link
                to={TEACHER_ROUTES.settings}
                className='flex items-center gap-2 border-l border-slate-200 pl-2 sm:pl-3 dark:border-slate-700'
                aria-label={t('TeacherLayout.settings')}
                title={t('TeacherLayout.settings')}
              >
                <div className='hidden text-right sm:block'>
                  <p className={`text-sm font-semibold leading-tight ${textPrimary}`}>
                    {user.name}
                  </p>
                  <p className={`text-xs capitalize ${muted}`}>{user.roles?.[0]?.name}</p>
                </div>
                <div className='flex h-9 w-9 items-center justify-center rounded-full border-2 border-emerald-200 bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/15'>
                  <UserIcon size={18} className='text-emerald-600 dark:text-emerald-400' />
                </div>
              </Link>
            ) : null}
          </div>
        </header>

        <main className='crm-scroll min-w-0 flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6 dark:bg-slate-950'>
          <div className='mx-auto w-full min-w-0 max-w-5xl'>{children}</div>
        </main>
      </div>

      {isMobileMenuOpen ? (
        <button
          type='button'
          className={`${overlay} md:hidden`}
          onClick={closeMobileMenu}
          aria-label={t('TeacherLayout.closeMenu')}
        />
      ) : null}
    </div>
  );
}
