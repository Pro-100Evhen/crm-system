import { useAuth } from '@/context/AuthContext';
import ChangePasswordModal from '@/features/student/ChangePasswordModal';

export default function StudentPasswordResetGate() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const mustResetPassword = Boolean(user?.is_password_reset_required);

  if (!isAuthenticated || isLoading || !mustResetPassword) {
    return null;
  }

  return <ChangePasswordModal open forced setOpen={() => undefined} />;
}
