import { useRef, useState } from 'react';
import {
  getMessages,
  loadLocale,
  saveLocale,
  type Locale,
} from './i18n';
import { SlashMenu, type SlashMenuHandle } from './SlashMenu';
import {
  DEFAULT_DEMO_PREFS,
  SAMPLE_COMMANDS,
  SAMPLE_SOURCES,
} from './data/sampleCommands';
import { loadPreferences, savePreferences } from './slashMenuLogic';
import type { SlashCommand, SlashMenuPreferences } from './types';

const DEMO_STORAGE_KEY = 'antigravity.slashMenu.demoPrefs';

export function App() {
  const [inputValue, setInputValue] = useState('/');
  const [open, setOpen] = useState(true);
  const [lastSelected, setLastSelected] = useState<SlashCommand | null>(null);
  const [prefs, setPrefs] = useState<SlashMenuPreferences>(() =>
    loadPreferences(DEMO_STORAGE_KEY, DEFAULT_DEMO_PREFS)
  );
  const [locale, setLocale] = useState<Locale>(
    () => prefs.language ?? loadLocale()
  );
  const menuRef = useRef<SlashMenuHandle>(null);
  const t = getMessages(locale);

  const query = inputValue.startsWith('/') ? inputValue.slice(1) : '';

  const handleInputChange = (val: string) => {
    setInputValue(val);
    setOpen(val.startsWith('/'));
  };

  const handleSelect = (cmd: SlashCommand) => {
    setInputValue(`${cmd.raw} `);
    setLastSelected(cmd);
    setOpen(false);
  };

  const handlePrefsChange = (next: SlashMenuPreferences) => {
    setPrefs(next);
    savePreferences(DEMO_STORAGE_KEY, next);
  };

  const toggleLocale = () => {
    const next: Locale = locale === 'en' ? 'zh' : 'en';
    setLocale(next);
    saveLocale(next);
    handlePrefsChange({ ...prefs, language: next });
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#0f0f12',
        color: '#f4f4f5',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        padding: '24px 16px 40px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ width: '100%', maxWidth: 640, position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <button
            type="button"
            onClick={toggleLocale}
            title={t.langToggleTitle}
            aria-label={t.langToggleTitle}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid #2e2e34',
              background: '#18181b',
              color: '#a1a1aa',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {t.langToggleLabel}
          </button>
        </div>

        {lastSelected && (
          <div
            style={{
              marginBottom: 12,
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #2e2e34',
              background: '#18181b',
              fontSize: 12,
              color: '#a1a1aa',
            }}
          >
            {t.demoInsertedCommand} <code style={{ color: '#f4f4f5' }}>{lastSelected.raw}</code>
          </div>
        )}

        {open && (
          <div style={{ marginBottom: 10 }}>
            <SlashMenu
              ref={menuRef}
              open={open}
              query={query}
              sources={SAMPLE_SOURCES}
              commands={SAMPLE_COMMANDS}
              preferences={prefs}
              onPreferencesChange={handlePrefsChange}
              onSelect={handleSelect}
              onClose={() => setOpen(false)}
              locale={locale}
            />
          </div>
        )}

        <input
          type="text"
          value={inputValue}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={(e) => menuRef.current?.handleKeyDown(e)}
          placeholder={t.demoInputPlaceholder}
          aria-label={t.demoInputAriaLabel}
          style={{
            width: '100%',
            padding: '12px 14px',
            borderRadius: 10,
            border: '1px solid #2e2e34',
            background: '#18181b',
            color: '#f4f4f5',
            fontSize: 14,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>
    </main>
  );
}

export default App;
