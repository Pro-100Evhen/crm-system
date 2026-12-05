import { api } from '@/lib/http/client';
import type { User, ApiSuccessResponse } from '@/types/auth';

export interface UpdateProfilePayload {
  name: string;
  email: string;
  phone?: string | null;
  presence_status?: string | null;
  presence_note?: string | null;
  specialization?: string | null;
  weekly_load?: number | null;
}

export interface UpdatePasswordPayload {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface ForcedPasswordUpdate {
  password: string;
  password_confirmation: string;
}

export const updateProfile = (data: UpdateProfilePayload) =>
  api.put<ApiSuccessResponse<User>>('/api/profile/data', data);

export const updatePassword = (data: UpdatePasswordPayload) =>
  api.put<ApiSuccessResponse<null>>('/api/profile/password', data);

export const uploadProfileAvatar = (file: File) => {
  const formData = new FormData();
  formData.append('avatar', file);

  return api.post<ApiSuccessResponse<User>>('/api/profile/avatar', formData);
};

export const removeProfileAvatar = () =>
  api.delete<ApiSuccessResponse<User>>('/api/profile/avatar');

export const forcedStudentPasswordUpdate = (userId: number, data: ForcedPasswordUpdate) =>
  api.patch<ApiSuccessResponse<null>>(`/api/users/${userId}/password`, data);
