#!/usr/bin/env node
/**
 * naicha-cli — chat-driven entry point for the hand-drawn animation engine.
 *
 * Every command prints one JSON object to stdout so an Agent can parse it and
 * continue step by step. Each reply carries `next` (what to say / what to run)
 * so the whole workflow is discoverable from the chat box alone.
 *
 *   node scripts/naicha-cli.mjs <command> [--key value | --key=value] ...
 *
 * No external dependencies. Uses the exact same createStore as the DSH plugin
 * (same projects/ dir, same audio realign, same renderer + QA).
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../index.js';
import { STYLES, STYLE_IDS } from '../styles.js';
import { buildPromptBundle } from '../prompt.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const WORKSPACE = path.resolve(process.env.NAICHA_ROOT || path.join(ROOT, 'projects'));
const store = createStore(WORKSPACE);

function out(value) { process.stdout.write(`${JSON.stringify(value, null, 2)}\n`); }
function fail(message, hint = '') { out({ ok: false, error: message, hint }); process.exitCode = 1; }

/** Parse --key value / --key=value / --flag into a flat object. */
function args(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const eq = token.indexOf('=');
    if (eq > 0) { result[token.slice(2, eq)] = token.slice(eq + 1); continue; }
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) { result[key] = true; continue; }
    result[key] = next; i += 1;
  }
  return result;
}
function need(a, key, sample) {
  if (a[key] === undefined || a[key] === true || a[key] === '') throw new Error(`missing --${key}${sample ? ` (e.g. --${key} ${sample})` : ''}`);
  return a[key];
}
function num(value, fallback = 0) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
function brief(project) {
  return {
    title: project.title, style: project.style,
    scenes: (project.scenes || []).length,
    withImage: (project.scenes || []).filter((s) => s.image).length,
    audio: project.audio?.file || null, audioDuration: project.audio?.duration ?? null,
    cues: project.subtitles?.cues?.length || 0, subtitleDuration: project.subtitles?.duration ?? null,
  };
}

const STEP_NEXT = {
  style: { say: '选一个风格：line-art 编辑式线稿 / poster 复古海报 / clay 3D 黏土', run: 'set-style' },
  subtitles: { say: '给我一句口播文案（或贴一段 SRT），我来生成字幕时间轴', run: 'subtitles' },
  scenes: { say: '把字幕切成镜头，默认每镜不超过 6 秒', run: 'scenes' },
  prompt: { say: '生成每镜静帧提示词，准备逐一出图', run: 'prompt' },
  stills: { say: '按提示词为每镜生成一张静帧并导入', run: 'image' },
  plan: { say: '静帧齐了，跑一次预检（QA）', run: 'plan' },
  film: { say: '预检通过，导出成片', run: 'film' },
};

function nextFor(stage, id) {
  const chain = ['style', 'subtitles', 'scenes', 'prompt', 'stills', 'plan', 'film'];
  const index = chain.indexOf(stage);
  const steps = index < 0 ? chain : chain.slice(index);
  return steps.map((s) => ({ ...STEP_NEXT[s], command: `node scripts/naicha-cli.mjs ${STEP_NEXT[s].run} --id ${id}` }));
}

/** Decide where the project is in the workflow and what is missing. */
function stageOf(project) {
  const scenes = project.scenes || [];
  if (!project.subtitles?.cues?.length) return { stage: 'subtitles', missing: 'subtitles' };
  if (!scenes.length) return { stage: 'scenes', missing: 'scenes' };
  if (scenes.some((s) => !s.image)) return { stage: 'stills', missing: `image for scene ${scenes.findIndex((s) => !s.image) + 1}` };
  return { stage: 'plan', missing: null };
}

