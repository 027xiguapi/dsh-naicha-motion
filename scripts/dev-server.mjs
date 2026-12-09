/**
 * Local dev server: mounts the plugin's web routes on plain Node so the
 * workbench can be opened in a browser without booting DSH.
 *
 *   node scripts/dev-server.mjs           # http://127.0.0.1:4599/naicha/
 *   PORT=5000 NAICHA_ROOT=./projects node scripts/dev-server.mjs
 */
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const plugin = await import(pathToFileURL(path.join(ROOT, 'index.js')).href);

let handler = null;
const ctx = {
  logger: { info: (m) => console.log('[info]', m), warn: (m) => console.log('[warn]', m) },
  effect(fn) { fn(); return () => {}; },
  inject(_deps, cb) { cb(); },
  webServer: { register(route) { handler = route.handler; return () => {}; } },
  tools: { register() { return () => {}; } },
};

plugin.apply(ctx, { workspaceRoot: process.env.NAICHA_ROOT || path.join(ROOT, 'projects') });
if (!handler) throw new Error('web routes were not registered');

const port = Number(process.env.PORT) || 4599;
createServer((req, res) => handler(req, res)).listen(port, '127.0.0.1', () => {
  console.log(`naicha-motion workbench: http://127.0.0.1:${port}/naicha/`);
});
