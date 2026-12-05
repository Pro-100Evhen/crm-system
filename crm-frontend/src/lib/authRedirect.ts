export const AUTH_UNAUTHORIZED_EVENT = 'crm:auth:unauthorized';

export function dispatchAuthUnauthorized(): void {
  window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
}
