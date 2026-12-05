import { CalendarDays, ChevronDown, Mail, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Collapsible from '@/components/ui/Collapsible';
import GroupRosterManagement from '@/features/admin/components/groups/GroupRosterManagement';
import {
  groupStatusClassName,
  groupStatusLabel,
  initialsFromName,
} from '@/features/admin/lib/adminFormatters';
import {
  countActiveGroups,
  formatTeacherHours,
  groupFillPercent,
} from '@/features/admin/lib/teacherFormatters';
import type { Group, Teacher } from '@/types/admin';
import { motionChevron, motionChevronOpen, motionExpanded, motionProgress } from '@/styles/motion';
import { cardInteractive, muted, textPrimary } from '@/styles/theme';

interface TeacherCardProps {
  teacher: Teacher;
  isOpen: boolean;
  onToggle: () => void;
  onOpenSchedule: (teacherId: string, groupId?: string) => void;
}

function GroupCard({
  group,
  onOpenSchedule,
  teacherId,
}: {
  group: Group;
  teacherId: string;
  onOpenSchedule: (teacherId: string, groupId?: string) => void;
}) {
  const { t } = useTranslation();
  const [rosterOpen, setRosterOpen] = useState(false);
  const fillPercent = groupFillPercent(group.studentsCount, group.maxStudents);
  const groupId = Number(group.id);

  return (
    <div className={`${cardInteractive} min-w-0 p-4 ${rosterOpen ? 'col-span-full' : ''}`}>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <h5 className={`truncate font-semibold ${textPrimary}`}>{group.name}</h5>
          <p className={`mt-1 text-xs ${muted}`}>
            {t('TeachersTab.group.students', {
              count: group.studentsCount,
              max: group.maxStudents,
            })}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${groupStatusClassName(group.status)}`}
        >
          {groupStatusLabel(group.status, t)}
        </span>
      </div>

      <div className='mt-4 space-y-3'>
        <div>
          <div className='mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500'>
            <span>{t('TeachersTab.group.fill')}</span>
            <span className='shrink-0 tabular-nums'>{fillPercent}%</span>
          </div>
          <p className='mb-1.5 text-[10px] text-slate-400'>{t('TeachersTab.group.fillHint')}</p>
          <div className='h-2 overflow-hidden rounded-full bg-slate-100'>
            <div
              className={`h-full rounded-full bg-blue-600 ${motionProgress}`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className='mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500'>
            <span>{t('TeachersTab.group.progress')}</span>
            <span className='shrink-0 tabular-nums'>{group.progress}%</span>
          </div>
          <p className='mb-1.5 text-[10px] text-slate-400'>{t('TeachersTab.group.progressHint')}</p>
          <div className='h-2 overflow-hidden rounded-full bg-slate-100'>
            <div
              className={`h-full rounded-full bg-emerald-500 ${motionProgress}`}
              style={{ width: `${group.progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className='mt-4 flex flex-wrap gap-2'>
        <button
          type='button'
          onClick={() => onOpenSchedule(teacherId, group.id)}
          className='inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-600 hover:text-white'
        >
          <CalendarDays size={14} />
          {t('TeachersTab.btn')}
        </button>
        <button
          type='button'
          onClick={() => setRosterOpen((open) => !open)}
          className='inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:bg-[var(--color-surface-elevated)]'
        >
          <Users size={14} />
          {rosterOpen ? t('TeachersTab.group.hideStudents') : t('TeachersTab.group.manageStudents')}
        </button>
      </div>

      <Collapsible open={rosterOpen} lazy>
        <div className='mt-4 min-w-0 border-t border-[var(--color-border-subtle)] pt-4'>
          <GroupRosterManagement
            groupId={groupId}
            maxStudents={group.maxStudents}
            enabled={rosterOpen}
            embedded
          />
        </div>
      </Collapsible>
    </div>
  );
}

export default function TeacherCard({
  teacher,
  isOpen,
  onToggle,
  onOpenSchedule,
}: TeacherCardProps) {
  const { t } = useTranslation();
  const activeGroups = countActiveGroups(teacher);
  const plannedLoadLabel = formatTeacherHours(teacher.weeklyLoad);
  const actualHoursLabel = formatTeacherHours(teacher.hoursThisWeek);

  return (
    <article className={`${cardInteractive} overflow-hidden ${isOpen ? motionExpanded : ''}`}>
      <div className='flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between'>
        <button
          type='button'
          onClick={onToggle}
          aria-expanded={isOpen}
          className='flex min-w-0 flex-1 cursor-pointer items-start gap-4 text-left'
        >
          <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-lg font-bold text-white shadow-sm'>
            {initialsFromName(teacher.name)}
          </div>

          <div className='min-w-0 flex-1'>
            <div className='flex flex-wrap items-center gap-2'>
              <h4 className='truncate text-lg font-bold text-slate-900'>{teacher.name}</h4>
              <span className='rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600'>
                {teacher.role}
              </span>
            </div>
            <p className='mt-1 flex items-center gap-1.5 text-xs text-slate-500'>
              <Mail size={12} />
              <span className='truncate'>{teacher.email}</span>
            </p>

            <div className='mt-3 flex flex-wrap gap-2'>
              <span className='inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600'>
                <Users size={12} />
                {t('TeachersTab.card.groups', { count: teacher.groups.length })}
              </span>
              <span className='inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600'>
                {t('TeachersTab.card.students', { count: teacher.totalStudents })}
              </span>
              <span className='inline-flex items-center gap-1 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700'>
                {t('TeachersTab.card.hoursWeek', { hours: actualHoursLabel })}
              </span>
            </div>
          </div>
        </button>

        <div className='flex shrink-0 flex-wrap items-center gap-3 lg:justify-end'>
          <div className='w-full min-w-0 sm:min-w-[10rem] sm:w-auto rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5'>
            <p className='text-[10px] font-bold uppercase tracking-wide text-slate-500'>
              {t('TeachersTab.card.loadTitle')}
            </p>
            <p className='mt-0.5 text-[10px] text-slate-400'>{t('TeachersTab.card.loadPeriod')}</p>
            <p className='mt-2 text-2xl font-bold tabular-nums text-slate-900'>
              {plannedLoadLabel}
              <span className='ml-1 text-sm font-semibold text-slate-500'>
                {t('TeachersTab.card.hoursShort')}
              </span>
            </p>
            <p className='mt-1 text-[10px] leading-snug text-slate-500'>
              {t('TeachersTab.card.plannedLoadHint', {
                hours: actualHoursLabel,
                count: activeGroups,
              })}
            </p>
          </div>

          <button
            type='button'
            onClick={() => onOpenSchedule(teacher.id)}
            className='inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700'
          >
            <CalendarDays size={14} />
            {t('TeachersTab.card.schedule')}
          </button>

          <button
            type='button'
            onClick={onToggle}
            aria-expanded={isOpen}
            className={`${motionChevron} rounded-full p-2 transition-colors ${
              isOpen
                ? `${motionChevronOpen} bg-blue-100 text-blue-600`
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            <ChevronDown size={18} />
          </button>
        </div>
      </div>

      <Collapsible open={isOpen}>
        <div className='min-w-0 border-t border-slate-100 bg-slate-50/80 px-3 py-5 sm:px-5'>
          {teacher.groups.length > 0 ? (
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
              {teacher.groups.map((group) => (
                <GroupCard
                  key={group.id}
                  group={group}
                  teacherId={teacher.id}
                  onOpenSchedule={onOpenSchedule}
                />
              ))}
            </div>
          ) : (
            <div className='rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center'>
              <p className='text-sm font-semibold text-slate-700'>
                {t('TeachersTab.card.noGroups')}
              </p>
              <p className='mt-1 text-xs text-slate-500'>{t('TeachersTab.card.noGroupsHint')}</p>
            </div>
          )}
        </div>
      </Collapsible>
    </article>
  );
}
