import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getMessages,
  type I18nMessages,
  type Locale,
} from './i18n';
import {
  FREQUENT_NAV_ID,
  getDefaultNavId,
  getFrequentCommands,
  getVisibleNavItems,
  loadPreferences,
  savePreferences,
  searchCommands,
  stripCommandPrefix,
} from './slashMenuLogic';
import type {
  FocusPane,
  SlashCommand,
  SlashMenuPreferences,
  SlashSource,
} from './types';
import './slash-menu.css';

export interface SlashMenuHandle {
  /** Forward keydown events from the host chat input. Returns true if handled. */
  handleKeyDown: (e: {
    key: string;
    preventDefault: () => void;
  }) => boolean;
  /** Switch to the command's source group, highlight and scroll it into view. Returns false if hidden/missing. */
  focusCommand: (cmdId: string) => boolean;
}

export interface SlashMenuProps {
  open: boolean;
  /** Text after the leading "/" (empty string when only "/" is typed). */
  query: string;
  sources: SlashSource[];
  commands: SlashCommand[];
  preferences?: SlashMenuPreferences;
  onPreferencesChange?: (next: SlashMenuPreferences) => void;
  storageKey?: string;
  onSelect: (command: SlashCommand) => void;
  onClose: () => void;
  enterHint?: string;
  locale?: Locale;
  className?: string;
}

const DEFAULT_STORAGE_KEY = 'antigravity.slashMenu.prefs';
const HOVER_DEBOUNCE_MS = 60;

function getSourceDisplayName(
  id: string,
  fallbackName: string,
  t: I18nMessages
): string {
  if (id === FREQUENT_NAV_ID) return t.frequent;
  return t.sourceNames[id] ?? fallbackName;
}

function DetailPane({
  cmd,
  source,
  pinned,
  t,
}: {
  cmd?: SlashCommand;
  source?: SlashSource;
  pinned: boolean;
  t: I18nMessages;
}) {
  if (!cmd) return null;
  const sourceName = source
    ? getSourceDisplayName(source.id, source.name, t)
    : getSourceDisplayName(cmd.source, cmd.source, t);
  return (
    <aside className="sm-detail" aria-label={t.commandDetailsAriaLabel}>
      <div className="sm-detail-meta">
        {source?.icon ?? '•'} {sourceName}
        {pinned ? t.pinnedBadge : ''}
      </div>
      <p className="sm-detail-desc">{cmd.desc}</p>
    </aside>
  );
}

