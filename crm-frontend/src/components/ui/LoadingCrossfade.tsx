import type { ReactNode } from 'react';

interface LoadingCrossfadeProps {
  showSkeleton: boolean;
  skeletonVisible: boolean;
  mountContent: boolean;
  contentVisible: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'shell';
}

export default function LoadingCrossfade({
  showSkeleton,
  skeletonVisible,
  mountContent,
  contentVisible,
  skeleton,
  children,
  className = 'relative w-full min-h-[36rem]',
  variant = 'default',
}: LoadingCrossfadeProps) {
  const isShell = variant === 'shell';
  // Shell: skeleton у потоці документа, поки видимий — інакше header/sidebar стискаються до 0
  // і скелетон «вилазить» за білий блок.
  const skeletonLayerClass = isShell
    ? skeletonVisible
      ? 'relative z-10 w-full'
      : 'absolute inset-0 z-10 pointer-events-none'
    : undefined;
  const contentLayerClass = isShell
    ? contentVisible
      ? 'relative z-0 flex min-h-0 w-full flex-1 flex-col'
      : 'absolute inset-0 flex min-h-0 flex-col overflow-hidden pointer-events-none'
    : contentVisible
      ? 'crossfade-content'
      : 'crossfade-content-pending';

  return (
    <div className={className}>
      {showSkeleton ? (
        <div
          className={`crossfade-layer ${skeletonLayerClass ?? ''} ${
            skeletonVisible ? 'crossfade-visible' : 'crossfade-hidden'
          }`}
          aria-hidden={!skeletonVisible}
        >
          {skeleton}
        </div>
      ) : null}

      {mountContent ? (
        <div
          className={`crossfade-layer ${contentLayerClass} ${
            contentVisible ? 'crossfade-visible' : 'crossfade-hidden'
          }`}
          aria-hidden={!contentVisible}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
