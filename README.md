# Antigravity Slash Palette

[中文文档](./README.zh-CN.md)

A two-column slash command & plugin palette MCP App for **Google Antigravity**. Browse installed plugins and skills by group, search across everything with word-boundary & usage-boosted fuzzy matching, pin unlimited favorites, and compose multi-command prompts before sending.

## Features

- **Zero-build installation**: Pure Node.js stdio MCP server (zero external runtime dependencies) + pre-built single-file UI (`ui/dist/app.html`).
- **Auto-grouped sidebar**: Automatically bundles Google Workspace plugins, standalone custom skills, and single-command plugins in a stable, non-jumping order.
- **Smart fuzzy search**: Matches command names, raw commands, descriptions, and source names with word-boundary and usage-frequency boosts.
- **Multi-command draft bar**: Click multiple commands to compose a prompt as interactive chips — hover any chip to locate (`⌖`) it in the list or remove (`✕`) it, add arguments, and send with `Ctrl+Enter`.
- **Flexible click actions**: Switch between *Add to draft (default)*, *Send directly*, *Attach to next message*, and *Copy to clipboard*.
- **Full keyboard navigation**: `↑↓` to move, `←→` / `Tab` to switch panes, `Enter` to select, `Esc` to close.
- **Unlimited pinning & source hiding**: Pin as many commands as you want to **Frequent**, hide noisy sources, and restore them anytime from the hidden drawer.

## Installation

Clone this repository directly into your Antigravity plugins directory — no `npm install` or build step required:

**macOS / Linux:**
```bash
git clone https://github.com/1999zzz/antigravity-slash-palette.git ~/.gemini/config/plugins/slash-palette
```

**Windows (PowerShell):**
```powershell
git clone https://github.com/1999zzz/antigravity-slash-palette.git "$env:USERPROFILE\.gemini\config\plugins\slash-palette"
```

Then reload Antigravity and open **Slash Palette** from the side pane or global entrypoints.

## Development

Requires **Node.js 20+** and **pnpm**.

```bash
pnpm install          # Install frontend & test dependencies
pnpm test             # Run Vitest unit tests
npx tsc -b            # Type-check TypeScript
pnpm run build:mcp    # Rebuild single-file UI -> ui/dist/app.html
pnpm dev              # Preview standalone SlashMenu demo in browser
```

## Roadmap (Contributions Welcome!)

We released **v0.1.0** early so the community can help shape what comes next:

- **M2 — Power-user workflows**
  - Custom prompt snippets with `{{param}}` placeholders
  - Command aliases (e.g. `cr` → `/requesting-code-review`)
  - User-defined collections / custom groups
- **M3 — Discovery & insights**
  - Auto-discover prompts from local MCP servers (`~/.gemini/antigravity/mcp/*`)
  - Scan workspace `.agent/skills`, built-in skills, and read-only rules/subagents
  - Local usage statistics view
- **i18n**: Built-in English / 中文 language toggle

See [CONTRIBUTING.md](./CONTRIBUTING.md) to get started.

## License

[MIT](./LICENSE)
