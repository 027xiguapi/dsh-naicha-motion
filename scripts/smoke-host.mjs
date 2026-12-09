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
check('styles carry preview images', styles.styles.every((s) => typeof s.thumb === 'string' && s.thumb.startsWith('/naicha/assets/')), JSON.stringify(styles.styles.map((s) => s.thumb)));
r = await invoke({ path: '/naicha/assets/style-line-art.svg' });
check('GET style thumbnail', r.status === 200 && /image\/svg\+xml/.test(String(r.headers['content-type'])) && r.body.includes('<svg'), `status ${r.status}`);
check('assets route registered with DSH webServer',
  routes.some((route) => route.kind === 'prefix' && route.path === '/naicha/assets'),
  JSON.stringify(routes.filter((route) => route.path).map((route) => `${route.kind}:${route.path}`)));
r = await invoke({ path: '/naicha/api/examples' });
const examples = asJson(r);
check('GET /examples (wolf fable)', r.status === 200 && examples.examples.some((e) => e.id === 'wolf' && e.text.includes('狼来了')), r.body.toString().slice(0, 120));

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

// 5b. a whole narration sample becomes a downloadable SRT
{
  const fable = examples.examples.find((e) => e.id === 'wolf');
  r = await invoke({
    path: `/naicha/api/projects/${created.id}/subtitles`, method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: fable.text, maxChars: fable.maxChars, mode: fable.mode }),
  });
  const fableSubs = asJson(r);
  check('narration sample -> cues', r.status === 200 && fableSubs.subtitles.cues.length >= 6, `${fableSubs.subtitles?.cues?.length} cues`);
  check('narration sample -> SRT file', /狼来了/.test(String(fableSubs.srt)) && (fableSubs.srt.match(/-->/g) || []).length >= 6, String(fableSubs.srt).slice(0, 60));
  check('narration SRT is long enough', fableSubs.subtitles.cues.at(-1).end > 20, String(fableSubs.subtitles.cues.at(-1).end));
}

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

// 10b. region weight redistributes drawing time (time ∝ routePoints × weight)
{
  const project = JSON.parse((await invoke({ path: `/naicha/api/projects/${created.id}` })).body.toString('utf8')).project;
  project.scenes[0].regions = [
    { name: '左半', order: 0, weight: 1, rect: [0.05, 0.1, 0.45, 0.7] },
    { name: '右半', order: 1, weight: 4, rect: [0.55, 0.1, 0.95, 0.7] },
  ];
  r = await invoke({ path: `/naicha/api/projects/${created.id}`, method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(project) });
  check('PUT project (regions)', r.status === 200, r.body.toString().slice(0, 120));
  r = await invoke({ path: `/naicha/api/projects/${created.id}/render`, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command: 'plan' }) });
  const layers = asJson(r)?.report?.scenes?.[0]?.layers || [];
  const [a, b] = layers;
  const rateA = a ? (a.endSeconds - a.startSeconds) / Math.max(1, a.routePoints * a.weight) : 0;
  const rateB = b ? (b.endSeconds - b.startSeconds) / Math.max(1, b.routePoints * b.weight) : 0;
  const contiguous = layers.length === 2 && layers[0].startSeconds === 0 && Math.abs(layers[1].startSeconds - layers[0].endSeconds) < 1e-6;
  const inScene = layers.length === 2 && layers.at(-1).endSeconds > 0 && layers.at(-1).endSeconds < asJson(r).report.scenes[0].durationSeconds;
  check('regions become ordered layers', layers.length === 2 && a.name === '左半', JSON.stringify(layers.map((l) => l.name)));
  check('weight 4 draws slower per point', rateA > 0 && Math.abs(rateA - rateB) / rateA < 0.05, `${rateA.toFixed(5)} vs ${rateB.toFixed(5)}`);
  check('layer spans are contiguous inside the scene', contiguous && inScene, JSON.stringify(layers.map((l) => [l.startSeconds, l.endSeconds])));
}

