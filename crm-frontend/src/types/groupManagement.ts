export type GroupRosterPaymentStatus = 'paid' | 'pending' | 'overdue';

export type GroupRosterMembershipStatus = 'active' | 'archived';

export interface GroupManagementSummary {
  total_lessons: number;
  completed_lessons: number;
  active_students: number;
  waitlist_count: number;
  has_open_spots: boolean;
}

export interface GroupRosterStudent {
  id: number;
  name: string;
  admin_display_name?: string | null;
  email?: string | null;
  phone?: string | null;
  status: string;
  additional_info?: string | null;
  membership_status: GroupRosterMembershipStatus;
  grade: number;
  monthly_fee: number | null;
  attendance_rate: number | null;
  absences_count: number;
  payment_status: GroupRosterPaymentStatus;
  balance: number;
  enrolled_at?: string | null;
  left_at?: string | null;
  active_notes_count?: number;
  referral_manager?: {
    id: number;
    name: string;
    abbreviation: string;
  } | null;
  parent_contacts?: ParentContact[];
}

export interface ParentContact {
  full_name: string;
  phone: string;
  relationship: string;
}

export interface GroupWaitlistItem {
  id: number;
  position: number;
  student: {
    id: number;
    name: string;
    email?: string | null;
    phone?: string | null;
    status: string;
  };
}

export interface GroupManagementPayload {
  group: {
    id: number;
    name: string;
    status: string;
    max_students: number;
    progress: number;
    teacher?: { id: number; name: string } | null;
  };
  summary: GroupManagementSummary;
  students: GroupRosterStudent[];
  archived_students: GroupRosterStudent[];
  waitlist: GroupWaitlistItem[];
}

export interface GroupStudentProfilePayload {
  student: GroupRosterStudent;
  metrics: {
    attendance_rate: number | null;
    absences_count: number;
    payment_status: GroupRosterPaymentStatus;
    balance: number;
    monthly_fee: number | null;
  };
  attendance_history: Array<{
    lesson_id: number;
    lesson_title?: string | null;
    start_time?: string | null;
    status: string;
    grade?: number | null;
  }>;
  payment_history: Array<{
    id: number;
    amount: number;
    paid_at?: string | null;
  }>;
  enrollment_history: Array<{
    id: number;
    action: string;
    from_group?: { id: number; name: string } | null;
    to_group?: { id: number; name: string } | null;
    monthly_fee_before?: number | null;
    monthly_fee_after?: number | null;
    performed_by?: { id: number; name: string } | null;
    notes?: string | null;
    occurred_at?: string | null;
  }>;
  group_history: Array<{
    id: number;
    name: string;
    membership_status: GroupRosterMembershipStatus;
    is_current: boolean;
    enrolled_at?: string | null;
    left_at?: string | null;
    teacher?: { id: number; name: string } | null;
  }>;
}

export interface UpdateGroupRosterStudentPayload {
  name?: string;
  email?: string | null;
  phone?: string | null;
  status?: string;
  additional_info?: string | null;
  tuition_fee?: number | null;
  monthly_fee?: number | null;
}

export interface BulkGroupRosterPayload {
  action: 'transfer' | 'update_monthly_fee';
  student_ids: number[];
  to_group_id?: number;
  monthly_fee?: number;
}
