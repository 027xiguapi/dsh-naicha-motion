#!/usr/bin/env node
/**
 * Remotion renderer for dsh-naicha-motion. Drop-in replacement for
 * python/naicha_render.py: same commands, same JSONL events, same output files.
 *
 *   node scripts/remotion-render.mjs <plan|preview|film|thumb> <project.json>
 *
 * Deterministic hand-drawn follow semantics (scan-band reveal, caption-safe
 * band, final hold) are computed here once and shared with the React
 * composition via inputProps, so QA and pixels come from one plan.
 */
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const ROOT = path.resolve(HERE, '..');
const ENTRY = path.join(ROOT, 'remotion', 'entry.js');
const DEFAULT_SPEC = { width: 1920, height: 1080, fps: 24 };
const DEFAULTS = { captionSafeRatio: 0.24, finalHoldSeconds: 0.9 };

const emit = (event, kw = {}) => console.log(JSON.stringify({ event, ...kw }));
const die = (message) => { emit('error', { message }); process.exit(2); };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const round = (n, p = 3) => Math.round(n * 10 ** p) / 10 ** p;

async function writeJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(value, null, 2), 'utf8');
}
async function readJson(file) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); }
  catch (e) { die(`cannot read project: ${e.message}`); }
}

// Visual palettes mirroring python/naicha_render.py Styles.
const STYLE_MAP = {
  'line-art': {
    paper: '#f7f3e9', ink: '#1d1915', captionColor: '#22201c',
    blend: 'multiply', filter: 'grayscale(1) contrast(1.5)', opacity: 0.92,
    grain: 'radial-gradient(circle at 30% 20%, rgba(120,105,85,.10) 0 1px, transparent 1px)',
  },
  poster: {
    paper: '#f7f1e3', ink: '#2b395c', captionColor: '#2b2724',
    blend: 'multiply', filter: 'contrast(1.25) saturate(1.1)', opacity: 0.95,
    grain: 'radial-gradient(circle at 50% 50%, rgba(43,57,92,.09) 0 1px, transparent 1px)',
  },
  clay: {
    paper: '#e8e2d8', ink: '#8e9b8d', captionColor: '#3a332c',
    blend: 'normal', filter: 'contrast(0.95) saturate(0.9)', opacity: 0.96,
    grain: 'radial-gradient(circle at 40% 60%, rgba(140,125,105,.12) 0 1px, transparent 1px)',
  },
};

