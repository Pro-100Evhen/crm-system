import axios from 'axios';
import { API_BASE_URL } from '@/config/env';
import type { JobApplication, JobVacanciesResponse, JobVacancy } from '@/types/careers';
import type { ApiSuccessResponse } from '@/types/auth';
import { api } from './client';

const publicApi = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: 'application/json' },
});

export async function fetchPublishedVacancies(): Promise<JobVacancy[]> {
  const { data } = await publicApi.get<JobVacanciesResponse>('/api/vacancies');
  return data.data ?? [];
}

export async function fetchPublishedVacancy(id: number): Promise<JobVacancy> {
  const { data } = await publicApi.get<ApiSuccessResponse<JobVacancy>>(`/api/vacancies/${id}`);
  return data.data;
}

export interface SubmitJobApplicationPayload {
  name: string;
  email: string;
  phone?: string;
  cover_letter: string;
  cv: File;
}

export async function submitJobApplication(
  vacancyId: number,
  payload: SubmitJobApplicationPayload,
): Promise<{ message: string; data: JobApplication }> {
  const formData = new FormData();
  formData.append('name', payload.name);
  formData.append('email', payload.email);
  if (payload.phone?.trim()) {
    formData.append('phone', payload.phone.trim());
  }
  formData.append('cover_letter', payload.cover_letter);
  formData.append('cv', payload.cv);

  await api.get('/sanctum/csrf-cookie');

  const { data } = await api.post<ApiSuccessResponse<JobApplication>>(
    `/api/vacancies/${vacancyId}/applications`,
    formData,
  );

  return { message: data.message ?? 'Заявку надіслано.', data: data.data };
}
