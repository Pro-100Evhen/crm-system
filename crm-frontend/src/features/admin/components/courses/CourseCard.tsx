import { Archive, ChevronDown, Layers, Pencil, Trash2, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { courseCanDelete } from '@/features/admin/lib/courseDelete';
import Collapsible from '@/components/ui/Collapsible';
import { courseGroups, resolveCourseColor } from '@/features/admin/lib/coursesDisplay';
import { GROUP_COURSE_STATUS_STYLES } from '@/features/admin/lib/groupCourseDisplay';
import type { AdminCourse, AdminGroupCourse } from '@/types/courses';
import { motionChevron, motionChevronOpen, motionExpanded } from '@/styles/motion';
import {
  btnSecondary,
  cardInteractive,
  muted,
  panelInset,
  textPrimary,
  textSecondary,
} from '@/styles/theme';

interface CourseGroupRow {
  id: number;
  name: string;
  lessons_count: number;
  group_course_id: number;
  completion_status: keyof typeof GROUP_COURSE_STATUS_STYLES;
  is_ready_for_archive: boolean;
  has_cancelled_lessons: boolean;
}

interface CourseCardProps {
  course: AdminCourse;
  isOpen: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onArchiveGroupCourse: (groupCourse: AdminGroupCourse) => void;
}

function CourseGroupCard({ group, onArchive }: { group: CourseGroupRow; onArchive: () => void }) {
  const { t } = useTranslation();
  const statusStyle = GROUP_COURSE_STATUS_STYLES[group.completion_status];

  return (
    <div className={`${cardInteractive} p-4`}>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0 flex-1'>
          <h5 className={`truncate font-semibold ${textPrimary}`}>{group.name}</h5>
          <p className={`mt-1 text-xs ${muted}`}>
            {t('CoursesTab.card.lessons', { count: group.lessons_count })}
          </p>
          <span
            className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusStyle.badge}`}
          >
            {t(statusStyle.labelKey)}
          </span>
          {group.has_cancelled_lessons ? (
            <p className='mt-2 text-[11px] text-amber-700 dark:text-amber-300'>
              {t('CoursesTab.groupCourse.cancelledHint')}
            </p>
          ) : null}
        </div>

        <button
          type='button'
          className={`${btnSecondary} shrink-0 text-[11px]`}
          onClick={onArchive}
          title={t('CoursesTab.groupCourse.archiveAction')}
        >
          <Archive size={14} />
        </button>
      </div>
    </div>
  );
}

export default function CourseCard({
  course,
  isOpen,
  onToggle,
  onEdit,
  onDelete,
  onArchiveGroupCourse,
}: CourseCardProps) {
  const { t } = useTranslation();
  const color = resolveCourseColor(course);
  const groups = courseGroups(course);
  const canDelete = courseCanDelete(course);

  return (
    <article
      className={`flex overflow-hidden rounded-2xl border ${cardInteractive} ${
        isOpen ? motionExpanded : 'border-[var(--color-border)]'
      }`}
    >
      <div className='w-1.5 shrink-0 self-stretch' style={{ backgroundColor: color }} aria-hidden />

      <div className='min-w-0 flex-1'>
        <div className='flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between'>
          <button
            type='button'
            onClick={onToggle}
            aria-expanded={isOpen}
            className='flex min-w-0 flex-1 items-start gap-4 text-left'
          >
            <div
              className='mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-sm'
              style={{ backgroundColor: color }}
            >
              {(course.code ?? course.name).slice(0, 2).toUpperCase()}
            </div>

            <div className='min-w-0 flex-1'>
              <div className='flex flex-wrap items-center gap-2'>
                <h4 className={`truncate text-lg font-bold ${textPrimary}`}>{course.name}</h4>
                {course.code ? (
                  <span className='rounded-full bg-[var(--color-surface-muted)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]'>
                    {course.code}
                  </span>
                ) : null}
              </div>

              <p className={`mt-1 text-xs ${muted}`}>
                {course.category} · {course.level}
              </p>

              <div className='mt-3 flex flex-wrap gap-2'>
                {course.teacher?.name ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] ${panelInset} px-2.5 py-1 text-[11px] font-semibold ${textSecondary}`}
                  >
                    <UserRound size={12} />
                    {course.teacher.name}
                  </span>
                ) : null}
                <span
                  className={`inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] ${panelInset} px-2.5 py-1 text-[11px] font-semibold ${textSecondary}`}
                >
                  <Layers size={12} />
                  {t('CoursesTab.card.groups', { count: groups.length })}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] ${panelInset} px-2.5 py-1 text-[11px] font-semibold ${textSecondary}`}
                >
                  {t('CoursesTab.card.lessonsTotal', { count: course.lessons_count ?? 0 })}
                </span>
              </div>
            </div>
          </button>

          <div className='flex shrink-0 items-center gap-2'>
            <button
              type='button'
              onClick={(event) => {
                event.stopPropagation();
                onEdit();
              }}
              className={`${btnSecondary} text-xs`}
              title={t('CoursesTab.edit')}
            >
              <Pencil size={14} />
            </button>
            <button
              type='button'
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
              className={`${btnSecondary} text-xs text-red-600 hover:border-red-200 hover:bg-red-50 dark:text-red-400 dark:hover:border-red-800/60 dark:hover:bg-red-950/40`}
              title={
                canDelete
                  ? t('CoursesTab.deleteCourse.action')
                  : t('CoursesTab.deleteCourse.blockedHint')
              }
            >
              <Trash2 size={14} />
            </button>
            <button
              type='button'
              onClick={onToggle}
              aria-expanded={isOpen}
              className={`${motionChevron} rounded-full p-2 transition-colors ${
                isOpen
                  ? `${motionChevronOpen} bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400`
                  : 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]'
              }`}
            >
              <ChevronDown size={18} />
            </button>
          </div>
        </div>

        <Collapsible open={isOpen}>
          <div className='border-t border-[var(--color-border-subtle)] bg-[var(--color-border-subtle)] px-5 py-5'>
            {groups.length > 0 ? (
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
                {groups.map((group) => (
                  <CourseGroupCard
                    key={group.group_course_id}
                    group={group}
                    onArchive={() => {
                      const row = course.group_courses?.find(
                        (item) => item.id === group.group_course_id,
                      );
                      if (row) {
                        onArchiveGroupCourse(row);
                      }
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className='rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-6 py-10 text-center'>
                <p className={`text-sm font-semibold ${textSecondary}`}>
                  {t('CoursesTab.card.noGroups')}
                </p>
                <p className={`mt-1 text-xs ${muted}`}>{t('CoursesTab.card.noGroupsHint')}</p>
              </div>
            )}
          </div>
        </Collapsible>
      </div>
    </article>
  );
}
