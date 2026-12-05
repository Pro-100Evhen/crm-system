import { GraduationCap, Layers, TrendingUp, ClipboardList, Activity, UserPlus } from 'lucide-react';
import { type DashboardStats } from '@/types/admin';
import { useTranslation } from 'react-i18next';

interface StatusBarProps {
  stats: DashboardStats | null;
}

const NEUTRAL_BADGES = new Set(['30 дн.', 'у базі', 'за місяць', 'Avg', 'Live']);

export default function StatusBar({ stats }: StatusBarProps) {
  const { t } = useTranslation();

  const statsConfig = [
    {
      label: t('stats.studentsTotal'),
      val: stats?.students?.val,
      up: stats?.students?.up,
      icon: <GraduationCap size={20} />,
    },
    {
      label: t('stats.activeStudents'),
      val: stats?.activeStudents?.val,
      up: stats?.activeStudents?.up,
      icon: <Activity size={20} />,
    },
    {
      label: t('stats.newStudentsMonth'),
      val: stats?.newStudentsThisMonth?.val,
      up: stats?.newStudentsThisMonth?.up,
      icon: <UserPlus size={20} />,
    },
    {
      label: t('stats.groups'),
      val: stats?.groups?.val,
      up: stats?.groups?.up,
      icon: <Layers size={20} />,
    },
    {
      label: t('stats.revenue'),
      val: stats?.revenue?.val,
      up: stats?.revenue?.up,
      icon: <TrendingUp size={20} />,
    },
    {
      label: t('stats.attendance'),
      val: stats?.attendance?.val,
      up: stats?.attendance?.up,
      icon: <ClipboardList size={20} />,
    },
  ];

  const badgeClass = (up: string | undefined) => {
    if (!up) return 'bg-slate-500/10 text-slate-400';
    if (NEUTRAL_BADGES.has(up)) return 'bg-slate-500/10 text-slate-400';
    if (up.includes('+') || up === 'Live') return 'bg-green-500/10 text-green-600';
    return 'bg-red-50 text-red-600';
  };

  return (
    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-10'>
      {statsConfig.map((s, i) => (
        <div
          key={i}
          className='bg-slate-50 border border-slate-200 p-5 rounded-xl hover:bg-white/[0.08] transition-all group'
        >
          <div className='flex justify-between items-start mb-4'>
            <div className='p-3 bg-blue-600/10 rounded-2xl text-blue-500 group-hover:scale-110 transition-transform'>
              {s.icon}
            </div>
            {s.up ? (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeClass(s.up)}`}
              >
                {s.up}
              </span>
            ) : null}
          </div>
          <p className='text-slate-500 text-[10px] font-bold uppercase tracking-widest'>
            {s.label}
          </p>
          <h4 className='text-2xl font-bold mt-1'>{s.val || '0'}</h4>
        </div>
      ))}
    </div>
  );
}
