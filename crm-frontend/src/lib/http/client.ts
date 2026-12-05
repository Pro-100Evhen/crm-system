import axios from 'axios';
import { API_BASE_URL } from '@/config/env';
import { dispatchAuthUnauthorized } from '@/lib/authRedirect';
import { isPasswordResetRequiredError } from '@/errors/passwordResetErrors';
import { shouldShowForbiddenNotify } from '@/lib/http/forbiddenNotifyThrottle';
import { setupHttpLogging } from '@/lib/http/httpLogger';
import i18n from '@/i18n';
import { notify } from '@/utils/notify';

function readCookie(name: string): string | null {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    const token = parts.pop()?.split(';').shift();
    return token ? decodeURIComponent(token) : null;
  }
  return null;
}

export function getApiAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  const xsrfToken = readCookie('XSRF-TOKEN');
  if (xsrfToken) {
    headers['X-XSRF-TOKEN'] = xsrfToken;
  }

  return headers;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

setupHttpLogging(api);

api.interceptors.request.use(
  (config) => {
    const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData;
    const authHeaders = getApiAuthHeaders();
    Object.entries(authHeaders).forEach(([key, value]) => {
      if (isFormData && key === 'Content-Type') {
        return;
      }
      config.headers.set(key, value);
    });
    if (isFormData) {
      config.headers.delete('Content-Type');
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!axios.isAxiosError(error) || !error.config) {
      return Promise.reject(error);
    }

    const cfg = error.config as typeof error.config & { _csrfRetry?: boolean };

    if (error.response?.status === 419 && !cfg._csrfRetry) {
      cfg._csrfRetry = true;
      await api.get('/sanctum/csrf-cookie');
      return api.request(cfg);
    }

    const status = error.response?.status;

    if (status === 401) {
      dispatchAuthUnauthorized();
      return Promise.reject(error);
    }

    if (status === 403) {
      if (error.config?.skip403Notify || isPasswordResetRequiredError(error)) {
        return Promise.reject(error);
      }

      if (shouldShowForbiddenNotify()) {
        const data = error.response?.data as { message?: string } | undefined;
        notify(data?.message ?? i18n.t('errors.common.forbidden'), 'error');
      }
    }

    return Promise.reject(error);
  },
);
