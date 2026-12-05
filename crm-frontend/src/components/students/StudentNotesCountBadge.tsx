interface StudentNotesCountBadgeProps {
  count: number;
  className?: string;
}

export default function StudentNotesCountBadge({
  count,
  className = '',
}: StudentNotesCountBadgeProps) {
  if (count <= 0) {
    return null;
  }

  return (
    <span
      className={`inline-flex min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200 ${className}`}
    >
      {count}
    </span>
  );
}
