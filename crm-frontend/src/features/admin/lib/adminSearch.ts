/** Нормалізує рядок для case-insensitive пошуку. */
export function normalizeSearchQuery(query: string): string {
  return query.trim().toLowerCase();
}

/** Фільтрує список за текстовими полями. */
export function filterBySearchQuery<T>(
  items: T[],
  query: string,
  getSearchableText: (item: T) => string,
): T[] {
  const normalized = normalizeSearchQuery(query);
  if (!normalized) {
    return items;
  }
  return items.filter((item) => getSearchableText(item).toLowerCase().includes(normalized));
}
