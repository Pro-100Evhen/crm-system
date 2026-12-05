import { describe, expect, it } from 'vitest';

import { isValidCourseColor, normalizeCourseColor } from '@/features/admin/lib/courseColor';

describe('admin/courseColor', () => {
  it('normalizes lowercase hex with hash', () => {
    expect(normalizeCourseColor('#3b82f6')).toBe('#3B82F6');
  });

  it('normalizes hex without hash', () => {
    expect(normalizeCourseColor('A855F7')).toBe('#A855F7');
  });

  it('rejects invalid values', () => {
    expect(normalizeCourseColor('blue')).toBeNull();
    expect(isValidCourseColor('not-a-color')).toBe(false);
  });
});
