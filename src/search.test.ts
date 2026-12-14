import { expect, it } from 'vitest';
import { EMPTY_PREFERENCES, searchCommands } from './slashMenuLogic';

const cmds = [
  { id: 'a', source: 's', label: 'xreview', raw: '/xreview', desc: '' },
  { id: 'b', source: 's', label: 'x-review', raw: '/x-review', desc: '' },
];

it('ranks word-boundary hits first and boosts frequent commands', () => {
  expect(searchCommands(cmds, [], EMPTY_PREFERENCES, 'review')[0].id).toBe('b');
  const prefs = { ...EMPTY_PREFERENCES, recentUsage: { a: { count: 50, lastUsedAt: 1 } } };
  expect(searchCommands(cmds, [], prefs, 'review')[0].id).toBe('a');
});
