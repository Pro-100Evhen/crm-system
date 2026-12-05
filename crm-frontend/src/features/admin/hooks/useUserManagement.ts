import { useState, useRef, useMemo } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import {
  createStaffUser,
  deleteStaffUser,
  updateStaffUser,
  updateStaffUserRole,
} from '@/api/admin';
import { notify } from '@/utils/notify';
import {
  createEditStaffUserSchema,
  createStaffUserSchema,
  type CreateUserValues,
  type EditStaffUserValues,
} from '@/features/admin/schemas/profileSchemas';
import {
  EDIT_STAFF_USER_API_ERROR_FIELDS,
  STAFF_USER_API_ERROR_FIELDS,
} from '@/features/admin/schemas/settingsValidation';
import { useAdminUsers } from '@/hooks/queries/useAdminUsers';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { useClientPagination } from '@/hooks/useClientPagination';
import { ADMIN_USERS_PAGE_SIZE } from '@/features/admin/config/administrationConfig';
import { logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { handleSettingsFormError } from '@/features/admin/lib/handleSettingsFormError';

export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  specialization: string | null;
  weekly_load: number;
  presence_status: string;
  presence_note: string | null;
  avatar_url: string | null;
}

type ModalState = 'delete' | 'edit' | 'profile' | '';

function normalizeWeeklyLoad(value: number | undefined): number | undefined {
  if (value == null || Number.isNaN(value)) {
    return undefined;
  }

  return value;
}

function buildCreatePayload(data: CreateUserValues) {
  const payload = {
    name: data.name,
    email: data.email,
    password: data.password,
    role: data.role,
  };

  if (data.role !== 'teacher') {
    return payload;
  }

  return {
    ...payload,
    specialization: data.specialization?.trim() || undefined,
    weekly_load: normalizeWeeklyLoad(data.weekly_load) ?? 0,
  };
}

function buildUpdatePayload(data: EditStaffUserValues, role: string) {
  const payload = {
    name: data.name,
    email: data.email,
    status: data.status,
  };

  if (role !== 'teacher') {
    return payload;
  }

  return {
    ...payload,
    specialization: data.specialization?.trim() || null,
    weekly_load: normalizeWeeklyLoad(data.weekly_load) ?? 0,
  };
}

