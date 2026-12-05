import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  resetForbiddenNotifyThrottle,
  shouldShowForbiddenNotify,
} from '@/lib/http/forbiddenNotifyThrottle';

describe('forbiddenNotifyThrottle', () => {
  afterEach(() => {
    resetForbiddenNotifyThrottle();
    vi.useRealTimers();
  });

  it('allows the first notification', () => {
    expect(shouldShowForbiddenNotify()).toBe(true);
  });

  it('blocks repeated notifications within 30 seconds', () => {
    vi.useFakeTimers();

    expect(shouldShowForbiddenNotify()).toBe(true);
    expect(shouldShowForbiddenNotify()).toBe(false);
    expect(shouldShowForbiddenNotify()).toBe(false);

    vi.advanceTimersByTime(29_999);
    expect(shouldShowForbiddenNotify()).toBe(false);

    vi.advanceTimersByTime(1);
    expect(shouldShowForbiddenNotify()).toBe(true);
  });
});
