import { isParentRelationshipKey } from '@/features/auth/config/parentRelationshipOptions';
import type { ParentContactInput } from '@/types/register';

export function isCompleteParentContact(contact: ParentContactInput): boolean {
  if (!contact.full_name.trim() || !contact.phone.trim() || !contact.relationship) {
    return false;
  }

  if (!isParentRelationshipKey(contact.relationship)) {
    return false;
  }

  if (contact.relationship === 'other' && !contact.relationship_other?.trim()) {
    return false;
  }

  return true;
}

export function buildParentContactsPayload(contacts: ParentContactInput[]) {
  return contacts.filter(isCompleteParentContact).map((contact) => ({
    full_name: contact.full_name.trim(),
    phone: contact.phone.trim(),
    relationship: contact.relationship as Exclude<typeof contact.relationship, ''>,
    ...(contact.relationship === 'other'
      ? { relationship_other: contact.relationship_other?.trim() }
      : {}),
  }));
}
