import NoteAudienceFields from '@/components/notes/NoteAudienceFields';
import { searchStudentNoteRecipients } from '@/api/studentNotes';
import type { StudentNoteAudienceRole } from '../../config/studentNotesConfig';
import type { StudentNoteUser } from '@/types/studentNotes';

interface StudentNoteAudienceFieldsProps {
  audienceRoles: StudentNoteAudienceRole[];
  audienceUsers: StudentNoteUser[];
  disabled?: boolean;
  onRolesChange: (roles: StudentNoteAudienceRole[]) => void;
  onUsersChange: (users: StudentNoteUser[]) => void;
}

export default function StudentNoteAudienceFields(props: StudentNoteAudienceFieldsProps) {
  return (
    <NoteAudienceFields
      {...props}
      translationPrefix='StudentNotes'
      searchRecipients={searchStudentNoteRecipients}
    />
  );
}
