// Offline client + module checks: the three-module pipeline (styles →
// subtitles → prompts), then the client bundle's sidebar registrations.
//
//   node scripts/check-client.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { STYLES, STYLE_IDS, GLOBAL_RULES } from '../styles.js';
import { cuesFromText, groupCues, parseSrt, toSrt } from '../subtitles.js';
import { buildPromptBundle } from '../prompt.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const step = (label) => console.log('ok  ' + label);

// ---- 1. the three style cards the workbench offers -------------------------
assert.deepEqual(STYLE_IDS, ['line-art', 'poster', 'clay']);
assert.deepEqual(STYLES.map((s) => s.label.zh), ['编辑式线稿', '复古海报插画', '3D 黏土风']);
for (const style of STYLES) {
  assert.ok(style.swatches.length >= 3, style.id + ' needs swatches');
  assert.ok(style.medium && style.palette && style.shape, style.id + ' needs prompt fragments');
}
assert.ok(GLOBAL_RULES.some((rule) => rule.includes('24%')), 'caption-safe band rule must exist');
step('styles: 编辑式线稿 / 复古海报插画 / 3D 黏土风 + shared rules');

// ---- 2. SRT: parse, round-trip, sentence → cues -----------------------------
const srt = [
  '1',
  '00:00:00,000 --> 00:00:02,400',
  '把一片茶叶放进杯子。',
  '',
  '2',
  '00:00:02,400 --> 00:00:05,200',
  '加奶、加糖、加珍珠。',
  '',
].join('\n');
const parsed = parseSrt('\uFEFF' + srt.replace(/\n/g, '\r\n'));
assert.equal(parsed.length, 2);
assert.equal(parsed[1].text, '加奶、加糖、加珍珠。');
assert.deepEqual(parseSrt(toSrt(parsed)), parsed, 'SRT round-trip must be stable');
step('srt: parse + toSrt round-trip');

const cues = cuesFromText('把一片茶叶放进杯子，加奶、加糖、加珍珠，一杯奶茶就做好了。');
assert.ok(cues.length >= 2, 'a sentence must split into several cues');
assert.ok(cues.every((cue) => cue.end > cue.start), 'cues must advance');
const grouped = groupCues(cues, { maxSeconds: 4 });
assert.ok(grouped.length >= 1 && grouped.every((scene) => scene.duration > 0), 'grouping must yield drawable scenes');
step(`srt: one sentence → ${cues.length} cues → ${grouped.length} scenes`);

// ---- 3. prompt bundle ------------------------------------------------------
const scenes = grouped.map((scene, index) => ({
  id: `scene-${index + 1}`,
  title: `镜头 ${index + 1}`,
  narration: scene.text,
  duration: scene.duration,
}));
const bundle = buildPromptBundle(
  { title: '奶茶', style: 'poster', spec: { width: 1920, height: 1080, fps: 24 }, caption_safe_ratio: 0.24, scenes },
  'D:/tmp/demo',
);
assert.equal(bundle.scenes.length, scenes.length);
for (const item of bundle.scenes) {
  assert.ok(item.imagePrompt.includes('24%'), 'every still prompt names the caption-safe band');
  assert.ok(item.imagePrompt.includes('#E2584A'), 'poster prompt must carry the palette');
  assert.ok(item.routeNotes.includes('nib-locked'), 'every scene carries the motion notes');
}
assert.ok(/hand-drawn-follow-animation/.test(bundle.agentTask), 'agent task must hand off to the skill');
step(`prompt: ${bundle.scenes.length} still prompts + agent task`);

// ---- 4. client bundle registrations ----------------------------------------
const source = readFileSync(path.join(ROOT, 'client.js'), 'utf8');
const sandboxWindow = { __ModuleLoader__: { load(entry) { sandboxWindow.entry = entry; } } };
const sandbox = {
  window: sandboxWindow,
  document: { createElement: () => ({ textContent: '', setAttribute() {} }), head: { appendChild() {} } },
  navigator: { language: 'zh-CN' },
};
vm.runInNewContext(source, sandbox);
assert.equal(sandboxWindow.entry.id, 'dsh-naicha-motion');

// React itself is a browser-provided peer; the module only needs the surface it
// destructures at factory time, so a stub keeps this check dependency free.
const stubReact = {
  createElement: (...args) => ({ args }),
  useState: () => [undefined, () => {}],
  useEffect: () => {},
  useCallback: (fn) => fn,
  useMemo: (fn) => fn(),
  useRef: () => ({ current: null }),
};
const exportsObject = sandboxWindow.entry.factory((name) => (name === 'react' ? stubReact : undefined));
let tabType;
let panel;
exportsObject.apply({
  effect(fn) { fn(); },
  sidebarRightTabs: { register(definition) { tabType = definition; return () => {}; } },
  slots: {
    inject(_name, callback) { callback(); },
    register(where, component) { if (where.name === 'sidebar.right.pane.tab') panel = component; return () => {}; },
  },
});
assert.equal(tabType.kind, 'naicha-motion-workbench');
assert.equal(typeof tabType.title, 'function');
assert.equal(tabType.guide.length, 1, 'one quick card in the sidebar start page');
assert.ok(panel, 'the sidebar body must be registered');

// The wizard the user asked for: three style buttons, an audio/SRT step and a
// prompt hand-off to the skill.
for (const marker of ['编辑式线稿', '复古海报插画', '3D 黏土风', '上传 SRT', '一句话生成', '发送给 Agent']) {
  assert.ok(source.includes(marker), `client.js must mention ${marker}`);
}
step('client: tab type + guide card + body slot + 3-step wizard markers');

console.log('\nall client checks passed');
process.exit(failed === 0 ? 0 : 1);
