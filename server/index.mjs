#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = 'ui://slash-palette/app.html';
const APP_MIME = 'text/html;profile=mcp-app';

function getArgValue(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  const prefix = `${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

const DATA_DIR = getArgValue(
  '--data-dir',
  path.join(__dirname, '..', '.data')
);
const PREFS_PATH = path.join(DATA_DIR, 'prefs.json');
const HTML_PATH =
  process.env.SLASH_PALETTE_HTML ||
  path.join(__dirname, '..', 'ui', 'dist', 'app.html');

const BUILTIN_COMMANDS = [
  { id: '/goal', source: 'builtin', label: 'goal', raw: '/goal', desc: 'Run continuously until the specified goal is fully achieved.' },
  { id: '/plan', source: 'builtin', label: 'plan', raw: '/plan', desc: 'Draft a step-by-step plan and confirm it before execution.' },
  { id: '/compact', source: 'builtin', label: 'compact', raw: '/compact', desc: 'Summarize and compact the current conversation to free context window.' },
  { id: '/browser', source: 'builtin', label: 'browser', raw: '/browser', desc: 'Search, browse, or interact with web apps using the built-in browser.' },
  { id: '/schedule', source: 'builtin', label: 'schedule', raw: '/schedule', desc: 'Set a one-shot timer or recurring background schedule.' },
  { id: '/grill-me', source: 'builtin', label: 'grill-me', raw: '/grill-me', desc: 'Align on complex design decisions through an interactive interview.' },
  { id: '/teamwork', source: 'builtin', label: 'teamwork', raw: '/teamwork', desc: 'Coordinate a team of autonomous agents on larger projects.' },
  { id: '/learn', source: 'builtin', label: 'learn', raw: '/learn', desc: 'Persist a correction or workflow setup as a long-term rule or skill.' },
  { id: '/boost', source: 'builtin', label: 'boost', raw: '/boost', desc: 'Deep thinking, multi-perspective planning, and rigorous verification mode.' },
];

function safeReadJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

/** Parse minimal YAML frontmatter from SKILL.md without external dependencies. */
function parseSkillFrontmatter(mdPath) {
  let text;
  try {
    text = fs.readFileSync(mdPath, 'utf8');
  } catch {
    return null;
  }
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const block = match[1];
  const getField = (key) => {
    const lineMatch = block.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'));
    if (!lineMatch) return '';
    const val = lineMatch[1].trim();
    if (val === '>-' || val === '>' || val === '|') {
      const start = block.indexOf(lineMatch[0]) + lineMatch[0].length;
      const rest = block.slice(start).split(/\r?\n/);
      const collected = [];
      for (const line of rest) {
        if (!line.trim()) continue;
        if (/^\s+/.test(line)) collected.push(line.trim());
        else break;
      }
      return collected.join(' ');
    }
    return val.replace(/^['"]|['"]$/g, '');
  };
  return {
    name: getField('name'),
    description: getField('description'),
    disableSlash: getField('disable-slash-command') === 'true',
  };
}

function listDirs(dirPath) {
  try {
    return fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
  } catch {
    return [];
  }
}

function scanLocalCatalog() {
  const home = os.homedir();
  const sources = [{ id: 'builtin', name: 'Built-in', icon: '⚙', hideable: false }];
  const commands = [...BUILTIN_COMMANDS];

  const pluginIcons = {
    superpowers: '⚡',
    ponytail: '✂️',
    'chrome-devtools-plugin': '🌐',
    gdrive: '📁',
  };
  const GOOGLE_WORKSPACE_PLUGINS = new Set([
    'gmail',
    'gdocs',
    'gdrive',
    'gsheets',
    'gslides',
    'gcalendar',
  ]);
  const googleCmds = [];
  const otherSingleCmds = [];

  // 1. User plugins (~/.gemini/config/plugins/*)
  const pluginsRoot = path.join(home, '.gemini', 'config', 'plugins');
  for (const dirName of listDirs(pluginsRoot)) {
    if (dirName === 'slash-palette') continue;
    const pluginDir = path.join(pluginsRoot, dirName);
    const meta = safeReadJson(path.join(pluginDir, 'plugin.json'));
    const skillsRoot = path.join(pluginDir, 'skills');
    const pluginCmds = [];

    for (const skillDir of listDirs(skillsRoot)) {
      const fm = parseSkillFrontmatter(path.join(skillsRoot, skillDir, 'SKILL.md'));
      if (!fm || !fm.name || fm.disableSlash) continue;
      pluginCmds.push({
        id: `/${fm.name}`,
        source: dirName,
        label: fm.name,
        raw: `/${fm.name}`,
        desc: fm.description || `${fm.name} skill`,
      });
    }

    if (pluginCmds.length === 0) continue;

    if (GOOGLE_WORKSPACE_PLUGINS.has(dirName)) {
      for (const c of pluginCmds) googleCmds.push({ ...c, source: 'google-workspace' });
    } else if (pluginCmds.length === 1) {
      otherSingleCmds.push({ ...pluginCmds[0], source: 'other-plugins' });
    } else {
      sources.push({
        id: dirName,
        name: meta?.displayName || meta?.name || dirName,
        icon: pluginIcons[dirName] || '🧩',
        hideable: true,
      });
      commands.push(...pluginCmds);
    }
  }

  if (googleCmds.length > 0) {
    sources.push({
      id: 'google-workspace',
      name: 'Google Workspace',
      icon: '📦',
      hideable: true,
    });
    commands.push(...googleCmds);
  }

  // 2. Standalone user skills (~/.gemini/config/skills/*) — grouped into one source
  const skillsRoot = path.join(home, '.gemini', 'config', 'skills');
  const standaloneCmds = [];
  for (const skillDir of listDirs(skillsRoot)) {
    const fm = parseSkillFrontmatter(path.join(skillsRoot, skillDir, 'SKILL.md'));
    if (!fm || !fm.name || fm.disableSlash) continue;
    standaloneCmds.push({
      id: `/${fm.name}`,
      source: 'custom-skills',
      label: fm.name,
      raw: `/${fm.name}`,
      desc: fm.description || `${fm.name} skill`,
    });
  }
  if (standaloneCmds.length > 0) {
    sources.push({
      id: 'custom-skills',
      name: 'Custom Skills',
      icon: '🛠️',
      hideable: true,
    });
    commands.push(...standaloneCmds);
  }

  if (otherSingleCmds.length > 0) {
    sources.push({
      id: 'other-plugins',
      name: 'Other Plugins',
      icon: '🧩',
      hideable: true,
    });
    commands.push(...otherSingleCmds);
  }

  return { sources, commands };
}

function loadPrefs() {
  const data = safeReadJson(PREFS_PATH);
  const prefs = {
    pinnedCommands: Array.isArray(data?.pinnedCommands) ? data.pinnedCommands : [],
    hiddenSources: Array.isArray(data?.hiddenSources) ? data.hiddenSources : [],
    recentUsage:
      data?.recentUsage && typeof data.recentUsage === 'object'
        ? data.recentUsage
        : {},
  };
  if (data?.language === 'en' || data?.language === 'zh') {
    prefs.language = data.language;
  }
  return prefs;
}

function savePrefs(input) {
  const next = {
    pinnedCommands: Array.isArray(input?.pinnedCommands)
      ? input.pinnedCommands.filter((x) => typeof x === 'string')
      : [],
    hiddenSources: Array.isArray(input?.hiddenSources)
      ? input.hiddenSources.filter((x) => typeof x === 'string')
      : [],
    recentUsage:
      input?.recentUsage && typeof input.recentUsage === 'object'
        ? input.recentUsage
        : {},
  };
  if (input?.language === 'en' || input?.language === 'zh') {
    next.language = input.language;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${PREFS_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmp, PREFS_PATH);
  return next;
}

const TOOLS = [
  {
    name: 'open_slash_palette',
    title: 'Slash Palette',
    description: 'Open the two-column slash command and plugin palette (grouped browsing, fuzzy search, pinning, and multi-command drafting).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional initial search query' },
      },
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: 'Slash Palette' },
          { type: 'global', title: 'Slash Palette' },
        ],
      },
    },
  },
  {
    name: 'save_preferences',
    title: 'Save Palette Preferences',
    description: 'Persist pinned commands, hidden sources, and recent usage counts.',
    inputSchema: {
      type: 'object',
      properties: {
        pinnedCommands: { type: 'array', items: { type: 'string' } },
        hiddenSources: { type: 'array', items: { type: 'string' } },
        recentUsage: { type: 'object' },
        language: { type: 'string', enum: ['en', 'zh'] },
      },
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'refresh_catalog',
    title: 'Refresh Local Catalog',
    description: 'Rescan locally installed plugins and standalone skills.',
    inputSchema: { type: 'object', properties: {} },
    _meta: { ui: { visibility: ['app'] } },
  },
];

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function handleRequest(req) {
  const { id, method, params } = req;
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return;
  }

  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2025-03-26',
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: 'slash-palette', version: '0.1.0' },
        },
      });
      return;
    }

    if (method === 'ping') {
      send({ jsonrpc: '2.0', id, result: {} });
      return;
    }

    if (method === 'resources/list') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          resources: [
            {
              uri: APP_URI,
              name: 'Slash Palette App',
              mimeType: APP_MIME,
              _meta: { ui: { prefersBorder: false } },
            },
          ],
        },
      });
      return;
    }

    if (method === 'resources/read') {
      if (params?.uri !== APP_URI) {
        send({
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: `Unknown resource: ${params?.uri}` },
        });
        return;
      }
      const html = fs.readFileSync(HTML_PATH, 'utf8');
      send({
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri: APP_URI,
              mimeType: APP_MIME,
              text: html,
              _meta: { ui: { prefersBorder: false } },
            },
          ],
        },
      });
      return;
    }

    if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      return;
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const args = params?.arguments || {};

      if (toolName === 'open_slash_palette' || toolName === 'refresh_catalog') {
        const catalog = scanLocalCatalog();
        const preferences = loadPrefs();
        const payload = {
          ...catalog,
          preferences,
          initialQuery: typeof args.query === 'string' ? args.query : '',
        };
        send({
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: `Loaded ${catalog.sources.length} sources and ${catalog.commands.length} commands.`,
              },
            ],
            structuredContent: payload,
          },
        });
        return;
      }

      if (toolName === 'save_preferences') {
        const preferences = savePrefs(args);
        send({
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: 'Preferences saved.' }],
            structuredContent: { preferences },
          },
        });
        return;
      }

      send({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      });
      return;
    }

    if (id !== undefined) {
      send({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
      });
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleRequest(JSON.parse(trimmed));
  } catch (err) {
    process.stderr.write(`[slash-palette] parse error: ${err}\n`);
  }
});