export function useUserManagement() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: users = [] } = useAdminUsers();

  const staffUserSchema = useMemo(() => createStaffUserSchema(t), [t]);
  const editStaffUserSchema = useMemo(() => createEditStaffUserSchema(t), [t]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isAdminSelected, setIsAdminSelected] = useState(false);
  const [isTeacherSelected, setIsTeacherSelected] = useState(false);
  const [isManagerSelected, setIsManagerSelected] = useState(false);
  const [isStudentSelected, setIsStudentSelected] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const [createUserLoading, setCreateUserLoading] = useState(false);
  const [createUserSuccess, setCreateUserSuccess] = useState<string | null>(null);
  const [editUserLoading, setEditUserLoading] = useState(false);
  const [editUserApiError, setEditUserApiError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [modalState, setModalState] = useState<ModalState>('');
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    userId: number;
    newRole: string;
  } | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  const isAdmin = user?.roles?.some((r) => r.name === 'admin') ?? false;

  const userList = useMemo(
    () =>
      users.map((staffUser) => ({
        id: staffUser.id,
        name: staffUser.name,
        email: staffUser.email,
        role: staffUser.roles[0]?.name ?? '',
        status: staffUser.status ?? 'active',
        specialization: staffUser.specialization ?? null,
        weekly_load: staffUser.weekly_load ?? 0,
        presence_status: staffUser.presence_status ?? 'available',
        presence_note: staffUser.presence_note ?? null,
        avatar_url: staffUser.avatar_url ?? null,
      })),
    [users],
  );

  const userToEdit =
    currentUserId == null ? null : (userList.find((u) => u.id === currentUserId) ?? null);

  const createUserForm = useForm<CreateUserValues>({
    resolver: zodResolver(staffUserSchema) as Resolver<CreateUserValues>,
  });

  const editUserForm = useForm<EditStaffUserValues>({
    resolver: zodResolver(editStaffUserSchema) as Resolver<EditStaffUserValues>,
  });

  const refreshUsers = async () => {
    await queryClient.invalidateQueries({ queryKey: adminKeys.users() });
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = (u: ManagedUser) =>
      !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);

    const hasRoleFilter =
      isAdminSelected || isTeacherSelected || isManagerSelected || isStudentSelected;

    return userList.filter((u) => {
      if (!matchesSearch(u)) {
        return false;
      }

      if (!hasRoleFilter) {
        return true;
      }

      return (
        (isAdminSelected && u.role === 'admin') ||
        (isTeacherSelected && u.role === 'teacher') ||
        (isManagerSelected && u.role === 'manager') ||
        (isStudentSelected && u.role === 'student')
      );
    });
  }, [
    searchQuery,
    isAdminSelected,
    isTeacherSelected,
    isManagerSelected,
    isStudentSelected,
    userList,
  ]);

  const paginationResetKey = [
    searchQuery,
    isAdminSelected,
    isTeacherSelected,
    isManagerSelected,
    isStudentSelected,
    filteredUsers.length,
  ].join('|');

  const userPagination = useClientPagination(
    filteredUsers,
    ADMIN_USERS_PAGE_SIZE,
    paginationResetKey,
  );

  const canEditProfile = (staffUser: ManagedUser) =>
    staffUser.role !== 'admin' || staffUser.id === user?.id;

  const searchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleSearchFocus = () => {
    searchRef.current?.focus();
    if (searchQuery.length <= 0) {
      setSearchFocused(true);
    }
  };

  const handleSearchBlur = () => {
    searchRef.current?.blur();
    setSearchFocused(false);
    setSearchQuery('');
  };

  const changeRole = async (id: number, role: string) => {
    try {
      await updateStaffUserRole(id, role);
      await refreshUsers();
      notify(t('Settings.roleChanged'), 'success');
    } catch (error) {
      logError('AdminUsers', ERROR_MESSAGES.admin.userRoleChangeFailed, error);
      notify(t('Settings.roleChangeFailed'), 'error');
    }
  };

  const onCreateUserSubmit = async (data: CreateUserValues) => {
    setCreateUserLoading(true);
    setCreateUserSuccess(null);
    try {
      await createStaffUser(buildCreatePayload(data));
      await refreshUsers();
      notify(t('Settings.userCreated'), 'success');
      setCreateUserSuccess(t('Settings.userCreated'));
      createUserForm.reset();
    } catch (error) {
      handleSettingsFormError({
        error,
        fallback: t('Settings.userCreateFailed'),
        scope: 'AdminUsers',
        fields: STAFF_USER_API_ERROR_FIELDS,
        setError: createUserForm.setError,
        setApiError: () => {},
        notify,
      });
    } finally {
      setCreateUserLoading(false);
    }
  };

  const onEditUserSubmit = async (data: EditStaffUserValues) => {
    if (userToEdit == null) {
      return;
    }

    setEditUserLoading(true);
    setEditUserApiError(null);

    try {
      await updateStaffUser(userToEdit.id, buildUpdatePayload(data, userToEdit.role));
      await refreshUsers();
      notify(t('Settings.userUpdated'), 'success');
      handleCloseModal();
    } catch (error) {
      handleSettingsFormError({
        error,
        fallback: t('Settings.userUpdateFailed'),
        scope: 'AdminUsers',
        fields: EDIT_STAFF_USER_API_ERROR_FIELDS,
        setError: editUserForm.setError,
        setApiError: setEditUserApiError,
        notify,
      });
    } finally {
      setEditUserLoading(false);
    }
  };

  const handleDeleteUser = async (id: number) => {
    try {
      const response = await deleteStaffUser(id);
      if (response.data.status === 'success') {
        await refreshUsers();
        notify(t('Settings.userDeleted'), 'success');
      } else {
        notify(t('Settings.userDeleteFailed'), 'error');
      }
    } catch {
      notify(t('Settings.userDeleteFailed'), 'error');
    }
  };

  const handleOpenDeleteModal = (userId: number) => {
    setModalState('delete');
    setCurrentUserId(userId);
    setIsModalOpen(true);
  };

  const handleOpenProfileEdit = (staffUser: ManagedUser) => {
    editUserForm.reset({
      name: staffUser.name,
      email: staffUser.email,
      status: staffUser.status === 'inactive' ? 'inactive' : 'active',
      specialization: staffUser.specialization ?? '',
      weekly_load: staffUser.weekly_load,
    });
    setEditUserApiError(null);
    setModalState('profile');
    setCurrentUserId(staffUser.id);
    setIsModalOpen(true);
  };

  const handleRoleSelectChange = (userId: number, currentRole: string, value: string) => {
    const newRole = value;
    if (newRole === currentRole) return;
    setPendingRoleChange({ userId, newRole });
    setModalState('edit');
    setCurrentUserId(userId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentUserId(null);
    setModalState('');
    setPendingRoleChange(null);
    setEditUserApiError(null);
  };

  return {
    isAdmin,
    searchQuery,
    searchInputRef: searchRef,
    searchFocused,
    filteredUsers,
    paginatedUsers: userPagination.items,
    userPagination,
    totalUsers: userList.length,
    filteredTotal: filteredUsers.length,
    isAdminSelected,
    isTeacherSelected,
    isManagerSelected,
    isStudentSelected,
    setIsAdminSelected,
    setIsTeacherSelected,
    setIsManagerSelected,
    setIsStudentSelected,
    onSearchChange: searchChange,
    onSearchBlur: handleSearchBlur,
    onSearchFocus: handleSearchFocus,
    canEditProfile,
    modal: {
      state: modalState,
      isOpen: isModalOpen,
      userToEdit,
      pendingRoleChange,
      openDelete: handleOpenDeleteModal,
      openProfileEdit: handleOpenProfileEdit,
      onRoleSelectChange: handleRoleSelectChange,
      close: handleCloseModal,
      confirmDelete: handleDeleteUser,
      confirmRoleChange: changeRole,
    },
    createUser: {
      role: createUserForm.watch('role'),
      setValue: createUserForm.setValue,
      register: createUserForm.register,
      handleSubmit: createUserForm.handleSubmit,
      errors: createUserForm.formState.errors,
      loading: createUserLoading,
      success: createUserSuccess,
      onSubmit: onCreateUserSubmit,
    },
    editUser: {
      register: editUserForm.register,
      watch: editUserForm.watch,
      setValue: editUserForm.setValue,
      handleSubmit: editUserForm.handleSubmit,
      errors: editUserForm.formState.errors,
      loading: editUserLoading,
      apiError: editUserApiError,
      onSubmit: onEditUserSubmit,
    },
  };
}
