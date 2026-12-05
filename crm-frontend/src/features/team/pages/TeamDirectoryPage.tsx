import { useCallback, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, RefreshCw, Search, UsersRound, X } from 'lucide-react';
import EmptyState from '@/components/EmptyState';
import Select, { type SelectOption } from '@/components/ui/Select';
import { ThemeToggle } from '@/components/ThemeToggle';
import UserPresenceMenu from '@/components/users/UserPresenceMenu';
import UserProfileBadge from '@/components/users/UserProfileBadge';
import { userCanSetPresence } from '@/lib/userPresence';
import { SkeletonWidgetList } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useTeamDirectory } from '@/hooks/queries/useTeamDirectory';
import TeamDirectoryUserCard from '@/features/team/components/TeamDirectoryUserCard';
import TeamDirectorySummaryCards from '@/features/team/components/TeamDirectorySummaryCards';
import TeamDirectoryPresenceChips from '@/features/team/components/TeamDirectoryPresenceChips';
import TeamMemberDetailModal from '@/features/team/components/TeamMemberDetailModal';
import { openPrivateChatWithUser } from '@/features/team/lib/openPrivateChat';
import {
  filterReachableTeamMembers,
  sortTeamDirectoryUsers,
} from '@/features/team/lib/teamDirectoryUtils';
import { presenceOptions } from '@/components/users/UserPresenceBadge';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { TEACHER_ROUTES } from '@/features/teacher/config/teacherConstants';
import { getApiErrorMessage } from '@/errors';
import { userCanAccessAdminPanel } from '@/lib/roleAccess';
import {
  TEAM_DIRECTORY_ROLES,
  TEAM_DIRECTORY_ROLE_LABEL_KEYS,
  TEAM_DIRECTORY_ONLINE_FILTERS,
  TEAM_DIRECTORY_ONLINE_FILTER_LABEL_KEYS,
  TEAM_DIRECTORY_SORT_OPTIONS,
  TEAM_DIRECTORY_SORT_LABEL_KEYS,
  type TeamDirectoryRole,
  type TeamDirectoryOnlineFilter,
  type TeamDirectorySort,
  type TeamDirectoryUser,
} from '@/types/teamDirectory';
import { USER_PRESENCE_META, type UserPresenceStatus } from '@/types/presence';
import { card, muted, page, textPrimary } from '@/styles/theme';
import { notify } from '@/utils/notify';

interface TeamDirectoryPageProps {
  embedded?: boolean;
}

