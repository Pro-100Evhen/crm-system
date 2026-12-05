import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getTeacherSalaryPreview } from '@/api/schedule';
import type { WorkloadPeriod } from '@/types/teacherWorkload';
import { formatUah, workloadPeriodBounds } from '@/utils/workloadPeriod';
import { getModalRoot } from '@/utils/modalRoot';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import Select from '@/components/ui/Select';
import { scheduleKeys } from '@/hooks/queries/scheduleQueryKeys';
import {
  btnSecondary,
  input,
  label,
  modalFooter,
  modalHeader,
  modalOverlay,
  modalPanel,
  muted,
  panelInset,
  textPrimary,
} from '@/styles/theme';

interface TeacherOption {
  id: number;
  name: string;
}

interface SalaryCalculatorModalProps {
  onClose: () => void;
  teachers: TeacherOption[];
  period: WorkloadPeriod;
  anchorDate: Date;
  initialTeacherId?: number;
}

export default function SalaryCalculatorModal({
  onClose,
  teachers,
  period: initialPeriod,
  anchorDate,
  initialTeacherId,
}: SalaryCalculatorModalProps) {
  useModalBodyScrollbarCompensation(true);

  const [period, setPeriod] = useState<WorkloadPeriod>(initialPeriod);
  const [teacherId, setTeacherId] = useState<number | ''>(initialTeacherId ?? '');
  const [rateInput, setRateInput] = useState('500');
  const [rateError, setRateError] = useState<string | null>(null);

  const anchorFrom = useMemo(
    () => workloadPeriodBounds(period, anchorDate).from,
    [period, anchorDate],
  );

  const rate = useMemo(() => {
    const n = parseFloat(rateInput.replace(',', '.'));
    return Number.isFinite(n) ? n : NaN;
  }, [rateInput]);

  const rateValid = rate > 0 && Number.isFinite(rate);

  useEffect(() => {
    if (rateInput === '') {
      setRateError('Вкажіть ставку');
    } else if (!rateValid) {
      setRateError('Ставка має бути більше 0');
    } else {
      setRateError(null);
    }
  }, [rateInput, rateValid]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      ...scheduleKeys.all,
      'salary-preview',
      teacherId,
      period,
      anchorFrom,
      rateValid ? rate : null,
    ],
    queryFn: () =>
      getTeacherSalaryPreview({
        teacher_id: teacherId as number,
        period,
        from: anchorFrom,
        rate,
      }),
    enabled: teacherId !== '' && rateValid,
  });

  const displayTotal = useMemo(() => {
    if (teacherId === '' || !rateValid) {
      return formatUah(0);
    }
    if (data != null) {
      return formatUah(data.total_salary);
    }
    return formatUah(0);
  }, [data, teacherId, rateValid]);

  const lessonsCount = data?.lessons_count ?? 0;

  const teacherOptions = teachers.map((t) => ({ value: t.id, label: t.name }));

  return createPortal(
    <div className='fixed inset-0 z-[110] flex items-center justify-center p-4'>
      <button type='button' className={modalOverlay} aria-label='Закрити' onClick={onClose} />
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='salary-calculator-title'
        className={`${modalPanel} max-h-[90vh] max-w-md overflow-hidden shadow-xl`}
      >
        <div className={modalHeader}>
          <h3 id='salary-calculator-title' className={`text-lg font-semibold ${textPrimary}`}>
            Розрахунок ЗП
          </h3>
          <button
            type='button'
            onClick={onClose}
            className='rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-secondary)]'
          >
            <X size={20} />
          </button>
        </div>

        <div className='schedule-modal-scroll flex-1 overflow-y-auto p-5 space-y-4'>
          <div className={`flex rounded-lg border border-[var(--color-border)] ${panelInset} p-1`}>
            {(['week', 'month'] as const).map((p) => (
              <button
                key={p}
                type='button'
                onClick={() => setPeriod(p)}
                className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                  period === p
                    ? 'border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-blue-700 shadow-sm dark:text-blue-300'
                    : `${muted} hover:text-[var(--color-text-primary)]`
                }`}
              >
                {p === 'week' ? 'Тиждень' : 'Місяць'}
              </button>
            ))}
          </div>

          <Select
            id='salary-teacher'
            label='Викладач'
            placeholder='Оберіть викладача'
            value={teacherId}
            onChange={setTeacherId}
            options={teacherOptions}
          />

          <div>
            <label htmlFor='salary-rate' className={label}>
              Ставка за пару (грн)
            </label>
            <input
              id='salary-rate'
              type='number'
              min={0.01}
              step={1}
              value={rateInput}
              onChange={(e) => setRateInput(e.target.value)}
              className={input}
            />
            {rateError ? (
              <p className='mt-1 text-xs text-red-600 dark:text-red-400'>{rateError}</p>
            ) : null}
          </div>

          <div
            className={`rounded-xl border border-[var(--color-border)] ${panelInset} space-y-3 p-4`}
          >
            <div className='flex justify-between text-sm'>
              <span className={muted}>Пар у періоді</span>
              <span className={`font-semibold tabular-nums ${textPrimary}`}>
                {isLoading || isFetching ? (
                  <Loader2 size={14} className='inline animate-spin text-blue-600' />
                ) : (
                  lessonsCount
                )}
              </span>
            </div>
            <div className='flex items-end justify-between border-t border-[var(--color-border)] pt-3'>
              <span className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>
                До виплати
              </span>
              <span className='text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400'>
                {displayTotal}
              </span>
            </div>
            <p className={`text-xs leading-relaxed ${muted}`}>
              Скасовані заняття не враховуються. Минулі та майбутні заплановані пари в періоді
              входять у розрахунок.
            </p>
          </div>
        </div>

        <div className={`${modalFooter} p-5`}>
          <button type='button' onClick={onClose} className={`w-full ${btnSecondary}`}>
            Закрити
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
