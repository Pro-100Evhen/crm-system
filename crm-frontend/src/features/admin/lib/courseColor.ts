const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export function normalizeCourseColor(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;

  if (!HEX_COLOR_PATTERN.test(withHash)) {
    return null;
  }

  return withHash.toUpperCase();
}

export function isValidCourseColor(value: string): boolean {
  return normalizeCourseColor(value) !== null;
}
