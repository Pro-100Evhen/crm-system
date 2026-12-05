import type { ParentRelationshipKey } from '@/features/auth/config/parentRelationshipOptions';

export interface ParentContactInput {
  full_name: string;
  phone: string;
  relationship: ParentRelationshipKey | '';
  relationship_other?: string;
}

export interface RegisterManagerOption {
  id: number;
  name: string;
  abbreviation: string;
}

export interface RegisterPayload {
  last_name: string;
  first_name: string;
  patronymic: string;
  phone: string;
  email: string;
  password: string;
  referral_manager_id: number;
  parent_contacts: Array<{
    full_name: string;
    phone: string;
    relationship: ParentRelationshipKey;
    relationship_other?: string;
  }>;
  is_password_reset_required: boolean;
}
