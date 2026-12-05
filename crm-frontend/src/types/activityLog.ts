export interface LogCauser {
  id: number;
  name?: string | null;
}

export interface LogProperties {
  old?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ActivityLog {
  id: number;
  event: 'created' | 'updated' | 'deleted' | string;
  description: string;
  subject_id: number | string;
  subject_type: string;
  causer?: LogCauser;
  properties: LogProperties;
  created_at: string;
}

export interface ActivityLogPagination {
  total: number;
  last_page: number;
  current_page: number;
  per_page?: number;
  from?: number | null;
  to?: number | null;
  data: ActivityLog[];
}

export interface ActivityLogsQueryParams {
  page: number;
  search?: string;
  event?: string;
  subject?: string;
}
