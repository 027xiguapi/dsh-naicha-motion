// 手绘动画 · 调试台：实时渲染日志、区域/顺序/权重编辑、QA 诊断与时间轴。
// Served at /naicha/console?project=<id>. Plain DOM, no build step.
(() => {
  const root = document.getElementById('root');
  if (!root) return;
  const API = '/naicha/api';

  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === 'style' && value && typeof value === 'object') Object.assign(node.style, value);
      else if (key === 'class') node.className = value;
      else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
      else if (value !== undefined && value !== null && value !== false) node.setAttribute(key, String(value));
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
  };

  const CSS = `
  *{box-sizing:border-box}
  body{margin:0;font:13px/1.5 system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;color:#352b24;background:#f6f0e5;height:100vh;overflow:hidden}
  button,input,select{font:inherit;color:#352b24}
  button{border:1px solid #d9cab6;background:#fffaf0;border-radius:8px;padding:6px 11px;cursor:pointer;white-space:nowrap}
  button:hover{background:#fff5e4}button:disabled{opacity:.45;cursor:default}
  button.primary{background:#a55848;color:#fff;border-color:#a55848}button.primary:hover{background:#934b3d}
  button.danger{color:#a55848;border-color:#dcb8ad}
  button.sm{padding:4px 9px;font-size:12px}
  input,select{border:1px solid #d9cab6;background:#fffaf0;border-radius:8px;padding:5px 8px;min-width:0}
  input[type=number]{width:64px}
  .app{display:grid;grid-template-rows:auto minmax(0,1fr) 210px;height:100vh}
  .bar{display:flex;gap:8px;align-items:center;padding:10px 14px;background:#fffaf0;border-bottom:1px solid #e4d8c5;flex-wrap:wrap}
  .bar b{font-size:14px;letter-spacing:.01em}
  .bar .spacer{flex:1}
  .status{font-size:12px;opacity:.72;max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .grid{display:grid;grid-template-columns:212px minmax(0,1fr) 372px;min-height:0}
  .col{min-height:0;display:flex;flex-direction:column;border-right:1px solid #e4d8c5;overflow:hidden}
  .col:last-child{border-right:none}
  .col-head{display:flex;gap:6px;align-items:center;padding:8px 12px;border-bottom:1px solid #ece1cf;font-size:12px;font-weight:650;flex:0 0 auto}
  .col-body{flex:1;min-height:0;overflow:auto;padding:10px 12px}
  .scene-item{display:flex;gap:8px;align-items:center;width:100%;text-align:left;padding:6px 8px;border-radius:8px;border:1px solid transparent;background:transparent;margin-bottom:4px}
  .scene-item:hover{background:#fffaf0}
  .scene-item[aria-current=true]{background:#a5584814;border-color:#a55848}
  .scene-item i{flex:0 0 auto;width:20px;height:20px;border-radius:6px;background:#e6dbca;display:grid;place-items:center;font-style:normal;font-size:11px;opacity:.8}
  .scene-item .t{flex:1;min-width:0;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .scene-item .d{font-size:11px;opacity:.6;font-variant-numeric:tabular-nums}
  .dot{width:6px;height:6px;border-radius:50%;background:#cbbca4;flex:0 0 auto}
  .dot.on{background:#6f8a6a}
  .stage-head{display:flex;gap:8px;align-items:baseline;padding:8px 12px;border-bottom:1px solid #ece1cf;flex-wrap:wrap}
  .stage-head b{font-size:13px}
  .muted{font-size:11px;opacity:.66}
  .stage-wrap{position:relative;margin:12px;border:1px solid #e0d2bc;border-radius:10px;overflow:hidden;background:#f6f0e5}
  .stage-wrap img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}
  .overlay{position:absolute;inset:0;cursor:crosshair;touch-action:none}
  .region{position:absolute;border:2px solid #a55848cc;background:#a5584814;border-radius:4px;cursor:pointer}
  .region[data-sel=true]{border-color:#2b395c;background:#2b395c1f;box-shadow:0 0 0 2px #2b395c33}
  .region span{position:absolute;left:-2px;top:-20px;background:#a55848;color:#fff;font-size:10px;line-height:16px;padding:0 5px;border-radius:4px;white-space:nowrap;max-width:180px;overflow:hidden;text-overflow:ellipsis}
  .region[data-sel=true] span{background:#2b395c}
  .region.temp{border-style:dashed;background:#a5584810;pointer-events:none}
  .region.temp span{display:none}
  .hint{padding:10px 12px 0;font-size:11px;opacity:.66;line-height:1.5}
  .stage-foot{flex:0 0 auto;border-top:1px solid #ece1cf;background:#fffaf0;max-height:46%;overflow:auto;padding:8px 0 6px}
  .region-edit{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 12px 8px;padding:9px 10px;border:1px solid #e0d2bc;border-radius:10px;background:#fffaf0}
  .region-edit label{font-size:11px;opacity:.7}
  .region-edit input[type=text]{width:120px}
  .region-list{margin:0 12px;display:flex;flex-direction:column;gap:3px;max-height:78px;overflow:auto}
  .region-row{display:grid;grid-template-columns:26px 1fr 58px 54px;gap:6px;align-items:center;font-size:11px;padding:3px 6px;border-radius:6px;cursor:pointer}
  .region-row:hover{background:#fffaf0}
  .region-row[data-sel=true]{background:#a5584814}
  .region-row b{font-weight:650;opacity:.7}
  .region-row span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .empty{padding:24px 14px;font-size:12px;opacity:.6;line-height:1.6}
  .logs{font:11px/1.55 ui-monospace,"Cascadia Mono",Consolas,monospace}
  .log{display:grid;grid-template-columns:62px 58px minmax(0,1fr);gap:6px;padding:1px 0;border-bottom:1px dashed #ece1cf}
  .log time{opacity:.5}
  .log b{font-weight:600;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .log span{word-break:break-word;white-space:pre-wrap}
  .log.ok b,.log.ok span{color:#4d7a49}
  .log.err b,.log.err span{color:#b23a2c}
  .log.warn b,.log.warn span{color:#a8762a}
  .log.progress{opacity:.6}
  .prog{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #ece1cf;flex:0 0 auto}
  .prog-track{flex:1;height:6px;border-radius:3px;background:#e6dbca;overflow:hidden}
  .prog-fill{height:100%;width:0;background:#a55848;transition:width .15s linear}
  .bottom{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);border-top:1px solid #e4d8c5;min-height:0;background:#fffaf0}
  .bottom > section{min-height:0;display:flex;flex-direction:column;border-right:1px solid #e4d8c5}
  .bottom > section:last-child{border-right:none}
  table{width:100%;border-collapse:collapse;font-size:11px}
  th,td{text-align:left;padding:4px 8px;border-bottom:1px solid #efe5d4;white-space:nowrap}
  th{font-weight:600;opacity:.66;position:sticky;top:0;background:#fffaf0}
  td.num{font-variant-numeric:tabular-nums}
  tr[data-fail=true] td{color:#b23a2c}
  .tl{padding:8px 12px;display:flex;flex-direction:column;gap:5px;overflow:auto}
  .tl-row{display:grid;grid-template-columns:92px minmax(0,1fr) 74px;gap:8px;align-items:center;font-size:11px}
  .tl-bar{position:relative;height:14px;border-radius:4px;background:#efe5d4;overflow:hidden}
  .tl-fill{position:absolute;top:0;bottom:0;background:#a55848aa;border-radius:4px}
  .tl-fill.fail{background:#b23a2caa}
  .tl-tick{position:absolute;top:0;bottom:0;width:1px;background:#352b2422}
  .tl-seg{position:absolute;top:0;bottom:0;border-left:1px solid #fffdf8cc}
  .tl-seg.alt{background:#352b2412}
  .tl-seg.est{border-left-style:dashed;border-left-color:#fffdf899}
  .tl-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.8}
  .tl-time{font-variant-numeric:tabular-nums;opacity:.6;text-align:right}
  .pill{display:inline-block;font-size:10px;padding:1px 7px;border-radius:999px;background:#e6dbca;margin-left:6px}
  .pill.err{background:#f3d9d3;color:#b23a2c}
  .pill.ok{background:#dde8da;color:#4d7a49}
  `;

  const state = {
    projects: [], id: '', project: null, sceneIndex: 0, selected: -1,
    report: null, preview: null, logs: [], busy: false, abort: null, status: '就绪',
    follow: true, progress: null, dirty: false,
  };
  const refs = {};

  function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && typeof options.body === 'string') headers['content-type'] = 'application/json';
    return fetch(`${API}${path}`, { ...options, headers }).then(async (response) => {
      const type = response.headers.get('content-type') || '';
      const value = type.includes('application/json') ? await response.json() : await response.blob();
      if (!response.ok) throw new Error(value?.error || response.statusText);
      return value;
    });
  }
  const fmt = (value) => {
    const seconds = Number(value);
    if (!Number.isFinite(seconds) || seconds <= 0) return '—';
    const m = Math.floor(seconds / 60);
    const s = seconds - m * 60;
    return m ? `${m}:${String(Math.floor(s)).padStart(2, '0')}` : `${seconds.toFixed(1)}s`;
  };
  const clock = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  };
  const clamp01 = (value) => Math.max(0, Math.min(1, value));
  const scenes = () => state.project?.scenes || [];
  const currentScene = () => scenes()[state.sceneIndex] || null;
  const assetUrl = (path) => (path && state.id ? `${API}/projects/${encodeURIComponent(state.id)}/file/${path.split('/').map(encodeURIComponent).join('/')}` : '');

  async function boot() {
    const params = new URLSearchParams(location.search);
    const wanted = params.get('project') || '';
    try {
      state.projects = (await api('/projects')).projects || [];
      const id = wanted || state.projects[0]?.id || '';
      if (!id) { state.status = '还没有工程：先在工作台里建一个。'; render(); return; }
      await open(id);
    } catch (error) {
      state.status = `加载失败：${error.message}`;
      render();
    }
  }

  async function open(id) {
    const value = await api(`/projects/${encodeURIComponent(id)}`);
    state.id = id;
    state.project = value.project;
    state.sceneIndex = 0;
    state.selected = -1;
    state.report = null;
    state.preview = null;
    state.logs = [];
    state.progress = null;
    state.dirty = false;
    history.replaceState(null, '', `/naicha/console?project=${encodeURIComponent(id)}`);
    await loadReport();
    render();
  }

  async function loadReport() {
    if (!state.id) return;
    for (const name of ['out/render-report.json', 'out/plan.json']) {
      try {
        const response = await fetch(assetUrl(name), { cache: 'no-store' });
        if (!response.ok) continue;
        state.report = await response.json();
        return;
      } catch { /* report not generated yet */ }
    }
  }

  async function saveProject() {
    if (!state.id || !state.project) return;
    await api(`/projects/${encodeURIComponent(state.id)}`, { method: 'PUT', body: JSON.stringify(state.project) });
    state.dirty = false;
  }

  /* ---------------- logging ---------------- */

  function summarize(event) {
    switch (event.event) {
      case 'start': return `command=${event.command}`;
      case 'scene': return `#${event.index} ${event.id || ''}`;
      case 'progress': return `${event.phase} ${event.done}/${event.total}`;
      case 'done': return `ok=${event.ok}${event.failures?.length ? ` · ${event.failures.length} 个失败项` : ''}${event.video ? ` · ${event.video}` : ''}${event.plan ? ` · ${event.plan}` : ''}`;
      case 'error': return event.message || '';
      case 'elapsed': return `${event.seconds}s`;
      case 'muxed': return event.audio || '';
      case 'mux-failed': return `合轨失败，保留静音母版：${event.audio || ''}`;
      case 'end': return `exit=${event.code} · ${event.seconds}s${event.aborted ? ' · 已中止' : ''}`;
      default: return event.message || JSON.stringify(event);
    }
  }
  function levelOf(event) {
    if (event.event === 'error' || event.event === 'mux-failed') return 'err';
    if (event.event === 'done') return event.ok === false ? 'err' : 'ok';
    if (event.event === 'progress') return 'progress';
    return '';
  }

  function pushLog(event) {
    const entry = { event: event.event || 'log', text: summarize(event), level: levelOf(event), at: clock(), phase: event.phase };
    const last = state.logs[state.logs.length - 1];
    if (event.event === 'progress' && last?.event === 'progress' && last.phase === event.phase) {
      state.logs[state.logs.length - 1] = entry;
    } else {
      state.logs.push(entry);
      if (state.logs.length > 600) state.logs.splice(0, state.logs.length - 600);
    }
    if (event.event === 'progress' && event.total) state.progress = { phase: event.phase, done: event.done, total: event.total };
    if (event.event === 'end') {
      state.report = event.report || state.report;
      state.preview = event.preview || state.preview;
      state.progress = null;
    }
    paintLogs();
  }

  function paintLogs() {
    if (!refs.logList) return;
    refs.logList.replaceChildren(...(state.logs.length
      ? state.logs.map((entry) => el('div', { class: `log ${entry.level}` },
        el('time', {}, entry.at), el('b', {}, entry.event), el('span', {}, entry.text)))
      : [el('div', { class: 'empty' }, '点上方「预检」看渲染过程。改完区域先保存，再预检一次就能看到新的时间分配。')]));
    if (refs.progress) {
      const ratio = state.progress ? state.progress.done / Math.max(1, state.progress.total) : 0;
      refs.progress.fill.style.width = `${Math.round(ratio * 100)}%`;
      refs.progress.text.textContent = state.progress ? `${state.progress.phase} ${state.progress.done}/${state.progress.total}` : '';
    }
    if (refs.status) refs.status.textContent = state.status;
    if (state.follow && refs.logBody) refs.logBody.scrollTop = refs.logBody.scrollHeight;
  }

  /* ---------------- render job ---------------- */

  async function run(command) {
    if (state.busy || !state.id) return;
    try { await saveProject(); } catch (error) { state.status = `保存失败：${error.message}`; render(); return; }
    state.busy = true;
    state.logs = [];
    state.progress = null;
    state.status = `运行 ${command}…`;
    const controller = new AbortController();
    state.abort = controller;
    render();
    const started = performance.now();
    try {
      const response = await fetch(`${API}/projects/${encodeURIComponent(state.id)}/render/stream`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ command }), signal: controller.signal,
      });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let index;
        while ((index = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, index).trim();
          buffer = buffer.slice(index + 1);
          if (line) handleEvent(line);
        }
      }
      if (buffer.trim()) handleEvent(buffer.trim());
    } catch (error) {
      if (error.name === 'AbortError') state.status = '已中止';
      else state.status = `渲染失败：${error.message}`;
      pushLog({ event: 'error', message: state.status });
    } finally {
      state.busy = false;
      state.abort = null;
      const elapsed = ((performance.now() - started) / 1000).toFixed(1);
      if (state.status.startsWith('运行')) state.status = `完成 · ${elapsed}s`;
      render();
    }
  }

  function handleEvent(line) {
    let event;
    try { event = JSON.parse(line); } catch { event = { event: 'log', message: line }; }
    if (event.event === 'done') {
      state.status = event.ok === false ? 'QA 有问题，看诊断表' : 'QA 通过';
    }
    pushLog(event);
  }

  function abort() {
    state.abort?.abort();
    state.status = '正在中止…';
    paintLogs();
  }

  /* ---------------- stage (region editing) ---------------- */

  function regionBox(region, index) {
    const [x0, y0, x1, y1] = region.rect || [0, 0, 1, 1];
    return el('div', {
      class: 'region', 'data-sel': index === state.selected,
      style: { left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%` },
      title: region.name || '',
      onclick: (event) => { event.stopPropagation(); state.selected = index; render(); },
    }, el('span', {}, `${region.order ?? index} · ${region.name || '未命名'}`));
  }

  function buildStage() {
    const column = el('section', { class: 'col' });
    const scene = currentScene();
    if (!scene) {
      column.append(el('div', { class: 'col-head' }, '画面'), el('div', { class: 'empty' }, '这个工程还没有镜头。先在「音轨 & 字幕」里切分镜。'));
      return column;
    }
    const regions = Array.isArray(scene.regions) ? scene.regions : [];
    column.append(el('div', { class: 'stage-head' },
      el('b', {}, `${state.sceneIndex + 1}. ${scene.title || '未命名镜头'}`),
      el('span', { class: 'muted' }, `${fmt(scene.duration)} · ${regions.length ? `${regions.length} 个区域` : '整张一次画完'}`),
      el('span', { class: 'spacer', style: { flex: '1' } }),
      el('button', {
        class: 'sm primary', disabled: state.busy || !state.dirty,
        onclick: async () => {
          try { await saveProject(); state.status = '区域已保存'; } catch (error) { state.status = `保存失败：${error.message}`; }
          render();
        },
      }, state.dirty ? '保存区域' : '已保存'),
    ));

    const body = el('div', { class: 'col-body', style: { padding: 0 } });
    column.append(body);
    if (!scene.image) {
      body.append(el('div', { class: 'empty' }, '这个镜头还没有静帧。回到工作台导入一张，再回来框区域。'));
      return column;
    }

    const wrap = el('div', { class: 'stage-wrap' });
    const image = el('img', { src: assetUrl(scene.image), alt: '', draggable: 'false' });
    wrap.append(image);
    const overlay = el('div', { class: 'overlay' });
    wrap.append(overlay);
    regions.forEach((region, index) => overlay.append(regionBox(region, index)));
    const ghost = el('div', { class: 'region temp', style: { display: 'none' } });
    overlay.append(ghost);

    let drag = null;
    const bounds = () => overlay.getBoundingClientRect();
    const pointOf = (event) => {
      const box = bounds();
      return [clamp01((event.clientX - box.left) / Math.max(1, box.width)), clamp01((event.clientY - box.top) / Math.max(1, box.height))];
    };
    const rectOf = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    const place = (node, rect) => {
      node.style.left = `${rect[0] * 100}%`; node.style.top = `${rect[1] * 100}%`;
      node.style.width = `${(rect[2] - rect[0]) * 100}%`; node.style.height = `${(rect[3] - rect[1]) * 100}%`;
    };

    overlay.addEventListener('pointerdown', (event) => {
      if (event.target !== overlay) return;
      drag = pointOf(event);
      overlay.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    overlay.addEventListener('pointermove', (event) => {
      if (!drag) return;
      place(ghost, rectOf(drag, pointOf(event)));
      ghost.style.display = 'block';
    });
    const finish = (event) => {
      if (!drag) return;
      const rect = rectOf(drag, pointOf(event));
      drag = null;
      ghost.style.display = 'none';
      if (rect[2] - rect[0] < 0.03 || rect[3] - rect[1] < 0.03) return;
      scene.regions = [...(Array.isArray(scene.regions) ? scene.regions : []), {
        name: `区域 ${(scene.regions || []).length + 1}`, order: (scene.regions || []).length, weight: 1, rect,
      }];
      state.selected = scene.regions.length - 1;
      state.dirty = true;
      state.status = '新增区域，记得保存';
      render();
    };
    overlay.addEventListener('pointerup', finish);
    overlay.addEventListener('pointercancel', () => { drag = null; ghost.style.display = 'none'; });

    body.append(el('div', { class: 'hint' },
      '在画面上拖拽新建区域。渲染时按 order 从小到大逐块绘制，权重决定该块分到的绘制时间（1.0 = 按路径长度）。没有区域时整张一次画完。'));
    body.append(wrap);

    const foot = el('div', { class: 'stage-foot' });
    column.append(foot);

    const selected = regions[state.selected];
    if (selected) {
      foot.append(el('div', { class: 'region-edit' },
        el('label', {}, '名称'),
        el('input', {
          type: 'text', value: selected.name || '',
          onchange: (event) => { selected.name = event.target.value; state.dirty = true; render(); },
        }),
        el('label', {}, '顺序'),
        el('input', {
          type: 'number', step: 1, value: selected.order ?? state.selected,
          onchange: (event) => { selected.order = Number(event.target.value) || 0; state.dirty = true; render(); },
        }),
        el('label', {}, '权重'),
        el('input', {
          type: 'number', step: 0.1, min: 0.1, max: 10, value: selected.weight ?? 1,
          onchange: (event) => { selected.weight = Math.max(0.1, Number(event.target.value) || 1); state.dirty = true; render(); },
        }),
        el('button', {
          class: 'sm danger',
          onclick: () => {
            const list = Array.isArray(scene.regions) ? scene.regions : [];
            list.splice(state.selected, 1);
            scene.regions = list;
            state.selected = -1;
            state.dirty = true;
            render();
          },
        }, '删除'),
      ));
    }

    if (regions.length) {
      const layers = state.report?.scenes?.[state.sceneIndex]?.layers || [];
      const duration = Number(scene.duration) || 0;
      foot.append(el('div', { class: 'region-list' }, ...regions.map((region, index) => {
        const layer = layers.find((row) => row.name === region.name) || layers[index];
        const span = layer ? Math.max(0, Number(layer.endSeconds) - Number(layer.startSeconds)) : null;
        const width = Math.round(((region.rect?.[2] ?? 1) - (region.rect?.[0] ?? 0)) * 100);
        return el('div', {
          class: 'region-row', 'data-sel': index === state.selected,
          onclick: () => { state.selected = index; render(); },
        },
        el('b', {}, String(region.order ?? index)),
        el('span', {}, region.name || '未命名'),
        el('span', { class: 'muted' }, `×${(region.weight ?? 1).toFixed(1)}`),
        el('span', {
          class: 'muted',
          title: span === null ? `画面宽度占比 ${width}%（预检后可看绘制时长）` : `${fmt(layer.startSeconds)} → ${fmt(layer.endSeconds)}，占整镜 ${duration > 0 ? Math.round((span / duration) * 100) : 0}%`,
        }, span === null ? `${width}%` : `${span.toFixed(2)}s`),
        );
      })));
    }
    return column;
  }

  /* ---------------- diagnostics ---------------- */

  function buildDiagnostics() {
    const section = el('section', {});
    section.append(el('div', { class: 'col-head' }, '诊断',
      el('span', { class: 'pill' }, state.report ? (state.report.ok ? 'ok' : `${state.report.failures?.length || 0} 个失败项`) : '无报告'),
      state.report?.style ? el('span', { class: 'pill' }, state.report.style) : null));
    const body = el('div', { class: 'col-body', style: { padding: 0 } });
    const rows = state.report?.scenes || [];
    if (!rows.length) {
      body.append(el('div', { class: 'empty' }, '还没有报告。点上面的「预检」跑一遍，这里会列出每镜的笔尖同步、字幕安全区和定格情况。'));
      section.append(body);
      return section;
    }
    const table = el('table', {},
      el('thead', {}, el('tr', {},
        el('th', {}, '镜头'), el('th', {}, '时长'), el('th', {}, '层'), el('th', {}, '路径点'),
        el('th', {}, '笔尖距离'), el('th', {}, '安全区'), el('th', {}, '定格'), el('th', {}, '状态'))),
      el('tbody', {}, ...rows.map((row, index) => {
        const sync = row.revealSync || {};
        const safe = row.captionSafeArea || {};
        const over = (sync.maxSeedDistancePx || 0) > (sync.limitPx || 0);
        const unsafe = (safe.unsafePixels || 0) > 0;
        const hold = row.handFreeHoldFrames || 0;
        const points = (row.layers || []).reduce((sum, layer) => sum + (layer.routePoints || 0), 0);
        return el('tr', {
          'data-fail': over || unsafe, style: { cursor: 'pointer' },
          onclick: () => { state.sceneIndex = index; state.selected = -1; render(); },
        },
        el('td', {}, row.scene || `#${index + 1}`),
        el('td', { class: 'num' }, fmt(row.durationSeconds)),
        el('td', { class: 'num' }, String((row.layers || []).length)),
        el('td', { class: 'num' }, String(points)),
        el('td', { class: 'num' }, `${sync.maxSeedDistancePx ?? '—'} / ${sync.limitPx ?? '—'}`),
        el('td', { class: 'num' }, String(safe.unsafePixels ?? 0)),
        el('td', { class: 'num' }, String(hold)),
        el('td', {}, over || unsafe ? '需修' : '通过'),
        );
      })),
    );
    body.append(table);
    section.append(body);
    return section;
  }

  function buildTimeline() {
    const section = el('section', {});
    const list = scenes();
    const total = Math.max(0.1, list.reduce((sum, scene) => sum + (Number(scene.duration) || 0), 0));
    const reportRows = state.report?.scenes || [];
    section.append(el('div', { class: 'col-head' }, '时间轴', el('span', { class: 'pill' }, `${fmt(total)} · ${list.length} 镜`)));
    const body = el('div', { class: 'tl' });
    if (!list.length) {
      body.append(el('div', { class: 'empty' }, '没有镜头。'));
      section.append(body);
      return section;
    }
    let cursor = 0;
    list.forEach((scene, index) => {
      const duration = Number(scene.duration) || 0;
      const left = (cursor / total) * 100;
      const width = Math.max(0.6, (duration / total) * 100);
      const failed = reportRows[index] && (reportRows[index].revealSync?.maxSeedDistancePx || 0) > (reportRows[index].revealSync?.limitPx || 1);
      // 预检过的镜头用报告里的真实起止时间分段；没预检时按均分给个预估分段并标虚线。
      const reportScene = reportRows[index];
      const measured = Array.isArray(reportScene?.layers) && reportScene.layers.length > 1
        ? reportScene.layers.map((layer, i) => {
          const start = Number(layer.startSeconds) || 0;
          const end = Number(layer.endSeconds) || start;
          return {
            at: duration > 0 ? start / duration : 0,
            w: duration > 0 ? Math.max(0, (end - start) / duration) : 0,
            alt: i % 2 === 1,
            est: false,
            title: `${layer.name || '区域'} · ${fmt(start)} → ${fmt(end)} · ${layer.routePoints} 点 × ${layer.weight ?? 1}`,
          };
        })
        : (Array.isArray(scene.regions) ? scene.regions : []).map((region, i, all) => ({
          at: i / Math.max(1, all.length),
          w: 1 / Math.max(1, all.length),
          alt: i % 2 === 1,
          est: true,
          title: `${region.name || '区域'} · 未预检，按均分预估`,
        }));
      const bar = el('div', { class: 'tl-bar' },
        el('div', { class: 'tl-fill' + (failed ? ' fail' : ''), style: { left: `${left}%`, width: `${width}%` } }),
        ...measured.map((seg) => el('div', {
          class: 'tl-seg' + (seg.alt ? ' alt' : '') + (seg.est ? ' est' : ''),
          title: seg.title,
          style: { left: `${left + width * seg.at}%`, width: `${width * seg.w}%` },
        })),
      );
      body.append(el('div', { class: 'tl-row', style: { cursor: 'pointer' }, onclick: () => { state.sceneIndex = index; state.selected = -1; render(); } },
        el('div', { class: 'tl-label' }, `${index + 1}. ${scene.title || '未命名'}`),
        bar,
        el('div', { class: 'tl-time' }, `${fmt(cursor)} → ${fmt(cursor + duration)}`),
      ));
      cursor += duration;
    });
    section.append(body);
    return section;
  }

  /* ---------------- page ---------------- */

  function render() {
    refs.logList = null; refs.progress = null; refs.logBody = null; refs.status = null;
    root.replaceChildren();

    const app = el('div', { class: 'app' });
    const select = el('select', {
      onchange: (event) => open(event.target.value).catch((error) => { state.status = error.message; render(); }),
    }, ...state.projects.map((row) => {
      const option = el('option', { value: row.id }, `${row.title} · ${row.scenes}镜`);
      if (row.id === state.id) option.selected = true;
      return option;
    }));

    refs.status = el('span', { class: 'status' }, state.status);
    const bar = el('header', { class: 'bar' },
      el('b', {}, '手绘动画 · 调试台'),
      select,
      el('button', { class: 'primary', disabled: state.busy || !state.id, onclick: () => run('plan') }, '预检'),
      el('button', { disabled: state.busy || !state.id, onclick: () => run('preview') }, '渲染预览'),
      el('button', { disabled: state.busy || !state.id, onclick: () => run('film') }, '导出 H.264'),
      el('button', { class: 'danger', disabled: !state.busy, onclick: abort }, '中止'),
      el('span', { class: 'spacer' }),
      refs.status,
      el('a', { href: `/naicha/?project=${encodeURIComponent(state.id)}`, style: { fontSize: '12px', color: '#a55848' } }, '回工作台 ↗'),
    );
    app.append(bar);

    const grid = el('div', { class: 'grid' });
    const sceneColumn = el('section', { class: 'col' },
      el('div', { class: 'col-head' }, '镜头', el('span', { class: 'pill' }, String(scenes().length))),
      el('div', { class: 'col-body' }, ...scenes().map((scene, index) => el('button', {
        class: 'scene-item', 'aria-current': index === state.sceneIndex,
        onclick: () => { state.sceneIndex = index; state.selected = -1; render(); },
      },
      el('i', {}, String(index + 1)),
      el('div', { class: 't' }, scene.title || `镜头 ${index + 1}`),
      el('div', { class: 'd' }, fmt(scene.duration)),
      el('div', { class: `dot${scene.image ? ' on' : ''}`, title: scene.image ? '有静帧' : '缺静帧' }),
      ))),
    );
    grid.append(sceneColumn, buildStage());

    const logColumn = el('section', { class: 'col' });
    refs.progress = {
      fill: el('div', { class: 'prog-fill' }),
      text: el('span', { class: 'muted' }, ''),
    };
    logColumn.append(el('div', { class: 'col-head' }, '日志',
      el('span', { class: 'spacer', style: { flex: '1' } }),
      el('label', { class: 'muted', style: { display: 'flex', gap: '4px', alignItems: 'center', fontWeight: '400' } },
        el('input', {
          type: 'checkbox', checked: state.follow, style: { width: 'auto' },
          onchange: (event) => { state.follow = event.target.checked; paintLogs(); },
        }), '跟随'),
      el('button', { class: 'sm', onclick: () => { state.logs = []; state.progress = null; paintLogs(); } }, '清空'),
    ));
    const track = el('div', { class: 'prog-track' }, refs.progress.fill);
    logColumn.append(el('div', { class: 'prog' }, track, refs.progress.text));
    refs.logBody = el('div', { class: 'col-body logs' });
    refs.logList = el('div', {});
    refs.logBody.append(refs.logList);
    logColumn.append(refs.logBody);
    grid.append(logColumn);
    app.append(grid);

    const bottom = el('div', { class: 'bottom' }, buildDiagnostics(), buildTimeline());
    app.append(bottom);
    root.append(el('style', {}, CSS), app);
    paintLogs();
  }

  boot();
})();
