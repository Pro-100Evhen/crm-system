interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
  rows?: number;
  cards?: number;
}

function mergeClasses(...classes: (string | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

export function Skeleton({ className, style }: SkeletonProps) {
  return (
    <div
      className={mergeClasses('skeleton-shimmer rounded-lg', className)}
      style={style}
      aria-hidden='true'
    />
  );
}

export function SkeletonCard({ className }: SkeletonProps) {
  return (
    <div
      className={mergeClasses(
        'rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 space-y-3 overflow-hidden',
        className,
      )}
      aria-hidden='true'
    >
      <Skeleton className='h-9 w-9 rounded-lg' />
      <Skeleton className='h-3 w-20' />
      <Skeleton className='h-7 w-16' />
    </div>
  );
}

export function SkeletonFiltersRow() {
  return (
    <div className='space-y-4' aria-hidden='true'>
      <Skeleton className='h-10 w-full rounded-lg' />
      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        <Skeleton className='h-[4.5rem] rounded-xl' />
        <Skeleton className='h-[4.5rem] rounded-xl' />
        <Skeleton className='h-[4.5rem] rounded-xl sm:col-span-2 xl:col-span-1' />
      </div>
      <Skeleton className='h-4 w-28' />
    </div>
  );
}

export function SkeletonTableBody({ rows = 8 }: SkeletonProps) {
  return (
    <div className='divide-y divide-[var(--color-border-subtle)]' aria-hidden='true'>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className='flex items-center gap-4 px-4 py-4 sm:px-6'>
          <Skeleton className='h-4 w-24 shrink-0' />
          <Skeleton className='hidden h-4 w-28 shrink-0 sm:block' />
          <Skeleton className='h-4 flex-1 max-w-md' />
          <Skeleton className='hidden h-4 w-20 shrink-0 md:block' />
        </div>
      ))}
    </div>
  );
}

export function SkeletonNotesGrid({ cards = 6 }: SkeletonProps) {
  return (
    <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3' aria-hidden='true'>
      {Array.from({ length: cards }).map((_, index) => (
        <div
          key={index}
          className='overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)]'
        >
          <div className='space-y-3 p-4'>
            <div className='flex justify-between gap-3'>
              <div className='flex gap-2'>
                <Skeleton className='h-5 w-20 rounded-full' />
              </div>
              <div className='flex gap-1'>
                <Skeleton className='h-8 w-8 rounded-lg' />
                <Skeleton className='h-8 w-8 rounded-lg' />
              </div>
            </div>
            <Skeleton className='h-4 w-3/4' />
            <Skeleton className='h-3 w-full' />
            <Skeleton className='h-3 w-5/6' />
          </div>
          <div className='space-y-2 border-t border-[var(--color-border-subtle)] px-4 py-3'>
            <Skeleton className='h-3 w-32' />
            <Skeleton className='h-3 w-24' />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonWidgetList({ rows = 4 }: SkeletonProps) {
  return (
    <div className='space-y-2' aria-hidden='true'>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className='flex items-start gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-3'
        >
          <Skeleton className='mt-1.5 h-2 w-2 shrink-0 rounded-full' />
          <div className='min-w-0 flex-1 space-y-2'>
            <Skeleton className='h-4 w-full max-w-xs' />
            <Skeleton className='h-3 w-24' />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonPanelMetrics() {
  return (
    <div className='space-y-4' aria-hidden='true'>
      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
        <Skeleton className='h-20 rounded-xl' />
        <Skeleton className='h-20 rounded-xl' />
        <Skeleton className='h-20 rounded-xl sm:col-span-2 lg:col-span-1' />
      </div>
      <div className='space-y-3'>
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className='h-24 rounded-xl' />
        ))}
      </div>
    </div>
  );
}

export function SkeletonModalForm({ rows = 5 }: SkeletonProps) {
  return (
    <div className='flex-1 space-y-4 px-5 py-6' aria-busy='true'>
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className={`h-10 w-full ${index === rows - 1 ? 'h-24' : ''}`} />
      ))}
    </div>
  );
}

export function SkeletonProfileMetrics() {
  return (
    <div className='grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4' aria-hidden='true'>
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className='h-20 rounded-lg' />
      ))}
    </div>
  );
}
