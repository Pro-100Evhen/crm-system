import NoteAudienceFields from '@/components/notes/NoteAudienceFields';
import { searchAdminNoteRecipients } from '@/api/adminNotes';
import type { AdminNoteAudienceRole, AdminNoteUser } from '@/types/adminNotes';

interface AdminNoteAudienceFieldsProps {
  audienceRoles: AdminNoteAudienceRole[];
  audienceUsers: AdminNoteUser[];
  disabled?: boolean;
  onRolesChange: (roles: AdminNoteAudienceRole[]) => void;
  onUsersChange: (users: AdminNoteUser[]) => void;
}

export default function AdminNoteAudienceFields(props: AdminNoteAudienceFieldsProps) {
  return (
    <NoteAudienceFields
      {...props}
      translationPrefix='AdminNotes.form'
      searchRecipients={searchAdminNoteRecipients}
    />
  );
}
