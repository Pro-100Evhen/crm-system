import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import {
  removeProfileAvatar,
  updatePassword,
  updateProfile,
  uploadProfileAvatar,
} from '@/api/profile';
import { handleSettingsFormError } from '@/features/admin/lib/handleSettingsFormError';
import { userHasRole } from '@/lib/userDisplay';
import { normalizePresenceStatus } from '@/types/presence';
import { notify } from '@/utils/notify';
import {
  createPasswordSchema,
  createProfileSchema,
  type PasswordValues,
  type ProfileValues,
} from '@/features/admin/schemas/profileSchemas';
import {
  PASSWORD_API_ERROR_FIELDS,
  PROFILE_API_ERROR_FIELDS,
} from '@/features/admin/schemas/settingsValidation';

function buildProfileDefaults(
  user: NonNullable<ReturnType<typeof useAuth>['user']>,
): ProfileValues {
  const base: ProfileValues = {
    name: user.name || '',
    email: user.email || '',
    phone: user.phone ?? '',
    presence_status: normalizePresenceStatus(user.presence_status),
    presence_note: user.presence_note ?? '',
  };

  if (userHasRole(user, 'teacher')) {
    return {
      ...base,
      specialization: user.specialization ?? '',
      weekly_load: user.weekly_load ?? 0,
    };
  }

  return base;
}

export function useProfileSettings() {
  const { t } = useTranslation();
  const { user, refreshUser } = useAuth();
  const isTeacher = userHasRole(user, 'teacher');

  const profileSchema = useMemo(() => createProfileSchema(t), [t]);
  const passwordSchema = useMemo(() => createPasswordSchema(t), [t]);

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileApiError, setProfileApiError] = useState<string | null>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordApiError, setPasswordApiError] = useState<string | null>(null);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema) as Resolver<ProfileValues>,
    defaultValues: user ? buildProfileDefaults(user) : undefined,
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
  });

  useEffect(() => {
    if (!user) {
      return;
    }

    profileForm.reset(buildProfileDefaults(user));
  }, [user, profileForm, isTeacher]);

  const onProfileSubmit = async (data: ProfileValues) => {
    setProfileLoading(true);
    setProfileSuccess(null);
    setProfileApiError(null);

    try {
      const response = await updateProfile({
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone?.trim() || null,
        presence_status: data.presence_status,
        presence_note: data.presence_note?.trim() || null,
        ...(isTeacher
          ? {
              specialization: data.specialization?.trim() || null,
              weekly_load: Number(data.weekly_load ?? 0),
            }
          : {}),
      });
      await refreshUser();
      const message = response.data.message ?? t('Settings.profileUpdated');
      setProfileSuccess(message);
      notify(message, 'success');
    } catch (error) {
      handleSettingsFormError({
        error,
        fallback: t('Settings.profileUpdateFailed'),
        scope: 'Settings',
        fields: PROFILE_API_ERROR_FIELDS,
        setError: profileForm.setError,
        setApiError: setProfileApiError,
        notify,
      });
    } finally {
      setProfileLoading(false);
    }
  };

  const onPasswordSubmit = async (data: PasswordValues) => {
    setPasswordLoading(true);
    setPasswordSuccess(null);
    setPasswordApiError(null);

    try {
      const response = await updatePassword(data);
      passwordForm.reset();
      const message = response.data.message ?? t('Settings.passwordUpdated');
      setPasswordSuccess(message);
      notify(message, 'success');
    } catch (error) {
      handleSettingsFormError({
        error,
        fallback: t('Settings.passwordUpdateFailed'),
        scope: 'Settings',
        fields: PASSWORD_API_ERROR_FIELDS,
        setError: passwordForm.setError,
        setApiError: setPasswordApiError,
        notify,
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const avatarInputRef = useRef<HTMLInputElement>(null);

  const openAvatarPicker = useCallback(() => {
    avatarInputRef.current?.click();
  }, []);

  const onAvatarSelected = useCallback(
    async (file: File | null) => {
      if (!file) {
        return;
      }

      setAvatarLoading(true);

      try {
        const response = await uploadProfileAvatar(file);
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
    [profileForm.setError, refreshUser, t],
  );

  const onAvatarRemove = useCallback(async () => {
    setAvatarLoading(true);

    try {
      const response = await removeProfileAvatar();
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
  }, [profileForm.setError, refreshUser, t]);

  return {
    user,
    isTeacher,
    profile: {
      register: profileForm.register,
      watch: profileForm.watch,
      setValue: profileForm.setValue,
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
    password: {
      register: passwordForm.register,
      handleSubmit: passwordForm.handleSubmit,
      errors: passwordForm.formState.errors,
      loading: passwordLoading,
      success: passwordSuccess,
      apiError: passwordApiError,
      onSubmit: onPasswordSubmit,
    },
  };
}
