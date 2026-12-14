import type { SlashCommand, SlashMenuPreferences, SlashSource } from '../types';

export const SAMPLE_SOURCES: SlashSource[] = [
  { id: 'builtin', name: 'Built-in', icon: '⚙', hideable: false },
  { id: 'superpowers', name: 'Superpowers', icon: '⚡', hideable: true },
  { id: 'ponytail', name: 'Ponytail', icon: '✂️', hideable: true },
  { id: 'google-workspace', name: 'Google Workspace', icon: '📦', hideable: true },
];

export const SAMPLE_COMMANDS: SlashCommand[] = [
  { id: '/goal', source: 'builtin', label: 'goal', raw: '/goal', desc: 'Run continuously until the specified goal is fully achieved.' },
  { id: '/plan', source: 'builtin', label: 'plan', raw: '/plan', desc: 'Draft a step-by-step plan and confirm it before execution.' },
  { id: '/compact', source: 'builtin', label: 'compact', raw: '/compact', desc: 'Summarize and compact the current conversation to free context window.' },
  { id: '/browser', source: 'builtin', label: 'browser', raw: '/browser', desc: 'Search, browse, or interact with web apps using the built-in browser.' },
  { id: '/schedule', source: 'builtin', label: 'schedule', raw: '/schedule', desc: 'Set a one-shot timer or recurring background schedule.' },
  { id: '/boost', source: 'builtin', label: 'boost', raw: '/boost', desc: 'Deep thinking, multi-perspective planning, and rigorous verification mode.' },

  { id: '/brainstorming', source: 'superpowers', label: 'brainstorming', raw: '/brainstorming', desc: 'Explore requirements and align on design before building new features.' },
  { id: '/writing-plans', source: 'superpowers', label: 'writing-plans', raw: '/writing-plans', desc: 'Break clear requirements into small, verifiable implementation tasks.' },
  { id: '/systematic-debugging', source: 'superpowers', label: 'systematic-debugging', raw: '/systematic-debugging', desc: 'Find root causes systematically before proposing bug fixes.' },
  { id: '/test-driven-development', source: 'superpowers', label: 'test-driven-development', raw: '/test-driven-development', desc: 'Follow the red-green-refactor TDD loop before writing production code.' },
  { id: '/verification-before-completion', source: 'superpowers', label: 'verification-before-completion', raw: '/verification-before-completion', desc: 'Run verification commands and confirm output before claiming completion.' },

  { id: '/ponytail-review', source: 'ponytail', label: 'ponytail-review', raw: '/ponytail-review', desc: 'Trace upstream and downstream callers to review changes for bugs and bloat.' },
  { id: '/ponytail-audit', source: 'ponytail', label: 'ponytail-audit', raw: '/ponytail-audit', desc: 'Audit the repository for bugs, security risks, and redundant code.' },

  { id: '/gdrive', source: 'google-workspace', label: 'gdrive', raw: '/gdrive', desc: 'Browse, search, download, upload, and manage Google Drive files.' },
];

export const DEFAULT_DEMO_PREFS: SlashMenuPreferences = {
  pinnedCommands: ['/brainstorming', '/ponytail-review'],
  hiddenSources: [],
  recentUsage: {
    '/plan': { count: 8, lastUsedAt: 1000 },
    '/goal': { count: 6, lastUsedAt: 900 },
  },
};
