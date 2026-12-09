/**
 * Smoke-test the naicha-motion Host half without a live DSH process.
 * Mocks ctx.webServer + ctx.tools + ctx.logger, drives the registered route
 * handler with real HTTP request objects, and exercises the full API + renderer:
 * style cards -> audio upload -> subtitle generation -> scene split -> prompts -> film.
 */
import { createServer, request as httpRequest } from 'node:http';
import { mkdtempSync, cpSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const plugin = await import(pathToFileURL(path.join(ROOT, 'index.js')).href);

let handler = null;
const routes = [];
const ctx = {
  logger: { info: (m) => console.log('[info]', m), warn: (m) => console.log('[warn]', m) },
  effect(fn, label) { const cleanup = fn(); routes.push({ effect: label, cleanup }); return () => {}; },
  inject(deps, cb) { cb(); },
  webServer: { register(route) { handler = route.handler; routes.push(route); return () => {}; } },
  tools: { register(definition) { routes.push({ tool: definition.name }); return () => {}; } },
};

const root = mkdtempSync(path.join(tmpdir(), 'naicha-smoke-'));
plugin.apply(ctx, { workspaceRoot: root });

function invoke(rawReq) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => { handler(req, res); });
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const req = httpRequest(
        { host: '127.0.0.1', port, path: rawReq.path, method: rawReq.method || 'GET', headers: rawReq.headers || {} },
        (res) => {
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => { server.close(); resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }); });
        },
      );
      if (rawReq.body) req.write(rawReq.body);
      req.end();
    });
  });
}
const asJson = (res) => { try { return JSON.parse(res.body.toString('utf8')); } catch { return null; } };

let failed = 0;
function check(label, ok, extra = '') {
  if (ok) console.log('  ✓', label);
  else { console.log('  ✗', label, extra); failed++; }
}

/** 8-bit mono PCM WAV so ffprobe can read a real duration. */
function wav(seconds, rate = 8000) {
  const samples = Math.round(seconds * rate);
  const data = Buffer.alloc(samples);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4); header.write('WAVE', 8);
  header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate, 28); header.writeUInt16LE(1, 32); header.writeUInt16LE(8, 34);
  header.write('data', 36); header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

console.log('=== naicha-motion host smoke test ===');
console.log('workspace root:', root);

// 1. empty list + style cards
let r = await invoke({ path: '/naicha/api/projects' });
check('GET /projects (empty)', r.status === 200 && asJson(r).projects.length === 0, r.body.toString());
r = await invoke({ path: '/naicha/api/styles' });
const styles = asJson(r);
check('GET /styles (3 styles)', r.status === 200 && styles.styles.length === 3 && styles.styles.every((s) => s.label?.zh && s.swatches?.length), r.body.toString());

// 2. create project
r = await invoke({ path: '/naicha/api/projects', method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: '测试动画' }) });
check('POST /projects', r.status === 201, r.body.toString());
const created = asJson(r);
check('created project has id', typeof created.id === 'string' && /^[A-Za-z0-9_-]+$/.test(created.id));

// 3. seed demo project + assets
const demoDir = path.join(ROOT, 'demo');
const projDir = path.join(root, created.id);
cpSync(path.join(demoDir, 'assets'), path.join(projDir, 'assets'), { recursive: true });
const demoProject = JSON.parse(readFileSync(path.join(demoDir, 'project.json'), 'utf8'));
demoProject.title = '测试动画';
r = await invoke({ path: `/naicha/api/projects/${created.id}`, method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(demoProject) });
check('PUT project (scenes)', r.status === 200, r.body.toString());
r = await invoke({ path: `/naicha/api/projects/${created.id}` });
check('GET project', r.status === 200 && asJson(r).project.scenes.length === 3, r.body.toString());

// 4. audio upload -> duration probed
r = await invoke({ path: `/naicha/api/projects/${created.id}/audio?name=narration.wav`, method: 'POST', headers: { 'content-type': 'audio/wav' }, body: wav(3) });
const audioResult = asJson(r);
check('POST /audio', r.status === 201 && audioResult?.audio?.file?.startsWith('audio/'), r.body.toString());
check('audio duration probed', Math.abs((audioResult?.duration || 0) - 3) < 0.2, String(audioResult?.duration));
check('audio realigns demo timeline', audioResult?.realigned === true && Math.abs(audioResult.project.scenes.at(-1).end - 3) < 0.1, JSON.stringify(audioResult?.project?.scenes?.map((s) => s.duration)));
r = await invoke({ path: `/naicha/api/projects/${created.id}/file/${audioResult.audio.file}` });
check('GET audio file', r.status === 200 && r.headers['content-type'] === 'audio/wav' && r.body.length > 8000, `status ${r.status}`);

