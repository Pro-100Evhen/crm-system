import { motionProgress } from '@/styles/motion';

interface TopProgressBarProps {
  complete: boolean;
  visible: boolean;
  /** Фіксована смуга зверху viewport (як GitHub/YouTube). */
  fixed?: boolean;
}

export default function TopProgressBar({ complete, visible, fixed = false }: TopProgressBarProps) {
  if (!visible) return null;

  if (fixed) {
    return (
      <div
        className='fixed top-0 left-0 right-0 z-[100] h-[3px] bg-slate-200/80'
        role='progressbar'
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={complete ? 100 : undefined}
        aria-busy={!complete}
      >
        <div
          className={`h-full bg-blue-600 ${
            complete ? `w-full ${motionProgress}` : 'w-[35%] animate-progress-indeterminate'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className='relative h-1 w-full overflow-hidden rounded-full bg-slate-200 mb-6'
      role='progressbar'
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={complete ? 100 : undefined}
      aria-busy={!complete}
    >
      <div
        className={`absolute inset-y-0 left-0 rounded-full bg-blue-600 ${
          complete ? `w-full ${motionProgress}` : 'w-1/3 animate-progress-indeterminate'
        }`}
      />
    </div>
  );
}
