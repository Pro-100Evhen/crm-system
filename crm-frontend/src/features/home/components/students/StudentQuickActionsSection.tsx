import { MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import NotificationsPanel from '@/features/admin/components/notifications/NotificationsPanel';

import QuickActionCard from './QuickActionCard';

interface StudentQuickActionsSectionProps {
  chatsUnreadCount: number;
  friendsPendingCount: number;
  onOpenChats?: () => void;
  onOpenFriends?: () => void;
}

export default function StudentQuickActionsSection({
  chatsUnreadCount,
  friendsPendingCount,
  onOpenChats,
  onOpenFriends,
}: StudentQuickActionsSectionProps) {
  const { t } = useTranslation();

  return (
    <section className='grid gap-3 lg:grid-cols-2'>
      <QuickActionCard
        title={t('Home.messages')}
        description={t('Home.messagesDesc')}
        icon={MessageCircle}
        color='bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-400/35'
        badge={chatsUnreadCount + friendsPendingCount}
        onClick={onOpenChats ?? onOpenFriends}
      />
      <NotificationsPanel surface='home' />
    </section>
  );
}
