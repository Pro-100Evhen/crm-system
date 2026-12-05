import GroupListCard from '@/features/admin/components/groups/GroupListCard';
import type { GroupRowActions } from '@/features/admin/components/groups/groupRowActions';
import type { AdminGroup } from '@/types/admin';

export interface GroupsTableProps {
  groups: AdminGroup[];
  rowActions: GroupRowActions;
  expandedGroupId: number | null;
  onToggleExpand: (groupId: number) => void;
  showGroupActions?: boolean;
}

export default function GroupsTable({
  groups,
  rowActions,
  expandedGroupId,
  onToggleExpand,
  showGroupActions = true,
}: GroupsTableProps) {
  return (
    <div className='space-y-4'>
      {groups.map((group) => (
        <GroupListCard
          key={group.id}
          group={group}
          rowActions={rowActions}
          expanded={expandedGroupId === group.id}
          onToggleExpand={() => onToggleExpand(group.id)}
          showGroupActions={showGroupActions}
        />
      ))}
    </div>
  );
}
