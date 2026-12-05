import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { PeriodSelectProps } from '@/types/dashboard';
import { motionChevron, motionChevronOpen, motionToggle } from '@/styles/motion';

export default function PeriodSelect({ options, selectedMonths, onChange }: PeriodSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleMonth = (month: string) => {
    if (selectedMonths.includes(month)) {
      if (selectedMonths.length === 1) return;
      onChange(selectedMonths.filter((m) => m !== month));
      return;
    }
    onChange([...selectedMonths, month]);
  };

  const buttonLabel =
    selectedMonths.length === options.length
      ? 'Усі місяці'
      : selectedMonths.length === 1
        ? selectedMonths[0]
        : `${selectedMonths.length} місяці`;

  return (
    <div ref={ref} className='flex flex-row flex-nowrap items-center justify-end gap-2'>
      <div
        className={`${motionToggle} flex flex-row flex-nowrap items-center gap-1 overflow-x-auto ${isOpen ? 'max-h-20 max-w-[min(100vw,80rem)] translate-x-0 opacity-100' : 'max-h-0 max-w-0 overflow-hidden opacity-0'}`}
      >
        {options.map((month) => {
          const isSelected = selectedMonths.includes(month);
          return (
            <button
              key={month}
              type='button'
              onClick={() => toggleMonth(month)}
              className={`${motionToggle} flex shrink-0 flex-row cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border px-3 py-2 text-[10px] font-bold uppercase tracking-wide ${isSelected ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-transparent text-slate-400 hover:bg-slate-100 hover:text-slate-700'}`}
            >
              <span>{month}</span>
              {isSelected ? <Check size={12} className='shrink-0 text-blue-500' /> : null}
            </button>
          );
        })}
      </div>

      <button
        type='button'
        onClick={() => setIsOpen((open) => !open)}
        className={`${motionToggle} flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest ${isOpen ? 'border-blue-600/40 bg-slate-100 text-slate-900' : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'}`}
      >
        {buttonLabel}
        <ChevronDown size={14} className={`${motionChevron} ${isOpen ? motionChevronOpen : ''}`} />
      </button>
    </div>
  );
}
