import { describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { resolveLoginError } from '@/features/auth/lib/resolveLoginError';

function axiosError(status: number, data: unknown): AxiosError {
  const error = new AxiosError('Request failed');
  error.response = {
    status,
    data,
    statusText: 'Error',
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
  return error;
}

const t = vi.fn((key: string) => `i18n:${key}`);

describe('resolveLoginError', () => {
  it('maps pending account message to i18n key', () => {
    const result = resolveLoginError(
      axiosError(422, {
        errors: { email: ['Ваш аккаунт очікує перевірки адміністратором'] },
      }),
      'fallback',
      t,
    );

    expect(result).toEqual({
      message: 'i18n:Login.errorPending',
      kind: 'pending',
    });
  });

  it('maps rejected account message to i18n key', () => {
    const result = resolveLoginError(
      axiosError(422, {
        errors: {
          email: ['Вашу заявку відхилено. Ви можете зареєструватися повторно.'],
        },
      }),
      'fallback',
      t,
    );

    expect(result.kind).toBe('rejected');
    expect(result.message).toBe('i18n:Login.errorRejected');
  });

  it('returns generic message for unknown errors', () => {
    const result = resolveLoginError(
      axiosError(422, { errors: { email: ['Невірні облікові дані.'] } }),
      'fallback',
      t,
    );

    expect(result).toEqual({
      message: 'Невірні облікові дані.',
      kind: 'generic',
    });
  });
});
