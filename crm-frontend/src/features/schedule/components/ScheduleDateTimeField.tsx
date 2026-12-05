import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check, Clock } from 'lucide-react';
import Select from '@/components/ui/Select';
import { btnPrimary, input, label as fieldLabel, muted } from '@/styles/theme';

const TIME_OPTIONS = Array.from({ length: 28 }, (_, index) => {
  const totalMinutes = 8 * 60 + index * 30;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const value = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return { value, label: value };
});

function splitDatetimeLocal(value: string): { date: string; time: string } {
  if (!value || !value.includes('T')) {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      time: '10:00',
    };
  }
  const [date, timePart] = value.split('T');
  return { date, time: timePart.slice(0, 5) };
}

function combineDatetimeLocal(date: string, time: string): string {
  return `${date}T${time}`;
}

function formatDisplay(value: string): string {
  if (!value) {
    return 'Не обрано';
  }
  const { date, time } = splitDatetimeLocal(value);
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year} о ${time}`;
}

interface ScheduleDateTimeFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function ScheduleDateTimeField({
  id,
  label,
  value,
  onChange,
  error,
}: ScheduleDateTimeFieldProps) {
  const [open, setOpen] = useState(false);
  const initial = splitDatetimeLocal(value);
  const [draftDate, setDraftDate] = useState(initial.date);
  const [draftTime, setDraftTime] = useState(initial.time);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      const next = splitDatetimeLocal(value);
      setDraftDate(next.date);
      setDraftTime(next.time);
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onDocClick = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const display = useMemo(() => formatDisplay(value), [value]);

  const confirm = () => {
    onChange(combineDatetimeLocal(draftDate, draftTime));
    setOpen(false);
  };

  return (
    <div className='relative' ref={panelRef}>
      <label htmlFor={id} className={`${fieldLabel} text-xs font-bold uppercase tracking-widest`}>
        {label}
      </label>
      <button
        id={id}
        type='button'
        onClick={() => setOpen((prev) => !prev)}
        className={`${input} mt-1 flex items-center justify-between gap-2 text-left`}
      >
        <span className='flex min-w-0 items-center gap-2'>
          <Calendar size={15} className='shrink-0 text-blue-600 dark:text-blue-400' />
          <span className='truncate'>{display}</span>
        </span>
        <Clock size={15} className={`shrink-0 ${muted}`} />
      </button>

      {open && (
        <div className='absolute z-20 mt-2 w-full min-w-[240px] space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3 shadow-sm'>
          <div>
            <p className={`mb-1 text-[10px] font-bold uppercase tracking-widest ${muted}`}>Дата</p>
            <input
              type='date'
              value={draftDate}
              onChange={(event) => setDraftDate(event.target.value)}
              className={input}
            />
          </div>
          <div>
            <Select
              label='Час'
              value={draftTime}
              onChange={(value) => {
                if (value !== '') {
                  setDraftTime(value);
                }
              }}
              options={TIME_OPTIONS}
              clearable={false}
              portaled={false}
            />
          </div>
          <button type='button' onClick={confirm} className={`${btnPrimary} w-full py-2.5 text-sm`}>
            <Check size={16} /> Підтвердити
          </button>
        </div>
      )}

      <input type='hidden' value={value} readOnly />
      {error && <p className='mt-1 text-xs text-red-600 dark:text-red-400'>{error}</p>}
    </div>
  );
}
