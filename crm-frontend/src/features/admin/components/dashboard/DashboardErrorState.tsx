import { AlertTriangle } from 'lucide-react';

interface DashboardErrorStateProps {
  title: string;
  hint?: string;
}

export default function DashboardErrorState({ title, hint }: DashboardErrorStateProps) {
  return (
    <div className='relative flex min-h-[22rem] flex-col items-center justify-center overflow-hidden rounded-xl border border-blue-300 bg-white p-8 shadow-sm md:p-12'>
      <div className='pointer-events-none absolute -right-40 -top-40 h-80 w-80 rounded-full bg-amber-600/10 blur-[120px]' />
      <div className='pointer-events-none absolute -bottom-32 -left-32 h-64 w-64 rounded-full bg-blue-600/5 blur-[100px]' />

      <div className='relative z-10 flex max-w-md flex-col items-center gap-6 px-4 text-center'>
        <div className='rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-[0_0_40px_rgba(245,158,11,0.12)]'>
          <AlertTriangle size={40} className='text-amber-600' strokeWidth={2} />
        </div>

        <div className='space-y-3'>
          <h3 className='text-xl font-bold leading-snug text-slate-900 md:text-2xl'>{title}</h3>
          {hint ? (
            <p className='text-base font-medium leading-relaxed text-slate-600 md:text-lg'>
              {hint}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
