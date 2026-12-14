export type Locale = 'en' | 'zh';

export const LANG_STORAGE_KEY = 'slash-palette.lang';

export interface I18nMessages {
  langToggleLabel: string;
  langToggleTitle: string;
  frequent: string;
  sourceNames: Record<string, string>;
  searchPlaceholder: string;
  searchAriaLabel: string;
  clearSearchAriaLabel: string;
  refreshBtn: string;
  refreshTitle: string;
  clickActionAriaLabel: string;
  scanningPlugins: string;
  catalogRefreshed: string;
  refreshFailed: string;
  modeLabels: {
    draft: string;
    send: string;
    attach: string;
    copy: string;
  };
  enterHints: {
    draft: string;
    send: string;
    attach: string;
    copy: string;
  };
  defaultEnterHint: string;
  sentToast: (text: string) => string;
  attachedToast: (text: string) => string;
  copiedToast: (text: string) => string;
  actionFailedToast: (text: string) => string;
  alreadyInDraftToast: (raw: string) => string;
  locatedToast: (raw: string) => string;
  sourceHiddenToast: (raw: string) => string;
  selectedCommandsAriaLabel: string;
  locateInListTitle: string;
  locateAriaLabel: (raw: string) => string;
  removeFromDraftTitle: string;
  removeAriaLabel: (raw: string) => string;
  draftPlaceholderWithCmds: string;
  draftPlaceholderEmpty: string;
  draftAriaLabel: string;
  clearBtn: string;
  sendBtn: string;
  commandDetailsAriaLabel: string;
  pinnedBadge: string;
  paletteAriaLabel: string;
  searchSummary: (query: string, count: number) => string;
  clearInputToBrowse: string;
  noMatchingCommands: string;
  pinCommand: string;
  unpinCommand: string;
  commandSourcesAriaLabel: string;
  hiddenCount: (count: number) => string;
  restoreBtn: string;
  commandListAriaLabel: string;
  hideSourceBtn: string;
  noFrequentCommands: string;
  noSourceCommands: string;
  footerHints: (enterHint: string) => string;
  demoInsertedCommand: string;
  demoInputPlaceholder: string;
  demoInputAriaLabel: string;
}

const EN_MESSAGES: I18nMessages = {
  langToggleLabel: '中文',
  langToggleTitle: 'Switch UI language to 中文',
  frequent: 'Frequent',
  sourceNames: {},
  searchPlaceholder: 'Search plugins or commands (e.g. plan, review, debug)...',
  searchAriaLabel: 'Search commands',
  clearSearchAriaLabel: 'Clear search',
  refreshBtn: '↻ Refresh',
  refreshTitle: 'Rescan local plugins and skills',
  clickActionAriaLabel: 'Click action',
  scanningPlugins: 'Scanning local plugins...',
  catalogRefreshed: 'Catalog refreshed',
  refreshFailed: 'Refresh failed',
  modeLabels: {
    draft: 'Add to draft (Default)',
    send: 'Send directly',
    attach: 'Attach to next message',
    copy: 'Copy to clipboard',
  },
  enterHints: {
    draft: 'Enter Add to draft',
    send: 'Enter Send',
    attach: 'Enter Attach',
    copy: 'Enter Copy',
  },
  defaultEnterHint: 'Enter Select',
  sentToast: (text) => `Sent ${text}`,
  attachedToast: (text) => `Attached ${text} to next message`,
  copiedToast: (text) => `Copied ${text}`,
  actionFailedToast: (text) => `Action failed — you can type ${text} manually`,
  alreadyInDraftToast: (raw) => `${raw} is already in draft`,
  locatedToast: (raw) => `Located ${raw}`,
  sourceHiddenToast: (raw) => `${raw} source is hidden or missing`,
  selectedCommandsAriaLabel: 'Selected commands',
  locateInListTitle: 'Locate in list',
  locateAriaLabel: (raw) => `Locate ${raw}`,
  removeFromDraftTitle: 'Remove from draft',
  removeAriaLabel: (raw) => `Remove ${raw}`,
  draftPlaceholderWithCmds:
    'Add arguments or notes, then press Ctrl+Enter to send (Backspace removes last command)',
  draftPlaceholderEmpty:
    'Click multiple commands to compose a prompt, then press Ctrl+Enter to send',
  draftAriaLabel: 'Command draft',
  clearBtn: 'Clear',
  sendBtn: 'Send',
  commandDetailsAriaLabel: 'Command details',
  pinnedBadge: ' · ★ Pinned',
  paletteAriaLabel: 'Slash command palette',
  searchSummary: (query, count) =>
    `Search “${query}” · ${count} ${count === 1 ? 'match' : 'matches'}`,
  clearInputToBrowse: 'Clear input to browse',
  noMatchingCommands: 'No matching commands found. Try another keyword.',
  pinCommand: 'Pin to Frequent',
  unpinCommand: 'Unpin command',
  commandSourcesAriaLabel: 'Command sources',
  hiddenCount: (count) => `Hidden (${count})`,
  restoreBtn: 'Restore',
  commandListAriaLabel: 'Command list',
  hideSourceBtn: 'Hide source',
  noFrequentCommands: 'No frequent commands yet. Click ☆ on any command to pin it.',
  noSourceCommands: 'No commands in this source.',
  footerHints: (enterHint) =>
    `↑↓ Navigate · ←→ / Tab Switch pane · ${enterHint} · Esc Close`,
  demoInsertedCommand: 'Inserted command:',
  demoInputPlaceholder:
    'Type / to open the slash command palette, or type keywords to search...',
  demoInputAriaLabel: 'Chat input',
};

