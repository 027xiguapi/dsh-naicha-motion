/**
 * dsh-naicha-motion Host bundle: local project files, subtitle timeline and the
 * deterministic renderer.
 *
 * Flow served here:
 *   1. GET  /styles                        style cards (with thumbnails)
 *      GET  /examples                      ready-to-use narration samples
 *   2. POST /projects/:id/audio            user audio file (+ ffprobe duration)
 *   3. POST /projects/:id/subtitles        SRT upload or narration -> timed cues
 *      POST /projects/:id/subtitles/apply  cues -> scenes
 *   4. POST /projects/:id/prompt           still prompts + agent task for the skill
 */
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STYLES } from './styles.js';
import { cuesFromText, groupCues, normalizeCues, parseSrt, rescaleCues, rescaleScenes, toSrt } from './subtitles.js';
import { buildPromptBundle } from './prompt.js';
import { EXAMPLES } from './examples.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RENDERER = path.join(HERE, 'python', 'naicha_render.py');
const REMOTION_RENDERER = path.join(HERE, 'scripts', 'remotion-render.mjs');
// Remotion is the default renderer; NAICHA_RENDERER=python keeps the legacy
// numpy engine available. Both emit the same JSONL events and output files.
function rendererCommand(command, projectFile) {
  if ((process.env.NAICHA_RENDERER || '').toLowerCase() === 'python') {
    return [process.env.NAICHA_PYTHON || 'python', [RENDERER, command, projectFile]];
  }
  return [process.execPath, [REMOTION_RENDERER, command, projectFile]];
}
const ROUTE = '/naicha';
const MAX_BODY = 2 * 1024 * 1024;
const MAX_IMAGE = 40 * 1024 * 1024;
const MAX_AUDIO = 64 * 1024 * 1024;
const MAX_FILE = 256 * 1024 * 1024;
const AUDIO_EXT = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.opus'];
const IMAGE_EXT = ['.png', '.jpg', '.jpeg', '.webp'];

function readLocale(name, fallback) {
  try { return JSON.parse(readFileSync(new URL(`./locale/${name}.json`, import.meta.url), 'utf8')); }
  catch { return fallback; }
}
const zh = readLocale('zh', { meta: { title: '手绘动画', description: '' } });
const en = readLocale('en', { meta: { title: 'Hand-drawn animation', description: '' } });

function json(res, status, value) {
  const data = Buffer.from(JSON.stringify(value));
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': data.length, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(data);
}
function fence(root, relative) {
  const target = path.resolve(root, relative);
  if (target !== root && !target.startsWith(root + path.sep)) throw new Error('path escaped project root');
  return target;
}
function validId(id) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(String(id))) throw new Error('invalid project id');
  return String(id);
}
async function readBody(req, max = MAX_BODY) {
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > max) throw new Error('request body too large'); chunks.push(chunk); }
  return Buffer.concat(chunks);
}
async function readJsonBody(req, max = MAX_BODY) {
  const raw = (await readBody(req, max)).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}
function round3(value) { return Math.round(Number(value) * 1000) / 1000; }

/** Audio length fallback when ffprobe is missing: read the WAV header. */
function wavSeconds(bytes) {
  if (bytes.length < 44 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WAVE') return null;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const id = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    if (id === 'fmt ' && offset + 20 <= bytes.length) {
      const byteRate = bytes.readUInt32LE(offset + 16);
      if (byteRate > 0) {
        const dataAt = bytes.indexOf('data', offset, 'ascii');
        if (dataAt >= 0 && dataAt + 8 <= bytes.length) return bytes.readUInt32LE(dataAt + 4) / byteRate;
      }
    }
    if (id === 'data') return null;
    offset += 8 + size + (size % 2);
  }
  return null;
}

function probeDuration(file) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(process.env.FFPROBE || 'ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', file], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch { resolve(null); return; }
    let out = '';
    child.stdout.on('data', (chunk) => { if (out.length < 65536) out += chunk.toString('utf8'); });
    child.on('error', () => resolve(null));
    child.on('close', () => {
      try {
        const seconds = Number(JSON.parse(out).format?.duration);
        resolve(Number.isFinite(seconds) && seconds > 0 ? round3(seconds) : null);
      } catch { resolve(null); }
    });
  });
}