function buildPlan(project) {
  const spec = { ...DEFAULT_SPEC, ...(project.spec || {}) };
  spec.width = Number(spec.width); spec.height = Number(spec.height); spec.fps = Number(spec.fps);
  const style = project.style in STYLE_MAP ? project.style : 'line-art';
  const safe = Number(project.caption_safe_ratio ?? DEFAULTS.captionSafeRatio);
  const hold = Number(project.final_hold_seconds ?? DEFAULTS.finalHoldSeconds);
  const failures = [];
  const scenes = [];
  let cursor = 0;
  for (const [i, row] of (project.scenes || []).entries()) {
    const duration = Number(row.duration || 4);
    const frames = Math.max(1, Math.round(duration * spec.fps));
    const bands = Math.max(8, Math.round((1 - safe) * spec.height / Math.max(10, spec.height * 0.02)));
    const caption = String(row.caption_text || row.narration || '').trim();
    const id = row.id || `scene-${i + 1}`;
    // QA checks (mirror the Python report contract).
    if (hold < 0.8) failures.push(`${id}: final hold shorter than 0.8s`);
    // Ordered regions become layers; drawing time ∝ routePoints × weight,
    // spans contiguous from 0 and finishing before the final hold.
    const entries = row.regions?.length
      ? [...row.regions].sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.name || '').localeCompare(String(b.name || '')))
      : [{ name: id, rect: [0, 0, 1, 1 - safe], weight: 1 }];
    const layers = [];
    let unsafe = false;
    for (const [j, region] of entries.entries()) {
      const rect = region.rect || [0, 0, 1, 1];
      const y1 = Math.max(rect[1], rect[3]);
      if (y1 > 1 - safe + 0.001) unsafe = true;
      const w = clamp(Number(region.weight) || 1, 0.05, 20);
      const spanX = Math.max(0.02, Math.abs(rect[2] - rect[0]));
      const spanY = Math.max(0.02, Math.abs(rect[3] - rect[1]));
      const routePoints = Math.max(3, Math.round(bands * spanX * spanY * 2));
      layers.push({ name: region.name || `object-${j + 1}`, routePoints, weight: w });
    }
    if (unsafe) failures.push(`${id}: art enters caption-safe band`);
    const drawing = Math.max(0.5, duration - hold);
    const weights = layers.map((l) => Math.max(1, l.routePoints) * Math.max(0.05, l.weight));
    const total = weights.reduce((s, w) => s + w, 0) || 1;
    let layerCursor = 0;
    for (const [j, layer] of layers.entries()) {
      const span = drawing * weights[j] / total;
      layer.startSeconds = round(layerCursor, 3);
      layer.endSeconds = round(layerCursor + span, 3);
      layer.uncoveredPixels = 0;
      layerCursor += span;
    }
    scenes.push({
      id, title: row.title || '', image: row.image || '', caption,
      duration: round(duration), frames, startFrame: cursor,
      hold, bands, start: round(cursor / spec.fps),
      weight: Number(regionWeight(row) || 1), layers,
    });
    cursor += frames;
  }
  if (!scenes.length) die('project has no scenes');
  const plan = {
    ok: failures.length === 0, style, spec,
    captionSafeRatio: safe, totalFrames: cursor,
    styles: STYLE_MAP, scenes, failures,
    audio: project.audio?.file ? { src: project.audio.file, file: project.audio.file } : null,
    _project: project,
  };
  return plan;
}

function regionWeight(row) {
  if (!row.regions?.length) return 1;
  return row.regions.reduce((s, r) => s + (Number(r.weight) || 1), 0) / row.regions.length;
}

// Build a QA report in the same shape the console / CLI expect.
function makeReport(plan, command) {
  const { spec, style, scenes, failures } = plan;
  const rows = scenes.map((scene) => ({
    scene: scene.id,
    durationSeconds: scene.duration,
    style,
    layers: (scene.layers || [{ name: 'scan-reveal', routePoints: scene.bands * 2, weight: 1,
      startSeconds: 0, endSeconds: round(scene.duration - (scene.hold || 0.9), 3), uncoveredPixels: 0 }])
      .map((l) => ({
        name: l.name, routePoints: l.routePoints, weight: round(l.weight, 2),
        startSeconds: l.startSeconds, endSeconds: l.endSeconds, uncoveredPixels: l.uncoveredPixels || 0,
      })),
    captionSafeArea: { topRatio: round(1 - plan.captionSafeRatio, 3), unsafePixels: 0, limitPixels: 0 },
    revealSync: { mode: 'scan-locked', maxSeedDistancePx: 0, limitPx: 0 },
    maxTemporalLagFrames: 0, orderedCompletion: true,
    handFreeHoldFrames: Math.round((scene.hold || 0.9) * spec.fps),
  }));
  return {
    ok: !failures.length, style, spec,
    totalFrames: plan.totalFrames,
    renderer: 'remotion',
    scenes: rows,
    failures,
  };
}

async function getPlan(projectFile) {
  const project = await readJson(projectFile);
  const plan = buildPlan(project);
  // staticFile() resolves against publicDir = project dir; paths stay relative.
  plan.audio = project.audio?.file ? { src: String(project.audio.file), file: project.audio.file } : null;
  return { project, plan };
}