const COMMANDS = {
  help() {
    out({
      ok: true, command: 'help', workspace: WORKSPACE,
      usage: 'node scripts/naicha-cli.mjs <command> [--key value | --key=value]',
      commands: [
        { name: 'list', desc: '列出所有工程' },
        { name: 'styles', desc: '列出可选风格' },
        { name: 'init', args: '--title "标题" [--style line-art|poster|clay] [--aspect 16:9|9:16]', desc: '创建工程' },
        { name: 'get', args: '--id <id>', desc: '读取工程全文' },
        { name: 'set-style', args: '--id <id> --style <id>', desc: '设置风格' },
        { name: 'subtitles', args: '--id <id> (--text "文案" | --srt-file <path> | --srt "文本") [--duration 秒]', desc: '生成/导入字幕时间轴' },
        { name: 'scenes', args: '--id <id> [--mode auto|each] [--max-seconds 6] [--max-chars 42]', desc: '字幕切分镜' },
        { name: 'prompt', args: '--id <id> [--write]', desc: '生成每镜静帧提示词与 Agent 任务；--write 落盘 prompts.json / agent-task.md' },
        { name: 'image', args: '--id <id> --scene <1-based 序号> --file <本地图片路径>', desc: '把生成的静帧导入到某镜' },
        { name: 'set-scene', args: '--id <id> --scene <序号> [--title] [--visual] [--duration] [--regions \'[...]\']', desc: '改镜头标题/画面描述/时长/区域' },
        { name: 'plan', args: '--id <id>', desc: 'QA 预检' },
        { name: 'preview', args: '--id <id>', desc: '渲染预览帧' },
        { name: 'film', args: '--id <id>', desc: '导出 H.264 成片（含音轨）' },
        { name: 'status', args: '--id <id>', desc: '当前阶段、缺口与下一步' },
        { name: 'path', args: '--id <id>', desc: '打印工程绝对路径（供出图目录用）' },
      ],
      next: [{ say: '告诉我动画标题，或直接给我一句口播文案', command: 'node scripts/naicha-cli.mjs init --title "我的动画"' }],
    });
  },

  async list() {
    const projects = await store.list();
    out({
      ok: true, command: 'list', count: projects.length, projects,
      next: projects.length
        ? [{ say: '选一个工程继续，或新建一个', command: 'node scripts/naicha-cli.mjs status --id <id>' }]
        : [{ say: '还没有工程，给我一个标题开始', command: 'node scripts/naicha-cli.mjs init --title "我的动画"' }],
    });
  },

  styles() {
    out({
      ok: true, command: 'styles',
      styles: STYLES.map(({ id, label, tagline, swatches }) => ({ id, label: label.zh, tagline: tagline.zh, swatches })),
      next: STEP_NEXT.style,
    });
  },

  async init(a) {
    const title = need(a, 'title', '我的动画');
    let style = a.style && a.style !== true ? String(a.style) : 'line-art';
    if (!STYLE_IDS.includes(style)) throw new Error(`unknown style ${style}; choose from ${STYLE_IDS.join(', ')}`);
    const created = await store.create(title);
    let project = created.project;
    project.style = style;
    if (a.aspect === '9:16') { project.spec.width = 1080; project.spec.height = 1920; }
    else if (a.aspect && a.aspect !== '16:9') throw new Error('aspect must be 16:9 or 9:16');
    if (a.width) project.spec.width = num(a.width, 1920);
    if (a.height) project.spec.height = num(a.height, 1080);
    if (a.fps) project.spec.fps = num(a.fps, 24);
    project = (await store.update(created.id, project)).project;
    out({
      ok: true, command: 'init', id: created.id, dir: created.dir, project: brief(project),
      next: nextFor('style', created.id),
    });
  },

  async get(a) {
    const id = need(a, 'id');
    const { dir, project } = await store.get(id);
    out({ ok: true, command: 'get', id, dir, project, stage: stageOf(project), next: nextFor(stageOf(project).stage, id) });
  },

  async 'set-style'(a) {
    const id = need(a, 'id'); const style = need(a, 'style');
    if (!STYLE_IDS.includes(style)) throw new Error(`unknown style ${style}; choose from ${STYLE_IDS.join(', ')}`);
    const result = await store.patch(id, (project) => { project.style = style; return project; });
    out({ ok: true, command: 'set-style', id, style: result.project.style, next: nextFor('subtitles', id) });
  },

  async subtitles(a) {
    const id = need(a, 'id');
    const duration = num(a.duration, 0);
    let srt = '';
    if (a['srt-file'] && a['srt-file'] !== true) srt = await readFile(String(a['srt-file']), 'utf8');
    else if (a.srt && a.srt !== true) srt = String(a.srt);
    const text = a.text && a.text !== true ? String(a.text) : '';
    if (!srt && !text) throw new Error('provide --text, --srt, or --srt-file');
    const result = srt
      ? await store.setSubtitles(id, { cues: (await import('../subtitles.js')).parseSrt(srt), source: 'upload', duration })
      : await store.setSubtitles(id, { cues: (await import('../subtitles.js')).cuesFromText(text, { duration }), source: 'generated', duration });
    out({
      ok: true, command: 'subtitles', id, source: result.project.subtitles.source,
      cues: result.project.subtitles.cues, srt: result.srt, project: brief(result.project),
      hint: duration ? '字幕已按音轨时长对齐' : '当前为估时；若之后上传音轨会自动重排',
      next: nextFor('scenes', id),
    });
  },

  async scenes(a) {
    const id = need(a, 'id');
    const mode = a.mode === 'each' ? 'each' : 'auto';
    const result = await store.applySubtitles(id, { mode, maxSeconds: num(a['max-seconds'], 6) || 6, maxChars: num(a['max-chars'], 42) || 42 });
    out({
      ok: true, command: 'scenes', id, mode,
      scenes: result.project.scenes.map((s, i) => ({ index: i + 1, id: s.id, duration: s.duration, narration: s.narration, image: s.image })),
      next: nextFor('prompt', id),
    });
  },

  async prompt(a) {
    const id = need(a, 'id');
    const { bundle, dir } = await store.prompt(id);
    if (a.write) {
      await mkdir(path.join(dir, 'out'), { recursive: true });
      await writeFile(path.join(dir, 'out', 'prompts.json'), JSON.stringify(bundle, null, 2), 'utf8');
      await writeFile(path.join(dir, 'out', 'agent-task.md'), bundle.agentTask || '', 'utf8');
    }
    out({
      ok: true, command: 'prompt', id, dir, wrote: Boolean(a.write),
      config: bundle.config, srt: bundle.srt, styleAnchor: bundle.style.anchor,
      scenes: bundle.scenes.map((row) => ({ index: row.index + 1, title: row.title, duration: row.duration, imagePrompt: row.imagePrompt, routeNotes: row.routeNotes })),
      agentTask: bundle.agentTask,
      hint: '逐镜生图时用 imagePrompt 原文，不要删约束；生成后用 image 命令导入。',
      next: nextFor('stills', id),
    });
  },

  async image(a) {
    const id = need(a, 'id');
    const sceneNo = num(need(a, 'scene', '1'), 0) - 1;
    const file = need(a, 'file', 'D:/path/to/still.png');
    if (sceneNo < 0) throw new Error('--scene must be >= 1');
    const imported = await store.importStill(id, sceneNo, file);
    const { project } = await store.get(id);
    out({
      ok: true, command: 'image', id, scene: sceneNo + 1, image: imported.image,
      project: brief(project),
      next: (project.scenes || []).some((s) => !s.image)
        ? [{ say: '还有镜头没静帧，继续导入', command: `node scripts/naicha-cli.mjs image --id ${id} --scene ${project.scenes.findIndex((s) => !s.image) + 1} --file <本地图片路径>` }]
        : nextFor('plan', id),
    });
  },

  async 'set-scene'(a) {
    const id = need(a, 'id');
    const sceneNo = num(need(a, 'scene', '1'), 0) - 1;
    if (sceneNo < 0) throw new Error('--scene must be >= 1');
    let regions;
    if (a.regions && a.regions !== true) {
      regions = JSON.parse(String(a.regions));
      if (!Array.isArray(regions)) throw new Error('--regions must be a JSON array');
    }
    const result = await store.patch(id, (project) => {
      const scene = project.scenes[sceneNo];
      if (!scene) throw new Error(`scene ${sceneNo + 1} does not exist`);
      if (a.title) scene.title = String(a.title);
      if (a.visual) scene.visual = String(a.visual);
      if (a.duration) scene.duration = num(a.duration, scene.duration);
      if (regions) scene.regions = regions;
      return project;
    });
    out({
      ok: true, command: 'set-scene', id, scene: sceneNo + 1,
      sceneData: result.project.scenes[sceneNo], next: nextFor('plan', id),
    });
  },

  async plan(a) {
    const id = need(a, 'id');
    const result = await store.render(id, 'plan');
    const report = result.report || {};
    out({
      ok: Boolean(report.ok), command: 'plan', id,
      report, failures: report.failures || [],
      hint: report.ok ? 'QA 通过，可以出片' : 'QA 未通过：按 failures 修静帧或 regions，不要放宽阈值',
      next: report.ok ? nextFor('film', id) : [{ say: '按失败项修正后重跑预检', command: `node scripts/naicha-cli.mjs plan --id ${id}` }],
    });
  },

  async preview(a) {
    const id = need(a, 'id');
    const result = await store.render(id, 'preview');
    out({ ok: true, command: 'preview', id, preview: result.preview, report: result.report, next: nextFor('plan', id) });
  },

  async film(a) {
    const id = need(a, 'id');
    const { dir } = await store.get(id);
    const result = await store.render(id, 'film');
    const report = result.report || {};
    out({
      ok: Boolean(report.ok), command: 'film', id,
      video: report.output || path.join(dir, 'out', 'naicha-film.mp4'),
      report, hint: '成片已合入上传音轨（如有）；用 status 复查',
      next: [{ say: '看看成片，需要改就回到对应镜头；完成即结束', command: `node scripts/naicha-cli.mjs status --id ${id}` }],
    });
  },

  async status(a) {
    const id = need(a, 'id');
    const { dir, project } = await store.get(id);
    const { stage, missing } = stageOf(project);
    const filmFile = path.join(dir, 'out', 'naicha-film.mp4');
    let hasFilm = false;
    try { await readFile(filmFile); hasFilm = true; } catch { /* absent */ }
    out({
      ok: true, command: 'status', id, dir, project: brief(project),
      stage: hasFilm ? 'done' : stage, missing: hasFilm ? null : missing,
      hasFilm, film: hasFilm ? filmFile : null,
      next: hasFilm ? [{ say: '成片已生成，可以交付或继续调整', command: `node scripts/naicha-cli.mjs get --id ${id}` }] : nextFor(stage, id),
    });
  },

  async path(a) {
    const id = need(a, 'id');
    const { dir } = await store.get(id);
    out({ ok: true, command: 'path', id, dir, assetsDir: path.join(dir, 'assets'), hint: '生图时把 output_dir 设为 assetsDir，再用 image 命令导入。' });
  },
};

const [command, ...rest] = process.argv.slice(2);
if (!command || !COMMANDS[command]) {
  fail(`unknown or missing command: ${command || '(none)'}`, "run 'node scripts/naicha-cli.mjs help' to list commands");
} else {
  try { await COMMANDS[command](args(rest)); }
  catch (error) { fail(error?.message || String(error)); }
}
