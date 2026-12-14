import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SlashMenu, type SlashMenuHandle } from './SlashMenu';
import { EMPTY_PREFERENCES } from './slashMenuLogic';
import type { SlashCommand, SlashMenuPreferences, SlashSource } from './types';
import './mcp-app.css';

interface CatalogPayload {
  sources?: SlashSource[];
  commands?: SlashCommand[];
  preferences?: SlashMenuPreferences;
  initialQuery?: string;
}

type ClickAction = 'draft' | 'send' | 'attach' | 'copy';
const MODE_KEY = 'slash-palette.clickMode';
const MODE_LABELS: Record<ClickAction, string> = {
  draft: 'Add to draft (Default)',
  send: 'Send directly',
  attach: 'Attach to next message',
  copy: 'Copy to clipboard',
};
const ENTER_HINTS: Record<ClickAction, string> = {
  draft: 'Enter Add to draft',
  send: 'Enter Send',
  attach: 'Enter Attach',
  copy: 'Enter Copy',
};

function McpSlashPaletteApp() {
  const [sources, setSources] = useState<SlashSource[]>([]);
  const [commands, setCommands] = useState<SlashCommand[]>([]);
  const [prefs, setPrefs] = useState<SlashMenuPreferences>(EMPTY_PREFERENCES);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [canMessage, setCanMessage] = useState(false);
  const [canContext, setCanContext] = useState(false);
  const [clickAction, setClickAction] = useState<ClickAction>(() => {
    try {
      const saved = localStorage.getItem(MODE_KEY) as ClickAction | null;
      return saved && saved in MODE_LABELS ? saved : 'draft';
    } catch {
      return 'draft';
    }
  });
  const [draftCommands, setDraftCommands] = useState<SlashCommand[]>([]);
  const [draftNote, setDraftNote] = useState('');
  const draftRef = useRef<HTMLTextAreaElement>(null);

  const appRef = useRef<App | null>(null);
  const menuRef = useRef<SlashMenuHandle>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const applyPayload = useCallback((payload: CatalogPayload | undefined) => {
    if (!payload) return;
    if (Array.isArray(payload.sources)) setSources(payload.sources);
    if (Array.isArray(payload.commands)) setCommands(payload.commands);
    if (payload.preferences) setPrefs(payload.preferences);
    if (typeof payload.initialQuery === 'string' && payload.initialQuery) {
      setQuery(payload.initialQuery);
    }
    setLoading(false);
  }, []);

  const showToast = useCallback((msg: string) => {
    setStatusMsg(msg);
  }, []);

  useEffect(() => {
    const app = new App({ name: 'slash-palette', version: '0.1.0' }, {});
    appRef.current = app;

    app.ontoolinput = () => {
      setLoading(true);
    };

    app.ontoolresult = (result) => {
      applyPayload(result.structuredContent as CatalogPayload | undefined);
    };

    app.onhostcontextchanged = (ctx) => {
      if (ctx.theme) applyDocumentTheme(ctx.theme);
      if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    };

    app
      .connect()
      .then(async () => {
        const ctx = app.getHostContext();
        if (ctx?.theme) applyDocumentTheme(ctx.theme);
        if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

        const caps = app.getHostCapabilities() as Record<string, unknown> | undefined;
        const hasMsg = Boolean(caps?.message);
        const hasCtx = Boolean(caps?.updateModelContext);
        setCanMessage(hasMsg);
        setCanContext(hasCtx);

        // Fallback fetch if tool result wasn't pushed yet
        try {
          const res = await app.callServerTool({
            name: 'refresh_catalog',
            arguments: {},
          });
          applyPayload(res.structuredContent as CatalogPayload | undefined);
        } catch {
          setLoading(false);
        }
      })
      .catch(() => {
        setLoading(false);
      });
  }, [applyPayload]);

  const handlePrefsChange = useCallback((next: SlashMenuPreferences) => {
    setPrefs(next);
    appRef.current
      ?.callServerTool({
        name: 'save_preferences',
        arguments: next as unknown as Record<string, unknown>,
      })
      .catch(() => {});
  }, []);

  const handleRefresh = useCallback(async () => {
    if (!appRef.current) return;
    setLoading(true);
    try {
      const res = await appRef.current.callServerTool({
        name: 'refresh_catalog',
        arguments: {},
      });
      applyPayload(res.structuredContent as CatalogPayload | undefined);
      showToast('Catalog refreshed');
    } catch {
      setLoading(false);
      showToast('Refresh failed');
    }
  }, [applyPayload, showToast]);

  const deliver = useCallback(
    async (mode: Exclude<ClickAction, 'draft'>, text: string, desc = ''): Promise<boolean> => {
      const app = appRef.current;
      try {
        if (mode === 'send' && canMessage && app) {
          await app.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
          showToast(`Sent ${text}`);
          return true;
        }
        if (mode === 'attach' && canContext && app) {
          await app.updateModelContext({
            content: [{ type: 'text', text: `User selected command ${text}${desc ? ` (${desc})` : ''} from Slash Palette.` }],
          });
          showToast(`Attached ${text} to next message`);
          return true;
        }
        await navigator.clipboard?.writeText(text);
        showToast(`Copied ${text}`);
        return true;
      } catch {
        showToast(`Action failed — you can type ${text} manually`);
        return false;
      }
    },
    [canMessage, canContext, showToast]
  );

  const handleSelect = useCallback(
    async (cmd: SlashCommand) => {
      if (clickAction === 'draft') {
        setDraftCommands((prev) => {
          if (prev.some((item) => item.id === cmd.id)) {
            showToast(`${cmd.raw} is already in draft`);
            return prev;
          }
          return [...prev, cmd];
        });
        setTimeout(() => draftRef.current?.focus(), 0);
        return;
      }
      await deliver(clickAction, cmd.raw, cmd.desc);
    },
    [clickAction, deliver, showToast]
  );

  const removeDraftCommand = useCallback((cmdId: string) => {
    setDraftCommands((prev) => prev.filter((item) => item.id !== cmdId));
  }, []);

  const locateDraftCommand = useCallback(
    (cmd: SlashCommand) => {
      if (query) setQuery('');
      const ok = menuRef.current?.focusCommand(cmd.id);
      if (ok) {
        showToast(`Located ${cmd.raw}`);
      } else {
        showToast(`${cmd.raw} source is hidden or missing`);
      }
    },
    [query, showToast]
  );

  const hasDraft = draftCommands.length > 0 || draftNote.trim().length > 0;

  // Draft is delivered with the best capability the host offers.
  const sendDraft = useCallback(async () => {
    const text = [...draftCommands.map((c) => c.raw), draftNote.trim()]
      .filter(Boolean)
      .join(' ');
    if (!text) return;
    const mode = canMessage ? 'send' : canContext ? 'attach' : 'copy';
    if (await deliver(mode, text)) {
      setDraftCommands([]);
      setDraftNote('');
    }
  }, [draftCommands, draftNote, canMessage, canContext, deliver]);

  const changeMode = (mode: ClickAction) => {
    setClickAction(mode);
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // storage unavailable in sandboxed iframe; mode just won't persist
    }
  };

  return (
    <div className="mcp-shell">
      <div className="mcp-toolbar">
        <div className="mcp-search-box">
          <span className="mcp-search-prefix">/</span>
          <input
            ref={inputRef}
            type="text"
            className="mcp-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => menuRef.current?.handleKeyDown(e)}
            placeholder="Search plugins or commands (e.g. plan, review, debug)..."
            aria-label="Search commands"
          />
          {query && (
            <button
              type="button"
              className="mcp-icon-btn"
              style={{ padding: '1px 6px', border: 'none' }}
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        <button
          type="button"
          className="mcp-icon-btn"
          onClick={handleRefresh}
          title="Rescan local plugins and skills"
        >
          ↻ Refresh
        </button>
      </div>

      <div className="mcp-action-bar">
        <select
          className="mcp-mode-select"
          value={clickAction}
          onChange={(e) => changeMode(e.target.value as ClickAction)}
          aria-label="Click action"
        >
          {(Object.keys(MODE_LABELS) as ClickAction[]).map((m) => (
            <option key={m} value={m}>
              {MODE_LABELS[m]}
            </option>
          ))}
        </select>
        <span className="mcp-toast">
          {loading ? 'Scanning local plugins...' : statusMsg}
        </span>
      </div>

      <div className="mcp-menu-host">
        <SlashMenu
          ref={menuRef}
          open
          query={query}
          sources={sources}
          commands={commands}
          preferences={prefs}
          onPreferencesChange={handlePrefsChange}
          onSelect={handleSelect}
          onClose={() => setQuery('')}
          enterHint={ENTER_HINTS[clickAction]}
        />
      </div>

      {clickAction === 'draft' && (
        <div className="mcp-draft-bar">
          <div className="mcp-draft-composer">
            {draftCommands.length > 0 && (
              <div className="mcp-draft-chips" aria-label="Selected commands">
                {draftCommands.map((cmd) => (
                  <span key={cmd.id} className="mcp-draft-chip" title={cmd.desc}>
                    <span className="mcp-draft-chip-label">{cmd.raw}</span>
                    <span className="mcp-draft-chip-actions">
                      <button
                        type="button"
                        className="mcp-chip-btn"
                        onClick={() => locateDraftCommand(cmd)}
                        title="Locate in list"
                        aria-label={`Locate ${cmd.raw}`}
                      >
                        ⌖
                      </button>
                      <button
                        type="button"
                        className="mcp-chip-btn mcp-chip-del"
                        onClick={() => removeDraftCommand(cmd.id)}
                        title="Remove from draft"
                        aria-label={`Remove ${cmd.raw}`}
                      >
                        ✕
                      </button>
                    </span>
                  </span>
                ))}
              </div>
            )}
            <textarea
              ref={draftRef}
              className="mcp-draft-input"
              rows={2}
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void sendDraft();
                } else if (e.key === 'Backspace' && !draftNote && draftCommands.length > 0) {
                  e.preventDefault();
                  setDraftCommands((prev) => prev.slice(0, -1));
                } else if (e.key === 'Escape') {
                  inputRef.current?.focus();
                }
              }}
              placeholder={
                draftCommands.length > 0
                  ? 'Add arguments or notes, then press Ctrl+Enter to send (Backspace removes last command)'
                  : 'Click multiple commands to compose a prompt, then press Ctrl+Enter to send'
              }
              aria-label="Command draft"
            />
          </div>
          <div className="mcp-draft-actions">
            {hasDraft && (
              <button
                type="button"
                className="mcp-icon-btn"
                onClick={() => {
                  setDraftCommands([]);
                  setDraftNote('');
                }}
              >
                Clear
              </button>
            )}
            <button
              type="button"
              className="mcp-icon-btn mcp-send-btn"
              disabled={!hasDraft}
              onClick={() => void sendDraft()}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <McpSlashPaletteApp />
  </StrictMode>
);
