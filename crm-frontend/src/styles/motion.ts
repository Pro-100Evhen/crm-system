import type { CSSProperties } from 'react';

/** Duration tokens (ms) — keep in sync with index.css :root */
export const MOTION_DURATION_FAST_MS = 200;
export const MOTION_DURATION_BASE_MS = 320;
export const MOTION_DURATION_BAR_MS = 300;
export const MOTION_DURATION_ENTER_MS = 380;
export const MOTION_DURATION_SLOW_MS = 700;
export const MOTION_STAGGER_STEP_MS = 45;

export const MOTION_COLLAPSIBLE_MS = MOTION_DURATION_BASE_MS;
export const LOADING_REVEAL_FADE_MS = MOTION_DURATION_ENTER_MS;
export const ROUTE_FADE_PAGE_MS = MOTION_DURATION_ENTER_MS;
export const ROUTE_FADE_NESTED_MS = MOTION_DURATION_ENTER_MS;
export const ROUTE_FALLBACK_MS = MOTION_DURATION_ENTER_MS;

export const LOADING_REVEAL_DELAY_MS = 3000;
export const SECTION_ENTRY_DELAY_MS = 800;

export const SKELETON_SHIMMER_MS = 1600;
export const PROGRESS_INDETERMINATE_MS = 1400;

export const TOAST_SUCCESS_MS = 4000;
export const TOAST_ERROR_MS = 5000;
export const TOAST_INFO_MS = 5000;

export const MOTION_EASE_SMOOTH = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';
export const MOTION_EASE_ENTER = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Semantic motion classes — paired with index.css */
export const motionSurfaceEnter = 'surface-enter';
export const motionStaggerItem = 'stagger-item';
export const motionDropdownPop = 'dropdown-pop';
export const motionPageEnter = 'surface-enter';
export const motionCard = 'motion-card';
export const motionCardIcon = 'motion-card-icon';
export const motionCardChevron =
  'motion-card-chevron text-slate-300 dark:text-slate-600 transition-colors duration-200';
export const motionCardTitle = 'motion-card-title text-[var(--color-text-primary)]';
export const motionCardValue = 'motion-card-value text-[var(--color-text-primary)]';
export const motionCardInactive = 'motion-card--inactive';
export const interactiveCursor = 'cursor-pointer';
export const motionRow = 'motion-row';
export const motionProgress = 'motion-progress';
export const motionBarGrow = 'motion-bar-grow';
export const motionBarLabel = 'motion-bar-label';
export const motionFade = 'motion-fade';
export const motionToggle = 'motion-toggle';
export const motionSidebar = 'motion-sidebar';
export const motionChevron = 'collapsible-chevron';
export const motionChevronOpen = 'collapsible-chevron--open';
export const motionExpanded =
  'border-blue-300 ring-2 ring-blue-200/80 dark:border-blue-400/40 dark:ring-blue-400/20';

export function staggerStyle(index: number): CSSProperties {
  return { '--stagger-index': index } as CSSProperties;
}

export function barGrowStyle(index: number, scaleY = 1, opacity = 1): CSSProperties {
  return {
    '--bar-index': index,
    '--bar-scale': scaleY,
    '--bar-opacity': opacity,
  } as CSSProperties;
}

export function barLabelStyle(index: number): CSSProperties {
  return { '--bar-index': index } as CSSProperties;
}