// 5. subtitles from one sentence, aligned to the 3s audio
r = await invoke({
  path: `/naicha/api/projects/${created.id}/subtitles`, method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ text: '把一片茶叶放进杯子，加奶、加糖、加珍珠，一杯奶茶就做好了。', duration: 3 }),
});
const sentenceSubs = asJson(r);
check('POST /subtitles (sentence)', r.status === 200 && sentenceSubs.subtitles.cues.length >= 2, r.body.toString());
check('cues end at audio length', Math.abs(sentenceSubs.subtitles.cues.at(-1).end - 3) < 0.05, JSON.stringify(sentenceSubs.subtitles.cues.at(-1)));
check('srt file written', typeof sentenceSubs.srt === 'string' && sentenceSubs.srt.includes('-->'), String(sentenceSubs.srt).slice(0, 60));

// 6. subtitles from an uploaded SRT
const srtText = '1\n00:00:00,000 --> 00:00:01,400\n从一片茶叶开始\n\n2\n00:00:01,400 --> 00:00:03,000\n一杯奶茶做好了\n';
r = await invoke({
  path: `/naicha/api/projects/${created.id}/subtitles`, method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ srt: srtText }),
});
const srtSubs = asJson(r);
check('POST /subtitles (srt)', r.status === 200 && srtSubs.subtitles.cues.length === 2 && srtSubs.subtitles.source === 'upload', r.body.toString());

// 7. split cues into scenes (keeps stills by index)
r = await invoke({
  path: `/naicha/api/projects/${created.id}/subtitles/apply`, method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ cues: srtSubs.subtitles.cues, mode: 'each' }),
});
const applied = asJson(r);
check('POST /subtitles/apply', r.status === 200 && applied.project.scenes.length === 2, r.body.toString());
check('apply keeps still by index', Boolean(applied.project.scenes[0].image), JSON.stringify(applied.project.scenes.map((s) => s.image)));
check('apply sets durations', applied.project.scenes[0].duration === 1.4 && applied.project.scenes[1].duration === 1.6, JSON.stringify(applied.project.scenes.map((s) => s.duration)));

// 8. prompt bundle for the drawing skill
r = await invoke({ path: `/naicha/api/projects/${created.id}/prompt`, method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
const bundle = asJson(r)?.bundle;
check('POST /prompt', r.status === 200 && bundle?.scenes?.length === 2, r.body.toString().slice(0, 200));
check('prompt carries style anchor', /编辑式线稿/.test(bundle?.style?.anchor || ''), bundle?.style?.anchor);
check('prompt keeps 16:9 + safe band rule', /16:9/.test(bundle.scenes[0].imagePrompt) && /24%/.test(bundle.scenes[0].imagePrompt));
check('agent task references the skill', /hand-drawn-follow-animation/.test(bundle.agentTask));
check('agent task carries project dir', bundle.agentTask.includes(projDir.replace(/\\/g, '\\')) || bundle.agentTask.includes(projDir), bundle.agentTask.slice(0, 200));

// 9. render pipeline
r = await invoke({ path: `/naicha/api/projects/${created.id}/render`, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command: 'plan' }) });
const planResult = asJson(r);
check('POST render plan', r.status === 200 && planResult.ok === true && planResult.report?.ok === true, r.body.toString());

r = await invoke({ path: `/naicha/api/projects/${created.id}/render`, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command: 'preview' }) });
const previewResult = asJson(r);
check('POST render preview', r.status === 200 && previewResult.ok === true && previewResult.preview?.frames > 0, r.body.toString());

r = await invoke({ path: `/naicha/api/projects/${created.id}/file/assets/scene-milk-tea.png` });
check('GET file (still)', r.status === 200 && r.body.length > 1000, `status ${r.status}`);

// 10. film render muxes the uploaded audio
r = await invoke({ path: `/naicha/api/projects/${created.id}/render`, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command: 'film' }) });
const filmResult = asJson(r);
const filmExists = existsSync(path.join(projDir, 'out', 'naicha-film.mp4'));
check('POST render film', r.status === 200 && filmResult.ok === true && filmExists, r.body.toString());
check('film muxed user audio', filmResult.report?.audio?.muxed === true, JSON.stringify(filmResult.report?.audio));

// 11. traversal rejected
r = await invoke({ path: '/naicha/api/projects/..%2F..%2Fetc' });
check('path traversal rejected', r.status === 400 || r.status === 404, `status ${r.status}`);

console.log('registered tools:', routes.filter((x) => x.tool).map((x) => x.tool).join(', '));
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);

rmSync(root, { recursive: true, force: true });
process.exit(failed === 0 ? 0 : 1);
