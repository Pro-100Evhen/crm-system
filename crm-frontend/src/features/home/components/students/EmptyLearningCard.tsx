interface EmptyLearningCardProps {
  title: string;
  hint: string;
}

export default function EmptyLearningCard({ title, hint }: EmptyLearningCardProps) {
  return (
    <div className='flex min-h-[12rem] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-[var(--color-border)] dark:bg-[var(--color-surface-elevated)]'>
      <p className='text-sm font-semibold text-slate-700 dark:text-[var(--color-text-primary)]'>
        {title}
      </p>
      <p className='mt-1 max-w-xs text-xs text-slate-500 dark:text-[var(--color-text-muted)]'>
        {hint}
      </p>
    </div>
  );
}
