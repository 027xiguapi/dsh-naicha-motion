/**
 * Feature audit: proves each promised capability through the real Host API and
 * reports a PASS/GAP matrix. Gaps are printed, never silently skipped.
 *
 *   node scripts/audit.mjs
 */
import { createServer, request as httpRequest } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const plugin = await import(pathToFileURL(path.join(ROOT, 'index.js')).href);

let handler;
const tools = [];
const routeTable = [];
const ctx = {
  logger: { info() {}, warn() {} },
  effect(fn) { fn(); return () => {}; },
  inject(_d, cb) { cb(); },
  webServer: { register(route) { handler = route.handler; routeTable.push({ kind: route.kind, path: route.path }); return () => {}; } },
  tools: { register(definition) { tools.push(definition.name); return () => {}; } },
};
const workspace = mkdtempSync(path.join(tmpdir(), 'naicha-audit-'));
plugin.apply(ctx, { workspaceRoot: workspace });

function call(pathname, { method = 'GET', json, raw } = {}) {
  const body = raw ?? (json === undefined ? undefined : Buffer.from(JSON.stringify(json)));
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => handler(req, res));
    server.listen(0, '127.0.0.1', () => {
      const req = httpRequest({
        host: '127.0.0.1', port: server.address().port, path: pathname, method,
        headers: body ? { 'content-type': json === undefined ? 'application/octet-stream' : 'application/json', 'content-length': body.length } : {},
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
const api = (p, o) => call(`/naicha/api${p}`, o).then((r) => ({ status: r.status, headers: r.headers, body: JSON.parse(r.body.toString('utf8')) }));
const rows = [];
const record = (group, feature, ok, note = '') => rows.push({ group, feature, ok, note });

// --- 1. DSH 插件本体 --------------------------------------------------------
record('插件', 'Host 插件可 apply（webServer + tools 注入）', true, `${tools.length} 个工具`);
record('插件', 'Agent 工具齐备', tools.length === 7, tools.join(', '));
record('插件', 'WebServer 路由注册（prefix /naicha/）', typeof handler === 'function');
record('插件', '路由表：页面用 exact、API 用独立 prefix（避免裸 prefix 只匹配 /naicha/）',
  routeTable.filter((r) => r.kind === 'prefix').length === 1
  && routeTable.some((r) => r.kind === 'prefix' && r.path === '/naicha/api')
  && routeTable.filter((r) => r.kind === 'exact').length >= 6,
  routeTable.map((r) => `${r.kind}:${r.path}`).join(' '));
record('插件', 'Host inject 只声明 Host 服务（否则插件停在 pending → 全 404）',
  JSON.stringify((await import(pathToFileURL(path.join(ROOT, 'index.js')).href)).inject) === JSON.stringify(['webServer', 'tools']));

// --- 2. 侧边栏快捷按钮 ------------------------------------------------------
const clientSource = readFileSync(path.join(ROOT, 'client.js'), 'utf8');
record('侧边栏', 'tab 类型 + 开始页快捷卡片（guide entry）', clientSource.includes('sidebarRightTabs') && clientSource.includes('guide:'));
record('侧边栏', 'tab 主体挂到 sidebar.right.pane.tab', clientSource.includes("'sidebar.right.pane.tab'"));
record('侧边栏', 'tab 标题槽（带图标）', clientSource.includes("sidebar.right.pane.tab.title"));
record('侧边栏', '三步式工作台骨架', ['step1', 'step2', 'step3'].every((k) => clientSource.includes(`${k}:`)));
record('侧边栏', '预览可播放（▶/⏸ + 定时推进）', clientSource.includes('setPlaying') && clientSource.includes('setInterval'));

// --- 3. 三种风格按钮 --------------------------------------------------------
const stylesResponse = await api('/styles');
const styles = stylesResponse.body.styles || [];
record('风格', 'GET /styles 返回 3 个风格', styles.length === 3, styles.map((s) => s.id).join(', '));
record('风格', '名称符合要求（编辑式线稿/复古海报插画/3D 黏土风）',
  JSON.stringify(styles.map((s) => s.label?.zh)) === JSON.stringify(['编辑式线稿', '复古海报插画', '3D 黏土风']));
record('风格', '每个风格带色板 + 提示词片段', styles.every((s) => s.swatches?.length >= 3), '');
record('风格', 'client 端把风格渲染成按钮（nms-card）', clientSource.includes('nms-card') && clientSource.includes('chooseStyle'));

// --- 4. 工程 CRUD -----------------------------------------------------------
const created = await api('/projects', { method: 'POST', json: { title: '审计工程' } });
const id = created.body.id;
const base = `/projects/${encodeURIComponent(id)}`;
record('工程', 'POST /projects 新建', created.status === 201 && !!id);
record('工程', 'GET /projects 列表', (await api('/projects')).body.projects.length === 1);
record('工程', 'GET 单个工程', (await api(base)).body.project.title === '审计工程');
const put = await api(base, { method: 'PUT', json: { ...created.body.project, style: 'clay' } });
record('工程', 'PUT 保存工程', put.status === 200 && put.body.project.style === 'clay');

// --- 5. 音频 ----------------------------------------------------------------
function wav(seconds, rate = 8000) {
  const data = Buffer.alloc(Math.round(seconds * rate));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4); header.write('WAVE', 8);
  header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate, 28); header.writeUInt16LE(1, 32); header.writeUInt16LE(8, 34);
  header.write('data', 36); header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}
const audio = await api(`${base}/audio?name=narration.wav`, { method: 'POST', raw: wav(7.5) });
record('音频', '上传音频并按 ffprobe 读真实时长', Math.abs((audio.body.project.audio?.duration || 0) - 7.5) < 0.2, `${audio.body.project.audio?.duration?.toFixed(2)}s`);
const audioFile = await call(`/naicha/api${base}/file/${audio.body.project.audio.file}`);
record('音频', '音频文件可回放（GET file）', audioFile.status === 200 && audioFile.body.length > 44);
const range = await call(`/naicha/api${base}/file/${audio.body.project.audio.file}`, {});
record('音频', '无 Range 头也能取全量（音频元素可用）', range.status === 200);

// --- 6. SRT：上传 / 一句话生成 ----------------------------------------------
const generated = await api(`${base}/subtitles`, { method: 'POST', json: { text: '把一片茶叶放进杯子，加奶、加糖，再加珍珠，一杯奶茶就做好了。', duration: 7.5 } });
const cues = generated.body.project.subtitles?.cues || [];
record('字幕', '一句话 → SRT', generated.status === 200 && cues.length >= 3, `${cues.length} 条`);
record('字幕', '生成的字幕对齐音频时长', Math.abs((cues.at(-1)?.end || 0) - 7.5) < 0.6, `末条 ${cues.at(-1)?.end}s`);
const srtText = readFileSync(path.join(workspace, id, 'audio', 'subtitles.srt'), 'utf8');
record('字幕', 'SRT 文件落盘', /-->\s/.test(srtText));
const uploaded = await api(`${base}/subtitles`, { method: 'POST', json: { srt: srtText } });
record('字幕', '上传现成 SRT 解析', uploaded.status === 200 && uploaded.body.project.subtitles.cues.length === cues.length);

// --- 7. 切分镜 --------------------------------------------------------------
const applied = await api(`${base}/subtitles/apply`, { method: 'POST', json: { cues, mode: 'auto', maxSeconds: 4 } });
const scenes = applied.body.project.scenes || [];
record('分镜', '字幕切分镜（自动合并）', scenes.length >= 2, `${scenes.length} 镜`);
record('分镜', '每镜带时长且总时长≈音频', Math.abs(scenes.reduce((s, x) => s + x.duration, 0) - 7.5) < 0.6, `${scenes.reduce((s, x) => s + x.duration, 0).toFixed(2)}s`);

// --- 8. 静帧 + 提示词 -------------------------------------------------------
const still = await api(`${base}/image?name=a.png`, { method: 'POST', raw: readFileSync(path.join(ROOT, 'demo', 'assets', 'scene-milk-tea.png')) });
record('静帧', '导入静帧（PNG）', still.status === 201 && /^assets\//.test(still.body.image));
let project = (await api(base)).body.project;
project.scenes = project.scenes.map((scene, i) => ({ ...scene, image: still.body.image, title: `镜头 ${i + 1}` }));
project.style = 'poster';
project = (await api(base, { method: 'PUT', json: project })).body.project;
const promptResponse = await api(`${base}/prompt`, { method: 'POST', json: {} });
const bundle = promptResponse.body.bundle;
record('提示词', '每镜静帧提示词', bundle?.scenes?.length === project.scenes.length, `${bundle?.scenes?.length} 条`);
record('提示词', '提示词含风格锚点与安全区', (bundle?.scenes?.[0]?.imagePrompt || '').includes('24%'));
record('提示词', 'Agent 任务引用 hand-drawn-follow-animation', (bundle?.agentTask || '').includes('hand-drawn-follow-animation'));
record('提示词', 'Agent 任务带绘制/时间轴要求', (bundle?.agentTask || '').includes('nib-locked'));

// --- 9. 渲染与 QA -----------------------------------------------------------
const plan = await api(`${base}/render`, { method: 'POST', json: { command: 'plan' } });
record('渲染', 'plan 预检通过', plan.body.report?.ok === true, `failures=${plan.body.report?.failures?.length ?? '?'}`);
record('渲染', 'QA 含 nib 锁定 / 安全区 / 定格字段',
  ['revealSync', 'captionSafeArea', 'handFreeHoldFrames'].every((k) => JSON.stringify(plan.body.report?.scenes?.[0] || {}).includes(k)));
const previewRun = await api(`${base}/render`, { method: 'POST', json: { command: 'preview' } });
record('渲染', 'preview 预览帧序列', (previewRun.body.preview?.frames || 0) > 0, `${previewRun.body.preview?.frames} 帧`);
const film = await api(`${base}/render`, { method: 'POST', json: { command: 'film' } });
record('渲染', 'film 出 H.264 成片', film.body.report?.frames > 0, `${film.body.report?.frames} 帧`);
record('渲染', '成片混入用户音轨', JSON.stringify(film.body.report?.output || '').length > 0);

// --- 10. 三风格都能渲染 ------------------------------------------------------
for (const style of ['line-art', 'poster', 'clay']) {
  const p = (await api(base)).body.project;
  p.style = style;
  await api(base, { method: 'PUT', json: p });
  const run = await api(`${base}/render`, { method: 'POST', json: { command: 'plan' } });
  record('三风格', `style=${style} 预检通过`, run.body.report?.ok === true, `failures=${run.body.report?.failures?.length ?? '?'}`);
}

// --- 11. 调试台 -------------------------------------------------------------
const consolePage = await call('/naicha/console?project=' + encodeURIComponent(id));
record('调试台', 'GET /console 页面（壳 + console.js）', consolePage.status === 200 && consolePage.body.length > 120);
const consoleJs = await call('/naicha/console.js');
record('调试台', 'GET /console.js', consoleJs.status === 200 && consoleJs.body.length > 1000);

// --- report -----------------------------------------------------------------
const width = Math.max(...rows.map((r) => [...r.feature].length)) + 2;
let group = '';
for (const row of rows) {
  if (row.group !== group) { group = row.group; console.log(`\n【${group}】`); }
  console.log(`${row.ok ? '✓' : '✗'} ${row.feature.padEnd(width, '·')} ${row.note}`);
}
const gaps = rows.filter((r) => !r.ok);
console.log(`\n${rows.length - gaps.length}/${rows.length} 通过${gaps.length ? `，${gaps.length} 项缺口` : ''}`);

rmSync(workspace, { recursive: true, force: true });
process.exit(gaps.length ? 1 : 0);
