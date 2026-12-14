import type { Locale } from './i18n';

export interface SlashSource {
  id: string;
  name: string;
  icon?: string;
  hideable?: boolean;
  /** Optional prefix to strip in group view, e.g. "mcp:rea:" */
  prefix?: string;
}

export interface SlashCommand {
  id: string;
  source: string;
  label: string;
  /** Full raw command inserted into chat input, e.g. "/mcp:rea:investigate_feature" */
  raw: string;
  desc: string;
}

export interface UsageEntry {
  count: number;
  lastUsedAt: number;
}

export interface SlashMenuPreferences {
  pinnedCommands: string[];
  hiddenSources: string[];
  recentUsage: Record<string, UsageEntry>;
  language?: Locale;
}

export type FocusPane = 'left' | 'right';

export interface NavItem {
  id: string;
  name: string;
  icon: string;
  count: number;
  hideable: boolean;
  prefix?: string;
}
