import type { ScheduleLessonSearchFilters } from '@/utils/scheduleLessonFilters';

export type ScheduleSearchOptionsSource = 'month' | 'dayOfMonth' | 'weekday' | 'hour';

export interface ScheduleSearchFilterFieldDef {
  id: string;
  field: keyof ScheduleLessonSearchFilters;
  labelKey: string;
  placeholderKey: string;
  optionsSource: ScheduleSearchOptionsSource;
}

export const SCHEDULE_SEARCH_FILTER_FIELDS: ScheduleSearchFilterFieldDef[] = [
  {
    id: 'search-month',
    field: 'month',
    labelKey: 'Schedule.search.month',
    placeholderKey: 'Schedule.search.anyMonth',
    optionsSource: 'month',
  },
  {
    id: 'search-day',
    field: 'dayOfMonth',
    labelKey: 'Schedule.search.dayOfMonth',
    placeholderKey: 'Schedule.search.anyDay',
    optionsSource: 'dayOfMonth',
  },
  {
    id: 'search-weekday',
    field: 'weekday',
    labelKey: 'Schedule.search.weekday',
    placeholderKey: 'Schedule.search.anyWeekday',
    optionsSource: 'weekday',
  },
  {
    id: 'search-hour',
    field: 'hour',
    labelKey: 'Schedule.search.hour',
    placeholderKey: 'Schedule.search.anyHour',
    optionsSource: 'hour',
  },
];
