import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearCommunicationEntryReferrer,
  getCommunicationEntryReferrer,
  isCommunicationPath,
  persistCommunicationEntryReferrer,
} from '@/features/communication/communicationNavigation';

function createSessionStorageMock(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('communication/communicationNavigation', () => {
  beforeEach(() => {
    vi.stubGlobal('sessionStorage', createSessionStorageMock());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('isCommunicationPath detects communication routes', () => {
    expect(isCommunicationPath('/communication/direct')).toBe(true);
    expect(isCommunicationPath('/communication/chats')).toBe(true);
    expect(isCommunicationPath('/admin/dashboard')).toBe(false);
    expect(isCommunicationPath('/')).toBe(false);
  });

  it('persistCommunicationEntryReferrer stores internal CRM route', () => {
    persistCommunicationEntryReferrer('/admin/logs');
    expect(getCommunicationEntryReferrer()).toBe('/admin/logs');
  });

  it('persistCommunicationEntryReferrer stores home when coming from /', () => {
    persistCommunicationEntryReferrer('/');
    expect(getCommunicationEntryReferrer()).toBe('/');
  });

  it('persistCommunicationEntryReferrer defaults to home on direct entry', () => {
    persistCommunicationEntryReferrer(undefined);
    expect(getCommunicationEntryReferrer()).toBe('/');
  });

  it('persistCommunicationEntryReferrer does not overwrite existing referrer on tab switch', () => {
    persistCommunicationEntryReferrer('/admin/dashboard');
    persistCommunicationEntryReferrer(undefined);
    expect(getCommunicationEntryReferrer()).toBe('/admin/dashboard');
  });

  it('persistCommunicationEntryReferrer maps communication path to home', () => {
    persistCommunicationEntryReferrer('/communication/friends');
    expect(getCommunicationEntryReferrer()).toBe('/');
  });

  it('clearCommunicationEntryReferrer removes stored referrer', () => {
    persistCommunicationEntryReferrer('/teacher');
    clearCommunicationEntryReferrer();
    expect(getCommunicationEntryReferrer()).toBe('/');
  });
});
