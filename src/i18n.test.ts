import { beforeEach, describe, expect, it } from 'vitest';
import { LANG_STORAGE_KEY, loadLocale, saveLocale } from './i18n';
import { EMPTY_PREFERENCES, loadPreferences, savePreferences } from './slashMenuLogic';

describe('i18n persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('defaults to en and persists zh/en in localStorage', () => {
    expect(loadLocale()).toBe('en');

    saveLocale('zh');
    expect(window.localStorage.getItem(LANG_STORAGE_KEY)).toBe('zh');
    expect(loadLocale()).toBe('zh');

    window.localStorage.setItem(LANG_STORAGE_KEY, 'invalid');
    expect(loadLocale()).toBe('en');
  });

  it('preserves optional language field in SlashMenuPreferences', () => {
    const key = 'test.prefs';
    savePreferences(key, { ...EMPTY_PREFERENCES, language: 'zh' });
    expect(loadPreferences(key).language).toBe('zh');
  });
});
