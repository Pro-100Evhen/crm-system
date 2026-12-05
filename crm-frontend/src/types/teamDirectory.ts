export interface TeamDirectoryUser {
  id: number;
  name: string;
  email: string;
  status: string;
  avatar_url: string | null;
  phone: string | null;
  roles: string[];
  specialization: string | null;
  weekly_load: number;
  active_groups_count: number;
  is_online: boolean;
  last_seen_at: string | null;
  profile_updated_at: string | null;
  presence_status?: string;
  presence_note?: string | null;
}

export interface TeamDirectorySummary {
  total: number;
  online: number;
  offline: number;
  reachable_now: number;
  by_presence: Record<string, number>;
  by_role: Record<string, number>;
}

export interface TeamDirectoryPayload {
  summary: TeamDirectorySummary;
  users: TeamDirectoryUser[];
}

export interface TeamDirectoryQueryParams {
  search?: string;
  role?: string;
  presence?: string;
  online?: 'online' | 'offline';
}

export const TEAM_DIRECTORY_ROLES = ['admin', 'teacher', 'manager'] as const;

export type TeamDirectoryRole = (typeof TEAM_DIRECTORY_ROLES)[number];

export const TEAM_DIRECTORY_ROLE_LABEL_KEYS: Record<TeamDirectoryRole, string> = {
  admin: 'TeamDirectory.roles.admin',
  teacher: 'TeamDirectory.roles.teacher',
  manager: 'TeamDirectory.roles.manager',
};

export const TEAM_DIRECTORY_ONLINE_FILTERS = ['online', 'offline'] as const;

export type TeamDirectoryOnlineFilter = (typeof TEAM_DIRECTORY_ONLINE_FILTERS)[number];

export const TEAM_DIRECTORY_ONLINE_FILTER_LABEL_KEYS: Record<TeamDirectoryOnlineFilter, string> = {
  online: 'TeamDirectory.filterOnline',
  offline: 'TeamDirectory.filterOffline',
};

export const TEAM_DIRECTORY_SORT_OPTIONS = ['name', 'online_first', 'recently_active'] as const;

export type TeamDirectorySort = (typeof TEAM_DIRECTORY_SORT_OPTIONS)[number];

export const TEAM_DIRECTORY_SORT_LABEL_KEYS: Record<TeamDirectorySort, string> = {
  name: 'TeamDirectory.sortName',
  online_first: 'TeamDirectory.sortOnlineFirst',
  recently_active: 'TeamDirectory.sortRecentlyActive',
};

export const TEAM_DIRECTORY_REACHABLE_PRESENCE = ['available', 'in_meeting'] as const;
