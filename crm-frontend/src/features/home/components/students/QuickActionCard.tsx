import { ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { motionCardChevron, motionCardIcon, motionCardTitle } from '@/styles/motion';
import { cardClickable } from '@/styles/theme';

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  badge?: number;
  onClick?: () => void;
}

export default function QuickActionCard({
  title,
  description,
  icon: Icon,
  color,
  badge,
  onClick,
}: QuickActionCardProps) {
  return (
    <button
      type='button'
      onClick={onClick}
      className={`w-full px-5 py-3 text-left ${cardClickable}`}
    >
      <div className='flex items-start justify-between gap-3'>
        <div
          className={`${motionCardIcon} relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${color}`}
        >
          <Icon size={22} />
          {badge != null && badge > 0 ? (
            <span className='absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white'>
              {badge > 99 ? '99+' : badge}
            </span>
          ) : null}
        </div>
        <ChevronRight size={18} className={`mt-1 ${motionCardChevron}`} />
      </div>
      <h3 className={`mt-3 font-semibold ${motionCardTitle}`}>{title}</h3>
      <p className='mt-1 text-sm text-[var(--color-text-muted)]'>{description}</p>
    </button>
  );
}