function runRenderer(projectFile, command, signal) {
  if (!['plan', 'preview', 'film', 'thumb'].includes(command)) throw new Error('unknown render command');
  return new Promise((resolve, reject) => {
    const [bin, args] = rendererCommand(command, projectFile);
    const child = spawn(bin, args, {
      cwd: path.dirname(projectFile), windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], signal,
    });
    let stdout = ''; let stderr = '';
    child.stdout.on('data', (chunk) => { if (stdout.length < 1024 * 1024) stdout += chunk.toString('utf8'); });
    child.stderr.on('data', (chunk) => { if (stderr.length < 64 * 1024) stderr += chunk.toString('utf8'); });
    child.on('error', reject);
    child.on('close', async (code) => {
      const events = stdout.split(/\r?\n/).filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
      if (code !== 0) return reject(new Error(stderr.trim() || events.find((x) => x.event === 'error')?.message || `renderer exited ${code}`));
      const dir = path.dirname(projectFile); const report = await readReport(dir, command); const preview = await readPreview(dir);
      resolve({ ok: true, events, report, preview });
    });
  });
}

function runRendererStream(projectFile, command, onEvent, signal) {
  if (!['plan', 'preview', 'film', 'thumb'].includes(command)) throw new Error('unknown render command');
  return new Promise((resolve, reject) => {
    const [bin, args] = rendererCommand(command, projectFile);
    const child = spawn(bin, args, {
      cwd: path.dirname(projectFile), windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], signal,
    });
    let buffer = ''; let stderr = '';
    const drain = (chunk) => {
      buffer += chunk.toString('utf8');
      let index;
      while ((index = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (!line) continue;
        try { onEvent(JSON.parse(line)); } catch { onEvent({ event: 'log', message: line }); }
      }
    };
    child.stdout.on('data', drain);
    child.stderr.on('data', (chunk) => { if (stderr.length < 64 * 1024) stderr += chunk.toString('utf8'); });
    child.on('error', reject);
    child.on('close', (code) => {
      const tail = buffer.trim();
      if (tail) { try { onEvent(JSON.parse(tail)); } catch { /* partial line */ } }
      resolve({ code, stderr: stderr.trim() });
    });
  });
}

/** Each command writes its own report; read the one it just produced, not whatever ran before. */
async function readReport(dir, command) {
  const primary = command === 'plan' ? 'plan.json' : 'render-report.json';
  const secondary = command === 'plan' ? 'render-report.json' : 'plan.json';
  for (const name of [primary, secondary]) {
    try { return JSON.parse(await readFile(path.join(dir, 'out', name), 'utf8')); } catch { /* this command did not write it */ }
  }
  return null;
}

async function readPreview(dir) {
  try { return JSON.parse(await readFile(path.join(dir, 'out', 'preview', 'index.json'), 'utf8')); } catch { return null; }
}

async function readRenderOutputs(dir, command) {
  return { report: await readReport(dir, command), preview: await readPreview(dir) };
}

