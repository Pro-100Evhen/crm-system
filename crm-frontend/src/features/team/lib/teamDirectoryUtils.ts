import {
  TEAM_DIRECTORY_REACHABLE_PRESENCE,
  type TeamDirectorySort,
  type TeamDirectoryUser,
} from '@/types/teamDirectory';
import { normalizePresenceStatus } from '@/types/presence';

export function isReachablePresence(status: string | null | undefined): boolean {
  const normalized = normalizePresenceStatus(status);
  return (TEAM_DIRECTORY_REACHABLE_PRESENCE as readonly string[]).includes(normalized);
}

export function sortTeamDirectoryUsers(
  users: TeamDirectoryUser[],
  sortBy: TeamDirectorySort,
): TeamDirectoryUser[] {
  const sorted = [...users];

  sorted.sort((left, right) => {
    if (sortBy === 'online_first') {
      if (left.is_online !== right.is_online) {
        return left.is_online ? -1 : 1;
      }
    }

    if (sortBy === 'recently_active') {
      const leftSeen = left.last_seen_at ? new Date(left.last_seen_at).getTime() : 0;
      const rightSeen = right.last_seen_at ? new Date(right.last_seen_at).getTime() : 0;
      if (leftSeen !== rightSeen) {
        return rightSeen - leftSeen;
      }
    }

    return left.name.localeCompare(right.name, undefined, { sensitivity: 'base' });
  });

  return sorted;
}

export function filterReachableTeamMembers(users: TeamDirectoryUser[]): TeamDirectoryUser[] {
  return users.filter((user) => isReachablePresence(user.presence_status));
}

export async function copyTeamContact(value: string): Promise<boolean> {
  if (!value.trim()) {
    return false;
  }

  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