const ZH_MESSAGES: I18nMessages = {
  langToggleLabel: 'EN',
  langToggleTitle: '切换界面语言为 English',
  frequent: '常用',
  sourceNames: {
    builtin: '内置',
    'custom-skills': '自定义技能',
    'other-plugins': '其他插件',
  },
  searchPlaceholder: '搜索插件或命令（如 plan、review、debug）...',
  searchAriaLabel: '搜索命令',
  clearSearchAriaLabel: '清除搜索',
  refreshBtn: '↻ 刷新',
  refreshTitle: '重新扫描本地插件和技能',
  clickActionAriaLabel: '点击操作',
  scanningPlugins: '正在扫描本地插件...',
  catalogRefreshed: '目录已刷新',
  refreshFailed: '刷新失败',
  modeLabels: {
    draft: '添加到草稿（默认）',
    send: '直接发送',
    attach: '附加到下一条消息',
    copy: '复制到剪贴板',
  },
  enterHints: {
    draft: 'Enter 加入草稿',
    send: 'Enter 发送',
    attach: 'Enter 附加',
    copy: 'Enter 复制',
  },
  defaultEnterHint: 'Enter 选择',
  sentToast: (text) => `已发送 ${text}`,
  attachedToast: (text) => `已将 ${text} 附加到下一条消息`,
  copiedToast: (text) => `已复制 ${text}`,
  actionFailedToast: (text) => `操作失败 — 你可以手动输入 ${text}`,
  alreadyInDraftToast: (raw) => `${raw} 已在草稿中`,
  locatedToast: (raw) => `已定位 ${raw}`,
  sourceHiddenToast: (raw) => `${raw} 所属来源已隐藏或不存在`,
  selectedCommandsAriaLabel: '已选命令',
  locateInListTitle: '在列表中定位',
  locateAriaLabel: (raw) => `定位 ${raw}`,
  removeFromDraftTitle: '从草稿中移除',
  removeAriaLabel: (raw) => `移除 ${raw}`,
  draftPlaceholderWithCmds:
    '添加参数或说明，按 Ctrl+Enter 发送（Backspace 移除最后一个命令）',
  draftPlaceholderEmpty: '点击多个命令组合提示词，按 Ctrl+Enter 发送',
  draftAriaLabel: '命令草稿',
  clearBtn: '清空',
  sendBtn: '发送',
  commandDetailsAriaLabel: '命令详情',
  pinnedBadge: ' · ★ 已置顶',
  paletteAriaLabel: '斜杠命令面板',
  searchSummary: (query, count) => `搜索 “${query}” · ${count} 个匹配`,
  clearInputToBrowse: '清空输入以浏览',
  noMatchingCommands: '未找到匹配的命令，请尝试其他关键词。',
  pinCommand: '置顶到常用',
  unpinCommand: '取消置顶',
  commandSourcesAriaLabel: '命令来源',
  hiddenCount: (count) => `已隐藏 (${count})`,
  restoreBtn: '恢复',
  commandListAriaLabel: '命令列表',
  hideSourceBtn: '隐藏来源',
  noFrequentCommands: '暂无常用命令，点击任意命令旁的 ☆ 即可置顶。',
  noSourceCommands: '该来源下暂无命令。',
  footerHints: (enterHint) =>
    `↑↓ 导航 · ←→ / Tab 切换栏 · ${enterHint} · Esc 关闭`,
  demoInsertedCommand: '已插入命令：',
  demoInputPlaceholder: '输入 / 打开斜杠命令面板，或输入关键词搜索...',
  demoInputAriaLabel: '聊天输入',
};

export const MESSAGES: Record<Locale, I18nMessages> = {
  en: EN_MESSAGES,
  zh: ZH_MESSAGES,
};

export function getMessages(locale: Locale = 'en'): I18nMessages {
  return MESSAGES[locale] ?? EN_MESSAGES;
}

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'zh';
}

export function loadLocale(storageKey: string = LANG_STORAGE_KEY): Locale {
  try {
    const saved = window.localStorage.getItem(storageKey);
    return isLocale(saved) ? saved : 'en';
  } catch {
    return 'en';
  }
}

export function saveLocale(
  locale: Locale,
  storageKey: string = LANG_STORAGE_KEY
): void {
  try {
    window.localStorage.setItem(storageKey, locale);
  } catch {
    // Ignore storage unavailable in sandboxed iframe or private mode
  }
}
