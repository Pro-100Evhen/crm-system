import {
  useNotificationsPanel,
  type NotificationsSurface,
} from '@/features/admin/hooks/useNotificationsPanel';
import { NotificationsCardBody } from '@/features/admin/components/notifications/NotificationsPanelBody';
import { motionSurfaceEnter } from '@/styles/motion';
import { card } from '@/styles/theme';

interface NotificationsPanelProps {
  surface: NotificationsSurface;
}

export default function NotificationsPanel({ surface }: NotificationsPanelProps) {
  const state = useNotificationsPanel(surface);

  return (
    <section className={`${motionSurfaceEnter} ${card} p-5`}>
      <NotificationsCardBody state={state} />
    </section>
  );
}
