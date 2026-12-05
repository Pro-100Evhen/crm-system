const FORBIDDEN_NOTIFY_COOLDOWN_MS = 30_000;

let lastForbiddenNotifyAt = 0;

export function shouldShowForbiddenNotify(): boolean {
  const now = Date.now();

  if (now - lastForbiddenNotifyAt < FORBIDDEN_NOTIFY_COOLDOWN_MS) {
    return false;
  }

  lastForbiddenNotifyAt = now;

  return true;
}

export function resetForbiddenNotifyThrottle(): void {
  lastForbiddenNotifyAt = 0;
}
