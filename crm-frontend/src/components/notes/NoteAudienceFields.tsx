import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import {
  STUDENT_NOTE_AUDIENCE_ROLES,
  type StudentNoteAudienceRole,
} from '../../config/studentNotesConfig';
import { input, label, muted } from '@/styles/theme';

export interface NoteAudienceUser {
  id: number;
  name: string;
  email?: string | null;
}

interface NoteAudienceFieldsProps {
  translationPrefix: string;
  audienceRoles: StudentNoteAudienceRole[];
  audienceUsers: NoteAudienceUser[];
  disabled?: boolean;
  onRolesChange: (roles: StudentNoteAudienceRole[]) => void;
  onUsersChange: (users: NoteAudienceUser[]) => void;
  searchRecipients: (
    query: string,
    roles: StudentNoteAudienceRole[],
  ) => Promise<NoteAudienceUser[]>;
}

export default function NoteAudienceFields({
  translationPrefix,
  audienceRoles,
  audienceUsers,
  disabled = false,
  onRolesChange,
  onUsersChange,
  searchRecipients,
}: NoteAudienceFieldsProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<NoteAudienceUser[]>([]);
  const [loading, setLoading] = useState(false);

  const selectedIds = useMemo(() => new Set(audienceUsers.map((user) => user.id)), [audienceUsers]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const users = await searchRecipients(trimmed, audienceRoles);
        setResults(users.filter((user) => !selectedIds.has(user.id)));
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [audienceRoles, query, searchRecipients, selectedIds]);

  const toggleRole = (role: StudentNoteAudienceRole) => {
    if (audienceRoles.includes(role)) {
      onRolesChange(audienceRoles.filter((item) => item !== role));
      return;
    }
    onRolesChange([...audienceRoles, role]);
  };

  const addUser = (user: NoteAudienceUser) => {
    if (selectedIds.has(user.id)) return;
    onUsersChange([...audienceUsers, user]);
    setQuery('');
    setResults([]);
  };

  const removeUser = (userId: number) => {
    onUsersChange(audienceUsers.filter((user) => user.id !== userId));
  };

  return (
    <div className='space-y-3'>
      <div>
        <p className={`mb-2 text-sm font-medium ${label}`}>
          {t(`${translationPrefix}.audienceRoles`)}
        </p>
        <div className='flex flex-wrap gap-2'>
          {STUDENT_NOTE_AUDIENCE_ROLES.map((role) => {
            const active = audienceRoles.includes(role);
            return (
              <button
                key={role}
                type='button'
                disabled={disabled}
                onClick={() => toggleRole(role)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-300'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                }`}
              >
                {t(`${translationPrefix}.audienceRole.${role}`)}
              </button>
            );
          })}
        </div>
        <p className={`mt-2 text-xs ${muted}`}>{t(`${translationPrefix}.audienceHint`)}</p>
      </div>

      <div>
        <label className={label} htmlFor='note-audience-recipient-search'>
          {t(`${translationPrefix}.audienceUsers`)}
        </label>
        <div className='relative'>
          <Search
            size={16}
            className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]'
          />
          <input
            id='note-audience-recipient-search'
            className={`${input} pl-9`}
            value={query}
            disabled={disabled}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t(`${translationPrefix}.audienceSearchPlaceholder`)}
          />
          {loading ? (
            <Loader2
              size={16}
              className='absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[var(--color-text-muted)]'
            />
          ) : null}
        </div>

        {results.length > 0 ? (
          <ul className='mt-2 max-h-40 overflow-y-auto rounded-lg border border-[var(--color-border-subtle)] bg-white dark:bg-[var(--color-surface-elevated)]'>
            {results.map((user) => (
              <li key={user.id}>
                <button
                  type='button'
                  className='flex w-full items-start justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-[var(--color-hover-surface)]'
                  onClick={() => addUser(user)}
                >
                  <span>
                    <span className='block font-medium text-[var(--color-text-primary)]'>
                      {user.name}
                    </span>
                    {user.email ? (
                      <span className={`block text-xs ${muted}`}>{user.email}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {audienceUsers.length > 0 ? (
          <div className='mt-2 flex flex-wrap gap-2'>
            {audienceUsers.map((user) => (
              <span
                key={user.id}
                className='inline-flex items-center gap-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs'
              >
                {user.name}
                <button
                  type='button'
                  disabled={disabled}
                  onClick={() => removeUser(user.id)}
                  className='text-[var(--color-text-muted)] hover:text-red-600'
                  aria-label={t(`${translationPrefix}.removeRecipient`, { name: user.name })}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
