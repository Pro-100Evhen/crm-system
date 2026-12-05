import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const locales = ['en', 'uk'] as const;

describe('translation.json', () => {
  for (const locale of locales) {
    it(`parses ${locale} locale without syntax errors`, () => {
      const filePath = resolve(process.cwd(), `public/locales/${locale}/translation.json`);
      expect(() => JSON.parse(readFileSync(filePath, 'utf8'))).not.toThrow();
    });
  }
});
