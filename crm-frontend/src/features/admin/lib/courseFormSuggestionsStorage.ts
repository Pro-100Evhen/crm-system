const STORAGE_KEY = 'crm.courseFormSuggestions';

interface StoredCourseFormSuggestions {
  categories: string[];
  levels: string[];
  hiddenCategories: string[];
  hiddenLevels: string[];
}

const EMPTY: StoredCourseFormSuggestions = {
  categories: [],
  levels: [],
  hiddenCategories: [],
  hiddenLevels: [],
};

function readRaw(): StoredCourseFormSuggestions {
  if (typeof localStorage === 'undefined') {
    return { ...EMPTY };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...EMPTY };
    }

    const parsed = JSON.parse(raw) as Partial<StoredCourseFormSuggestions>;
    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      levels: Array.isArray(parsed.levels) ? parsed.levels : [],
      hiddenCategories: Array.isArray(parsed.hiddenCategories) ? parsed.hiddenCategories : [],
      hiddenLevels: Array.isArray(parsed.hiddenLevels) ? parsed.hiddenLevels : [],
    };
  } catch {
    return { ...EMPTY };
  }
}

function writeRaw(data: StoredCourseFormSuggestions): void {
  if (typeof localStorage === 'undefined') {
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function uniqueTrimmed(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

export function readCourseFormSuggestionsStorage(): StoredCourseFormSuggestions {
  return readRaw();
}

export function rememberCourseFormSuggestions(category: string, level: string): void {
  const current = readRaw();

  writeRaw({
    ...current,
    categories: uniqueTrimmed([...current.categories, category]),
    levels: uniqueTrimmed([...current.levels, level]),
  });
}

export function hideCourseFormSuggestion(type: 'category' | 'level', value: string): void {
  const normalized = value.trim();
  if (!normalized) {
    return;
  }

  const current = readRaw();

  if (type === 'category') {
    writeRaw({
      ...current,
      hiddenCategories: uniqueTrimmed([...current.hiddenCategories, normalized]),
    });
    return;
  }

  writeRaw({
    ...current,
    hiddenLevels: uniqueTrimmed([...current.hiddenLevels, normalized]),
  });
}
