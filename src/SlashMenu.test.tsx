import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SlashMenu, type SlashMenuHandle } from './SlashMenu';
import { EMPTY_PREFERENCES } from './slashMenuLogic';
import type { SlashCommand, SlashMenuPreferences, SlashSource } from './types';

const SOURCES: SlashSource[] = [
  { id: 'builtin', name: 'Built-in', icon: '⚙', hideable: false },
  { id: 'demo-mcp', name: 'Demo (MCP)', icon: '🔬', hideable: true, prefix: 'mcp:demo:' },
  { id: 'ponytail', name: 'Ponytail', icon: '✂️', hideable: true },
];

const COMMANDS: SlashCommand[] = [
  { id: '/plan', source: 'builtin', label: 'plan', raw: '/plan', desc: 'Draft a step-by-step plan' },
  { id: '/goal', source: 'builtin', label: 'goal', raw: '/goal', desc: 'Run until goal completes' },
  {
    id: 'mcp:demo:inspect_trace',
    source: 'demo-mcp',
    label: 'mcp:demo:inspect_trace',
    raw: '/mcp:demo:inspect_trace',
    desc: 'Inspect trace evidence',
  },
  {
    id: '/ponytail-review',
    source: 'ponytail',
    label: 'ponytail-review',
    raw: '/ponytail-review',
    desc: 'Upstream and downstream code review',
  },
];

