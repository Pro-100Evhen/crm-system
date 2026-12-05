import axios from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  isPasswordResetRequiredError,
  isPasswordResetRequiredMessage,
  PASSWORD_RESET_REQUIRED_MESSAGE,
} from '@/errors/passwordResetErrors';

describe('passwordResetErrors', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('detects the backend password reset message', () => {
    expect(isPasswordResetRequiredMessage(PASSWORD_RESET_REQUIRED_MESSAGE)).toBe(true);
  });

  it('detects password reset 403 responses', () => {
    const error = {
      isAxiosError: true,
      response: {
        status: 403,
        data: { message: PASSWORD_RESET_REQUIRED_MESSAGE },
      },
      message: 'Request failed with status code 403',
    };

    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

    expect(isPasswordResetRequiredError(error)).toBe(true);
  });
});
