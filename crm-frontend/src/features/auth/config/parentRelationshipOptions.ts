export const PARENT_RELATIONSHIP_KEYS = [
  'father',
  'mother',
  'grandmother',
  'grandfather',
  'guardian',
  'other',
] as const;

export type ParentRelationshipKey = (typeof PARENT_RELATIONSHIP_KEYS)[number];

export function isParentRelationshipKey(value: string): value is ParentRelationshipKey {
  return (PARENT_RELATIONSHIP_KEYS as readonly string[]).includes(value);
}
