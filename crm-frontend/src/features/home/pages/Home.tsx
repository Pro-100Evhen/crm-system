import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import AdminStats from '@/features/admin/components/AdminStats';
import { useTranslation } from 'react-i18next';
import {
  MessageCircle,
  GraduationCap,
  ShieldCheck,
  LogOut,
  ChevronRight,
  BookOpen,
  UsersRound,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import UserProfileBadge from '@/components/users/UserProfileBadge';
import UserPresenceMenu from '@/components/users/UserPresenceMenu';
import {
  motionStaggerItem,
  motionToggle,
  motionCardChevron,
  motionCardIcon,
  motionCardTitle,
  staggerStyle,
} from '@/styles/motion';
import { cardInactive, cardClickable, page, card } from '@/styles/theme';
import { markSectionEntry } from '@/utils/sectionEntry';
import { useLogout } from '@/hooks/useLogout';
import { createLogger } from '@/lib/logger';
import NotificationsPanel from '@/features/admin/components/notifications/NotificationsPanel';
import HomeRecentActivity from '@/features/home/components/HomeRecentActivity';
import StudentHomeSection from '@/features/home/components/students/StudentHomeSection';
import { TranslateBtn } from '@/components/TranslateBtn';
import { userCanAccessSystem } from '@/types/auth';
import {
  userCanAccessAdminPanel,
  userIsAdmin,
  userIsManagerOnly,
  userIsStudent,
} from '@/lib/roleAccess';
import { userCanAccessTeamDirectory } from '@/lib/userPresence';

const homeModuleInactiveIcon =
  'bg-slate-100 text-slate-400 border-slate-200 dark:bg-slate-800/70 dark:text-slate-500 dark:border-slate-600/60';

const homeLog = createLogger('Home');

const Home: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const handleLogout = useLogout('Home');

  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);

  const roleNames = user?.roles?.map((r) => r.name) ?? [];
  const hasRole = (role: string) => roleNames.includes(role);
  const hasSystemAccess = userCanAccessSystem(user);
  const canAccessTeamDirectory = userCanAccessTeamDirectory(user);
  const canAccessAdminPanel = userCanAccessAdminPanel(user);
  const isAdmin = userIsAdmin(user);
  const isStudent = userIsStudent(user);
  const isPendingApproval = user?.status === 'pending';

  useEffect(() => {
    if (!isPendingApproval) {
      return;
    }

    const refresh = () => {
      void refreshUser();
    };

    window.addEventListener('focus', refresh);
    const intervalId = window.setInterval(refresh, 30_000);

    return () => {
      window.removeEventListener('focus', refresh);
      window.clearInterval(intervalId);
    };
  }, [isPendingApproval, refreshUser]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, offsetWidth } = scrollRef.current;
    if (offsetWidth === 0) return;
    const index = Math.round(scrollLeft / offsetWidth);
    if (activeSlide !== index) setActiveSlide(index);
  };

  const scrollToSlide = (index: number) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      left: scrollRef.current.offsetWidth * index,
      behavior: 'smooth',
    });
  };

  const onMouseDown = (e: React.MouseEvent) => {
    if (!hasRole('admin') || !scrollRef.current || window.innerWidth >= 768) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeftState(scrollRef.current.scrollLeft);
    scrollRef.current.style.scrollBehavior = 'auto';
    scrollRef.current.style.scrollSnapType = 'none';
  };

  const onMouseUp = useCallback(() => {
    if (!isDragging || !scrollRef.current) return;
    setIsDragging(false);
    scrollRef.current.style.scrollBehavior = 'smooth';
    scrollRef.current.style.scrollSnapType = 'x mandatory';
    const index = Math.round(scrollRef.current.scrollLeft / scrollRef.current.offsetWidth);
    scrollToSlide(index);
  }, [isDragging]);

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    scrollRef.current.scrollLeft = scrollLeftState - (x - startX) * 2;
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDragging) onMouseUp();
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [isDragging, onMouseUp]);

  const handleLogoutClick = () => {
    void handleLogout();
  };

  const openModule = (moduleId: string, enabled: boolean, action: () => void) => {
    if (!enabled) return;
    homeLog.info('module selected', { moduleId });
    action();
  };

  const modules = [
    {
      id: 'messages',
      title: t('Home.messages'),
      description: t('Home.messagesDesc'),
      icon: MessageCircle,
      color:
        'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-400/35',
      enabled: hasSystemAccess,
      action: () => navigate('/communication/direct', { state: { from: location.pathname } }),
    },
    {
      id: 'student',
      title: t('Home.student'),
      description: t('Home.studentDesc'),
      icon: BookOpen,
      color:
        'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-400/35',
      enabled: hasRole('student') && hasSystemAccess,
      action: () => navigate('/student'),
      prefetch: () => void import('@/features/student/Student'),
    },
    {
      id: 'teacher',
      title: t('Home.teacher'),
      description: t('Home.teacherDesc'),
      icon: GraduationCap,
      color:
        'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/35',
      enabled: hasRole('teacher') && hasSystemAccess,
      action: () => {
        markSectionEntry('teacher');
        navigate('/teacher');
      },
      prefetch: () => void import('@/features/teacher/pages/TeacherHub'),
    },
    {
      id: 'team',
      title: t('Home.team'),
      description: t('Home.teamDesc'),
      icon: UsersRound,
      color:
        'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-500/20 dark:text-teal-300 dark:border-teal-400/35',
      enabled: canAccessTeamDirectory && hasSystemAccess,
      action: () => {
        if (hasRole('admin')) {
          markSectionEntry('admin');
          navigate('/admin/team');
          return;
        }
        navigate('/team');
      },
      prefetch: () => void import('@/features/team/pages/TeamDirectoryPage'),
    },
    {
      id: 'admin',
      title: t('Home.admin'),
      description: t('Home.adminDesc'),
      icon: ShieldCheck,
      color:
        'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-400/35',
      enabled: canAccessAdminPanel && hasSystemAccess,
      action: () => {
        markSectionEntry('admin');
        navigate(userIsManagerOnly(user) ? '/admin/groups' : '/admin/dashboard');
      },
      prefetch: () => void import('@/features/admin/pages/Admin'),
    },
  ];

  return (
    <div className={page}>
      <div className='max-w-6xl mx-auto px-4 py-8 sm:py-12'>
        <header className='mb-8'>
          <div className='flex items-start justify-between gap-4 flex-wrap'>
            <div className='flex items-center gap-4'>
              {user && !isStudent ? (
                canAccessTeamDirectory ? (
                  <UserPresenceMenu
                    variant='profile'
                    profileLayout='expanded'
                    showRoles
                    avatarSize='xl'
                  />
                ) : (
                  <UserProfileBadge user={user} size='xl' showRoles />
                )
              ) : isStudent ? (
                <div>
                  <p className='text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
                    {t('Home.studentDashboard.greeting')}
                  </p>
                  <h1 className='mt-1 text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl'>
                    {user?.name}
                  </h1>
                </div>
              ) : null}
            </div>
            <div className='flex items-center gap-3'>
              <ThemeToggle />
              <TranslateBtn />
              <button
                type='button'
                onClick={handleLogoutClick}
                className='inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors'
              >
                <LogOut size={16} />
                {t('Home.exit')}
              </button>
            </div>
          </div>
        </header>

        {isPendingApproval ? (
          <section className='mb-8 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 dark:border-amber-800/60 dark:bg-amber-950/30'>
            <h2 className='text-sm font-semibold text-amber-900 dark:text-amber-200'>
              {t('Home.pendingApprovalTitle')}
            </h2>
            <p className='mt-1 text-sm text-amber-800 dark:text-amber-300'>
              {t('Home.pendingApprovalDescription')}
            </p>
          </section>
        ) : null}

        {isStudent && user && hasSystemAccess ? (
          <StudentHomeSection
            user={user}
            onOpenChats={() =>
              navigate('/communication/direct', { state: { from: location.pathname } })
            }
            onOpenFriends={() =>
              navigate('/communication/friends', { state: { from: location.pathname } })
            }
          />
        ) : null}
        {!isStudent ? (
          <section className='mb-8'>
            <h2 className='text-sm font-semibold text-[var(--color-text-muted)] uppercase tracking-wide mb-3'>
              {t('Home.chooseSection')}
            </h2>
            <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
              {modules.map((mod, index) => {
                const Icon = mod.icon;
                const inactive = !mod.enabled;
                return (
                  <div key={mod.id} className={motionStaggerItem} style={staggerStyle(index)}>
                    <button
                      type='button'
                      onClick={() => openModule(mod.id, mod.enabled, mod.action)}
                      onMouseEnter={mod.enabled ? mod.prefetch : undefined}
                      onFocus={mod.enabled ? mod.prefetch : undefined}
                      disabled={inactive}
                      aria-disabled={inactive}
                      className={`w-full p-5 ${inactive ? cardInactive : cardClickable} disabled:cursor-not-allowed ${
                        inactive
                          ? 'hover:border-[var(--color-border)] hover:shadow-sm dark:hover:shadow-none'
                          : ''
                      }`}
                    >
                      <div className='flex items-start justify-between gap-3'>
                        <div
                          className={`${motionCardIcon} w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 ${
                            inactive ? homeModuleInactiveIcon : mod.color
                          }`}
                        >
                          <Icon size={22} />
                        </div>
                        <ChevronRight
                          size={18}
                          className={`mt-1 ${inactive ? 'text-slate-300 dark:text-slate-700' : motionCardChevron}`}
                        />
                      </div>
                      <h3
                        className={`font-semibold mt-4 ${inactive ? 'text-[var(--color-text-muted)]' : motionCardTitle}`}
                      >
                        {mod.title}
                      </h3>
                      <p className='text-sm text-[var(--color-text-muted)] mt-1'>
                        {mod.description}
                      </p>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {hasSystemAccess && !isStudent ? (
          <section className='mb-8'>
            <NotificationsPanel surface='home' />
          </section>
        ) : null}

        {isAdmin ? (
          <section>
            <div className='flex items-center justify-between mb-4'>
              <div>
                <h2 className='font-semibold text-[var(--color-text-primary)]'>
                  {t('Home.monitoring')}
                </h2>
                <p className='text-sm text-[var(--color-text-muted)]'>{t('Home.status')}</p>
              </div>
              <span className='inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/35 px-2.5 py-1 rounded-full'>
                <span className='w-1.5 h-1.5 bg-emerald-500 dark:bg-emerald-400 rounded-full animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.6)]' />
                {t('Home.online')}
              </span>
            </div>

            <div
              ref={scrollRef}
              onScroll={handleScroll}
              onMouseDown={onMouseDown}
              onMouseLeave={onMouseUp}
              onMouseUp={onMouseUp}
              onMouseMove={onMouseMove}
              className={`flex flex-nowrap overflow-x-auto snap-x snap-mandatory gap-4 md:grid md:grid-cols-1 md:overflow-visible md:snap-none ${
                isDragging ? 'cursor-grabbing' : ''
              }`}
            >
              <div
                className={`${card} p-6 w-full flex-shrink-0 snap-center md:w-auto md:flex-shrink`}
              >
                <AdminStats />
              </div>

              <HomeRecentActivity />
            </div>

            <div className='flex justify-center gap-2 mt-4 md:hidden'>
              {[0, 1].map((idx) => (
                <button
                  key={idx}
                  type='button'
                  onClick={() => scrollToSlide(idx)}
                  className={`h-2 rounded-full ${motionToggle} ${
                    activeSlide === idx
                      ? 'w-6 bg-blue-600 dark:bg-blue-400'
                      : 'w-2 bg-slate-300 dark:bg-slate-600'
                  }`}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>
          </section>
        ) : null}

        <p className='text-center text-xs text-slate-400 dark:text-slate-500 mt-10'>
          CRM LMS · v2.4.2
        </p>
      </div>
    </div>
  );
};

export default Home;
