export type SkeletonSection = 'admin-dashboard' | 'teacher-dashboard' | 'teacher-schedule';

const PREFIX = 'crm:skeleton-seen:';

export function hasSeenSkeleton(section: SkeletonSection): boolean {
  try {
    return sessionStorage.getItem(`${PREFIX}${section}`) === '1';
  } catch {
    return false;
  }
}

export function markSkeletonSeen(section: SkeletonSection): void {
  try {
    sessionStorage.setItem(`${PREFIX}${section}`, '1');
  } catch {
    /* ignore */
  }
}