describe('SlashMenu', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('defaults to Frequent when frequent items exist, and falls back to Built-in when empty', () => {
    const { rerender } = render(
      <SlashMenu
        open
        query=""
        sources={SOURCES}
        commands={COMMANDS}
        preferences={EMPTY_PREFERENCES}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const builtinTab = screen.getByRole('tab', { name: /Built-in/ });
    expect(builtinTab).toHaveAttribute('aria-selected', 'true');

    const withPin: SlashMenuPreferences = {
      ...EMPTY_PREFERENCES,
      pinnedCommands: ['/ponytail-review'],
    };
    rerender(
      <SlashMenu
        open={false}
        query=""
        sources={SOURCES}
        commands={COMMANDS}
        preferences={withPin}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );
    rerender(
      <SlashMenu
        open
        query=""
        sources={SOURCES}
        commands={COMMANDS}
        preferences={withPin}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const freqTab = screen.getByRole('tab', { name: /Frequent/ });
    expect(freqTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('ponytail-review')).toBeInTheDocument();
  });

  it('strips mcp:<server>: prefix in group view while showing raw command in status bar', () => {
    render(
      <SlashMenu
        open
        query=""
        sources={SOURCES}
        commands={COMMANDS}
        preferences={EMPTY_PREFERENCES}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: /Demo/ }));
    expect(screen.getByText('inspect_trace')).toBeInTheDocument();
    expect(screen.getByText('/mcp:demo:inspect_trace')).toBeInTheDocument();
  });

  it('supports global search across visible plugins and excludes hidden sources', () => {
    const prefs: SlashMenuPreferences = {
      ...EMPTY_PREFERENCES,
      hiddenSources: ['demo-mcp'],
    };
    render(
      <SlashMenu
        open
        query="review"
        sources={SOURCES}
        commands={COMMANDS}
        preferences={prefs}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/1 match/)).toBeInTheDocument();
    expect(screen.getByText('ponytail-review')).toBeInTheDocument();
  });

  it('hides and restores a source via the hidden drawer', () => {
    render(
      <SlashMenu
        open
        query=""
        sources={SOURCES}
        commands={COMMANDS}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: /Demo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Hide source' }));

    expect(screen.queryByRole('tab', { name: /Demo/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Hidden \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));

    expect(screen.getByRole('tab', { name: /Demo/ })).toBeInTheDocument();
  });

  it('handles keyboard navigation in browse and search modes per spec', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    const ref = createRef<SlashMenuHandle>();

    const { rerender } = render(
      <SlashMenu
        ref={ref}
        open
        query=""
        sources={SOURCES}
        commands={COMMANDS}
        preferences={EMPTY_PREFERENCES}
        onSelect={onSelect}
        onClose={onClose}
      />
    );

    const press = (key: string) => {
      let handled: boolean | undefined;
      act(() => {
        handled = ref.current?.handleKeyDown({ key, preventDefault: vi.fn() });
      });
      return handled;
    };

    // Default focus right on 内置: ArrowDown moves from /plan to /goal, Enter selects /goal
    press('ArrowDown');
    press('Enter');
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: '/goal' }));

    // ArrowLeft moves focus to left pane; ArrowDown cycles Built-in -> Demo -> Ponytail; ArrowRight enters right pane
    press('ArrowLeft');
    press('ArrowDown');
    expect(screen.getByRole('tab', { name: /Demo/ })).toHaveAttribute('aria-selected', 'true');
    press('ArrowRight');
    press('Enter');
    expect(onSelect).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'mcp:demo:inspect_trace' })
    );

    // Search mode: ArrowLeft is NOT intercepted; Tab selects highlighted command; Esc closes
    rerender(
      <SlashMenu
        ref={ref}
        open
        query="plan"
        sources={SOURCES}
        commands={COMMANDS}
        preferences={EMPTY_PREFERENCES}
        onSelect={onSelect}
        onClose={onClose}
      />
    );
    expect(press('ArrowLeft')).toBe(false);

    const listbox = screen.getByRole('listbox');
    expect(within(listbox).getByText('plan')).toBeInTheDocument();

    press('Tab');
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: '/plan' }));

    press('Escape');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows all pinned commands beyond 6 without truncation', () => {
    const manyCmds: SlashCommand[] = Array.from({ length: 8 }, (_, i) => ({
      id: `/cmd-${i}`,
      source: 'builtin',
      label: `cmd-${i}`,
      raw: `/cmd-${i}`,
      desc: `desc ${i}`,
    }));
    const prefs: SlashMenuPreferences = {
      ...EMPTY_PREFERENCES,
      pinnedCommands: manyCmds.map((c) => c.id),
    };
    render(
      <SlashMenu
        open
        query=""
        sources={SOURCES}
        commands={manyCmds}
        preferences={prefs}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('cmd-7')).toBeInTheDocument();
  });

  it('focusCommand switches to the source group and highlights the target command', () => {
    const ref = createRef<SlashMenuHandle>();
    render(
      <SlashMenu
        ref={ref}
        open
        query=""
        sources={SOURCES}
        commands={COMMANDS}
        preferences={EMPTY_PREFERENCES}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    let located = false;
    act(() => {
      located = ref.current?.focusCommand('mcp:demo:inspect_trace') ?? false;
    });
    expect(located).toBe(true);
    expect(screen.getByRole('tab', { name: /Demo/ })).toHaveAttribute('aria-selected', 'true');
    const option = screen.getByRole('option', { selected: true });
    expect(within(option).getByText('inspect_trace')).toBeInTheDocument();
  });

  it('renders localized Chinese UI strings when locale or preferences.language is zh', () => {
    const prefs: SlashMenuPreferences = {
      ...EMPTY_PREFERENCES,
      hiddenSources: ['demo-mcp'],
      language: 'zh',
    };
    const { rerender } = render(
      <SlashMenu
        open
        query=""
        sources={SOURCES}
        commands={COMMANDS}
        preferences={prefs}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('tab', { name: /常用/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /内置/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /已隐藏 \(1\)/ })).toBeInTheDocument();
    expect(screen.getByText(/Enter 选择/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Ponytail/ }));
    expect(screen.getByRole('button', { name: '隐藏来源' })).toBeInTheDocument();

    rerender(
      <SlashMenu
        open
        query="review"
        sources={SOURCES}
        commands={COMMANDS}
        preferences={prefs}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByText(/搜索 “review” · 1 个匹配/)).toBeInTheDocument();
    expect(screen.getByText('清空输入以浏览')).toBeInTheDocument();
  });
});
