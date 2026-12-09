/**
 * Client-side smoke test: loads client.js in a VM sandbox with the module
 * loader shim, checks the sidebar tab registration, and server-renders the
 * panel once to catch render-time crashes.
 *
 * Needs react + react-dom. Point NAICHA_TEST_DEPS at a folder that has them:
 *   NAICHA_TEST_DEPS=/path/to/node_modules node scripts/check-client.mjs
 * Without it the test skips and exits 0, so `npm run check` stays offline-safe.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const deps = process.env.NAICHA_TEST_DEPS;
if (!deps) {
  console.log('skip client render test: set NAICHA_TEST_DEPS to a folder with react + react-dom');
  process.exit(0);
}
const require = createRequire(path.join(deps, 'package.json'));
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const source = readFileSync(path.join(root, 'client.js'), 'utf8');
const window = { __ModuleLoader__: { load(entry) { window.entry = entry; } } };
const sandbox = {
  window,
  document: { createElement() { return { textContent: '', setAttribute() {} }; }, head: { appendChild() {} } },
  navigator: { language: 'zh-CN' },
  React,
};
vm.runInNewContext(source, sandbox);
assert.equal(window.entry.id, 'dsh-naicha-motion');

const exports = window.entry.factory((name) => (name === 'react' ? React : undefined));
let tabType;
let panel;
exports.apply({
  effect(fn) { fn(); },
  sidebarRightTabs: { register(def) { tabType = def; return () => {}; } },
  slots: {
    inject(_name, callback) { callback(); },
    register(info, component) { if (info.name === 'sidebar.right.pane.tab') panel = component; return () => {}; },
  },
});
assert.equal(tabType.kind, 'naicha-motion-workbench');
assert.equal(tabType.guide.length, 1);
assert.ok(panel, 'sidebar tab body registered');

// No project yet during SSR (effects do not run), so the shell must still render.
const html = ReactDOMServer.renderToStaticMarkup(React.createElement(panel, { useTabInfo: () => ({ tab: { actions: {} } }) }));
assert.match(html, /手绘动画工作台/);
assert.match(html, /nms-steps/, 'three-step shell is styled');
assert.match(html, /nms-card/, 'style cards are styled');
assert.match(html, /新建/, 'new-project action is present');

console.log('client registration + server-side panel render passed');
