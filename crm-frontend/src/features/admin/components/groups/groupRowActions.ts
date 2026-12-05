import type { AdminGroup } from '@/types/admin';

export interface GroupRowActions {
  onPlanLessons: (group: AdminGroup) => void;
  onEdit: (group: AdminGroup) => void;
  onArchive: (group: AdminGroup) => void;
  onDelete: (group: AdminGroup) => void;
  actionsDisabled?: boolean;
}
