export interface RegistrationRequest {
  id: number;
  name: string;
  admin_display_name?: string | null;
  email: string;
  phone?: string | null;
  status: string;
  role: 'teacher' | 'student' | string;
  registration_comment: string | null;
  referral_manager?: {
    id: number;
    name: string;
    abbreviation: string;
  } | null;
  parent_contacts?: Array<{
    full_name: string;
    phone: string;
    relationship: string;
  }>;
  created_at: string;
  updated_at: string;
}
