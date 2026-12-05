import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';

import {
  type ForcedPasswordUpdate,
  forcedStudentPasswordUpdate,
  updatePassword,
} from '@/api/profile';
import { useAuth } from '@/context/AuthContext';
import { handleSettingsFormError } from '@/features/admin/lib/handleSettingsFormError';
import {
  createForcedPasswordSchema,
  createPasswordSchema,
  type ForcedPasswordValues,
  type PasswordValues,
} from '@/features/admin/schemas/profileSchemas';
import {
  FORCED_PASSWORD_API_ERROR_FIELDS,
  PASSWORD_API_ERROR_FIELDS,
} from '@/features/admin/schemas/settingsValidation';
import { notify } from '@/utils/notify';

export function useForcedStudentPasswordChange() {
  const { user, refreshUser } = useAuth();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const schema = useMemo(() => createForcedPasswordSchema(t), [t]);
  const form = useForm<ForcedPasswordValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: ForcedPasswordUpdate) => {
    setLoading(true);
    setSuccess(null);
    setApiError(null);

    if (!user) {
      setApiError(t('Settings.passwordUpdateFailed'));
      setLoading(false);
      return;
    }

    try {
      const response = await forcedStudentPasswordUpdate(user.id, data);
      form.reset();
      const message = response.data.message ?? t('Settings.passwordUpdated');
      setSuccess(message);
      notify(message, 'success');
      await refreshUser();
    } catch (error) {
      handleSettingsFormError({
        error,
        fallback: t('Settings.passwordUpdateFailed'),
        scope: 'Settings',
        fields: FORCED_PASSWORD_API_ERROR_FIELDS,
        setError: form.setError,
        setApiError: setApiError,
        notify,
      });
    } finally {
      setLoading(false);
    }
  };

  return {
    password: {
      register: form.register,
      handleSubmit: form.handleSubmit,
      errors: form.formState.errors,
      loading,
      success,
      apiError,
      onSubmit,
    },
  };
}

export function useVoluntaryStudentPasswordChange() {
  const { refreshUser } = useAuth();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const schema = useMemo(() => createPasswordSchema(t), [t]);
  const form = useForm<PasswordValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: PasswordValues) => {
    setLoading(true);
    setSuccess(null);
    setApiError(null);

    try {
      const response = await updatePassword(data);
      form.reset();
      const message = response.data.message ?? t('Settings.passwordUpdated');
      setSuccess(message);
      notify(message, 'success');
      await refreshUser();
    } catch (error) {
      handleSettingsFormError({
        error,
        fallback: t('Settings.passwordUpdateFailed'),
        scope: 'Settings',
        fields: PASSWORD_API_ERROR_FIELDS,
        setError: form.setError,
        setApiError: setApiError,
        notify,
      });
    } finally {
      setLoading(false);
    }
  };

  return {
    password: {
      register: form.register,
      handleSubmit: form.handleSubmit,
      errors: form.formState.errors,
      loading,
      success,
      apiError,
      onSubmit,
    },
  };
}
