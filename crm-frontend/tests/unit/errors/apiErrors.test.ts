import { describe, expect, it } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { getApiErrorMessage } from '@/errors/parseApiError';
import { getValidationFieldErrors } from '@/errors/validationErrors';
import { isChatLeftForbiddenError } from '@/errors/chatErrors';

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

describe('errors/parseApiError', () => {
  it('returns first Laravel validation error', () => {
    expect(getApiErrorMessage(axiosError(422, { errors: { email: ['Invalid'] } }), 'fb')).toBe(
      'Invalid',
    );
  });

  it('returns message field from API', () => {
    expect(getApiErrorMessage(axiosError(400, { message: 'Forbidden' }), 'fb')).toBe('Forbidden');
  });

  it('returns error field when message absent', () => {
    expect(getApiErrorMessage(axiosError(500, { error: 'Server error' }), 'fb')).toBe(
      'Server error',
    );
  });

  it('returns network message for Network Error', () => {
    const error = new AxiosError('Network Error');
    expect(getApiErrorMessage(error, 'fb')).toContain('з’єднання');
  });

  it('returns fallback for non-axios errors', () => {
    expect(getApiErrorMessage(new Error('x'), 'fallback')).toBe('fallback');
  });
});

describe('errors/validationErrors', () => {
  it('maps first message per field', () => {
    expect(
      getValidationFieldErrors(axiosError(422, { errors: { name: ['Required'], email: ['Bad'] } })),
    ).toEqual({ name: 'Required', email: 'Bad' });
  });

  it('returns empty object for non-axios errors', () => {
    expect(getValidationFieldErrors(new Error('x'))).toEqual({});
  });
});

describe('errors/chatErrors', () => {
  it('detects chat-left 403 by Ukrainian message', () => {
    expect(isChatLeftForbiddenError(axiosError(403, { message: 'Ви покинули чат' }))).toBe(true);
  });

  it('detects chat-left 403 by English message', () => {
    expect(isChatLeftForbiddenError(axiosError(403, { message: 'You left the chat' }))).toBe(true);
  });

  it('returns false for other status codes', () => {
    expect(isChatLeftForbiddenError(axiosError(401, { message: 'Ви покинули чат' }))).toBe(false);
  });
});