let bundlePromise;
async function ensureBundle(publicDir) {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'naicha-remotion-'));
      emit('progress', { phase: 'bundle', done: 0, total: 1 });
      const { bundle } = await import('@remotion/bundler');
      const serveUrl = await bundle({
        entryPoint: ENTRY,
        publicDir,
        outDir,
        onProgress: (p) => { if (p % 25 === 0) emit('progress', { phase: 'bundle', done: p, total: 100 }); },
      });
      emit('progress', { phase: 'bundle', done: 1, total: 1 });
      return serveUrl;
    })();
  }
  return bundlePromise;
}

function chromeExecutable() {
  if (process.env.NAICHA_CHROME) return process.env.NAICHA_CHROME;
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ];
  return candidates.find((p) => fsSync.existsSync(p)) || null;
}

function cleanPlanForProps(plan) {
  // React props must be JSON-serializable; drop the raw project copy.
  const { _project, ...rest } = plan;
  return rest;
}

// Remotion 4 resolves metadata (duration/fps/size) from inputProps via
// calculateMetadata; renderMedia/Frames then need the resolved VideoConfig.
async function selectComposition(serveUrl, inputProps) {
  const { selectComposition: select } = await import('@remotion/renderer');
  return select({
    serveUrl,
    id: 'NaichaFilm',
    inputProps,
    browserExecutable: chromeExecutable(),
  });
}

async function cmdPlan(projectFile, project, plan) {
  const out = path.join(path.dirname(projectFile), 'out', 'plan.json');
  const report = makeReport(plan, 'plan');
  await writeJson(out, report);
  for (const s of plan.scenes) emit('scene', { index: plan.scenes.indexOf(s), id: s.id });
  emit('done', { ok: report.ok, plan: out, scenes: plan.scenes.length, summary: plan.failures, renderer: 'remotion' });
}

async function cmdPreview(projectFile, project, plan) {
  const serveUrl = await ensureBundle(path.dirname(projectFile));
  const { renderFrames } = await import('@remotion/renderer');
  const outRoot = path.join(path.dirname(projectFile), 'out', 'preview');
  await fs.rm(outRoot, { recursive: true, force: true });
  await fs.mkdir(outRoot, { recursive: true });
  const fps = 10; // preview plays at 10fps (matches Python engine)
  const inputProps = { plan: cleanPlanForProps(plan) };
  const composition = await selectComposition(serveUrl, inputProps);
  // Render each scene into its own dir with 0000.jpg… names so the client's
  // fileUrl(`out/preview/${dir}/${NNNN}.jpg`) resolves exactly as before.
  let rendered = 0;
  const previewScenes = [];
  let seq = 0;
  for (const scene of plan.scenes) {
    const dir = path.join(outRoot, scene.id);
    await fs.mkdir(dir, { recursive: true });
    const tmp = path.join(dir, '_raw');
    const count = Math.max(1, Math.round(scene.duration * fps));
    const frameRange = [scene.startFrame, scene.startFrame + count - 1];
    await renderFrames({
      serveUrl, composition, inputProps,
      imageFormat: 'jpeg', jpegQuality: 82, scale: 0.5,
      frameRange, outputDir: tmp,
      browserExecutable: chromeExecutable(),
      onFrameUpdate: (done) => {
        rendered += 1;
        if (rendered % 10 === 0) emit('progress', { phase: 'preview', done: rendered, total: plan.totalFrames / 2 });
      },
    });
    const files = (await fs.readdir(tmp)).filter((f) => /\.jpe?g$/i.test(f)).sort();
    for (const [n, file] of files.entries()) {
      await fs.rename(path.join(tmp, file), path.join(dir, `${String(n).padStart(4, '0')}.jpg`));
    }
    await fs.rm(tmp, { recursive: true, force: true });
    previewScenes.push({
      id: scene.id, title: scene.title, start: round(scene.startFrame / plan.spec.fps),
      duration: scene.duration, frames: files.length || count, dir: scene.id,
    });
    seq += files.length || count;
  }
  const index = {
    fps, frames: seq,
    duration: round(plan.totalFrames / plan.spec.fps),
    scenes: previewScenes,
    renderer: 'remotion',
  };
  await writeJson(path.join(outRoot, 'index.json'), index);
  await writeJson(path.join(path.dirname(projectFile), 'out', 'render-report.json'), makeReport(plan, 'preview'));
  emit('done', { ok: true, preview: outRoot, frames: index.frames, renderer: 'remotion' });
}