function createStore(root) {
  const writes = new Map();
  const lock = (target) => writes.get(target) || Promise.resolve();
  const store = {
    root,
    async list() {
      await mkdir(root, { recursive: true }); const entries = await readdir(root, { withFileTypes: true }); const rows = [];
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        try {
          const file = path.join(root, entry.name, 'project.json'); const project = JSON.parse(await readFile(file, 'utf8')); const info = await stat(file);
          rows.push({
            id: entry.name, title: project.title || entry.name, style: project.style || 'line-art',
            scenes: project.scenes?.length || 0, cues: project.subtitles?.cues?.length || 0,
            audio: project.audio?.file || '', updatedAt: info.mtime.toISOString(),
          });
        } catch { /* leave malformed projects untouched */ }
      }
      return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async create(title = '未命名动画') {
      await mkdir(root, { recursive: true }); const id = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`; const dir = fence(root, id);
      await mkdir(path.join(dir, 'assets'), { recursive: true }); await mkdir(path.join(dir, 'out'), { recursive: true });
      const project = {
        version: 2, title: String(title).slice(0, 100), style: 'line-art',
        spec: { width: 1920, height: 1080, fps: 24 }, caption_safe_ratio: 0.24, final_hold_seconds: 0.9, seed: 7,
        audio: null, subtitles: null, scenes: [],
      };
      await writeFile(path.join(dir, 'project.json'), JSON.stringify(project, null, 2), 'utf8'); return { id, project };
    },
    async get(id) { validId(id); const dir = fence(root, id); const project = JSON.parse(await readFile(path.join(dir, 'project.json'), 'utf8')); return { id, dir, project }; },
    async update(id, project) {
      validId(id); if (!project || !Array.isArray(project.scenes) || project.scenes.length > 120) throw new Error('project.scenes must be an array (max 120)');
      const dir = fence(root, id); const target = path.join(dir, 'project.json');
      const next = lock(target).then(async () => { const tmp = `${target}.${randomUUID()}.tmp`; await writeFile(tmp, JSON.stringify(project, null, 2), 'utf8'); await rename(tmp, target); });
      writes.set(target, next.catch(() => {})); await next; return { id, project };
    },
    /** Read-modify-write one project under the same per-file lock as update(). */
    async patch(id, mutate) {
      validId(id); const dir = fence(root, id); const target = path.join(dir, 'project.json');
      const next = lock(target).then(async () => {
        const project = JSON.parse(await readFile(target, 'utf8'));
        const updated = (await mutate(project, dir)) || project;
        if (!Array.isArray(updated.scenes)) updated.scenes = [];
        if (updated.scenes.length > 120) throw new Error('project.scenes must be an array (max 120)');
        const tmp = `${target}.${randomUUID()}.tmp`; await writeFile(tmp, JSON.stringify(updated, null, 2), 'utf8'); await rename(tmp, target);
        return updated;
      });
      writes.set(target, next.catch(() => {}));
      const project = await next; return { id, dir, project };
    },
    async addImage(id, name, bytes) {
      const { dir } = await this.get(id); if (bytes.length > MAX_IMAGE) throw new Error('still exceeds 40 MiB');
      const ext = path.extname(name).toLowerCase(); if (!IMAGE_EXT.includes(ext)) throw new Error('only PNG, JPEG and WebP are supported');
      const filename = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}${ext}`;
      await writeFile(fence(dir, path.join('assets', filename)), bytes, { flag: 'wx' }); return { image: `assets/${filename}` };
    },
    /** Import a local image file as a scene still, then write scenes[i].image back. */
    async importStill(id, sceneIndex, filePath) {
      const source = path.resolve(String(filePath));
      const bytes = await readFile(source);
      const added = await this.addImage(id, path.basename(source), bytes);
      const result = await this.patch(id, (project) => {
        const index = Number(sceneIndex);
        if (!Number.isInteger(index) || index < 0 || !project.scenes[index]) throw new Error(`scene ${index + 1} does not exist`);
        project.scenes[index].image = added.image;
        return project;
      });
      return { id, scene: sceneIndex + 1, image: added.image, project: result.project };
    },
    async addAudio(id, name, bytes) {
      const { dir } = await this.get(id);
      if (bytes.length > MAX_AUDIO) throw new Error('audio exceeds 64 MiB');
      const ext = path.extname(name).toLowerCase();
      if (!AUDIO_EXT.includes(ext)) throw new Error(`audio must be one of ${AUDIO_EXT.join(', ')}`);
      await mkdir(path.join(dir, 'audio'), { recursive: true });
      const filename = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}${ext}`;
      const target = fence(dir, path.join('audio', filename));
      await writeFile(target, bytes, { flag: 'wx' });
      const duration = (await probeDuration(target)) ?? wavSeconds(bytes);
      let realigned = false;
      const result = await this.patch(id, async (project, dir) => {
        const previous = Number(project.subtitles?.duration) || 0;
        project.audio = { file: `audio/${filename}`, name: path.basename(name).slice(0, 120), duration: duration ? round3(duration) : null, source: 'upload', addedAt: new Date().toISOString() };
        if (duration && previous > 0) {
          if (Array.isArray(project.subtitles?.cues) && project.subtitles.cues.length) {
            project.subtitles = {
              ...project.subtitles,
              cues: rescaleCues(project.subtitles.cues, duration),
              duration: round3(duration),
              updatedAt: new Date().toISOString(),
            };
            await writeFile(fence(dir, 'audio/subtitles.srt'), toSrt(project.subtitles.cues), 'utf8');
            realigned = true;
          }
          const sceneTotal = (project.scenes || []).reduce((sum, scene) => sum + (Number(scene.duration) || 0), 0);
          if (project.scenes?.length && Math.abs(sceneTotal - previous) <= Math.max(0.4, previous * 0.02)) {
            project.scenes = rescaleScenes(project.scenes, duration);
            realigned = true;
          }
        }
        return project;
      });
      return { audio: result.project.audio, duration: result.project.audio.duration, realigned, project: result.project };
    },
    async setSubtitles(id, { cues, source = 'upload', duration = 0 }) {
      const list = normalizeCues(cues, duration);
      if (!list.length) throw new Error('no subtitle cues were parsed');
      if (list.length > 400) throw new Error('too many cues (max 400)');
      const { dir } = await this.get(id);
      await mkdir(path.join(dir, 'audio'), { recursive: true });
      const target = fence(dir, path.join('audio', 'subtitles.srt'));
      const tmp = `${target}.${randomUUID()}.tmp`;
      await writeFile(tmp, toSrt(list), 'utf8'); await rename(tmp, target);
      const total = duration || round3(list[list.length - 1].end);
      const result = await this.patch(id, (project) => {
        project.subtitles = { file: 'audio/subtitles.srt', cues: list, source, duration: total, updatedAt: new Date().toISOString() };
        return project;
      });
      return { subtitles: result.project.subtitles, srt: toSrt(list), project: result.project };
    },
    async applySubtitles(id, { cues, mode = 'auto', maxSeconds = 6, maxChars = 42 }) {
      const result = await this.patch(id, (project) => {
        const list = normalizeCues(cues?.length ? cues : project.subtitles?.cues || [], project.audio?.duration || 0);
        if (!list.length) throw new Error('no subtitle cues to apply');
        const groups = groupCues(list, { mode, maxSeconds, maxChars });
        const previous = Array.isArray(project.scenes) ? project.scenes : [];
        project.scenes = groups.map((group, index) => {
          const kept = previous[index];
          return {
            id: kept?.id || `scene-${index + 1}-${Date.now().toString(36)}`,
            title: group.title || `镜头 ${index + 1}`,
            image: kept?.image || '',
            visual: kept?.visual || '',
            duration: group.duration,
            start: group.start,
            end: group.end,
            narration: group.text,
            caption_text: group.text,
            caption: true,
            regions: kept?.regions,
          };
        });
        project.subtitles = {
          ...(project.subtitles || {}),
          file: project.subtitles?.file || 'audio/subtitles.srt',
          cues: list,
          duration: project.subtitles?.duration || round3(list[list.length - 1].end),
          updatedAt: new Date().toISOString(),
        };
        return project;
      });
      return { project: result.project, scenes: result.project.scenes };
    },
    async render(id, command, signal) { const { dir } = await this.get(id); return runRenderer(path.join(dir, 'project.json'), command, signal); },
    async prompt(id) {
      const { dir, project } = await this.get(id);
      return { bundle: buildPromptBundle(project, dir), dir };
    },
  };
  return store;
}

async function serveFile(req, res, root, relative) {
  let file; let info;
  try {
    file = fence(root, relative);
    info = await stat(file);
  } catch {
    return json(res, 404, { error: 'not found' });
  }
  if (!info.isFile() || info.size > MAX_FILE) return json(res, 404, { error: 'not found' });
  const ext = path.extname(file).toLowerCase();
  const mime = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
    ['.svg', 'image/svg+xml'],
    ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'], ['.webp', 'image/webp'],
    ['.mp4', 'video/mp4'], ['.json', 'application/json; charset=utf-8'], ['.srt', 'text/plain; charset=utf-8'],
    ['.mp3', 'audio/mpeg'], ['.wav', 'audio/wav'], ['.m4a', 'audio/mp4'], ['.aac', 'audio/aac'],
    ['.ogg', 'audio/ogg'], ['.opus', 'audio/ogg'], ['.flac', 'audio/flac'],
  ]).get(ext) || 'application/octet-stream';
  const range = req.headers.range;
  const ranged = typeof range === 'string' && /^bytes=\d*-\d*$/.test(range);
  if (ranged) {
    const [startRaw, endRaw] = range.slice(6).split('-');
    const start = startRaw ? Number(startRaw) : 0;
    const end = endRaw ? Math.min(Number(endRaw), info.size - 1) : info.size - 1;
    if (start <= end) {
      res.writeHead(206, {
        'content-type': mime, 'content-length': end - start + 1, 'accept-ranges': 'bytes',
        'content-range': `bytes ${start}-${end}/${info.size}`, 'cache-control': 'no-store',
      });
      return res.end((await readFile(file)).subarray(start, end + 1));
    }
  }
  res.writeHead(200, { 'content-type': mime, 'content-length': info.size, 'accept-ranges': 'bytes', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  if (req.method === 'HEAD') return res.end();
  res.end(await readFile(file));
}

function registerTools(ctx, store) {
  if (typeof ctx.tools?.register !== 'function') return;
  const define = (name, description, parameters, execute) => ({ name, description, parameters, output: { schema: { type: 'object', additionalProperties: true }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }] }, execute });
  const entries = [
    define('naicha_list_projects', '列出本地手绘动画工程。', {}, async () => ({ projects: await store.list() })),
    define('naicha_get_project', '读取手绘动画工程：风格、镜头、音轨、字幕、静帧和设置。', { id: { type: 'string', required: true } }, async ({ id }) => store.get(id)),
    define('naicha_update_project', '保存手绘动画工程 JSON，保持未修改内容。', { id: { type: 'string', required: true }, project: { type: 'object', required: true } }, async ({ id, project }) => store.update(id, project)),
    define('naicha_build_prompt', '生成该工程的静帧提示词、绘制要求与交给 hand-drawn-follow-animation 的 Agent 任务文本。', { id: { type: 'string', required: true } }, async ({ id }) => store.prompt(id)),
    define('naicha_import_still', '把本地图片导入为某镜静帧并写回工程。scene 用 1-based 序号，filePath 是图片绝对路径（PNG/JPEG/WebP）。', { id: { type: 'string', required: true }, scene: { type: 'number', required: true }, filePath: { type: 'string', required: true } }, async ({ id, scene, filePath }) => store.importStill(id, Number(scene) - 1, filePath)),
    define('naicha_generate_subtitles', '由一句话生成 SRT 时间轴，或导入现成 SRT 文本；duration 为音轨长度时按音轨对齐。', { id: { type: 'string', required: true }, text: { type: 'string' }, srt: { type: 'string' }, duration: { type: 'number' } }, async ({ id, text, srt, duration }) => {
      if (srt) return store.setSubtitles(id, { cues: parseSrt(srt), source: 'upload', duration: duration || 0 });
      if (!text) throw new Error('text or srt is required');
      return store.setSubtitles(id, { cues: cuesFromText(text, { duration: duration || 0, mode: 'sentence' }), source: 'generated', duration: duration || 0 });
    }),
    define('naicha_apply_subtitles', '把字幕时间轴切分为镜头：mode=each 每条一镜，mode=auto 按 maxSeconds 合并。', { id: { type: 'string', required: true }, mode: { type: 'string', enum: ['each', 'auto'] }, maxSeconds: { type: 'number' } }, async ({ id, mode, maxSeconds }) => store.applySubtitles(id, { mode, maxSeconds })),
    define('naicha_render', '运行确定性渲染器：plan 预检、preview 生成预览、film 导出 H.264。先运行 plan。', { id: { type: 'string', required: true }, command: { type: 'string', required: true, enum: ['plan', 'preview', 'film'] } }, async ({ id, command }, exec) => store.render(id, command, exec?.signal)),
  ];
  for (const entry of entries) {
    try { const dispose = ctx.tools.register(entry); if (typeof dispose === 'function') ctx.effect(() => dispose(), `naicha-motion: ${entry.name}`); }
    catch (error) { ctx.logger?.warn?.(`naicha-motion: ${entry.name}: ${String(error)}`); }
  }
}

function registerServer(ctx, store) {
  // Mirror drawai's proven shape: explicit `exact` routes for pages/assets and a
  // `prefix` route for the API. A single `prefix` on `/naicha/` only matched the
  // bare `/naicha/` path in this DSH build, so every API call fell through to 404.
  const handler = async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      if (url.pathname === `${ROUTE}/` || url.pathname === `${ROUTE}/editor.html`) {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
        return res.end(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>手绘动画</title></head><body style="margin:0"><div id="root"></div><script src="${ROUTE}/client-standalone.js"></script></body></html>`);
      }
      if (url.pathname === `${ROUTE}/client-standalone.js` || url.pathname === `${ROUTE}/client.js`) return await serveFile(req, res, HERE, 'client-standalone.js');
      if (url.pathname === `${ROUTE}/console` || url.pathname === `${ROUTE}/console/`) {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
        return res.end(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>手绘动画 · 调试台</title></head><body style="margin:0"><div id="root"></div><script src="${ROUTE}/console.js"></script></body></html>`);
      }
      if (url.pathname === `${ROUTE}/console.js`) return await serveFile(req, res, HERE, 'console.js');
      const asset = url.pathname.match(/^\/naicha\/assets\/([\w.-]+\.svg)$/);
      if (asset) return await serveFile(req, res, HERE, path.join('assets', asset[1]));
      if (!url.pathname.startsWith(`${ROUTE}/api/`)) return json(res, 404, { error: 'not found' });
      const apiPath = url.pathname.slice(`${ROUTE}/api`.length);
      if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS' }); return res.end(); }
      if (req.method === 'GET' && apiPath === '/version') return json(res, 200, { ok: true, version: '0.3.0', routes: 'split' });
      if (req.method === 'GET' && apiPath === '/styles') return json(res, 200, { styles: STYLES.map(({ id, label, tagline, swatches, thumb }) => ({ id, label, tagline, swatches, thumb })) });
      if (req.method === 'GET' && apiPath === '/examples') return json(res, 200, { examples: EXAMPLES });
      if (req.method === 'GET' && apiPath === '/projects') return json(res, 200, { projects: await store.list() });
      if (req.method === 'POST' && apiPath === '/projects') return json(res, 201, await store.create((await readJsonBody(req, 32768)).title));
      const match = apiPath.match(/^\/projects\/([^/]+)(?:\/(.*))?$/);
      if (!match) return json(res, 404, { error: 'not found' });
      const id = decodeURIComponent(match[1]); const action = match[2] || '';
      if (action === 'editor/index.html' && (req.method === 'GET' || req.method === 'HEAD')) {
        const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>手绘动画</title></head><body style="margin:0"><div id="root"></div><script src="/naicha/client-standalone.js"></script></body></html>`;
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        return req.method === 'HEAD' ? res.end() : res.end(html);
      }
      if (req.method === 'GET' && !action) return json(res, 200, await store.get(id));
      if (req.method === 'PUT' && !action) { const body = await readJsonBody(req); return json(res, 200, await store.update(id, body.project || body)); }
      if (req.method === 'POST' && action === 'image') { const name = decodeURIComponent(url.searchParams.get('name') || 'scene.png'); return json(res, 201, await store.addImage(id, name, await readBody(req, MAX_IMAGE + 4096))); }
      if (req.method === 'POST' && action === 'audio') {
        const name = decodeURIComponent(url.searchParams.get('name') || 'narration.mp3');
        return json(res, 201, await store.addAudio(id, name, await readBody(req, MAX_AUDIO + 4096)));
      }
      if (req.method === 'POST' && action === 'subtitles') {
        const body = await readJsonBody(req, 512 * 1024);
        const duration = Number(body.duration) || 0;
        if (body.srt) return json(res, 200, await store.setSubtitles(id, { cues: parseSrt(body.srt), source: 'upload', duration }));
        if (body.cues) return json(res, 200, await store.setSubtitles(id, { cues: body.cues, source: body.source || 'upload', duration }));
        if (!body.text) throw new Error('provide srt, cues or text');
        return json(res, 200, await store.setSubtitles(id, { cues: cuesFromText(body.text, { duration, maxChars: Number(body.maxChars) || 18, mode: body.mode }), source: 'generated', duration }));
      }
      if (req.method === 'POST' && action === 'subtitles/apply') {
        const body = await readJsonBody(req, 512 * 1024);
        return json(res, 200, await store.applySubtitles(id, { cues: body.cues, mode: body.mode, maxSeconds: Number(body.maxSeconds) || 6, maxChars: Number(body.maxChars) || 42 }));
      }
      if (req.method === 'POST' && action === 'prompt') return json(res, 200, await store.prompt(id));
      if (req.method === 'POST' && action === 'render/stream') {
        const body = await readJsonBody(req, 16384);
        const command = String(body.command || '');
        if (!['plan', 'preview', 'film'].includes(command)) throw new Error('unknown render command');
        const { dir } = await store.get(id);
        const projectFile = path.join(dir, 'project.json');
        res.writeHead(200, {
          'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store',
          'x-accel-buffering': 'no', 'x-content-type-options': 'nosniff',
        });
        const controller = new AbortController();
        let aborted = false;
        res.on('close', () => { if (!res.writableEnded) { aborted = true; controller.abort(); } });
        const started = Date.now();
        const send = (payload) => { if (!res.writableEnded) res.write(`${JSON.stringify(payload)}\n`); };
        send({ event: 'start', command, at: new Date().toISOString() });
        try {
          const result = await runRendererStream(projectFile, command, send, controller.signal);
          if (result.code !== 0) send({ event: 'error', message: result.stderr || `renderer exited ${result.code}` });
          const { report, preview } = await readRenderOutputs(dir, command);
          send({ event: 'end', code: result.code, aborted, report, preview, seconds: round3((Date.now() - started) / 1000) });
        } catch (error) {
          send({ event: 'error', message: aborted ? 'aborted' : (error?.message || String(error)) });
          send({ event: 'end', code: -1, aborted, seconds: round3((Date.now() - started) / 1000) });
        }
        return res.end();
      }
      if (req.method === 'POST' && action === 'render') { const body = await readJsonBody(req, 16384); return json(res, 200, await store.render(id, body.command, req.signal)); }
      if ((req.method === 'GET' || req.method === 'HEAD') && action.startsWith('file/')) { const { dir } = await store.get(id); return await serveFile(req, res, dir, decodeURIComponent(action.slice(5))); }
      return json(res, 404, { error: 'not found' });
    } catch (error) {
      ctx.logger?.warn?.(`naicha API: ${String(error)}`);
      if (res.headersSent) { try { res.end(); } catch { /* already closed */ } return undefined; }
      return json(res, 400, { error: error?.message || String(error) });
    }
  };

  const routes = [
    ['exact', ROUTE],
    ['exact', `${ROUTE}/`],
    ['exact', `${ROUTE}/editor.html`],
    ['exact', `${ROUTE}/client-standalone.js`],
    ['exact', `${ROUTE}/client.js`],
    ['exact', `${ROUTE}/console`],
    ['exact', `${ROUTE}/console/`],
    ['exact', `${ROUTE}/console.js`],
    ['prefix', `${ROUTE}/assets`],
    ['prefix', `${ROUTE}/api`],
  ];
  const disposers = routes.map(([kind, path]) => ctx.webServer.register({ kind, path, handler }));
  return () => {
    for (const dispose of disposers) { try { dispose?.(); } catch { /* already gone */ } }
  };
}

export { createStore };
export const name = 'naicha-motion';
/**
 * Host-side services only. `sidebarRightTabs`, `slots` and `locale` live in the
 * browser half (client.js); declaring them here would leave the Host plugin
 * permanently `pending`, so no route would ever be registered and every
 * /naicha/api/* request would fall through to the SPA (HTTP 404).
 */
export const inject = ['webServer', 'tools'];
export function apply(ctx, config = {}) {
  const root = path.resolve(config.workspaceRoot || path.join(HERE, 'projects'));
  const store = createStore(root);
  ctx.effect(() => registerServer(ctx, store), 'naicha-motion: web routes');
  registerTools(ctx, store);
}
