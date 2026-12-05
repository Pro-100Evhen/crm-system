export type SectionEntryTarget = 'admin' | 'teacher';

const KEY = 'crm:section-entry';

export function markSectionEntry(target: SectionEntryTarget): void {
  try {
    sessionStorage.setItem(KEY, target);
  } catch {
    /* ignore */
  }
}

/** Читає і одразу очищає маркер переходу з головної. */
export function consumeSectionEntry(): SectionEntryTarget | null {
  try {
    const value = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (value === 'admin' || value === 'teacher') return value;
  } catch {
    /* ignore */
  }
  return null;
}
