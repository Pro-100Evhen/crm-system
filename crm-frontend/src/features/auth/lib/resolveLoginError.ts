import { getApiErrorMessage } from '@/errors/parseApiError';

export type LoginErrorKind = 'pending' | 'rejected' | 'inactive' | 'generic';

const LOGIN_BLOCK_MESSAGE_KEYS: Record<string, LoginErrorKind> = {
  'Ваш аккаунт очікує перевірки адміністратором': 'pending',
  'Вашу заявку відхилено. Ви можете зареєструватися повторно.': 'rejected',
  'Ваш акаунт деактивовано. Зверніться до адміністратора.': 'inactive',
};

const LOGIN_ERROR_I18N_KEYS: Record<Exclude<LoginErrorKind, 'generic'>, string> = {
  pending: 'Login.errorPending',
  rejected: 'Login.errorRejected',
  inactive: 'Login.errorInactive',
};

export function resolveLoginError(
  error: unknown,
  fallback: string,
  t: (key: string) => string,
): { message: string; kind: LoginErrorKind } {
  const raw = getApiErrorMessage(error, fallback);
  const kind = LOGIN_BLOCK_MESSAGE_KEYS[raw] ?? 'generic';

  if (kind === 'generic') {
    return { message: raw, kind };
  }

  return {
    message: t(LOGIN_ERROR_I18N_KEYS[kind]),
    kind,
  };
}