// 10c. generation config reaches prompts and the renderer
{
  const project = JSON.parse((await invoke({ path: `/naicha/api/projects/${created.id}` })).body.toString('utf8')).project;
  project.aspect = '9:16';
  project.spec = { width: 1080, height: 1920, fps: 24 };
  project.voice = { gender: 'female' };
  project.character_ref = 'assets/scene-milk-tea.png';
  r = await invoke({ path: `/naicha/api/projects/${created.id}`, method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(project) });
  check('PUT project (generation config)', r.status === 200, r.body.toString().slice(0, 120));
  r = await invoke({ path: `/naicha/api/projects/${created.id}/prompt`, method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  const configured = asJson(r)?.bundle;
  check('prompt carries 9:16 spec', configured?.config?.aspect === '9:16' && configured.scenes[0].imagePrompt.includes('9:16'), JSON.stringify(configured?.config));
  check('prompt carries protagonist + voice', /主角是女生/.test(configured.agentTask) && /女声/.test(configured.agentTask), configured.agentTask.slice(0, 160));
  check('prompt carries reference image', /assets\/scene-milk-tea\.png/.test(configured.agentTask) && /重新设计人物、道具与构图/.test(configured.agentTask));
  r = await invoke({ path: `/naicha/api/projects/${created.id}/render`, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command: 'plan' }) });
  check('renderer honours portrait spec', asJson(r)?.report?.spec?.height === 1920 && asJson(r)?.report?.ok === true, JSON.stringify(asJson(r)?.report?.spec));
}

// 11. debug console page + its script
r = await invoke({ path: '/naicha/console?project=' + created.id });
check('GET /console (page)', r.status === 200 && /console\.js/.test(r.body.toString()) && /调试台/.test(r.body.toString()), `status ${r.status}`);
r = await invoke({ path: '/naicha/console.js' });
check('GET /console.js', r.status === 200 && /javascript/.test(String(r.headers['content-type'])) && r.body.length > 5000, `status ${r.status} bytes ${r.body.length}`);

// 12. streaming render: NDJSON events, end carries the report
const stream = await invoke({
  path: `/naicha/api/projects/${created.id}/render/stream`, method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ command: 'plan' }),
});
const events = stream.body.toString('utf8').split('\n').filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } });
const kinds = events.map((e) => e?.event);
check('POST render/stream is ndjson', /x-ndjson/.test(String(stream.headers['content-type'])), String(stream.headers['content-type']));
check('stream starts with start event', kinds[0] === 'start' && events[0].command === 'plan', JSON.stringify(kinds));
check('stream ends with end event', kinds.at(-1) === 'end' && events.at(-1).code === 0, JSON.stringify(kinds));
check('stream end carries report', events.at(-1)?.report?.ok === true && typeof events.at(-1)?.seconds === 'number', JSON.stringify(events.at(-1)?.report?.scenes?.length));
check('stream rejects unknown command', (await invoke({
  path: `/naicha/api/projects/${created.id}/render/stream`, method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ command: 'nope' }),
})).status === 400);

// 13. missing files must 404 without taking the host down
r = await invoke({ path: `/naicha/api/projects/${created.id}/file/out/missing-report.json` });
check('missing file 404s', r.status === 404, `status ${r.status}`);
r = await invoke({ path: `/naicha/api/projects/${created.id}/file/..%2F..%2Fproject.json` });
check('file traversal rejected', r.status === 404 || r.status === 400, `status ${r.status}`);
r = await invoke({ path: `/naicha/api/projects/${created.id}/file/${audioResult.audio.file}`, headers: { range: 'bytes=0-99' } });
check('audio range request', r.status === 206 && r.body.length === 100 && /bytes 0-99\//.test(String(r.headers['content-range'])), `status ${r.status}`);
r = await invoke({ path: '/naicha/api/projects' });
check('host still alive after 404s', r.status === 200 && Array.isArray(asJson(r).projects), `status ${r.status}`);

// 14. traversal rejected
r = await invoke({ path: '/naicha/api/projects/..%2F..%2Fetc' });
check('path traversal rejected', r.status === 400 || r.status === 404, `status ${r.status}`);

console.log('registered tools:', routes.filter((x) => x.tool).map((x) => x.tool).join(', '));
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);

rmSync(root, { recursive: true, force: true });
process.exit(failed === 0 ? 0 : 1);
