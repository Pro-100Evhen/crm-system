import { useEffect, useMemo, useState } from 'react';

import {
  ACTIVITY_LOG_EVENT_FILTERS,
  ACTIVITY_LOG_SUBJECT_FILTERS,
  type ActivityLogEventFilter,
  type ActivityLogSubjectFilter,
} from '@/features/admin/config/activityLogsPageConfig';
import { useActivityLogs } from '@/hooks/queries/useActivityLogs';
import type { ActivityLog } from '@/types/activityLog';

const SEARCH_DEBOUNCE_MS = 350;

export function useActivityLogsPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [eventFilter, setEventFilter] = useState<ActivityLogEventFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<ActivityLogSubjectFilter>('all');
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      page,
      search: searchQuery || undefined,
      event: eventFilter,
      subject: subjectFilter,
    }),
    [page, searchQuery, eventFilter, subjectFilter],
  );

  const { data, isLoading, isFetching, isPending } = useActivityLogs(queryParams);

  const logs = data?.logs ?? [];
  const pagination = data?.pagination ?? null;

  const hasActiveFilters = searchQuery !== '' || eventFilter !== 'all' || subjectFilter !== 'all';

  const clearFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setEventFilter('all');
    setSubjectFilter('all');
    setPage(1);
  };

  const handleEventFilterChange = (value: ActivityLogEventFilter) => {
    setEventFilter(value);
    setPage(1);
  };

  const handleSubjectFilterChange = (value: ActivityLogSubjectFilter) => {
    setSubjectFilter(value);
    setPage(1);
  };

  return {
    page,
    setPage,
    searchInput,
    setSearchInput,
    eventFilter,
    setEventFilter: handleEventFilterChange,
    subjectFilter,
    setSubjectFilter: handleSubjectFilterChange,
    eventFilterOptions: ACTIVITY_LOG_EVENT_FILTERS,
    subjectFilterOptions: ACTIVITY_LOG_SUBJECT_FILTERS,
    selectedLog,
    setSelectedLog,
    logs,
    pagination,
    isLoading: isLoading || isFetching,
    isInitialLoading: (isLoading || isPending) && data === undefined && !hasActiveFilters,
    hasActiveFilters,
    clearFilters,
    resultCount: pagination?.total ?? logs.length,
  };
}
