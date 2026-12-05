import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, ExternalLink, Link2, Loader2, Save } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { userCanAccessAdminPanel, userHasRole } from '@/lib/roleAccess';
import { getLessons } from '@/api/schedule';
import { updateGroupDefaultLessonUrl, updateLessonMeetingUrl } from '@/api/teacher';
import { getApiErrorMessage } from '@/errors';
import { notify } from '@/utils/notify';
import { scheduleKeys } from '@/hooks/queries/scheduleQueryKeys';
import { formatLessonClockRange } from '@/utils/scheduleDisplay';
import { TEACHER_ROUTES } from '@/features/teacher/config/teacherConstants';
import type { Lesson } from '@/types/schedule';

interface LessonsTopicScheduleBannerProps {
  groupId: number;
  groupName?: string | null;
  defaultLessonUrl?: string | null;
  canManageLinks?: boolean;
  onLinksUpdated?: () => void | Promise<void>;
}

type LinkEditMode = 'all' | 'next';

function lessonLineLabel(lesson: Lesson): string {
  const when = formatLessonClockRange(lesson.start_time, lesson.end_time);
  const title = lesson.course?.name ?? lesson.group?.name ?? '—';

  return `${when} — ${title}`;
}

export default function LessonsTopicScheduleBanner({
  groupId,
  groupName,
  defaultLessonUrl: initialDefaultUrl,
  canManageLinks = false,
  onLinksUpdated,
}: LessonsTopicScheduleBannerProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [defaultUrl, setDefaultUrl] = useState(initialDefaultUrl ?? '');
  const [lessonUrl, setLessonUrl] = useState('');
  const [linkMode, setLinkMode] = useState<LinkEditMode>('all');
  const [editUrl, setEditUrl] = useState(initialDefaultUrl ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDefaultUrl(initialDefaultUrl ?? '');
  }, [initialDefaultUrl]);

  let schedulePath: string | null = null;
  if (userCanAccessAdminPanel(user)) {
    schedulePath = `/admin/schedule?group=${groupId}`;
  } else if (userHasRole(user, 'teacher')) {
    schedulePath = TEACHER_ROUTES.root;
  }

  const upcomingLessonsQuery = useMemo(
    () => ({
      group_id: groupId,
      from: new Date().toISOString(),
      exclude_cancelled: true,
      sort: 'asc' as const,
      per_page: 8,
    }),
    [groupId],
  );

  const { data: upcomingLessons = [], isLoading: lessonsLoading } = useQuery({
    queryKey: scheduleKeys.lessons(upcomingLessonsQuery),
    queryFn: () => getLessons(upcomingLessonsQuery),
    select: (payload) => payload.lessons,
  });

  const upcomingLesson = upcomingLessons[0] ?? null;
  const hasLessonOverride = Boolean(upcomingLesson?.meeting_url?.trim());

  useEffect(() => {
    setLessonUrl(upcomingLesson?.meeting_url ?? '');
  }, [upcomingLesson?.id, upcomingLesson?.meeting_url]);

  useEffect(() => {
    if (linkMode === 'next' && upcomingLesson) {
      setEditUrl(lessonUrl || defaultUrl);
      return;
    }
    setEditUrl(defaultUrl);
  }, [linkMode, upcomingLesson, lessonUrl, defaultUrl]);

  const joinUrl =
    upcomingLesson?.meeting_url ||
    initialDefaultUrl ||
    (canManageLinks ? defaultUrl : null) ||
    null;

  const activeLinkLabel = hasLessonOverride
    ? t('Communication.topics.linkActiveOverride')
    : t('Communication.topics.linkActiveDefault');

  const modeHint =
    linkMode === 'next'
      ? t('Communication.topics.linkModeNextHint')
      : t('Communication.topics.linkModeAllHint');

  function switchLinkMode(mode: LinkEditMode) {
    setLinkMode(mode);
    if (mode === 'next') {
      setEditUrl(lessonUrl || defaultUrl);
      return;
    }
    setEditUrl(defaultUrl);
  }

  async function handleSaveLink() {
    setSaving(true);
    try {
      if (linkMode === 'next' && upcomingLesson) {
        await updateLessonMeetingUrl(upcomingLesson.id, editUrl.trim() || null);
        setLessonUrl(editUrl.trim());
        notify(t('Communication.topics.lessonLinkSaved'), 'success');
      } else {
        await updateGroupDefaultLessonUrl(groupId, editUrl.trim() || null);
        setDefaultUrl(editUrl.trim());
        await onLinksUpdated?.();
        notify(t('Communication.topics.defaultLinkSaved'), 'success');
      }
      await queryClient.invalidateQueries({ queryKey: scheduleKeys.all });
    } catch (error) {
      notify(getApiErrorMessage(error, t('Communication.topics.linkSaveFailed')), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className='mb-3 space-y-2'>
      <div className='rounded-xl border border-blue-200/80 bg-blue-50/90 px-3 py-2.5 dark:border-blue-500/30 dark:bg-blue-950/40 sm:px-4 sm:py-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex min-w-0 items-center gap-2'>
            <Calendar size={18} className='shrink-0 text-blue-600 dark:text-blue-300' />
            <p className='text-sm text-slate-700 dark:text-slate-200'>
              {groupName
                ? t('Communication.topics.lessonsBannerWithGroup', { group: groupName })
                : t('Communication.topics.lessonsBanner')}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            {joinUrl ? (
              <a
                href={joinUrl}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600'
              >
                {t('Communication.topics.joinLesson')}
                <Link2 size={14} />
              </a>
            ) : null}
            {schedulePath ? (
              <Link
                to={schedulePath}
                className='inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600'
              >
                {t('Communication.topics.openSchedule')}
                <ExternalLink size={14} />
              </Link>
            ) : null}
          </div>
        </div>

        <div className='mt-3 border-t border-blue-200/60 pt-3 dark:border-blue-500/20'>
          <p className='mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
            {t('Communication.topics.upcomingLessonsList')}
          </p>
          {lessonsLoading ? (
            <p className='text-sm text-slate-500 dark:text-slate-400'>
              {t('Communication.topics.upcomingLessonsLoading')}
            </p>
          ) : upcomingLessons.length === 0 ? (
            <p className='text-sm text-slate-600 dark:text-slate-300'>
              {t('Communication.topics.noUpcomingLessons')}
            </p>
          ) : (
            <ul className='space-y-1 text-sm text-slate-700 dark:text-slate-200'>
              {upcomingLessons.map((lesson) => (
                <li key={lesson.id} className='flex items-start gap-1.5'>
                  <span className='mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500' />
                  <span>{lessonLineLabel(lesson)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {canManageLinks ? (
        <div className='rounded-xl border border-slate-200/80 bg-white/90 px-3 py-3 dark:border-slate-600/40 dark:bg-slate-900/50 sm:px-4'>
          <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
            <p className='text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
              {t('Communication.topics.lessonLinksTitle')}
            </p>
            {joinUrl ? (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  hasLessonOverride
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {activeLinkLabel}
              </span>
            ) : null}
          </div>

          {upcomingLesson ? (
            <div className='mb-3 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/50'>
              <button
                type='button'
                onClick={() => switchLinkMode('all')}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  linkMode === 'all'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t('Communication.topics.linkModeAll')}
              </button>
              <button
                type='button'
                onClick={() => switchLinkMode('next')}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  linkMode === 'next'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t('Communication.topics.linkModeNext', {
                  when: formatLessonClockRange(upcomingLesson.start_time, upcomingLesson.end_time),
                })}
              </button>
            </div>
          ) : null}

          <div className='flex flex-wrap gap-2'>
            <input
              type='url'
              value={editUrl}
              onChange={(event) => setEditUrl(event.target.value)}
              placeholder={t('Communication.topics.linkUrlPlaceholder')}
              className='min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800'
            />
            <button
              type='button'
              onClick={() => void handleSaveLink()}
              disabled={saving}
              className='inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-60 dark:bg-slate-700'
            >
              {saving ? <Loader2 size={14} className='animate-spin' /> : <Save size={14} />}
              {t('Communication.topics.saveLink')}
            </button>
          </div>
          <p className='mt-2 text-xs text-slate-500 dark:text-slate-400'>{modeHint}</p>
          {joinUrl ? (
            <p className='mt-1 text-xs text-slate-500 dark:text-slate-400'>
              {t('Communication.topics.joinLinkHint')}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