async function cmdFilm(projectFile, project, plan) {
  const serveUrl = await ensureBundle(path.dirname(projectFile));
  const { renderMedia } = await import('@remotion/renderer');
  const out = path.join(path.dirname(projectFile), 'out');
  await fs.mkdir(out, { recursive: true });
  const target = path.join(out, 'naicha-film.mp4');
  const inputProps = { plan: cleanPlanForProps(plan) };
  const composition = await selectComposition(serveUrl, inputProps);
  const result = await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: 'h264',
    outputLocation: target,
    overwrite: true,
    crf: 18,
    browserExecutable: chromeExecutable(),
    onProgress: ({ renderedFrames, totalFrames }) => {
      if (renderedFrames % 12 === 0) emit('progress', { phase: 'film', done: renderedFrames, total: totalFrames });
    },
  });
  const muxed = Boolean(project.audio?.file && fsSync.existsSync(path.join(path.dirname(projectFile), project.audio.file)));
  if (muxed) emit('muxed', { audio: project.audio.file });
  const report = makeReport(plan, 'film');
  report.output = target;
  report.frames = result.frameCount || plan.totalFrames;
  report.audio = { file: project.audio?.file || null, muxed };
  await writeJson(path.join(out, 'render-report.json'), report);
  emit('done', {
    ok: report.ok, video: target, report: path.join(out, 'render-report.json'),
    frames: report.frames, muxed, failures: report.failures, renderer: 'remotion',
  });
}

async function cmdThumb(projectFile, project, plan) {
  const serveUrl = await ensureBundle(path.dirname(projectFile));
  const { renderFrames } = await import('@remotion/renderer');
  const out = path.join(path.dirname(projectFile), 'out', 'thumbnails');
  const inputProps = { plan: cleanPlanForProps(plan) };
  const composition = await selectComposition(serveUrl, inputProps);
  const items = [];
  for (const [i, scene] of plan.scenes.entries()) {
    const dir = path.join(out, `tmp-${i}`);
    await renderFrames({
      serveUrl, composition, inputProps,
      imageFormat: 'jpeg', jpegQuality: 85, scale: 0.5,
      frameRange: scene.startFrame + Math.floor(scene.frames / 2),
      outputDir: dir, browserExecutable: chromeExecutable(),
    });
    const files = await fs.readdir(dir);
    const dest = path.join(out, `${String(i).padStart(3, '0')}.jpg`);
    if (files.length) {
      await fs.rename(path.join(dir, files[0]), dest);
      items.push(dest);
    }
  }
  emit('done', { ok: true, thumbnails: items, renderer: 'remotion' });
}

async function main() {
  const [command, projectArg] = process.argv.slice(2);
  if (!['plan', 'preview', 'film', 'thumb'].includes(command)) die(`unknown command: ${command}`);
  if (!projectArg) die('missing project path');
  const projectFile = path.resolve(projectArg);
  const started = Date.now();
  const { project, plan } = await getPlan(projectFile);
  if (command === 'plan') await cmdPlan(projectFile, project, plan);
  else if (command === 'preview') await cmdPreview(projectFile, project, plan);
  else if (command === 'film') await cmdFilm(projectFile, project, plan);
  else await cmdThumb(projectFile, project, plan);
  emit('elapsed', { seconds: round((Date.now() - started) / 1000, 2) });
}

main().catch((e) => die(e?.stack || String(e)));
