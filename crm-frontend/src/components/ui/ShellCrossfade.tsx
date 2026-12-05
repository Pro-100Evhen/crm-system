import type { ReactNode } from 'react';
import LoadingCrossfade from '@/components/ui/LoadingCrossfade';
import type { LoadingShellState } from '@/hooks/useFirstVisitSkeleton';

interface ShellCrossfadeProps extends LoadingShellState {
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
}

export default function ShellCrossfade({
  showSkeleton,
  skeletonVisible,
  mountContent,
  contentVisible,
  skeleton,
  children,
  className = 'relative flex-1 flex flex-col min-h-0',
}: ShellCrossfadeProps) {
  return (
    <LoadingCrossfade
      showSkeleton={showSkeleton}
      skeletonVisible={skeletonVisible}
      mountContent={mountContent}
      contentVisible={contentVisible}
      skeleton={skeleton}
      className={className}
      variant='shell'
    >
      {children}
    </LoadingCrossfade>
  );
}