export const SlashMenu = forwardRef<SlashMenuHandle, SlashMenuProps>(
  function SlashMenu(
    {
      open,
      query,
      sources,
      commands,
      preferences,
      onPreferencesChange,
      storageKey = DEFAULT_STORAGE_KEY,
      onSelect,
      onClose,
      enterHint,
      locale,
      className,
    },
    ref
  ) {
    const [internalPrefs, setInternalPrefs] = useState<SlashMenuPreferences>(
      () => loadPreferences(storageKey)
    );
    const prefs = preferences ?? internalPrefs;
    const t = useMemo(
      () => getMessages(locale ?? prefs.language ?? 'en'),
      [locale, prefs.language]
    );
    const resolvedEnterHint = enterHint ?? t.defaultEnterHint;

    const updatePrefs = useCallback(
      (updater: (prev: SlashMenuPreferences) => SlashMenuPreferences) => {
        const next = updater(prefs);
        if (!preferences) {
          setInternalPrefs(next);
          savePreferences(storageKey, next);
        }
        onPreferencesChange?.(next);
      },
      [prefs, preferences, storageKey, onPreferencesChange]
    );

    const [activeNav, setActiveNav] = useState<string>(() =>
      getDefaultNavId(commands, prefs, sources)
    );
    const [focusPane, setFocusPane] = useState<FocusPane>('right');
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [showHiddenDrawer, setShowHiddenDrawer] = useState(false);
    const [edgeOffset, setEdgeOffset] = useState({ x: 0, y: 0 });

    const rootRef = useRef<HTMLDivElement>(null);
    const hoverTimerRef = useRef<number | null>(null);
    const pendingFocusIdRef = useRef<string | null>(null);
    const trimmedQuery = query.trim().replace(/^\//, '');
    const isSearchMode = trimmedQuery.length > 0;

    const navItems = useMemo(
      () => getVisibleNavItems(sources, commands, prefs),
      [sources, commands, prefs]
    );

    const hiddenSourceMetas = useMemo(() => {
      const hiddenSet = new Set(prefs.hiddenSources);
      return sources.filter((s) => hiddenSet.has(s.id));
    }, [sources, prefs.hiddenSources]);

    const currentCommands = useMemo(() => {
      if (isSearchMode) {
        return searchCommands(commands, sources, prefs, trimmedQuery);
      }
      if (activeNav === FREQUENT_NAV_ID) {
        return getFrequentCommands(commands, prefs);
      }
      const hiddenSet = new Set(prefs.hiddenSources);
      if (hiddenSet.has(activeNav)) return [];
      return commands.filter((c) => c.source === activeNav);
    }, [isSearchMode, trimmedQuery, activeNav, commands, sources, prefs]);

    const activeNavItem = useMemo(
      () => navItems.find((n) => n.id === activeNav) ?? navItems[0],
      [navItems, activeNav]
    );

    // Keep activeNav & selectedIdx valid when lists change
    useEffect(() => {
      if (!navItems.some((n) => n.id === activeNav)) {
        setActiveNav(getDefaultNavId(commands, prefs, sources));
      }
    }, [navItems, activeNav, commands, prefs, sources]);

    useEffect(() => {
      const targetId = pendingFocusIdRef.current;
      if (targetId) {
        const idx = currentCommands.findIndex((c) => c.id === targetId);
        if (idx !== -1) {
          pendingFocusIdRef.current = null;
          setSelectedIdx(idx);
          const row = rootRef.current?.querySelector(
            `[data-cmd-id="${typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(targetId) : targetId.replace(/"/g, '\\"')}"]`
          );
          if (row && typeof row.scrollIntoView === 'function') {
            row.scrollIntoView({ block: 'nearest' });
          }
          return;
        }
      }
      setSelectedIdx(0);
    }, [trimmedQuery, activeNav, currentCommands]);

    useEffect(() => {
      if (selectedIdx >= currentCommands.length) {
        setSelectedIdx(Math.max(0, currentCommands.length - 1));
      }
    }, [currentCommands.length, selectedIdx]);

    // Reset focus to default landing when reopened
    useEffect(() => {
      if (open) {
        setFocusPane('right');
        setSelectedIdx(0);
        setActiveNav(getDefaultNavId(commands, prefs, sources));
      }
      // Only reset when `open` transitions to true
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Viewport edge avoidance
    useLayoutEffect(() => {
      if (!open || !rootRef.current) {
        setEdgeOffset({ x: 0, y: 0 });
        return;
      }
      const rect = rootRef.current.getBoundingClientRect();
      let dx = 0;
      let dy = 0;
      const pad = 12;
      if (rect.right > window.innerWidth - pad) {
        dx = window.innerWidth - pad - rect.right;
      } else if (rect.left < pad) {
        dx = pad - rect.left;
      }
      if (rect.top < pad) {
        dy = pad - rect.top;
      }
      if (dx !== 0 || dy !== 0) {
        setEdgeOffset({ x: dx, y: dy });
      }
    }, [open]);

    useEffect(() => {
      return () => {
        if (hoverTimerRef.current !== null) {
          window.clearTimeout(hoverTimerRef.current);
        }
      };
    }, []);

    const handleSelectCommand = useCallback(
      (cmd: SlashCommand | undefined) => {
        if (!cmd) return;
        const now = Date.now();
        updatePrefs((prev) => {
          const prevEntry = prev.recentUsage[cmd.id];
          return {
            ...prev,
            recentUsage: {
              ...prev.recentUsage,
              [cmd.id]: {
                count: (prevEntry?.count ?? 0) + 1,
                lastUsedAt: now,
              },
            },
          };
        });
        onSelect(cmd);
      },
      [onSelect, updatePrefs]
    );

    const togglePin = useCallback(
      (cmdId: string) => {
        updatePrefs((prev) => {
          const exists = prev.pinnedCommands.includes(cmdId);
          return {
            ...prev,
            pinnedCommands: exists
              ? prev.pinnedCommands.filter((id) => id !== cmdId)
              : [cmdId, ...prev.pinnedCommands],
          };
        });
      },
      [updatePrefs]
    );

    const hideSource = useCallback(
      (sourceId: string) => {
        updatePrefs((prev) => ({
          ...prev,
          hiddenSources: prev.hiddenSources.includes(sourceId)
            ? prev.hiddenSources
            : [...prev.hiddenSources, sourceId],
        }));
        if (activeNav === sourceId) {
          setActiveNav(FREQUENT_NAV_ID);
          setSelectedIdx(0);
        }
      },
      [activeNav, updatePrefs]
    );

    const restoreSource = useCallback(
      (sourceId: string) => {
        updatePrefs((prev) => ({
          ...prev,
          hiddenSources: prev.hiddenSources.filter((id) => id !== sourceId),
        }));
        setActiveNav(sourceId);
        setSelectedIdx(0);
      },
      [updatePrefs]
    );

    const handleNavHover = useCallback((navId: string) => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      hoverTimerRef.current = window.setTimeout(() => {
        setActiveNav(navId);
        setSelectedIdx(0);
      }, HOVER_DEBOUNCE_MS);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        focusCommand(cmdId: string) {
          const target = commands.find((c) => c.id === cmdId);
          if (!target || prefs.hiddenSources.includes(target.source)) return false;
          pendingFocusIdRef.current = target.id;
          setFocusPane('right');
          if (activeNav === target.source && !isSearchMode) {
            const idx = currentCommands.findIndex((c) => c.id === target.id);
            if (idx !== -1) {
              pendingFocusIdRef.current = null;
              setSelectedIdx(idx);
              const row = rootRef.current?.querySelector(
                `[data-cmd-id="${typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(target.id) : target.id.replace(/"/g, '\\"')}"]`
              );
              if (row && typeof row.scrollIntoView === 'function') {
                row.scrollIntoView({ block: 'nearest' });
              }
            }
          } else {
            setActiveNav(target.source);
          }
          return true;
        },
        handleKeyDown(e) {
          if (!open) return false;

          if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
            return true;
          }

          if (isSearchMode) {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSelectedIdx((i) =>
                currentCommands.length
                  ? (i + 1) % currentCommands.length
                  : 0
              );
              return true;
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSelectedIdx((i) =>
                currentCommands.length
                  ? (i - 1 + currentCommands.length) % currentCommands.length
                  : 0
              );
              return true;
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
              e.preventDefault();
              handleSelectCommand(currentCommands[selectedIdx]);
              return true;
            }
            // Do not intercept ArrowLeft / ArrowRight in search mode
            return false;
          }

          // Browse mode
          if (e.key === 'Tab') {
            e.preventDefault();
            setFocusPane((p) => (p === 'right' ? 'left' : 'right'));
            return true;
          }

          if (focusPane === 'left') {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              if (!navItems.length) return true;
              const curIdx = Math.max(
                0,
                navItems.findIndex((n) => n.id === activeNav)
              );
              const delta = e.key === 'ArrowDown' ? 1 : -1;
              const nextIdx = (curIdx + delta + navItems.length) % navItems.length;
              setActiveNav(navItems[nextIdx].id);
              setSelectedIdx(0);
              return true;
            }
            if (e.key === 'ArrowRight' || e.key === 'Enter') {
              e.preventDefault();
              setFocusPane('right');
              setSelectedIdx(0);
              return true;
            }
            return false;
          }

          // Browse mode, focusPane === 'right'
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setFocusPane('left');
            return true;
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIdx((i) =>
              currentCommands.length ? (i + 1) % currentCommands.length : 0
            );
            return true;
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIdx((i) =>
              currentCommands.length
                ? (i - 1 + currentCommands.length) % currentCommands.length
                : 0
            );
            return true;
          }
          if (e.key === 'Enter') {
            e.preventDefault();
            handleSelectCommand(currentCommands[selectedIdx]);
            return true;
          }
          return false;
        },
      }),
      [
        open,
        isSearchMode,
        focusPane,
        navItems,
        activeNav,
        commands,
        prefs.hiddenSources,
        currentCommands,
        selectedIdx,
        handleSelectCommand,
        onClose,
      ]
    );

    if (!open) return null;

    const highlightedCmd = currentCommands[selectedIdx];
    const sourceMap = new Map(sources.map((s) => [s.id, s]));

    return (
      <div
        ref={rootRef}
        role="dialog"
        aria-label={t.paletteAriaLabel}
        className={`sm-root${className ? ` ${className}` : ''}`}
        style={
          edgeOffset.x !== 0 || edgeOffset.y !== 0
            ? { transform: `translate(${edgeOffset.x}px, ${edgeOffset.y}px)` }
            : undefined
        }
      >
        {isSearchMode ? (
          <>
            <div className="sm-search-header">
              <span>{t.searchSummary(trimmedQuery, currentCommands.length)}</span>
              <span>{t.clearInputToBrowse}</span>
            </div>
            <div className="sm-split">
            <div className="sm-cmd-list sm-scroll" role="listbox">
              {currentCommands.length === 0 ? (
                <div className="sm-empty">
                  {t.noMatchingCommands}
                </div>
              ) : (
                currentCommands.map((cmd, idx) => {
                  const src = sourceMap.get(cmd.source);
                  const isPinned = prefs.pinnedCommands.includes(cmd.id);
                  return (
                    <div
                      key={cmd.id}
                      role="option"
                      aria-selected={idx === selectedIdx}
                      data-selected={idx === selectedIdx}
                      className="sm-cmd-row"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => handleSelectCommand(cmd)}
                    >
                      <div className="sm-cmd-main">
                        <div className="sm-cmd-title-line">
                          <span className="sm-cmd-name">
                            {stripCommandPrefix(cmd, src?.prefix)}
                          </span>
                          <span className="sm-source-pill">
                            {src?.icon ?? '•'} {src ? getSourceDisplayName(src.id, src.name, t) : cmd.source}
                          </span>
                        </div>
                        <p className="sm-cmd-desc">{cmd.desc}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={isPinned ? t.unpinCommand : t.pinCommand}
                        data-pinned={isPinned}
                        className="sm-pin-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePin(cmd.id);
                        }}
                      >
                        {isPinned ? '★' : '☆'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
            <DetailPane cmd={highlightedCmd} source={highlightedCmd ? sourceMap.get(highlightedCmd.source) : undefined} pinned={highlightedCmd ? prefs.pinnedCommands.includes(highlightedCmd.id) : false} t={t} />
            </div>
          </>
        ) : (
          <div className="sm-body">
            <aside className="sm-left" aria-label={t.commandSourcesAriaLabel}>
              <div className="sm-nav-list sm-scroll" role="tablist">
                {navItems.map((item) => {
                  const isActive = item.id === activeNav;
                  const isFocused = focusPane === 'left' && isActive;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-active={isActive}
                      data-focused={isFocused}
                      className="sm-nav-item"
                      onMouseEnter={() => handleNavHover(item.id)}
                      onClick={() => {
                        setActiveNav(item.id);
                        setFocusPane('right');
                        setSelectedIdx(0);
                      }}
                    >
                      <span className="sm-nav-label">
                        <span>{item.icon}</span>
                        <span className="sm-nav-name">
                          {getSourceDisplayName(item.id, item.name, t)}
                        </span>
                      </span>
                      <span className="sm-nav-count">{item.count}</span>
                    </button>
                  );
                })}
              </div>

              {hiddenSourceMetas.length > 0 && (
                <div className="sm-hidden-drawer">
                  <button
                    type="button"
                    className="sm-hidden-toggle"
                    onClick={() => setShowHiddenDrawer((v) => !v)}
                  >
                    <span>{t.hiddenCount(hiddenSourceMetas.length)}</span>
                    <span>{showHiddenDrawer ? '▾' : '▸'}</span>
                  </button>
                  {showHiddenDrawer && (
                    <div className="sm-hidden-list sm-scroll">
                      {hiddenSourceMetas.map((src) => (
                        <div key={src.id} className="sm-hidden-row">
                          <span className="sm-nav-name">
                            {src.icon ?? '•'} {getSourceDisplayName(src.id, src.name, t)}
                          </span>
                          <button
                            type="button"
                            className="sm-restore-btn"
                            onClick={() => restoreSource(src.id)}
                          >
                            {t.restoreBtn}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </aside>

            <section className="sm-right" aria-label={t.commandListAriaLabel}>
              <div className="sm-right-header">
                <span>
                  {activeNavItem?.icon}{' '}
                  {activeNavItem
                    ? getSourceDisplayName(activeNavItem.id, activeNavItem.name, t)
                    : ''}
                </span>
                {activeNavItem?.hideable && (
                  <button
                    type="button"
                    className="sm-hide-source-btn"
                    onClick={() => hideSource(activeNavItem.id)}
                  >
                    {t.hideSourceBtn}
                  </button>
                )}
              </div>

              <div className="sm-split">
              <div className="sm-cmd-list sm-scroll" role="listbox">
                {currentCommands.length === 0 ? (
                  <div className="sm-empty">
                    {activeNav === FREQUENT_NAV_ID
                      ? t.noFrequentCommands
                      : t.noSourceCommands}
                  </div>
                ) : (
                  currentCommands.map((cmd, idx) => {
                    const src = sourceMap.get(cmd.source);
                    const isPinned = prefs.pinnedCommands.includes(cmd.id);
                    const displayLabel = stripCommandPrefix(
                      cmd,
                      activeNavItem?.prefix ?? src?.prefix
                    );
                    return (
                      <div
                        key={cmd.id}
                        data-cmd-id={cmd.id}
                        role="option"
                        aria-selected={idx === selectedIdx}
                        data-selected={idx === selectedIdx}
                        className="sm-cmd-row"
                        onMouseEnter={() => {
                          setFocusPane('right');
                          setSelectedIdx(idx);
                        }}
                        onClick={() => handleSelectCommand(cmd)}
                      >
                        <div className="sm-cmd-main">
                          <div className="sm-cmd-title-line">
                            <span className="sm-cmd-name">{displayLabel}</span>
                            {activeNav === FREQUENT_NAV_ID && src && (
                              <span className="sm-source-pill">
                                {src.icon ?? '•'} {getSourceDisplayName(src.id, src.name, t)}
                              </span>
                            )}
                          </div>
                          <p className="sm-cmd-desc">{cmd.desc}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={isPinned ? t.unpinCommand : t.pinCommand}
                          data-pinned={isPinned}
                          className="sm-pin-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePin(cmd.id);
                          }}
                        >
                          {isPinned ? '★' : '☆'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
              <DetailPane cmd={highlightedCmd} source={highlightedCmd ? sourceMap.get(highlightedCmd.source) : undefined} pinned={highlightedCmd ? prefs.pinnedCommands.includes(highlightedCmd.id) : false} t={t} />
              </div>
            </section>
          </div>
        )}

        <footer className="sm-status-bar">
          <span className="sm-raw-cmd">
            {highlightedCmd ? highlightedCmd.raw : ''}
          </span>
          <span className="sm-hints">
            {t.footerHints(resolvedEnterHint)}
          </span>
        </footer>
      </div>
    );
  }
);
