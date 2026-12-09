// Offline client + module checks: the three-module pipeline (styles →
// subtitles → prompts), then the client bundle's sidebar registrations.
//
//   node scripts/check-client.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { STYLES, STYLE_IDS, GLOBAL_RULES, globalRules } from '../styles.js';
import { cuesFromText, groupCues, parseSrt, toSrt } from '../subtitles.js';
import { buildPromptBundle } from '../prompt.js';
import { EXAMPLES } from '../examples.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const step = (label) => console.log('ok  ' + label);

// ---- 1. the three style cards the workbench offers -------------------------
assert.deepEqual(STYLE_IDS, ['line-art', 'poster', 'clay']);
assert.deepEqual(STYLES.map((s) => s.label.zh), ['编辑式线稿', '复古海报插画', '3D 黏土风']);
for (const style of STYLES) {
  assert.ok(style.swatches.length >= 3, style.id + ' needs swatches');
  assert.ok(style.medium && style.palette && style.shape, style.id + ' needs prompt fragments');
  assert.ok(/^\/naicha\/assets\/style-[\w-]+\.svg$/.test(style.thumb || ''), style.id + ' needs a preview image');
}
assert.ok(GLOBAL_RULES.some((rule) => rule.includes('24%')), 'caption-safe band rule must exist');
assert.ok(globalRules({ width: 1080, height: 1920 }).some((rule) => rule.includes('9:16')), 'portrait rules must follow spec');
step('styles: 3 cards + preview images + spec-aware rules');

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

const wolf = EXAMPLES.find((item) => item.id === 'wolf');
assert.ok(wolf && wolf.text.length > 120 && wolf.text.includes('狼来了'), 'wolf fable sample must exist');
const wolfCues = cuesFromText(wolf.text, { maxChars: wolf.maxChars, mode: wolf.mode });
assert.ok(wolfCues.length >= 6 && wolfCues.length <= 20, `a full narration should be sentence-sized cues, got ${wolfCues.length}`);
assert.ok(wolfCues.every((cue) => cue.end > cue.start), 'narration cues must advance');
assert.ok(toSrt(wolfCues).includes('-->'), 'narration must produce a downloadable SRT');
step(`srt: wolf fable → ${wolfCues.length} cues → SRT`);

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

const portrait = buildPromptBundle({
  title: '狼来了', style: 'line-art', spec: { width: 1080, height: 1920, fps: 24 }, caption_safe_ratio: 0.24,
  character_ref: 'assets/ref-boy.png', voice: { gender: 'male' },
  audio: { file: 'audio/voice.wav', duration: 42 },
  scenes: [{ id: 's1', title: '山坡', narration: '狼来了', duration: 4 }],
}, 'D:/tmp/wolf');
assert.ok(portrait.scenes[0].imagePrompt.includes('9:16'), 'portrait still prompt must say 9:16');
assert.ok(portrait.agentTask.includes('主角是男生'), 'agent task must name the protagonist');
assert.ok(portrait.agentTask.includes('男声'), 'agent task must match voice to protagonist');
assert.ok(portrait.agentTask.includes('assets/ref-boy.png'), 'agent task must carry the reference image');
assert.ok(portrait.agentTask.includes('重新设计人物、道具与构图'), 'agent task must restyle rather than copy the reference');
assert.equal(portrait.config.aspect, '9:16');
step('prompt: portrait spec + protagonist + voice + reference image');

// ---- 4. client bundle: generated file must match its sources ---------------
const { buildClientSource } = await import('./build-client.mjs');
const source = readFileSync(path.join(ROOT, 'client.js'), 'utf8');
assert.equal(
  source,
  buildClientSource(),
  'client.js is generated from src/client/*.js — run `npm run build:client`',
);
step('client: generated bundle is in sync with src/client sources');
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
  useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
  useEffect: () => {},
  useCallback: (fn, deps) => { if (deps) assert.ok(Array.isArray(deps)); return fn; },
  useMemo: (fn) => fn(),
  useRef: (initial) => ({ current: initial ?? null }),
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
assert.equal(typeof tabType.guide[0].icon, 'function', 'guide card must supply a custom icon component (not the host cube)');
assert.ok(panel, 'the sidebar body must be registered');

// Execute the component body once. Registration alone never evaluates hook
// dependency arrays, so a `const` read before its declaration (TDZ) would
// otherwise slip through — e.g. patchProject depending on a later persist.
assert.doesNotThrow(() => panel({ useTabInfo: () => null }), 'panel body must render without TDZ errors');
step('client: panel body executes with stub hooks');

// The wizard: three style buttons with images, then one config step that
// generates the hand-off task directly (no separate prompt page).
for (const marker of ['编辑式线稿', '复古海报插画', '3D 黏土风', 'style.thumb', '上传 SRT', '口播示例', '主角性别', '9:16', '生成动画']) {
  assert.ok(source.includes(marker), `client.js must mention ${marker}`);
}
assert.ok(!source.includes('step3:'), 'the old third step must be gone');
assert.ok(!source.includes('nms-status'), 'the bottom status bar must be gone');
assert.ok(!source.includes('value.project?.scenes?.length ? 2 : 1'), 'opening a project must default to the style step');
assert.ok(source.includes('setStep(1); // always open on the style step'), 'default step must be 1');
assert.ok(!source.includes('var(--dsw-alias-background,#fff)'), 'inputs must not hard-code the host white background');
assert.ok(source.includes('color-mix(in srgb,currentColor'), 'inputs must adapt to the host theme');
assert.equal((source.match(/function Panel\(/g) || []).length, 1, 'only the injected workbench may be named Panel');
assert.equal((source.match(/function Section\(/g) || []).length, 1, 'the in-file panel kit must be named Section');
assert.ok(!/\.\.\.children\)/.test(source), 'props.children must be normalized before spreading: a single child is not iterable');
// The wizard is composed from pure view components; Panel keeps state + actions.
for (const view of ['Header', 'StyleGallery', 'StyleStep', 'ConfigSection', 'AudioSection',
  'CueList', 'SubtitleSection', 'ApplySection', 'GenerateCta', 'StillStrip',
  'SceneControls', 'QaPanel', 'RenderFooter']) {
  assert.ok(new RegExp(`function ${view}\\(props\\)`).test(source), `${view} view component must exist`);
}
const renderBlock = source.split('/* ---------- render: compose pure view components ---------- */')[1] || '';
for (const [variable, view] of [
  ['configPanel', 'ConfigSection'], ['audioPanel', 'AudioSection'],
  ['subtitlePanel', 'SubtitleSection'], ['applyPanel', 'ApplySection'], ['step1', 'StyleStep'],
]) {
  const line = renderBlock.split('\n').find((row) => row.includes(`const ${variable} =`));
  assert.ok(line && line.includes(`h(${view},`), `${variable} must compose ${view}`);
}
for (const section of ['ConfigSection', 'AudioSection', 'SubtitleSection', 'ApplySection']) {
  const body = source.split(`function ${section}(props)`)[1].split('\n    function ')[0];
  assert.ok(/h\(Section,/.test(body), `${section} must use the Section kit, not the workbench Panel`);
}
step('client: tab type + guide card + two-step wizard with images/config/generate');

console.log('\nall client checks passed');
process.exit(failed === 0 ? 0 : 1);
