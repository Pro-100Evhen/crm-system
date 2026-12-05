import axios from 'axios';

export function getApiErrorMessage(error: unknown, fallback = 'Сталася помилка'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string;
          error?: string;
          errors?: Record<string, string[]>;
        }
      | undefined;

    if (data?.errors) {
      const firstFieldError = Object.values(data.errors).flat().find(Boolean);
      if (firstFieldError) {
        return firstFieldError;
      }
    }

    if (typeof data?.message === 'string' && data.message.length > 0) {
      return data.message;
    }
    if (typeof data?.error === 'string' && data.error.length > 0) {
      return data.error;
    }
    if (error.message === 'Network Error') {
      return 'Немає з’єднання з сервером. Перевірте мережу або спробуйте пізніше.';
    }
  }
  return fallback;
}
