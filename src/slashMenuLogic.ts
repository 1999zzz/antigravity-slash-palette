import { isLocale } from './i18n';
import type {
  NavItem,
  SlashCommand,
  SlashMenuPreferences,
  SlashSource,
} from './types';

export const FREQUENT_NAV_ID = 'frequent';
export const BUILTIN_NAV_ID = 'builtin';
export const MAX_RECENT_COMMANDS = 10;

const GROUPED_SOURCE_ORDER: Record<string, number> = {
  'google-workspace': 1,
  'custom-skills': 2,
  'other-plugins': 3,
};

export const EMPTY_PREFERENCES: SlashMenuPreferences = {
  pinnedCommands: [],
  hiddenSources: [],
  recentUsage: {},
};

/** Strip leading "/" and optional source prefix (e.g. "mcp:rea:") for clean display. */
export function stripCommandPrefix(cmd: SlashCommand, prefix?: string): string {
  const base = cmd.label || cmd.raw.replace(/^\//, '');
  if (prefix && base.startsWith(prefix)) {
    return base.slice(prefix.length);
  }
  const mcpMatch = base.match(/^mcp:[^:]+:(.+)$/);
  return mcpMatch ? mcpMatch[1] : base;
}

export function getFrequentCommands(
  commands: SlashCommand[],
  prefs: SlashMenuPreferences,
  recentLimit = MAX_RECENT_COMMANDS
): SlashCommand[] {
  const hiddenSet = new Set(prefs.hiddenSources);
  const pinnedSet = new Set(prefs.pinnedCommands);
  const visible = commands.filter((c) => !hiddenSet.has(c.source));
  const byId = new Map(visible.map((c) => [c.id, c]));

  // All pinned commands are always shown; recent usage fills up to recentLimit below them.
  const pinned = prefs.pinnedCommands
    .map((id) => byId.get(id))
    .filter((c): c is SlashCommand => Boolean(c));

  const recent = visible
    .filter((c) => !pinnedSet.has(c.id))
    .map((c) => ({ cmd: c, usage: prefs.recentUsage[c.id] }))
    .filter((item) => item.usage && item.usage.count > 0)
    .sort((a, b) => {
      if (b.usage.count !== a.usage.count) return b.usage.count - a.usage.count;
      return b.usage.lastUsedAt - a.usage.lastUsedAt;
    })
    .slice(0, recentLimit)
    .map((item) => item.cmd);

  return [...pinned, ...recent];
}

export function getSourceUsageScore(
  sourceId: string,
  commands: SlashCommand[],
  prefs: SlashMenuPreferences
): number {
  return commands
    .filter((c) => c.source === sourceId)
    .reduce((sum, c) => sum + (prefs.recentUsage[c.id]?.count ?? 0), 0);
}

export function getVisibleNavItems(
  sources: SlashSource[],
  commands: SlashCommand[],
  prefs: SlashMenuPreferences
): NavItem[] {
  const hiddenSet = new Set(prefs.hiddenSources);
  const frequentCount = getFrequentCommands(commands, prefs).length;

  const countBySource = new Map<string, number>();
  for (const cmd of commands) {
    countBySource.set(cmd.source, (countBySource.get(cmd.source) ?? 0) + 1);
  }

  const builtin = sources.find((s) => s.id === BUILTIN_NAV_ID);
  // Fixed order: multi-command plugins (by command count desc, then name) before bundled groups.
  const others = sources
    .filter((s) => s.id !== BUILTIN_NAV_ID && !hiddenSet.has(s.id))
    .sort((a, b) => {
      const ga = GROUPED_SOURCE_ORDER[a.id] ?? 0;
      const gb = GROUPED_SOURCE_ORDER[b.id] ?? 0;
      if (ga !== gb) return ga - gb;
      const countDiff = (countBySource.get(b.id) ?? 0) - (countBySource.get(a.id) ?? 0);
      return countDiff !== 0 ? countDiff : a.name.localeCompare(b.name, 'en');
    });

  const items: NavItem[] = [
    {
      id: FREQUENT_NAV_ID,
      name: 'Frequent',
      icon: '★',
      count: frequentCount,
      hideable: false,
    },
  ];

  if (builtin && !hiddenSet.has(builtin.id)) {
    items.push({
      id: builtin.id,
      name: builtin.name,
      icon: builtin.icon ?? '⚙',
      count: countBySource.get(builtin.id) ?? 0,
      hideable: Boolean(builtin.hideable),
      prefix: builtin.prefix,
    });
  }

  for (const s of others) {
    items.push({
      id: s.id,
      name: s.name,
      icon: s.icon ?? '•',
      count: countBySource.get(s.id) ?? 0,
      hideable: s.hideable ?? true,
      prefix: s.prefix,
    });
  }

  return items;
}

export function getDefaultNavId(
  commands: SlashCommand[],
  prefs: SlashMenuPreferences,
  sources: SlashSource[]
): string {
  if (getFrequentCommands(commands, prefs).length > 0) {
    return FREQUENT_NAV_ID;
  }
  if (sources.some((s) => s.id === BUILTIN_NAV_ID)) {
    return BUILTIN_NAV_ID;
  }
  return sources[0]?.id ?? FREQUENT_NAV_ID;
}

/** Simple subsequence / substring relevance score; higher is better, -1 means no match. */
function matchScore(text: string, query: string): number {
  const lower = text.toLowerCase();
  if (lower === query) return 100;
  if (lower.startsWith(query)) return 80;
  const idx = lower.indexOf(query);
  if (idx !== -1) {
    // Word-boundary hits (e.g. "review" in "ponytail-review") beat mid-word hits.
    const boundary = idx > 0 && /[-_:/\s]/.test(lower[idx - 1]) ? 10 : 0;
    return 60 - Math.min(idx, 30) + boundary;
  }

  // Fuzzy character sequence match for ASCII shortcuts (e.g. "icv" -> "investigate_...")
  let qi = 0;
  for (let i = 0; i < lower.length && qi < query.length; i++) {
    if (lower[i] === query[qi]) qi++;
  }
  return qi === query.length ? 20 : -1;
}

export function searchCommands(
  commands: SlashCommand[],
  sources: SlashSource[],
  prefs: SlashMenuPreferences,
  rawQuery: string
): SlashCommand[] {
  const q = rawQuery.trim().replace(/^\//, '').toLowerCase();
  if (!q) return [];

  const hiddenSet = new Set(prefs.hiddenSources);
  const sourceNameById = new Map(sources.map((s) => [s.id, s.name]));

  const boost = (score: number, bonus: number) => (score > 0 ? score + bonus : -1);

  return commands
    .filter((c) => !hiddenSet.has(c.source))
    .map((c) => {
      const srcName = sourceNameById.get(c.source) ?? c.source;
      const best = Math.max(
        boost(matchScore(c.label, q), 10),
        boost(matchScore(c.raw, q), 5),
        matchScore(c.desc, q),
        matchScore(srcName, q)
      );
      // Frequently used commands rank higher among similar matches.
      const count = prefs.recentUsage[c.id]?.count ?? 0;
      return { cmd: c, score: best > 0 ? best + Math.min(Math.log2(1 + count) * 3, 15) : -1 };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.cmd);
}

export function loadPreferences(
  storageKey: string,
  fallback: SlashMenuPreferences = EMPTY_PREFERENCES
): SlashMenuPreferences {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SlashMenuPreferences>;
    return {
      pinnedCommands: Array.isArray(parsed.pinnedCommands) ? parsed.pinnedCommands : fallback.pinnedCommands,
      hiddenSources: Array.isArray(parsed.hiddenSources) ? parsed.hiddenSources : fallback.hiddenSources,
      recentUsage:
        parsed.recentUsage && typeof parsed.recentUsage === 'object'
          ? parsed.recentUsage
          : fallback.recentUsage,
      ...(isLocale(parsed.language)
        ? { language: parsed.language }
        : fallback.language
          ? { language: fallback.language }
          : {}),
    };
  } catch {
    return fallback;
  }
}

export function savePreferences(
  storageKey: string,
  prefs: SlashMenuPreferences
): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private mode errors
  }
}
