import type { SelectOption } from '@/components/ui/Select';

export interface IdNameEntity {
  id: number;
  name: string;
}

export function toIdNameSelectOptions(items: IdNameEntity[]): SelectOption<number>[] {
  return items.map((item) => ({ value: item.id, label: item.name }));
}

export function resolveEntityName(items: IdNameEntity[], id: number | ''): string | null {
  if (id === '') {
    return null;
  }
  return items.find((item) => item.id === id)?.name ?? null;
}
