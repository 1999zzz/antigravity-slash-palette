# Contributing to Antigravity Slash Palette

Thanks for your interest in improving **Antigravity Slash Palette**!

## Design Principles

1. **Zero-dependency server**: `server/index.mjs` must only use Node.js built-in modules (`node:fs`, `node:os`, `node:path`, `node:readline`, `node:url`) so end users can `git clone` and run the plugin without `npm install`.
2. **Pre-built UI artifact**: Whenever you change files under `src/`, run `pnpm run build:mcp` and commit the updated `ui/dist/app.html`.
3. **Backward-compatible preferences**: New fields added to `prefs.json` must be additive with safe defaults so existing users never lose their pinned commands or usage history.

## Local Workflow

```bash
pnpm install
npx tsc -b
pnpm test
pnpm run build:mcp
```

To test your changes inside Antigravity, symlink or clone your fork directly at `~/.gemini/config/plugins/slash-palette` and reload the plugin.

## Pull Requests

- Keep PRs focused on a single feature or fix.
- Include unit tests (`Vitest`) for non-trivial logic changes.
- Make sure CI (`tsc -b`, `pnpm test`, `pnpm run build:mcp`) passes before requesting review.
