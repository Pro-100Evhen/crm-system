import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { mapAttendanceSeriesToChart } from '@/features/admin/lib/attendanceChartData';
import {
  buildAttendancePageLabels,
  formatAttendanceRate,
} from '@/features/admin/lib/attendancePageLabels';
import { getApiErrorMessage } from '@/errors';
import { useAttendanceAnalytics } from '@/hooks/queries/useAttendanceAnalytics';
import { useScheduleMeta } from '@/hooks/queries/useLessons';
import { createLogger } from '@/lib/logger';
import type { AttendanceAnalyticsQueryParams, AttendancePeriod } from '@/types/attendanceAnalytics';
import type { Lesson } from '@/types/schedule';
import {
  buildProfitQueryParams,
  defaultCustomRange,
  formatChangePercent,
  formatProfitPeriodLabel,
  profitAnchorForPeriod,
  shiftProfitAnchor,
} from '@/utils/profitPeriod';

const attendanceLog = createLogger('Attendance');

export function useAttendancePage() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<AttendancePeriod>('month');
  const [anchor, setAnchor] = useState(() => profitAnchorForPeriod('month', new Date()));
  const [customRange, setCustomRange] = useState(() => defaultCustomRange(new Date()));
  const [groupId, setGroupId] = useState<number | ''>('');
  const [teacherId, setTeacherId] = useState<number | ''>('');
  const [courseId, setCourseId] = useState<number | ''>('');
  const [journalLesson, setJournalLesson] = useState<Lesson | null>(null);

  const periodParams = useMemo(
    () => buildProfitQueryParams(period, anchor, period === 'custom' ? customRange : undefined),
    [period, anchor, customRange],
  );

  const queryParams = useMemo<AttendanceAnalyticsQueryParams>(
    () => ({
      ...periodParams,
      ...(groupId !== '' ? { group_id: groupId } : {}),
      ...(teacherId !== '' ? { teacher_id: teacherId } : {}),
      ...(courseId !== '' ? { course_id: courseId } : {}),
    }),
    [periodParams, groupId, teacherId, courseId],
  );

  const { data, isLoading, isFetching, isError, error } = useAttendanceAnalytics(queryParams);
  const { data: scheduleMeta } = useScheduleMeta();
  const labels = useMemo(() => buildAttendancePageLabels(t), [t]);

  useEffect(() => {
    if (isError && error) {
      attendanceLog.error('failed to load attendance analytics', { error });
    }
  }, [isError, error]);

  const periodLabel = useMemo(() => {
    if (!data) {
      return '';
    }
    return formatProfitPeriodLabel(data.period, data.from, data.to);
  }, [data]);

  const chartPoints = useMemo(() => mapAttendanceSeriesToChart(data?.series ?? []), [data?.series]);
  const summary = data?.summary;
  const alerts = data?.alerts;
  const breakdownGroups = data?.breakdown.groups ?? [];

  const shiftAnchor = (direction: -1 | 1) => {
    setAnchor((current) => shiftProfitAnchor(period, current, direction));
  };

  const handlePeriodChange = (nextPeriod: AttendancePeriod) => {
    setPeriod(nextPeriod);
  };

  const resetAnchorToToday = () => {
    const today = new Date();
    setAnchor(profitAnchorForPeriod(period, today));
    if (period === 'custom') {
      setCustomRange(defaultCustomRange(today));
    }
  };

  const applyGroupFilter = (nextGroupId: number | '') => {
    setGroupId(nextGroupId);
  };

  const journalFilters = useMemo(
    () => ({
      sort: 'desc' as const,
      only_past: true,
      exclude_cancelled: true,
      from: data?.from,
      to: data?.to,
      ...(groupId !== '' ? { group_id: groupId } : {}),
      ...(teacherId !== '' ? { teacher_id: teacherId } : {}),
      ...(courseId !== '' ? { course_id: courseId } : {}),
    }),
    [data?.from, data?.to, groupId, teacherId, courseId],
  );

  const page = {
    t,
    labels,
    period: {
      value: period,
      setPeriod: handlePeriodChange,
      anchor,
      customRange,
      setCustomRange,
      shiftAnchor,
      resetAnchorToToday,
      periodLabel,
      periodLabels: labels.period,
      customRangeLabels: labels.customRange,
    },
    scope: {
      values: { groupId, teacherId, courseId },
      handlers: {
        onGroupChange: setGroupId,
        onTeacherChange: setTeacherId,
        onCourseChange: setCourseId,
      },
      options: {
        group: (scheduleMeta?.groups ?? []).map((group) => ({
          value: group.id,
          label: group.name,
        })),
        teacher: (scheduleMeta?.teachers ?? []).map((teacher) => ({
          value: teacher.id,
          label: teacher.name,
        })),
        course: (scheduleMeta?.courses ?? []).map((course) => ({
          value: course.id,
          label: course.name,
        })),
      },
      labels: labels.scope,
      applyGroupFilter,
    },
    analytics: {
      data,
      isLoading,
      isFetching,
      errorMessage: isError
        ? getApiErrorMessage(error, t('Attendance.loadError', 'Не вдалося завантажити дані'))
        : null,
      summary: {
        rateLabel: formatAttendanceRate(summary?.rate),
        attendedLabel: summary ? `${summary.attended} / ${summary.total}` : '—',
        incompleteLabel: summary != null ? String(summary.incomplete_journals) : '—',
        changeLabel: summary ? formatChangePercent(summary.change_percent) : '—',
        changePositive: (summary?.change_percent ?? 0) >= 0,
        labels: labels.summary,
      },
      chart: {
        points: chartPoints,
        emptyLabel: t('Attendance.chartEmpty', 'Немає даних за цей період'),
        rateLabel: labels.summary.rate,
      },
      alerts: {
        items: alerts,
        thresholds: data?.thresholds,
        scopeActive: data?.filters.scope_active ?? false,
        labels: labels.alerts,
      },
      breakdown: {
        groups: breakdownGroups,
        labels: labels.breakdown,
      },
    },
    journals: {
      filters: journalFilters,
      labels: labels.journals,
      lesson: journalLesson,
      setLesson: setJournalLesson,
    },
  };

  return page;
}

export type UseAttendancePageReturn = ReturnType<typeof useAttendancePage>;
