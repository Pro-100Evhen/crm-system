import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  removeStudentDashboardAvatar,
  updateStudentDashboardProfile,
  uploadStudentDashboardAvatar,
} from '@/api/studentDashboard';
import { handleSettingsFormError } from '@/features/admin/lib/handleSettingsFormError';
import {
  createStudentProfileSchema,
  STUDENT_PROFILE_API_ERROR_FIELDS,
  type StudentProfileValues,
} from '@/features/student/schemas/studentProfileSchemas';
import { useVoluntaryStudentPasswordChange } from '@/hooks/queries/useStudentPasswordChange';
import { studentDashboardKeys } from '@/hooks/queries/useStudentDashboard';
import { useAuth } from '@/context/AuthContext';
import { notify } from '@/utils/notify';

function buildStudentProfileDefaults(
  user: NonNullable<ReturnType<typeof useAuth>['user']>,
): StudentProfileValues {
  return {
    email: user.email || '',
    phone: user.phone ?? '',
  };
}

export function useStudentProfileSettings() {
  const { t } = useTranslation();
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const passwordSettings = useVoluntaryStudentPasswordChange();

  const profileSchema = useMemo(() => createStudentProfileSchema(t), [t]);

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileApiError, setProfileApiError] = useState<string | null>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);

  const profileForm = useForm<StudentProfileValues>({
    resolver: zodResolver(profileSchema) as Resolver<StudentProfileValues>,
    defaultValues: user ? buildStudentProfileDefaults(user) : undefined,
  });

  useEffect(() => {
    if (!user) {
      return;
    }

    profileForm.reset(buildStudentProfileDefaults(user));
  }, [user, profileForm]);

  const onProfileSubmit = async (data: StudentProfileValues) => {
    if (!user) {
      return;
    }

    setProfileLoading(true);
    setProfileSuccess(null);
    setProfileApiError(null);

    try {
      const response = await updateStudentDashboardProfile(user.id, {
        email: data.email.trim(),
        phone: data.phone?.trim() || null,
      });
      await refreshUser();
      if (user) {
        await queryClient.invalidateQueries({ queryKey: studentDashboardKeys.detail(user.id) });
      }
      const message = response.data.message ?? t('Settings.profileUpdated');
      setProfileSuccess(message);
      notify(message, 'success');
    } catch (error) {
      handleSettingsFormError({
        error,
        fallback: t('Settings.profileUpdateFailed'),
        scope: 'Settings',
        fields: STUDENT_PROFILE_API_ERROR_FIELDS,
        setError: profileForm.setError,
        setApiError: setProfileApiError,
        notify,
      });
    } finally {
      setProfileLoading(false);
    }
  };

  const avatarInputRef = useRef<HTMLInputElement>(null);

  const openAvatarPicker = useCallback(() => {
    avatarInputRef.current?.click();
  }, []);

  const onAvatarSelected = useCallback(
    async (file: File | null) => {
      if (!file || !user) {
        return;
      }

      setAvatarLoading(true);

      try {
        const response = await uploadStudentDashboardAvatar(user.id, file);
        await refreshUser();
        notify(response.data.message ?? t('Settings.avatarUpdated'), 'success');
      } catch (error) {
        handleSettingsFormError({
          error,
          fallback: t('Settings.avatarUpdateFailed'),
          scope: 'Settings',
          fields: [],
          setError: profileForm.setError,
          setApiError: setProfileApiError,
          notify,
        });
      } finally {
        setAvatarLoading(false);
      }
    },
    [profileForm.setError, refreshUser, t, user],
  );

  const onAvatarRemove = useCallback(async () => {
    if (!user) {
      return;
    }

    setAvatarLoading(true);

    try {
      const response = await removeStudentDashboardAvatar(user.id);
      await refreshUser();
      notify(response.data.message ?? t('Settings.avatarRemoved'), 'success');
    } catch (error) {
      handleSettingsFormError({
        error,
        fallback: t('Settings.avatarUpdateFailed'),
        scope: 'Settings',
        fields: [],
        setError: profileForm.setError,
        setApiError: setProfileApiError,
        notify,
      });
    } finally {
      setAvatarLoading(false);
    }
  }, [profileForm.setError, refreshUser, t, user]);

  return {
    user,
    profile: {
      register: profileForm.register,
      handleSubmit: profileForm.handleSubmit,
      errors: profileForm.formState.errors,
      loading: profileLoading,
      success: profileSuccess,
      apiError: profileApiError,
      onSubmit: onProfileSubmit,
    },
    avatarInputRef,
    avatar: {
      loading: avatarLoading,
      openPicker: openAvatarPicker,
      onSelected: onAvatarSelected,
      onRemove: onAvatarRemove,
    },
    password: passwordSettings.password,
  };
}
