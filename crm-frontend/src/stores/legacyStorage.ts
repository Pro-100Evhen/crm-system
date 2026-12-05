import type { StateStorage } from 'zustand/middleware';
import type { Theme } from '@/lib/themeStorage';
import type { AssistantPanelDimensions } from '@/features/assistant/constants';

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

function isPanelDimensions(value: unknown): value is AssistantPanelDimensions {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as AssistantPanelDimensions).width === 'number' &&
    typeof (value as AssistantPanelDimensions).height === 'number'
  );
}

/** Migrates plain localStorage values to Zustand persist JSON shape. */
export function createLegacyAwareStorage(storage: Storage = localStorage): StateStorage {
  return {
    getItem: (name) => {
      const value = storage.getItem(name);
      if (!value) return null;

      try {
        const parsed: unknown = JSON.parse(value);
        if (typeof parsed === 'object' && parsed !== null && 'state' in parsed) {
          return value;
        }

        if (isTheme(parsed)) {
          return JSON.stringify({ state: { theme: parsed }, version: 0 });
        }

        if (isPanelDimensions(parsed)) {
          return JSON.stringify({ state: { panelDimensions: parsed }, version: 0 });
        }
      } catch {
        if (isTheme(value)) {
          return JSON.stringify({ state: { theme: value }, version: 0 });
        }
      }

      return null;
    },
    setItem: (name, value) => storage.setItem(name, value),
    removeItem: (name) => storage.removeItem(name),
  };
}
