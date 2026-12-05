const ENTRY_REFERRER_KEY = 'crm_communication_entry_referrer';

export function isCommunicationPath(path: string): boolean {
  return path.startsWith('/communication');
}

export function persistCommunicationEntryReferrer(from: string | undefined | null): void {
  if (from !== undefined && from !== null) {
    const referrer = from && !isCommunicationPath(from) ? from : '/';
    sessionStorage.setItem(ENTRY_REFERRER_KEY, referrer);
    return;
  }

  if (!sessionStorage.getItem(ENTRY_REFERRER_KEY)) {
    sessionStorage.setItem(ENTRY_REFERRER_KEY, '/');
  }
}

export function getCommunicationEntryReferrer(): string {
  return sessionStorage.getItem(ENTRY_REFERRER_KEY) ?? '/';
}

export function clearCommunicationEntryReferrer(): void {
  sessionStorage.removeItem(ENTRY_REFERRER_KEY);
}
