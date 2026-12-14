import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const tmpOut = path.join(root, 'dist-mcp');

await build({
  root,
  plugins: [react()],
  logLevel: 'warn',
  build: {
    outDir: tmpOut,
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    rollupOptions: {
      input: path.join(root, 'src', 'mcpAppEntry.tsx'),
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'bundle.js',
        assetFileNames: 'bundle.[ext]',
      },
    },
  },
});

const js = fs.readFileSync(path.join(tmpOut, 'bundle.js'), 'utf8');
const cssPath = path.join(tmpOut, 'bundle.css');
const css = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';

const safeJs = js.replace(/<\/script>/gi, '<\\/script>');
const safeCss = css.replace(/<\/style>/gi, '<\\/style>');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Antigravity Slash Palette</title>
<style>${safeCss}</style>
</head>
<body>
<div id="root"></div>
<script>${safeJs}</script>
</body>
</html>
`;

const outDir = path.join(root, 'ui', 'dist');
fs.mkdirSync(outDir, { recursive: true });
const outHtml = path.join(outDir, 'app.html');
fs.writeFileSync(outHtml, html, 'utf8');
fs.rmSync(tmpOut, { recursive: true, force: true });
console.log(`Built single-file MCP App: ${outHtml} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KiB)`);
