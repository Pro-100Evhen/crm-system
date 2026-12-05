import { useEffect, useRef, useState } from 'react';
import { LOADING_REVEAL_DELAY_MS, LOADING_REVEAL_FADE_MS } from '@/styles/motion';

export {
  LOADING_REVEAL_DELAY_MS,
  SECTION_ENTRY_DELAY_MS,
  LOADING_REVEAL_FADE_MS,
} from '@/styles/motion';

export type LoadingRevealPhase = 'loading' | 'waiting' | 'fading' | 'ready';

export interface LoadingShellState {
  phase: LoadingRevealPhase;
  showSkeleton: boolean;
  skeletonVisible: boolean;
  mountContent: boolean;
  contentVisible: boolean;
  showProgressBar: boolean;
  progressComplete: boolean;
}

interface LoadingRevealOptions {
  startWithLoading?: boolean;
}

export function useLoadingReveal(
  isLoading: boolean,
  delayMs = LOADING_REVEAL_DELAY_MS,
  options?: LoadingRevealOptions,
): LoadingShellState {
  const initialLoading = Boolean(options?.startWithLoading || isLoading);
  const [phase, setPhase] = useState<LoadingRevealPhase>(() =>
    initialLoading ? 'loading' : 'ready',
  );
  const hadLoadingRef = useRef(initialLoading);

  useEffect(() => {
    if (isLoading) {
      hadLoadingRef.current = true;
      setPhase('loading');
      return;
    }

    if (!hadLoadingRef.current) {
      setPhase('ready');
      return;
    }

    setPhase('waiting');
    const waitTimer = window.setTimeout(() => setPhase('fading'), delayMs);
    return () => window.clearTimeout(waitTimer);
  }, [isLoading, delayMs]);

  useEffect(() => {
    if (phase !== 'fading') return;
    const fadeTimer = window.setTimeout(() => {
      setPhase('ready');
      hadLoadingRef.current = false;
    }, LOADING_REVEAL_FADE_MS);
    return () => window.clearTimeout(fadeTimer);
  }, [phase]);

  const showSkeleton = phase === 'loading' || phase === 'waiting' || phase === 'fading';
  const skeletonVisible = phase !== 'fading' && phase !== 'ready';
  const mountContent = phase === 'waiting' || phase === 'fading' || phase === 'ready';
  const contentVisible = phase === 'fading' || phase === 'ready';

  return {
    phase,
    showSkeleton,
    skeletonVisible,
    mountContent,
    contentVisible,
    showProgressBar: phase !== 'ready',
    progressComplete: phase === 'waiting' || phase === 'fading',
  };
}
