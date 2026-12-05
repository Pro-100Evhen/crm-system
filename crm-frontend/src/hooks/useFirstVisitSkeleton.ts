import { useEffect, useMemo, useState } from 'react';
import {
  hasSeenSkeleton,
  markSkeletonSeen,
  type SkeletonSection,
} from '@/utils/firstVisitSkeleton';
import { consumeSectionEntry, type SectionEntryTarget } from '@/utils/sectionEntry';
import {
  useLoadingReveal,
  LOADING_REVEAL_DELAY_MS,
  SECTION_ENTRY_DELAY_MS,
  type LoadingShellState,
} from '@/hooks/useLoadingReveal';

export type { LoadingShellState };

const SEEN_STATE: LoadingShellState = {
  phase: 'ready' as const,
  showSkeleton: false,
  skeletonVisible: false,
  mountContent: true,
  contentVisible: true,
  showProgressBar: false,
  progressComplete: true,
};

/** Скелетон + progress bar при першому відкритті або переході з головної. */
export function useFirstVisitSkeleton(
  section: SkeletonSection,
  isLoading: boolean,
  entrySection?: SectionEntryTarget,
): LoadingShellState {
  const alreadySeen = useMemo(() => hasSeenSkeleton(section), [section]);
  const [entryFromHome] = useState(() =>
    entrySection ? consumeSectionEntry() === entrySection : false,
  );

  const shouldAnimate = !alreadySeen || entryFromHome;
  const delayMs = alreadySeen && entryFromHome ? SECTION_ENTRY_DELAY_MS : LOADING_REVEAL_DELAY_MS;
  const startWithLoading = shouldAnimate && entryFromHome && !isLoading;

  const reveal = useLoadingReveal(shouldAnimate ? isLoading : false, delayMs, { startWithLoading });

  useEffect(() => {
    if (!alreadySeen && reveal.contentVisible) {
      markSkeletonSeen(section);
    }
  }, [alreadySeen, reveal.contentVisible, section]);

  if (!shouldAnimate) {
    return SEEN_STATE;
  }

  return reveal;
}
