// Standalone fallback UI entry served inside DSH when client plugin loading is unavailable.
// Same three-step flow as client.js (style -> audio/subtitles -> prompts), plain DOM only.
(() => {
  const root = document.getElementById('root');
  if (!root) return;
  const el = (tag, props = {}, ...children) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'style' && v && typeof v === 'object') Object.assign(n.style, v);
      else if (k === 'class') n.className = v;
      else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, String(v));
    }
    for (const child of children.flat()) if (child != null && child !== false) n.append(child instanceof Node ? child : document.createTextNode(String(child)));
    return n;
  };
  const css = el('style', {}, `
    *{box-sizing:border-box}body{font:13px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:#352b24;background:#f6f0e5;margin:0}
    button,input,textarea,select{font:inherit;color:#352b24}
    button{border:1px solid #d9cab6;background:#fffaf0;border-radius:9px;padding:7px 11px;cursor:pointer}
    button:hover{background:#fff5e4}button:disabled{opacity:.5;cursor:default}
    button.primary{background:#a55848;color:#fff;border-color:#a55848}button.primary:hover{background:#934b3d}
    button.sm{padding:4px 9px;font-size:12px}
    input,textarea,select{border:1px solid #d9cab6;background:#fffaf0;border-radius:9px;padding:7px 9px;width:100%}
    textarea{min-height:64px;resize:vertical}
    label{font-size:11px;opacity:.72}
    .app{max-width:760px;margin:auto;padding:16px;display:flex;flex-direction:column;gap:10px;min-height:100vh}
    .top,.row,.foot{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    .title{font-size:16px;font-weight:700;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .steps{display:flex;gap:6px}
    .step{flex:1;min-width:0;display:flex;gap:6px;align-items:center;padding:6px 8px;border:1px solid #e0d3bf;border-radius:10px;background:transparent;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .step i{flex:0 0 auto;font-style:normal;width:17px;height:17px;border-radius:50%;background:#e6dbca;display:grid;place-items:center;font-size:10px}
    .step.on{border-color:#a55848;background:#a5584814}.step.on i{background:#a55848;color:#fff}
    .step.done i{background:#6f8a6a;color:#fff}
    .body{display:flex;flex-direction:column;gap:10px;flex:1}
    .card{display:flex;flex-direction:column;gap:6px;align-items:flex-start;text-align:left;padding:12px;border-radius:12px;background:#fffaf0;border:1px solid #e0d3bf;cursor:pointer;width:100%}
    .card.on{border-color:#a55848;box-shadow:inset 0 0 0 1px #a55848;background:#a5584810}
    .card b{font-size:14px}.card p{margin:0;font-size:12px;opacity:.7}
    .swatch{display:flex;gap:5px}.swatch i{width:26px;height:9px;border-radius:3px;border:1px solid #00000014}
    .panel{border:1px solid #e0d3bf;border-radius:12px;padding:11px;display:flex;flex-direction:column;gap:8px;background:#fffaf0aa}
    .panel h4{margin:0;font-size:12px;letter-spacing:.02em}
    .small{font-size:11px;opacity:.7}
    .drop{border:1px dashed #cbb99f;border-radius:10px;padding:14px;text-align:center;font-size:12px;background:transparent;width:100%}
    .chip{display:inline-flex;gap:6px;font-size:11px;background:#e6dbca66;border-radius:999px;padding:3px 10px}
    .tabs{display:flex;gap:5px;flex-wrap:wrap}
    .tab{font-size:11px;border-radius:999px;padding:4px 10px;border:1px solid #d9cab6;background:transparent}
    .tab.on{background:#a55848;border-color:#a55848;color:#fff}
    .cues{max-height:210px;overflow:auto;display:flex;flex-direction:column;gap:4px}
    .cue{display:grid;grid-template-columns:48px 1fr;gap:6px;align-items:center}
    .cue time{font-size:10px;opacity:.6;font-variant-numeric:tabular-nums}
    .cue input{padding:4px 7px;font-size:12px}
    pre{margin:0;font:11px/1.5 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word;background:#e6dbca55;border-radius:9px;padding:9px;max-height:260px;overflow:auto}
    .strip{display:flex;gap:6px;overflow:auto}
    .thumb{flex:0 0 96px;height:60px;padding:0;overflow:hidden;position:relative;border-radius:8px;border:1px solid #e0d3bf;background:#e6dbca55}
    .thumb[aria-current=true]{outline:2px solid #a55848}
    .thumb img{width:100%;height:100%;object-fit:cover;display:block}
    .thumb span{position:absolute;left:3px;bottom:2px;background:#fffaf0;border-radius:4px;padding:0 4px;font-size:9px;max-width:86px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    .canvas{position:relative;aspect-ratio:16/9;border:1px solid #e0d3bf;border-radius:10px;background:#f6f0e5;display:flex;align-items:center;justify-content:center;overflow:hidden}
    .canvas img{max-width:100%;max-height:100%;object-fit:contain}
    .safe{position:absolute;left:0;right:0;bottom:0;height:24%;border-top:1px dashed #a55848aa;background:#a5584808;pointer-events:none}
    .status{font-size:11px;opacity:.75;min-height:16px}
    .warn{color:#a55848;font-size:11px}
    audio{width:100%;height:32px}
  `);
  document.head.append(css);

  const state = {
    projects: [], id: '', project: null, dir: '', styles: [], step: 1, sceneIndex: 0,
    busy: false, status: '就绪', bundle: null, report: null, preview: null,
    srtMode: 'sentence', sentence: '', promptTab: 'stills', groupMode: 'auto', maxSeconds: 6, error: '',
  };

  function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !(options.body instanceof Blob)) headers['content-type'] = 'application/json';
    return fetch(`/naicha/api${path}`, { ...options, credentials: 'same-origin', headers }).then(async (r) => {
      const type = r.headers.get('content-type') || '';
      const value = type.includes('application/json') ? await r.json() : await r.blob();
      if (!r.ok) throw new Error(value?.error || r.statusText);
      return value;
    });
  }
  const scenes = () => state.project?.scenes || [];
  const cues = () => state.project?.subtitles?.cues || [];
  const activeScene = () => scenes()[state.sceneIndex] || null;
  const assetUrl = (path) => path ? `/naicha/api/projects/${encodeURIComponent(state.id)}/file/${path.split('/').map(encodeURIComponent).join('/')}` : '';
  const fmt = (s) => { const v = Number(s); if (!v) return '—'; const m = Math.floor(v / 60); return m ? `${m}:${String(Math.floor(v % 60)).padStart(2, '0')}` : `${v.toFixed(1)}s`; };
  const stamp = (s) => `${String(Math.floor((Number(s) || 0) / 60)).padStart(2, '0')}:${String(Math.floor((Number(s) || 0) % 60)).padStart(2, '0')}`;
  const label = (value) => (value && typeof value === 'object' ? value.zh || value.en : value || '');

  async function refresh() { state.projects = (await api('/projects')).projects || []; }
  async function open(id) {
    const value = await api(`/projects/${encodeURIComponent(id)}`);
    state.id = id; state.project = value.project; state.dir = value.dir || '';
    state.report = null; state.preview = null; state.sceneIndex = 0; state.bundle = null; state.bundleTried = false;
    state.step = value.project?.scenes?.length ? 3 : 1;
    render();
  }
  async function persist() { await api(`/projects/${encodeURIComponent(state.id)}`, { method: 'PUT', body: JSON.stringify(state.project) }); }
  async function run(fn, message) {
    state.busy = true; state.status = message || '处理中…'; render();
    try { await fn(); } catch (e) { state.status = e.message || '失败'; }
    finally { state.busy = false; render(); }
  }
  async function loadBundle() {
    const value = await api(`/projects/${encodeURIComponent(state.id)}/prompt`, { method: 'POST', body: '{}' });
    state.bundle = value.bundle; if (value.dir) state.dir = value.dir;
  }
  async function copy(text, note) {
    try { await navigator.clipboard.writeText(text); state.status = `已复制${note ? ` · ${note}` : ''}`; }
    catch { state.status = String(text).slice(0, 100); }
    render();
  }

  function stepBar() {
    const labels = ['选风格', '音轨 & 字幕', '提示词'];
    return el('div', { class: 'steps' }, ...labels.map((name, index) => {
      const n = index + 1;
      return el('button', {
        class: `step${state.step === n ? ' on' : ''}${state.step > n ? ' done' : ''}`,
        onclick: () => { state.step = n; render(); },
      }, el('i', {}, state.step > n ? '✓' : String(n)), name);
    }));
  }

  function stepStyle() {
    const body = el('div', { class: 'body' });
    body.append(el('div', { class: 'panel' }, el('h4', {}, '选一个视觉风格'), el('div', { class: 'small' }, '风格只换颜料层：路径规划、时间轴和手部运动完全不变。')));
    for (const style of state.styles) {
      body.append(el('button', {
        class: `card${state.project?.style === style.id ? ' on' : ''}`,
        disabled: state.busy,
        onclick: () => run(async () => {
          state.project = { ...state.project, style: style.id };
          await persist(); state.status = '风格已保存'; state.step = 2;
        }),
      },
      el('div', { class: 'swatch' }, ...(style.swatches || []).map((color) => el('i', { style: { background: color } }))),
      el('b', {}, label(style.label)),
      el('p', {}, label(style.tagline)),
      state.project?.style === style.id ? el('span', { class: 'small' }, '✓ 当前选择') : null));
    }
    return body;
  }

  function stepAudio() {
    const body = el('div', { class: 'body' });
    const audio = state.project?.audio || null;
    const audioInput = el('input', { type: 'file', accept: '.mp3,.wav,.m4a,.aac,.ogg,.flac', style: { display: 'none' } });
    audioInput.addEventListener('change', () => {
      const file = audioInput.files?.[0]; if (!file) return;
      run(async () => {
        const value = await api(`/projects/${encodeURIComponent(state.id)}/audio?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' } });
        state.project = value.project; state.status = `音轨已上传 · ${fmt(value.duration)}`;
      }, '上传音轨…');
    });
    const audioPanel = el('div', { class: 'panel' },
      el('h4', {}, '音轨'), el('div', { class: 'small' }, '上传你自己的配音或配乐，用来对齐字幕时间轴。'),
      audio?.file
        ? el('div', { class: 'row' }, el('span', { class: 'chip' }, audio.name || 'audio', el('em', { style: { fontStyle: 'normal', opacity: .6 } }, fmt(audio.duration))),
          el('button', { class: 'sm', onclick: () => run(async () => { state.project = { ...state.project, audio: null }; await persist(); }, '移除音轨…') }, '移除'))
        : el('button', { class: 'drop', onclick: () => audioInput.click() }, '点击选择音频（mp3 / wav / m4a / flac）'),
      audio?.file ? el('audio', { controls: true, src: assetUrl(audio.file) }) : null,
      audioInput,
      audio?.file ? null : el('div', { class: 'small' }, '可以跳过：没有音轨时按文字估算时长。'));
    body.append(audioPanel);

    const srtInput = el('input', { type: 'file', accept: '.srt', style: { display: 'none' } });
    srtInput.addEventListener('change', () => {
      const file = srtInput.files?.[0]; if (!file) return;
      run(async () => {
        const text = await file.text();
        const value = await api(`/projects/${encodeURIComponent(state.id)}/subtitles`, { method: 'POST', body: JSON.stringify({ srt: text, duration: state.project?.audio?.duration || 0 }) });
        state.project = value.project; state.status = `字幕已导入 · ${cues().length} 条`;
      }, '导入 SRT…');
    });
    const sentenceBox = el('textarea', { placeholder: '例如：把一片茶叶放进杯子，加奶、加糖、加珍珠，一杯奶茶就做好了。' });
    sentenceBox.value = state.sentence;
    const generateBtn = el('button', {
      class: 'primary sm', disabled: state.busy || !state.sentence.trim(),
      onclick: () => run(async () => {
        const value = await api(`/projects/${encodeURIComponent(state.id)}/subtitles`, { method: 'POST', body: JSON.stringify({ text: state.sentence.trim(), duration: state.project?.audio?.duration || 0 }) });
        state.project = value.project; state.status = `字幕已生成 · ${cues().length} 条`;
      }, '生成字幕…'),
    }, cues().length ? '重新生成' : '生成 SRT');
    sentenceBox.addEventListener('input', () => {
      state.sentence = sentenceBox.value;
      generateBtn.disabled = state.busy || !state.sentence.trim();
    });
    sentenceBox.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !generateBtn.disabled) generateBtn.click();
    });

    const subtitlePanel = el('div', { class: 'panel' },
      el('h4', {}, '字幕 / 时间轴'), el('div', { class: 'small' }, '上传现成 SRT，或用一句话自动生成。'),
      el('div', { class: 'tabs' },
        el('button', { class: `tab${state.srtMode === 'sentence' ? ' on' : ''}`, onclick: () => { state.srtMode = 'sentence'; render(); } }, '一句话生成'),
        el('button', { class: `tab${state.srtMode === 'upload' ? ' on' : ''}`, onclick: () => { state.srtMode = 'upload'; render(); } }, '上传 SRT')),
      state.srtMode === 'upload'
        ? el('button', { class: 'drop', onclick: () => srtInput.click() }, '点击选择 .srt 文件')
        : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
          sentenceBox,
          el('div', { class: 'row' }, generateBtn)),
      srtInput,
      cues().length ? el('div', { class: 'row' },
        el('span', { class: 'chip' }, `${cues().length} 条字幕`),
        el('span', { class: 'chip' }, `总长 ${fmt(cues()[cues().length - 1]?.end)}`)) : null,
      cues().some((cue) => cue.end - cue.start < 1.4) ? el('div', { class: 'warn' }, '⚠ 有字幕短于 1.4 秒，绘制会偏快，建议合并分镜。') : null,
      cues().length ? el('div', { class: 'cues' }, ...cues().map((cue, index) => {
        const input = el('input', { value: cue.text });
        input.addEventListener('change', () => { cue.text = input.value; });
        return el('div', { class: 'cue' }, el('time', {}, stamp(cue.start)), input);
      })) : null);
    body.append(subtitlePanel);

    if (cues().length) {
      body.append(el('div', { class: 'panel' },
        el('h4', {}, '切分镜'), el('div', { class: 'small' }, '字幕是时间轴，镜头才是画面单位。'),
        el('div', { class: 'tabs' },
          el('button', { class: `tab${state.groupMode === 'auto' ? ' on' : ''}`, onclick: () => { state.groupMode = 'auto'; render(); } }, '合并（推荐）'),
          el('button', { class: `tab${state.groupMode === 'each' ? ' on' : ''}`, onclick: () => { state.groupMode = 'each'; render(); } }, '每条一镜')),
        state.groupMode === 'auto' ? el('div', { class: 'row' }, el('span', { class: 'small' }, '单镜上限'),
          el('input', { type: 'number', min: 2, max: 20, value: state.maxSeconds, style: { width: '70px' }, onchange: (e) => { state.maxSeconds = Number(e.target.value) || 6; } }),
          el('span', { class: 'small' }, '秒')) : null,
        el('div', { class: 'row' }, el('button', {
          class: 'primary', disabled: state.busy,
          onclick: () => run(async () => {
            const value = await api(`/projects/${encodeURIComponent(state.id)}/subtitles/apply`, { method: 'POST', body: JSON.stringify({ cues: cues(), mode: state.groupMode, maxSeconds: state.maxSeconds }) });
            state.project = value.project; state.sceneIndex = 0; state.bundle = null; state.bundleTried = false;
            state.status = `已生成 ${value.scenes?.length || 0} 个镜头`; state.step = 3;
          }, '切分镜…'),
        }, '应用为分镜'))));
    }
    return body;
  }

  function stepPrompt() {
    const body = el('div', { class: 'body' });
    const tabs = el('div', { class: 'tabs' },
      el('button', { class: `tab${state.promptTab === 'stills' ? ' on' : ''}`, onclick: () => { state.promptTab = 'stills'; render(); } }, '静帧提示词'),
      el('button', { class: `tab${state.promptTab === 'agent' ? ' on' : ''}`, onclick: () => { state.promptTab = 'agent'; render(); } }, 'Agent 任务'),
      el('button', { class: `tab${state.promptTab === 'anchor' ? ' on' : ''}`, onclick: () => { state.promptTab = 'anchor'; render(); } }, '风格锚点'));
    const panel = el('div', { class: 'panel' }, el('h4', {}, '提示词'), el('div', { class: 'small' }, '静帧提示词给生图用；Agent 任务整段发给 Agent，它会按 skill 跑完绘画与出片。'), tabs);
    if (!state.bundle) {
      panel.append(el('div', { class: 'small' }, scenes().length ? '正在生成提示词…' : '先切分镜，才能生成提示词。'));
    } else if (state.promptTab === 'agent') {
      panel.append(el('div', { class: 'row' },
        el('button', { class: 'primary sm', onclick: () => copy(state.bundle.agentTask) }, '复制 Agent 任务'),
        el('button', { class: 'sm', onclick: () => copy(state.bundle.agentTask, 'agent') }, '复制')),
      el('pre', {}, state.bundle.agentTask));
    } else if (state.promptTab === 'anchor') {
      panel.append(el('pre', {}, state.bundle.style.anchor));
    } else {
      for (const row of state.bundle.scenes) {
        panel.append(el('div', { class: 'panel', style: { background: 'transparent' } },
          el('h4', {}, `${row.index + 1}. ${row.title} · ${fmt(row.duration)}`),
          el('pre', {}, row.imagePrompt),
          el('div', { class: 'row' },
            el('button', { class: 'sm', onclick: () => copy(row.imagePrompt, row.title) }, '复制提示词'),
            el('button', { class: 'sm', onclick: () => copy(row.routeNotes, row.title) }, '复制绘制要求'))));
      }
    }
    body.append(panel);

    const stillInput = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', style: { display: 'none' } });
    stillInput.addEventListener('change', () => {
      const file = stillInput.files?.[0]; if (!file) return;
      run(async () => {
        const result = await api(`/projects/${encodeURIComponent(state.id)}/image?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' } });
        state.project.scenes[state.sceneIndex].image = result.image; await persist(); state.status = '静帧已导入';
      }, '导入静帧…');
    });
    const scene = activeScene();
    const canvas = el('div', { class: 'canvas' });
    const previewScene = state.preview?.scenes?.[state.sceneIndex];
    const src = previewScene ? assetUrl(`out/preview/${previewScene.dir}/0000.jpg`) : assetUrl(scene?.image);
    if (src) canvas.append(el('img', { src, alt: scene?.title || '' })); else canvas.append(el('div', { class: 'small' }, '尚未导入静帧'));
    canvas.append(el('div', { class: 'safe' }));

    body.append(el('div', { class: 'panel' },
      el('h4', {}, `镜头与静帧 · ${scenes().length}`),
      el('div', { class: 'strip' }, ...scenes().map((row, index) => {
        const thumb = el('button', { class: 'thumb', 'aria-current': index === state.sceneIndex, onclick: () => { state.sceneIndex = index; render(); } });
        if (row.image) thumb.append(el('img', { src: assetUrl(row.image), alt: '' }));
        thumb.append(el('span', {}, row.title || String(index + 1)));
        return thumb;
      })),
      canvas,
      el('div', { class: 'small' }, '底部 24% 为字幕安全区'),
      scenes().some((row) => !row.image) ? el('div', { class: 'warn' }, `⚠ ${scenes().filter((row) => !row.image).length} / ${scenes().length} 个镜头还没有静帧，出片会是空白页`) : null,
      el('div', { class: 'row' },
        el('button', { class: 'sm', disabled: state.busy, onclick: () => stillInput.click() }, '导入静帧'),
        el('span', { class: 'small' }, '时长（秒）'),
        el('input', {
          type: 'number', min: 0.8, max: 60, step: 0.5, value: Math.round((scene?.duration || 4) * 10) / 10, style: { width: '74px' },
          onchange: (e) => { if (!scene) return; scene.duration = Number(e.target.value); persist().catch(() => {}); },
        })),
      stillInput));

    const report = el('pre', { class: 'small', style: { maxHeight: '140px' } },
      state.report ? JSON.stringify({ ok: state.report.ok, failures: state.report.failures, scene: state.report.scenes?.[state.sceneIndex] }, null, 2) : '尚无质量报告');
    body.append(el('details', {}, el('summary', { class: 'small' }, '质量报告'), report));
    body.append(el('div', { class: 'row' },
      el('button', { onclick: () => { state.step = 2; render(); } }, '← 上一步'),
      el('button', { disabled: state.busy || !scenes().length, onclick: () => run(async () => { await loadBundle(); state.status = '提示词已更新'; }, '生成提示词…') }, '↻ 重新生成提示词')));
    body.append(el('div', { class: 'row', style: { borderTop: '1px solid #e0d3bf', paddingTop: '8px' } },
      el('button', { disabled: state.busy, onclick: () => run(async () => { await persist(); state.status = '已保存'; }, '保存…') }, '保存'),
      el('button', { disabled: state.busy || !scenes().length, onclick: () => renderJob('plan') }, '路线预检'),
      el('button', { disabled: state.busy || !scenes().length, onclick: () => renderJob('preview') }, '渲染预览'),
      el('button', { class: 'primary', disabled: state.busy || !scenes().length, onclick: () => renderJob('film') }, '导出 H.264')));
    return body;
  }

  async function renderJob(command) {
    state.busy = true; state.status = '处理中…'; render();
    try {
      await persist();
      const value = await api(`/projects/${encodeURIComponent(state.id)}/render`, { method: 'POST', body: JSON.stringify({ command }) });
      state.report = value.report; state.preview = value.preview;
      state.status = value.report?.ok === false ? 'QA 有问题' : 'QA 通过';
    } catch (e) { state.status = e.message || '失败'; }
    finally { state.busy = false; render(); }
  }

  function render() {
    root.replaceChildren();
    const app = el('div', { class: 'app' });
    const select = el('select', { style: { width: 'auto', maxWidth: '200px' }, onchange: (e) => open(e.target.value) },
      ...state.projects.map((row) => { const option = el('option', { value: row.id }, row.title); if (row.id === state.id) option.selected = true; return option; }));
    app.append(el('div', { class: 'top' },
      el('b', { class: 'title' }, '手绘动画工作台'),
      select,
      el('button', { disabled: state.busy, onclick: () => run(async () => { const created = await api('/projects', { method: 'POST', body: JSON.stringify({ title: '手绘动画' }) }); await refresh(); await open(created.id); }, '新建工程…') }, '新建'),
      el('button', { disabled: !state.id, onclick: () => window.open(`/naicha/console?project=${encodeURIComponent(state.id)}`, '_blank') }, '⧉ 调试台')));

    if (!state.project) { app.append(el('div', { class: 'small' }, '新建工程开始。')); root.append(app); return; }
    app.append(stepBar());
    app.append(state.step === 1 ? stepStyle() : state.step === 2 ? stepAudio() : stepPrompt());
    app.append(el('div', { class: 'status' }, state.status));
    root.append(app);

    if (state.step === 3 && !state.bundle && !state.bundleTried && scenes().length && !state.busy) {
      state.busy = true; state.bundleTried = true;
      loadBundle().then(() => { state.busy = false; render(); }).catch((e) => { state.busy = false; state.status = e.message; render(); });
    }
  }

  (async () => {
    try {
      api('/styles').then((value) => { if (value?.styles) { state.styles = value.styles; render(); } }).catch(() => {});
      await refresh();
      if (state.projects.length) await open(state.projects[0].id);
      else { const created = await api('/projects', { method: 'POST', body: JSON.stringify({ title: '手绘动画' }) }); await refresh(); await open(created.id); }
    } catch (e) {
      root.textContent = `本地项目服务暂不可用：${e.message}`;
    }
  })();
})();
