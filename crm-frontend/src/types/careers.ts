import type { ApiSuccessResponse } from '@/types/auth';

export interface JobVacancy {
  id: number;
  title: string;
  description: string;
  requirements: string | null;
  is_published?: boolean;
  applications_count?: number;
  pending_applications_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface JobApplication {
  id: number;
  job_vacancy_id: number;
  vacancy?: { id: number; title: string };
  name: string;
  email: string;
  phone: string | null;
  cover_letter: string;
  cv_original_name: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string | null;
}

export interface JobVacancyFormPayload {
  title: string;
  description: string;
  requirements?: string | null;
  is_published?: boolean;
}

export type JobVacanciesResponse = ApiSuccessResponse<JobVacancy[]>;
export type JobApplicationsResponse = ApiSuccessResponse<JobApplication[]>;
