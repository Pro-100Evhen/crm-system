import { MessageCircle, Users, type LucideIcon } from 'lucide-react';

export const COMMUNICATION_ROUTES = {
  root: '/communication',
  direct: '/communication/direct',
  legacyChats: '/communication/chats',
  teacher: '/communication/teacher',
  topics: '/communication/topics',
  theory: '/communication/theory',
  friends: '/communication/friends',
} as const;

export type CommunicationSectionId = 'direct' | 'teacher' | 'topics' | 'theory' | 'friends';

export interface CommunicationNavItem {
  id: CommunicationSectionId;
  path: string;
  icon: LucideIcon;
  labelKey: string;
  descKey: string;
  available: boolean;
}

export interface CommunicationNavGroup {
  id: 'messages' | 'learning' | 'contacts';
  labelKey: string;
  items: CommunicationNavItem[];
}

export const COMMUNICATION_NAV_GROUPS: CommunicationNavGroup[] = [
  {
    id: 'messages',
    labelKey: 'Communication.hub.groups.messages',
    items: [
      {
        id: 'direct',
        path: COMMUNICATION_ROUTES.direct,
        icon: MessageCircle,
        labelKey: 'Communication.hub.direct',
        descKey: 'Communication.hub.directDesc',
        available: true,
      },
    ],
  },
  {
    id: 'contacts',
    labelKey: 'Communication.hub.groups.contacts',
    items: [
      {
        id: 'friends',
        path: COMMUNICATION_ROUTES.friends,
        icon: Users,
        labelKey: 'Communication.hub.friends',
        descKey: 'Communication.hub.friendsDesc',
        available: true,
      },
    ],
  },
];

export const COMMUNICATION_PLACEHOLDER_SECTIONS = ['teacher', 'topics', 'theory'] as const;

export type CommunicationPlaceholderSection = (typeof COMMUNICATION_PLACEHOLDER_SECTIONS)[number];

export function findCommunicationNavItem(pathname: string): CommunicationNavItem | undefined {
  for (const group of COMMUNICATION_NAV_GROUPS) {
    const match = group.items.find(
      (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
    );
    if (match) {
      return match;
    }
  }

  if (pathname.startsWith(COMMUNICATION_ROUTES.legacyChats)) {
    return COMMUNICATION_NAV_GROUPS[0].items.find((item) => item.id === 'direct');
  }

  return undefined;
}

export function isCommunicationPlaceholderSection(
  sectionId: string,
): sectionId is CommunicationPlaceholderSection {
  return (COMMUNICATION_PLACEHOLDER_SECTIONS as readonly string[]).includes(sectionId);
}
