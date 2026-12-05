export const ACTIVITY_LOG_EVENT_FILTERS = ['all', 'created', 'updated', 'deleted'] as const;
export const ACTIVITY_LOG_SUBJECT_FILTERS = ['all', 'group', 'payment', 'user', 'student'] as const;

export type ActivityLogEventFilter = (typeof ACTIVITY_LOG_EVENT_FILTERS)[number];
export type ActivityLogSubjectFilter = (typeof ACTIVITY_LOG_SUBJECT_FILTERS)[number];