export default function TeamDirectoryPage({ embedded = false }: TeamDirectoryPageProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [presenceFilter, setPresenceFilter] = useState('');
  const [onlineFilter, setOnlineFilter] = useState('');
  const [reachableOnly, setReachableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<TeamDirectorySort>('online_first');
  const [selectedMember, setSelectedMember] = useState<TeamDirectoryUser | null>(null);
  const [messagingUserId, setMessagingUserId] = useState<number | null>(null);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const schedulePath = userCanAccessAdminPanel(user) ? ADMIN_ROUTES.schedule : TEACHER_ROUTES.root;

  const queryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      role: roleFilter || undefined,
      presence: presenceFilter || undefined,
      online: (onlineFilter as TeamDirectoryOnlineFilter) || undefined,
    }),
    [search, roleFilter, presenceFilter, onlineFilter],
  );

  const { data, isLoading, refresh, error } = useTeamDirectory(queryParams);

  const summary = data?.summary;
  const users = useMemo(() => {
    const baseUsers = data?.users ?? [];
    const filtered = reachableOnly ? filterReachableTeamMembers(baseUsers) : baseUsers;
    return sortTeamDirectoryUsers(filtered, sortBy);
  }, [data?.users, reachableOnly, sortBy]);

  const hasActiveFilters = Boolean(
    search.trim() || roleFilter || presenceFilter || onlineFilter || reachableOnly,
  );

  const clearFilters = useCallback(() => {
    setSearch('');
    setRoleFilter('');
    setPresenceFilter('');
    setOnlineFilter('');
    setReachableOnly(false);
  }, []);

  const handleMessage = useCallback(
    async (member: TeamDirectoryUser) => {
      if (member.id === user?.id) {
        return;
      }

      setMessagingUserId(member.id);
      try {
        await openPrivateChatWithUser(member.id, navigate, location.pathname);
      } catch (messageError) {
        notify(getApiErrorMessage(messageError, t('TeamDirectory.messageError')), 'error');
      } finally {
        setMessagingUserId(null);
      }
    },
    [location.pathname, navigate, t, user?.id],
  );

  const handleOpenSchedule = useCallback(
    (member: TeamDirectoryUser) => {
      navigate(schedulePath, {
        state: { teacherId: member.id },
      });
    },
    [navigate, schedulePath],
  );

  const handleRefresh = useCallback(async () => {
    if (isManualRefreshing) {
      return;
    }

    setIsManualRefreshing(true);
    try {
      const result = await refresh();
      if (result.isError) {
        notify(t('TeamDirectory.loadErrorTitle'), 'error');
        return;
      }
      notify(t('TeamDirectory.refreshed'), 'success', 2200);
    } catch {
      notify(t('TeamDirectory.loadErrorTitle'), 'error');
    } finally {
      setIsManualRefreshing(false);
    }
  }, [isManualRefreshing, refresh, t]);

  const onlineOptions = useMemo<SelectOption<TeamDirectoryOnlineFilter>[]>(
    () =>
      TEAM_DIRECTORY_ONLINE_FILTERS.map((state) => ({
        value: state,
        label: t(TEAM_DIRECTORY_ONLINE_FILTER_LABEL_KEYS[state]),
      })),
    [t],
  );

  const roleOptions = useMemo<SelectOption<TeamDirectoryRole>[]>(
    () =>
      TEAM_DIRECTORY_ROLES.map((role) => ({
        value: role,
        label: t(TEAM_DIRECTORY_ROLE_LABEL_KEYS[role]),
      })),
    [t],
  );

  const presenceFilterOptions = useMemo<SelectOption<UserPresenceStatus>[]>(
    () =>
      presenceOptions().map((status) => ({
        value: status,
        label: t(USER_PRESENCE_META[status].labelKey),
      })),
    [t],
  );

  const sortOptions = useMemo<SelectOption<TeamDirectorySort>[]>(
    () =>
      TEAM_DIRECTORY_SORT_OPTIONS.map((option) => ({
        value: option,
        label: t(TEAM_DIRECTORY_SORT_LABEL_KEYS[option]),
      })),
    [t],
  );

  const content = (
    <>
      {!embedded ? (
        <header className='mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-start'>
          <div className='space-y-4'>
            <Link
              to='/'
              className='inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
            >
              <ArrowLeft size={14} />
              {t('TeamDirectory.backHome')}
            </Link>
            {user && userCanSetPresence(user) ? (
              <UserPresenceMenu variant='profile' profileLayout='expanded' avatarSize='lg' />
            ) : user ? (
              <UserProfileBadge user={user} size='lg' />
            ) : null}
            <div>
              <h1 className={`text-2xl font-bold ${textPrimary}`}>
                {t('TeamDirectory.pageTitle')}
              </h1>
              <p className={`mt-1 text-sm ${muted}`}>{t('TeamDirectory.pageSubtitle')}</p>
            </div>
          </div>
          <div className='flex items-center gap-3'>
            <ThemeToggle />
            <button
              type='button'
              onClick={() => void handleRefresh()}
              disabled={isManualRefreshing}
              className='inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
            >
              <RefreshCw size={16} className={isManualRefreshing ? 'animate-spin' : undefined} />
              {isManualRefreshing ? t('common.updating') : t('common.refresh')}
            </button>
          </div>
        </header>
      ) : (
        <div className='mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <p className={`text-sm ${muted}`}>{t('TeamDirectory.pageSubtitle')}</p>
          <button
            type='button'
            onClick={() => void handleRefresh()}
            disabled={isManualRefreshing}
            className='inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-hover-surface)] disabled:opacity-50'
          >
            <RefreshCw size={16} className={isManualRefreshing ? 'animate-spin' : undefined} />
            {isManualRefreshing ? t('common.updating') : t('common.refresh')}
          </button>
        </div>
      )}

      {summary ? (
        <TeamDirectorySummaryCards
          summary={summary}
          onlineFilter={onlineFilter as TeamDirectoryOnlineFilter | ''}
          reachableOnly={reachableOnly}
          onClearFilters={clearFilters}
          onOnlineFilterChange={setOnlineFilter}
          onReachableOnlyChange={setReachableOnly}
        />
      ) : null}

      <section className={`${card} mb-8 space-y-4 p-4 sm:p-5`}>
        <div className='relative'>
          <Search className='absolute left-4 top-1/2 -translate-y-1/2 text-slate-400' size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('TeamDirectory.searchPlaceholder')}
            className='w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
          />
        </div>

        <div className='grid grid-cols-1 gap-3 overflow-visible sm:grid-cols-2 lg:grid-cols-4'>
          <Select
            label={t('TeamDirectory.filterLabelOnline')}
            placeholder={t('TeamDirectory.filterAllOnlineStates')}
            value={onlineFilter as TeamDirectoryOnlineFilter | ''}
            onChange={(value) => setOnlineFilter(value)}
            options={onlineOptions}
          />
          <Select
            label={t('TeamDirectory.filterLabelRole')}
            placeholder={t('TeamDirectory.filterAllRoles')}
            value={roleFilter as TeamDirectoryRole | ''}
            onChange={(value) => setRoleFilter(value)}
            options={roleOptions}
          />
          <Select
            label={t('TeamDirectory.filterLabelStatus')}
            placeholder={t('TeamDirectory.filterAllStatuses')}
            value={presenceFilter as UserPresenceStatus | ''}
            onChange={(value) => setPresenceFilter(value)}
            options={presenceFilterOptions}
          />
          <Select
            label={t('TeamDirectory.sortLabel')}
            value={sortBy}
            onChange={(value) => {
              if (value !== '') {
                setSortBy(value);
              }
            }}
            options={sortOptions}
            clearable={false}
          />
        </div>

        {summary ? (
          <TeamDirectoryPresenceChips
            byPresence={summary.by_presence}
            activePresence={presenceFilter as UserPresenceStatus | ''}
            onPresenceChange={setPresenceFilter}
          />
        ) : null}

        {hasActiveFilters ? (
          <div className='flex justify-end'>
            <button
              type='button'
              onClick={clearFilters}
              className='inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] transition-colors hover:text-blue-700 dark:hover:text-blue-300'
            >
              <X size={14} />
              {t('TeamDirectory.clearFilters')}
            </button>
          </div>
        ) : null}
      </section>

      {isLoading ? (
        <SkeletonWidgetList rows={6} />
      ) : error ? (
        <EmptyState
          title={t('TeamDirectory.loadErrorTitle')}
          description={t('TeamDirectory.loadErrorDescription')}
        />
      ) : users.length === 0 ? (
        <EmptyState
          title={t('TeamDirectory.emptyTitle')}
          description={t('TeamDirectory.emptyDescription')}
        />
      ) : (
        <section className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
          {users.map((member) => (
            <TeamDirectoryUserCard
              key={member.id}
              user={member}
              currentUserId={user?.id}
              schedulePath={schedulePath}
              onShowDetails={setSelectedMember}
              onMessage={(target) => void handleMessage(target)}
              onOpenSchedule={handleOpenSchedule}
            />
          ))}
        </section>
      )}

      {!isLoading && users.length > 0 ? (
        <p className={`mt-6 flex items-center justify-center gap-2 text-xs ${muted}`}>
          <UsersRound size={14} />
          {t('TeamDirectory.resultsCount', { count: users.length })}
          {messagingUserId ? ` · ${t('TeamDirectory.openingChat')}` : null}
        </p>
      ) : null}

      <TeamMemberDetailModal
        user={selectedMember}
        currentUserId={user?.id}
        schedulePath={schedulePath}
        onClose={() => setSelectedMember(null)}
        onMessage={(target) => void handleMessage(target)}
        onOpenSchedule={handleOpenSchedule}
      />
    </>
  );

  if (embedded) {
    return <div className='w-full'>{content}</div>;
  }

  return (
    <div className={page}>
      <div className='mx-auto max-w-6xl px-4 py-8 sm:py-12'>{content}</div>
    </div>
  );
}
