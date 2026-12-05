export const USER_PRESENCE_STATUSES = [
  'available',
  'away',
  'vacation',
  'commuting',
  'dnd',
  'in_meeting',
] as const;

export type UserPresenceStatus = (typeof USER_PRESENCE_STATUSES)[number];

export interface UserPresenceMeta {
  labelKey: string;
  dotClass: string;
  badgeClass: string;
}

export const USER_PRESENCE_META: Record<UserPresenceStatus, UserPresenceMeta> = {
  available: {
    labelKey: 'Presence.available',
    dotClass: 'bg-emerald-500',
    badgeClass:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  away: {
    labelKey: 'Presence.away',
    dotClass: 'bg-amber-400',
    badgeClass:
      'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300',
  },
  vacation: {
    labelKey: 'Presence.vacation',
    dotClass: 'bg-sky-500',
    badgeClass:
      'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300',
  },
  commuting: {
    labelKey: 'Presence.commuting',
    dotClass: 'bg-orange-500',
    badgeClass:
      'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-400/30 dark:bg-orange-500/15 dark:text-orange-300',
  },
  dnd: {
    labelKey: 'Presence.dnd',
    dotClass: 'bg-red-500',
    badgeClass:
      'border-red-200 bg-red-50 text-red-700 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-300',
  },
  in_meeting: {
    labelKey: 'Presence.inMeeting',
    dotClass: 'bg-violet-500',
    badgeClass:
      'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-400/30 dark:bg-violet-500/15 dark:text-violet-300',
  },
};

export function normalizePresenceStatus(status: string | null | undefined): UserPresenceStatus {
  if (status && status in USER_PRESENCE_META) {
    return status as UserPresenceStatus;
  }

  return 'available';
}
