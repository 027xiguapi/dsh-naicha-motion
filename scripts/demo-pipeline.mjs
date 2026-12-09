/**
 * End-to-end pipeline run through the real Host API:
 *   style -> narration audio -> SRT from one sentence -> scenes -> stills ->
 *   prompts (skill hand-off) -> plan -> preview -> film.
 *
 *   node scripts/demo-pipeline.mjs [--audio demo/out/pipeline/narration.wav]
 *
 * Outputs land in demo/out/pipeline/ (gitignored).
 */
import { createServer, request as httpRequest } from 'node:http';
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const OUT = path.join(ROOT, 'demo', 'out', 'pipeline');
const plugin = await import(pathToFileURL(path.join(ROOT, 'index.js')).href);

const NARRATION = '把一片茶叶放进杯子，加奶、加糖，再加珍珠，一杯奶茶就做好了。';

let handler;
const ctx = {
  logger: { info() {}, warn: (m) => console.log('[warn]', m) },
  effect(fn) { fn(); return () => {}; },
  inject(_deps, cb) { cb(); },
  webServer: { register(route) { handler = route.handler; return () => {}; } },
  tools: { register() { return () => {}; } },
};
const workspace = mkdtempSync(path.join(tmpdir(), 'naicha-demo-'));
plugin.apply(ctx, { workspaceRoot: workspace });

function call(pathname, { method = 'GET', json, raw, headers = {} } = {}) {
  const body = raw ?? (json === undefined ? undefined : Buffer.from(JSON.stringify(json)));
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => handler(req, res));
    server.listen(0, '127.0.0.1', () => {
      const req = httpRequest({
        host: '127.0.0.1', port: server.address().port, path: pathname, method,
        headers: { ...(body ? { 'content-type': json === undefined ? 'application/octet-stream' : 'application/json' } : {}), ...(body ? { 'content-length': body.length } : {}), ...headers },
      }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => { server.close(); resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }); });
      });
      req.on('error', reject);
      if (body) req.write(body);
      req.end();
    });
  });
}
const api = (pathname, options) => call(`/naicha/api${pathname}`, options).then((r) => {
  const parsed = JSON.parse(r.body.toString('utf8'));
  if (r.status >= 400) throw new Error(`${pathname} -> ${r.status}: ${parsed.error}`);
  return parsed;
});

mkdirSync(OUT, { recursive: true });
const audioPath = path.join(OUT, 'narration.wav');

console.log('1. create project');
let created = await api('/projects', { method: 'POST', json: { title: '一杯奶茶的手绘过程' } });
const id = created.id;
const base = `/projects/${encodeURIComponent(id)}`;
console.log('   project', id);

console.log('2. upload narration audio');
let project = (await api(`${base}/audio?name=narration.wav`, { method: 'POST', raw: readFileSync(audioPath) })).project;
const audioSeconds = project.audio.duration;
console.log('   audio', project.audio.file, audioSeconds.toFixed(2) + 's');

console.log('3. one sentence -> SRT aligned to the audio');
let sub = await api(`${base}/subtitles`, { method: 'POST', json: { text: NARRATION, duration: audioSeconds } });
console.log('   cues', sub.project.subtitles.cues.length, '· srt file', sub.project.subtitles.file);

console.log('4. cues -> scenes');
sub = await api(`${base}/subtitles/apply`, { method: 'POST', json: { cues: sub.project.subtitles.cues, mode: 'auto', maxSeconds: 3 } });
project = sub.project;
console.log('   scenes', project.scenes.map((s) => `${s.id}:${s.duration.toFixed(2)}s`).join(' '));

console.log('5. import three stills');
const stills = ['scene-tea-leaves.png', 'scene-milk-tea.png', 'scene-finish.png'];
for (const [i, scene] of project.scenes.entries()) {
  const file = stills[Math.min(i, stills.length - 1)];
  const uploaded = await api(`${base}/image?name=${file}`, { method: 'POST', raw: readFileSync(path.join(ROOT, 'demo', 'assets', file)) });
  scene.image = uploaded.image;
  scene.title = (scene.caption_text || scene.narration || '').replace(/[。！？]$/, '').slice(0, 12) || `镜头 ${i + 1}`;
}
project.style = 'poster';
project = (await api(base, { method: 'PUT', json: project })).project;

console.log('6. prompt bundle for the drawing skill');
const promptResponse = await api(`${base}/prompt`, { method: 'POST', json: {} });
const prompt = promptResponse.bundle || promptResponse;
writeFileSync(path.join(OUT, 'prompts.json'), JSON.stringify(prompt, null, 2), 'utf8');
writeFileSync(path.join(OUT, 'agent-task.md'), prompt.agentTask || '', 'utf8');
console.log('   still prompts', prompt.scenes?.length, '· agent task', (prompt.agentTask || '').length, 'chars');

console.log('7. plan / preview / film');
const plan = await api(`${base}/render`, { method: 'POST', json: { command: 'plan' } });
console.log('   plan ok', plan.report?.ok, '· failures', plan.report?.failures?.length ?? 0);
const preview = await api(`${base}/render`, { method: 'POST', json: { command: 'preview' } });
console.log('   preview frames', preview.preview?.frames);
const film = await api(`${base}/render`, { method: 'POST', json: { command: 'film' } });
console.log('   film', film.report?.output, '· frames', film.report?.frames);

// Copy the deliverable out of the temp workspace before it is deleted.
const projectDir = path.join(workspace, id);
for (const file of ['naicha-film.mp4', 'render-report.json', 'plan.json']) {
  try { copyFileSync(path.join(projectDir, 'out', file), path.join(OUT, file)); } catch { /* not every run writes all */ }
}
try { cpSync(path.join(projectDir, 'out', 'preview'), path.join(OUT, 'preview'), { recursive: true }); } catch { /* preview optional */ }
try { cpSync(path.join(projectDir, 'audio'), path.join(OUT, 'audio'), { recursive: true }); } catch { /* audio optional */ }
writeFileSync(path.join(OUT, 'project.json'), JSON.stringify(project, null, 2), 'utf8');

rmSync(workspace, { recursive: true, force: true });
console.log('\ndone ->', OUT);
