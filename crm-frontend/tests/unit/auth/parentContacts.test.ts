import { describe, expect, it } from 'vitest';

import {
  buildParentContactsPayload,
  isCompleteParentContact,
} from '@/features/auth/lib/parentContacts';
import type { ParentContactInput } from '@/types/register';

describe('auth/parentContacts', () => {
  it('requires relationship_other when relationship is other', () => {
    const contact: ParentContactInput = {
      full_name: 'Петренко Іван',
      phone: '+380671112233',
      relationship: 'other',
      relationship_other: '',
    };

    expect(isCompleteParentContact(contact)).toBe(false);
  });

  it('builds payload with relationship key and other text', () => {
    const payload = buildParentContactsPayload([
      {
        full_name: 'Петренко Марія',
        phone: '+380671112244',
        relationship: 'other',
        relationship_other: 'тітка',
      },
    ]);

    expect(payload).toEqual([
      {
        full_name: 'Петренко Марія',
        phone: '+380671112244',
        relationship: 'other',
        relationship_other: 'тітка',
      },
    ]);
  });
});
