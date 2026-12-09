// Client half of dsh-naicha-motion. Classic-script module loaded by DSH's ModuleLoader.
window.__ModuleLoader__.load({
  id: 'dsh-naicha-motion',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;
    const ID = 'dsh-naicha-motion';
    const KIND = 'naicha-motion-workbench';
    const API = '/naicha/api';

    // Sidebar start-page guide icon: hand holding a drawing pen.
    // The host renders `entry.icon ?? CubeGlyph`, so supplying this replaces
    // the default cube and drops its placeholder tint.
    const DrawingHandIcon = ({ size = 24, className }) => h('svg', {
      width: size, height: size, viewBox: '0 0 48 48', fill: 'none',
      xmlns: 'http://www.w3.org/2000/svg', className, 'aria-hidden': 'true',
    },
      h('path', {
        fillRule: 'evenodd', clipRule: 'evenodd',
        d: 'M24 24V19L39 4L44 9L29 24H24Z',
        fill: 'none', stroke: '#333', strokeWidth: 4,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
      h('path', {
        d: 'M16 24H9C6.23858 24 4 26.2386 4 29C4 31.7614 6.23858 34 9 34H39C41.7614 34 44 36.2386 44 39C44 41.7614 41.7614 44 39 44H18',
        stroke: '#333', strokeWidth: 4,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
    );

    const COPY = {
      zh: {
        title: '手绘动画工作台', project: '工程', newProject: '新建', newTitle: '手绘动画',
        step1: '选风格', step2: '口播 & 配置',
        pickStyle: '选一个视觉风格', pickStyleHint: '风格只换颜料层：路径规划、时间轴和手部运动完全不变。',
        next: '下一步', back: '上一步', selected: '当前选择',
        audioTitle: '音轨', audioHint: '上传你自己的配音或配乐，用来对齐字幕时间轴。',
        audioPick: '选择音频文件', audioDrop: '点击或拖入音频（mp3 / wav / m4a / flac）',
        audioSkip: '可以跳过：没有音轨时按文字估算时长。', clear: '移除',
        srtTitle: '字幕 / 时间轴', srtHint: '上传现成 SRT，或用一句话自动生成。',
        tabUpload: '上传 SRT', tabSentence: '一句话生成',
        srtPick: '选择 .srt 文件', srtDrop: '点击或拖入 .srt',
        sentenceLabel: '一句话或一段口播', sentencePlaceholder: '例如：把一片茶叶放进杯子，加奶、加糖、加珍珠，一杯奶茶就做好了。',
        genSrt: '生成 SRT', regen: '重新生成', generating: '正在生成…',
        cues: '条字幕', total: '总长', cueShort: '有字幕短于 1.4 秒，绘制会偏快，建议合并分镜。',
        applyTitle: '切分镜', applyHint: '字幕是时间轴，镜头才是画面单位。',
        modeAuto: '合并（推荐）', modeEach: '每条一镜', maxSeconds: '单镜上限', seconds: '秒',
        apply: '应用为分镜', applied: '已生成镜头', sceneCount: '个镜头',
        configTitle: '生成配置', configHint: '画幅、主角与人物参考会写进交给 skill 的任务；配音用下方上传的音轨。',
        aspect: '画幅', actor: '主角性别', refImage: '人物参考图（可选）', refPick: '上传人物参考（png / jpg / webp）',
        example: '口播示例', granularity: '字幕粒度', clause: '短句', sentenceMode: '整句',
        generate: '⚡ 生成动画', generated: '已生成动画任务', generatingTask: '正在生成动画…',
        advanced: '静帧与渲染（可选）', sendAgent: '发送给 Agent',
        copy: '复制', copyAll: '复制全部', copied: '已复制',
        needScenes: '先切分镜，才能生成动画。',
        scenesTitle: '镜头与静帧', importStill: '导入静帧', duration: '时长（秒）',
        noStill: '尚未导入静帧', safe: '底部 24% 为字幕安全区',
        renderTitle: '渲染', plan: '路线预检', preview: '渲染预览', film: '导出 H.264',
        qa: '质量报告', noReport: '尚无质量报告', save: '保存', saved: '已保存',
        qaOk: 'QA 通过', qaFail: 'QA 有问题', refreshPrompt: '重新生成提示词',
        missingStills: '个镜头还没有静帧，出片会是空白页',
        console: '调试台', consoleHint: '打开调试台：实时日志、区域/顺序/权重编辑、QA 诊断',
        running: '正在处理…', ready: '就绪', apiError: '本地服务不可用。请重载 DSH 窗口或检查插件日志。', retry: '重试',
        styleSaved: '风格已保存', audioSaved: '音轨已上传', srtSaved: '字幕已保存', realigned: '时间轴已按音轨对齐',
        empty: '新建工程开始。', promptReady: '任务已生成',
        frame: '帧', generatingPrompt: '正在生成…', male: '男生 / 男声', female: '女生 / 女声', noRef: '无人物参考',
      },
      en: {
        title: 'Hand-drawn studio', project: 'Project', newProject: 'New', newTitle: 'Untitled animation',
        step1: 'Style', step2: 'Narration & config',
        pickStyle: 'Pick a visual style', pickStyleHint: 'A style only swaps the paint layer: route, timeline and hand motion stay identical.',
        next: 'Next', back: 'Back', selected: 'Selected',
        audioTitle: 'Audio', audioHint: 'Upload your own narration or music to lock the subtitle timeline to it.',
        audioPick: 'Choose audio', audioDrop: 'Click or drop audio (mp3 / wav / m4a / flac)',
        audioSkip: 'Optional: without audio, durations are estimated from the text.', clear: 'Remove',
        srtTitle: 'Subtitles / timeline', srtHint: 'Upload an SRT, or generate one from a sentence.',
        tabUpload: 'Upload SRT', tabSentence: 'From one sentence',
        srtPick: 'Choose .srt file', srtDrop: 'Click or drop .srt',
        sentenceLabel: 'One sentence or a paragraph', sentencePlaceholder: 'e.g. Drop a tea leaf in the cup, add milk, sugar and pearls — one milk tea is ready.',
        genSrt: 'Generate SRT', regen: 'Regenerate', generating: 'Generating…',
        cues: 'cues', total: 'total', cueShort: 'Some cues are shorter than 1.4s — drawing will feel rushed, consider merging scenes.',
        applyTitle: 'Split into scenes', applyHint: 'Subtitles are the timeline; scenes are the drawing unit.',
        modeAuto: 'Merge (recommended)', modeEach: 'One per cue', maxSeconds: 'Max per scene', seconds: 's',
        apply: 'Apply to scenes', applied: 'Scenes created', sceneCount: 'scenes',
        configTitle: 'Generation config', configHint: 'Aspect, protagonist and reference feed the skill task; voice comes from the uploaded audio.',
        aspect: 'Aspect', actor: 'Protagonist', refImage: 'Character reference (optional)', refPick: 'Upload a reference (png / jpg / webp)',
        example: 'Narration sample', granularity: 'Cue size', clause: 'Short', sentenceMode: 'Full sentence',
        generate: '⚡ Generate animation', generated: 'Animation task ready', generatingTask: 'Generating animation…',
        advanced: 'Stills & render (optional)', sendAgent: 'Send to agent',
        copy: 'Copy', copyAll: 'Copy all', copied: 'Copied',
        needScenes: 'Split into scenes first.',
        scenesTitle: 'Scenes & stills', importStill: 'Import still', duration: 'Duration (s)',
        noStill: 'No still imported', safe: 'Bottom 24% is the caption-safe band',
        renderTitle: 'Render', plan: 'Route check', preview: 'Preview', film: 'Export H.264',
        qa: 'QA report', noReport: 'No QA report yet', save: 'Save', saved: 'Saved',
        qaOk: 'QA passed', qaFail: 'QA needs attention', refreshPrompt: 'Rebuild prompts',
        missingStills: 'scenes have no still yet — the film would be blank',
        console: 'Console', consoleHint: 'Open the console: live logs, region/order/weight editing, QA diagnostics',
        running: 'Working…', ready: 'Ready', apiError: 'Local service unavailable. Reload DSH or check the plugin log.', retry: 'Retry',
        styleSaved: 'Style saved', audioSaved: 'Audio uploaded', srtSaved: 'Subtitles saved', realigned: 'timeline re-aligned to audio',
        empty: 'Create a project to begin.', promptReady: 'Task ready',
        frame: 'frame', generatingPrompt: 'Building…', male: 'Boy / male voice', female: 'Girl / female voice', noRef: 'No reference',
      },
    };

    const FALLBACK_STYLES = [
      { id: 'line-art', label: { zh: '编辑式线稿', en: 'Editorial line art' }, tagline: { zh: '单色墨线 + 纸纹', en: 'Single-ink line work' }, swatches: ['#f7f3e9', '#1d1915', '#6b6259'], thumb: '/naicha/assets/style-line-art.svg' },
      { id: 'poster', label: { zh: '复古海报插画', en: 'Retro poster' }, tagline: { zh: '四色丝网套印 + 网点', en: 'Four-colour screen print' }, swatches: ['#f7f1e3', '#e2584a', '#2b395c', '#eebe5a'], thumb: '/naicha/assets/style-poster.svg' },
      { id: 'clay', label: { zh: '3D 黏土风', en: 'Clay 3D' }, tagline: { zh: '软陶定格质感', en: 'Stop-motion clay' }, swatches: ['#e8e2d8', '#c97b5a', '#8e9b8d', '#fffcf4'], thumb: '/naicha/assets/style-clay.svg' },
    ];

    const CSS = `
.nms-root{height:100%;min-height:0;box-sizing:border-box;display:flex;flex-direction:column;gap:9px;padding:12px;color:inherit;font:12px/1.5 inherit;overflow:hidden}
.nms-root *{box-sizing:border-box}
.nms-head{display:flex;gap:7px;align-items:center;min-width:0}
.nms-title{font-size:15px;font-weight:650;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nms-select,.nms-input,.nms-area{font:inherit;color:inherit;background:var(--dsw-alias-background,#fff);border:1px solid rgba(127,127,127,.35);border-radius:8px;padding:6px 8px;min-width:0;width:100%}
.nms-select{max-width:132px;width:auto}
.nms-area{min-height:64px;resize:vertical;line-height:1.5}
.nms-btn{font:inherit;color:inherit;background:rgba(127,127,127,.12);border:1px solid rgba(127,127,127,.28);border-radius:8px;padding:6px 10px;cursor:pointer;white-space:nowrap}
.nms-btn:hover{background:rgba(127,127,127,.2)}
.nms-btn:disabled{opacity:.5;cursor:default}
.nms-btn-primary{background:#a55848;color:#fff;border-color:#a55848}
.nms-btn-primary:hover{background:#934b3d}
.nms-btn-sm{padding:4px 8px;font-size:11px}
.nms-steps{display:flex;gap:5px}
.nms-step{flex:1;display:flex;align-items:center;gap:5px;font:inherit;color:inherit;background:transparent;border:1px solid rgba(127,127,127,.25);border-radius:9px;padding:5px 7px;cursor:pointer;min-width:0}
.nms-step i{flex:0 0 auto;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:10px;background:rgba(127,127,127,.18)}
.nms-step span{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nms-step.is-on{border-color:#a55848;background:rgba(165,88,72,.1)}
.nms-step.is-on i{background:#a55848;color:#fff}
.nms-step.is-done i{background:#6f8a6a;color:#fff}
.nms-body{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:9px;padding-right:2px}
.nms-styles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
.nms-card{display:flex;flex-direction:column;gap:6px;text-align:left;font:inherit;color:inherit;background:rgba(127,127,127,.06);border:1px solid rgba(127,127,127,.25);border-radius:12px;padding:10px;cursor:pointer}
.nms-card:hover{background:rgba(127,127,127,.12)}
.nms-card.is-on{border-color:#a55848;background:rgba(165,88,72,.09);box-shadow:inset 0 0 0 1px #a55848}
.nms-card b{font-size:13px}
.nms-card img{width:100%;height:96px;object-fit:contain;border-radius:8px;border:1px solid rgba(127,127,127,.22);background:rgba(127,127,127,.06);display:block}
.nms-card p{margin:0;font-size:11px;opacity:.72;line-height:1.45}
.nms-cfg{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
.nms-cfg>div{display:flex;flex-direction:column;gap:5px;min-width:0}
.nms-aspects{display:flex;gap:4px}
.nms-aspects .nms-btn{flex:1;font-size:11px;padding:4px}
.nms-aspects .is-on{background:#a55848;border-color:#a55848;color:#fff}
.nms-refimg{width:100%;max-height:88px;object-fit:contain;border-radius:8px;border:1px solid rgba(127,127,127,.25)}
.nms-done{font-size:11px;background:rgba(99,140,94,.16);border:1px solid rgba(99,140,94,.4);border-radius:9px;padding:7px 9px}
.nms-swatch{display:flex;gap:4px}
.nms-swatch i{width:24px;height:8px;border-radius:3px;border:1px solid rgba(0,0,0,.08)}
.nms-panel{border:1px solid rgba(127,127,127,.25);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;background:rgba(127,127,127,.04)}
.nms-panel h4{margin:0;font-size:12px;font-weight:650;display:flex;gap:6px;align-items:center}
.nms-small{font-size:11px;opacity:.7;line-height:1.45}
.nms-drop{border:1px dashed rgba(127,127,127,.45);border-radius:10px;padding:13px;text-align:center;font-size:11px;opacity:.85;cursor:pointer;background:transparent;color:inherit;font-family:inherit;width:100%}
.nms-drop:hover{border-color:#a55848;color:#a55848;opacity:1}
.nms-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.nms-chip{display:inline-flex;gap:6px;align-items:center;font-size:11px;background:rgba(127,127,127,.14);border-radius:999px;padding:3px 9px;max-width:100%}
.nms-chip em{font-style:normal;opacity:.6}
.nms-tabs{display:flex;gap:4px;flex-wrap:wrap}
.nms-tab{font:inherit;font-size:11px;background:transparent;border:1px solid rgba(127,127,127,.28);border-radius:999px;padding:4px 9px;cursor:pointer;color:inherit}
.nms-tab.is-on{background:#a55848;border-color:#a55848;color:#fff}
.nms-cues{max-height:210px;overflow:auto;display:flex;flex-direction:column;gap:4px;padding-right:2px}
.nms-cue{display:grid;grid-template-columns:46px minmax(0,1fr);gap:6px;align-items:center}
.nms-cue time{font-size:10px;opacity:.62;font-variant-numeric:tabular-nums}
.nms-cue .nms-input{padding:4px 6px;font-size:11px}
.nms-prompt{font:11px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-word;background:rgba(127,127,127,.09);border-radius:9px;padding:8px;max-height:250px;overflow:auto;margin:0}
.nms-scenes{display:flex;gap:6px;overflow:auto;padding-bottom:2px}
.nms-scene{flex:0 0 92px;height:58px;border:1px solid rgba(127,127,127,.3);border-radius:8px;background:rgba(127,127,127,.08);overflow:hidden;cursor:pointer;position:relative;padding:0}
.nms-scene[aria-current=true]{outline:2px solid #a55848}
.nms-scene img{width:100%;height:100%;object-fit:cover;display:block}
.nms-scene span{position:absolute;left:3px;bottom:2px;border-radius:4px;padding:0 4px;background:#fff;color:#382b24;font-size:9px;max-width:84px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nms-canvas{position:relative;aspect-ratio:16/9;border:1px solid rgba(127,127,127,.25);border-radius:10px;background:#f6f0e5;overflow:hidden;display:flex;align-items:center;justify-content:center}
.nms-canvas.is-portrait{aspect-ratio:9/16;height:300px;width:auto;align-self:center}
.nms-canvas img{max-width:100%;max-height:100%;object-fit:contain}
.nms-canvas .nms-safe{position:absolute;left:0;right:0;bottom:0;height:24%;border-top:1px dashed rgba(165,88,72,.65);background:rgba(165,88,72,.04);pointer-events:none}
.nms-placeholder{opacity:.55;text-align:center;padding:16px;font-size:11px}
.nms-foot{display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-top:1px solid rgba(127,127,127,.22);padding-top:8px}
.nms-status{font-size:11px;opacity:.72;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nms-file{display:none}
.nms-details summary{cursor:pointer;font-size:11px;opacity:.72;list-style:none}
.nms-details summary::-webkit-details-marker{display:none}
.nms-report{font:10px/1.45 ui-monospace,monospace;white-space:pre-wrap;background:rgba(127,127,127,.08);border-radius:8px;padding:7px;max-height:180px;overflow:auto;margin:6px 0 0}
.nms-audio{width:100%;height:32px}
.nms-warn{color:#a55848;font-size:11px}
`;

    function language() {
      const lang = String(navigator.language || 'zh').toLowerCase();
      return lang.startsWith('zh') ? COPY.zh : COPY.en;
    }
    function pick(value) {
      if (!value) return '';
      if (typeof value === 'string') return value;
      const lang = String(navigator.language || 'zh').toLowerCase();
      return lang.startsWith('zh') ? (value.zh || value.en || '') : (value.en || value.zh || '');
    }
    function fmt(seconds) {
      const value = Number(seconds);
      if (!Number.isFinite(value) || value <= 0) return '—';
      const m = Math.floor(value / 60);
      const s = value - m * 60;
      return m ? `${m}:${String(Math.floor(s)).padStart(2, '0')}` : `${value.toFixed(1)}s`;
    }
    function stamp(seconds) {
      const total = Math.max(0, Number(seconds) || 0);
      const m = Math.floor(total / 60);
      const s = Math.floor(total % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function Stepper(props) {
      const { step, onPick, t } = props;
      const items = [[1, t.step1], [2, t.step2]];
      return h('div', { className: 'nms-steps' }, items.map(([n, label]) => h('button', {
        key: n,
        type: 'button',
        className: `nms-step${step === n ? ' is-on' : ''}${step > n ? ' is-done' : ''}`,
        onClick: () => onPick(n),
      }, h('i', null, step > n ? '✓' : String(n)), h('span', null, label))));
    }

    function Panel(props) {
      const t = language();
      const tabInfo = typeof props.useTabInfo === 'function' ? props.useTabInfo() : null;
      const tabActions = tabInfo?.tab?.actions || null;
      const navigationProjectId = tabInfo?.tab?.navigation?.params?.projectId || '';
      const projectFromAddress = tabInfo?.tab?.navigation?.address?.match?.(/[?&]project=([^&]+)/)?.[1];

      const [projects, setProjects] = useState([]);
      const [projectId, setProjectId] = useState('');
      const [project, setProject] = useState(null);
      const [projectDir, setProjectDir] = useState('');
      const [styles, setStyles] = useState(FALLBACK_STYLES);
      const [step, setStep] = useState(1);
      const [busy, setBusy] = useState(false);
      const [status, setStatus] = useState(t.ready);
      const [error, setError] = useState('');
      const [retryNonce, setRetryNonce] = useState(0);
      const [srtMode, setSrtMode] = useState('sentence');
      const [sentence, setSentence] = useState('');
      const [sceneIndex, setSceneIndex] = useState(0);
      const [bundle, setBundle] = useState(null);
      const [examples, setExamples] = useState([]);
      const [generated, setGenerated] = useState(null);
      const [granularity, setGranularity] = useState('clause');
      const [report, setReport] = useState(null);
      const [preview, setPreview] = useState(null);
      const [previewFrame, setPreviewFrame] = useState(0);
      const [playing, setPlaying] = useState(false);
      const [groupMode, setGroupMode] = useState('auto');
      const [maxSeconds, setMaxSeconds] = useState(6);
      const audioRef = useRef(null);
      const srtRef = useRef(null);
      const stillRef = useRef(null);
      const refImageRef = useRef(null);
      const projectRef = useRef(null);
      const draftRef = useRef(null);
      projectRef.current = project;

      const api = useCallback(async (path, options = {}) => {
        const headers = new Headers(options.headers || {});
        if (options.body && !(options.body instanceof Blob)) headers.set('content-type', 'application/json');
        const response = await fetch(`${API}${path}`, { ...options, headers });
        const type = response.headers.get('content-type') || '';
        const body = type.includes('application/json') ? await response.json() : await response.blob();
        if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`);
        return body;
      }, []);

      const refreshList = useCallback(async () => {
        const value = await api('/projects');
        setProjects(value.projects || []);
        return value.projects || [];
      }, [api]);

      const openProject = useCallback(async (id) => {
        const value = await api(`/projects/${encodeURIComponent(id)}`);
        setProjectId(id);
        setProject(value.project);
        setProjectDir(value.dir || '');
        setSceneIndex(0);
        setReport(null);
        setPreview(null);
        setPreviewFrame(0);
        setBundle(null);
        setGenerated(null);
        setStep(value.project?.scenes?.length ? 2 : 1);
        return value.project;
      }, [api]);

      useEffect(() => {
        let alive = true;
        (async () => {
          try {
            setError('');
            const active = tabActions?.getState?.() || null;
            const currentId = navigationProjectId || projectFromAddress || active?.projectId;
            api('/styles').then((value) => { if (alive && value?.styles?.length) setStyles(value.styles); }).catch(() => {});
            api('/examples').then((value) => { if (alive && value?.examples?.length) setExamples(value.examples); }).catch(() => {});
            if (typeof currentId === 'string' && currentId) { await openProject(currentId); return; }
            const rows = await refreshList();
            if (!alive) return;
            if (!rows.length) {
              const created = await api('/projects', { method: 'POST', body: JSON.stringify({ title: t.newTitle }) });
              await refreshList();
              await openProject(created.id);
            } else {
              await openProject(rows[0].id);
            }
          } catch (e) {
            if (alive) setError(e.message || t.apiError);
          }
        })();
        return () => { alive = false; };
      }, [retryNonce]);

      const scenes = project?.scenes || [];
      const scene = scenes[sceneIndex] || null;
      const cues = project?.subtitles?.cues || [];
      const audio = project?.audio || null;
      const aspect = (Number(project?.spec?.width) || 1920) >= (Number(project?.spec?.height) || 1080) ? '16:9' : '9:16';
      const safePct = Math.round((Number(project?.caption_safe_ratio) || 0.24) * 100);
      const gender = project?.voice?.gender === 'female' ? 'female' : 'male';
      const actorLabel = gender === 'female' ? t.female : t.male;

      const persist = useCallback(async (next) => {
        if (!next) return null;
        const value = await api(`/projects/${encodeURIComponent(projectId)}`, { method: 'PUT', body: JSON.stringify(next) });
        setProject(value.project || next);
        await refreshList().catch(() => {});
        return value.project || next;
      }, [api, projectId, refreshList]);

      const patchProject = useCallback(async (patch) => {
        const next = { ...projectRef.current, ...patch };
        setProject(next);
        try { await persist(next); } catch (e) { setError(e.message || t.apiError); }
      }, [persist, t]);

      const setAspect = useCallback((id, width, height) => patchProject({
        aspect: id, spec: { ...(projectRef.current?.spec || {}), width, height, fps: projectRef.current?.spec?.fps || 24 },
      }), [patchProject]);

      const uploadReference = useCallback(async (file) => {
        if (!file || !projectId) return;
        setBusy(true); setStatus(t.running);
        try {
          const result = await api(`/projects/${encodeURIComponent(projectId)}/image?name=${encodeURIComponent(file.name)}`, {
            method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' },
          });
          await patchProject({ character_ref: result.image });
          setStatus(t.refImage);
        } catch (e) { setError(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, patchProject, projectId, t]);

      const fileUrl = useCallback((relative) => {
        if (!relative || !projectId) return '';
        return `${API}/projects/${encodeURIComponent(projectId)}/file/${relative.split('/').map(encodeURIComponent).join('/')}`;
      }, [projectId]);

      const patchScene = useCallback((patch) => {
        setProject((old) => {
          if (!old) return old;
          const next = [...(old.scenes || [])];
          next[sceneIndex] = { ...next[sceneIndex], ...patch };
          return { ...old, scenes: next };
        });
      }, [sceneIndex]);

      const newProject = useCallback(async () => {
        setBusy(true);
        try {
          const value = await api('/projects', { method: 'POST', body: JSON.stringify({ title: t.newTitle }) });
          await refreshList();
          await openProject(value.id);
          setStatus(t.ready);
        } catch (e) { setError(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, openProject, refreshList, t]);

      const openConsole = useCallback(() => {
        if (!projectId) return;
        const url = `${API.replace(/\/api$/, '')}/console?project=${encodeURIComponent(projectId)}`;
        const win = window.open(url, '_blank');
        if (!win) setStatus(url);
      }, [projectId]);

      /* ---------- step 1: style ---------- */
      const chooseStyle = useCallback(async (id) => {
        if (!project) return;
        const next = { ...project, style: id };
        setProject(next);
        setBusy(true);
        try { await persist(next); setStatus(t.styleSaved); setStep(2); }
        catch (e) { setError(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [persist, project, t]);

      /* ---------- step 2: audio + subtitles ---------- */
      const uploadAudio = useCallback(async (file) => {
        if (!file || !projectId) return;
        setBusy(true); setStatus(t.running);
        try {
          const value = await api(`/projects/${encodeURIComponent(projectId)}/audio?name=${encodeURIComponent(file.name)}`, {
            method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' },
          });
          setProject(value.project);
          const suffix = value.realigned ? ` · ${t.realigned}` : '';
          setStatus(value.duration ? `${t.audioSaved} · ${fmt(value.duration)}${suffix}` : t.audioSaved);
        } catch (e) { setStatus(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, projectId, t]);

      const clearAudio = useCallback(async () => {
        if (!project) return;
        const next = { ...project, audio: null };
        setProject(next);
        try { await persist(next); setStatus(t.ready); } catch (e) { setError(e.message || t.apiError); }
      }, [persist, project, t]);

      const submitSubtitles = useCallback(async (payload) => {
        if (!projectId) return null;
        setBusy(true); setStatus(t.running);
        try {
          const value = await api(`/projects/${encodeURIComponent(projectId)}/subtitles`, {
            method: 'POST', body: JSON.stringify({ ...payload, maxChars: payload.maxChars || (granularity === 'sentence' ? 30 : 18), mode: payload.mode || granularity, duration: audio?.duration || 0 }),
          });
          setProject(value.project);
          setStatus(`${t.srtSaved} · ${value.subtitles?.cues?.length || 0} ${t.cues}`);
          return value;
        } catch (e) { setStatus(e.message || t.apiError); return null; }
        finally { setBusy(false); }
      }, [api, audio, granularity, projectId, t]);

      const uploadSrt = useCallback(async (file) => {
        if (!file) return;
        const text = await file.text();
        await submitSubtitles({ srt: text });
      }, [submitSubtitles]);

      const generateSrt = useCallback(async () => {
        if (!sentence.trim()) return;
        await submitSubtitles({ text: sentence.trim() });
      }, [sentence, submitSubtitles]);

      const editCue = useCallback((index, text) => {
        setProject((old) => {
          if (!old?.subtitles) return old;
          const next = old.subtitles.cues.map((cue, i) => (i === index ? { ...cue, text } : cue));
          return { ...old, subtitles: { ...old.subtitles, cues: next } };
        });
      }, []);

      const applyScenes = useCallback(async () => {
        if (!projectId) return;
        setBusy(true); setStatus(t.running);
        try {
          const value = await api(`/projects/${encodeURIComponent(projectId)}/subtitles/apply`, {
            method: 'POST', body: JSON.stringify({ cues, mode: groupMode, maxSeconds }),
          });
          setProject(value.project);
          setSceneIndex(0);
          setBundle(null);
          setStatus(`${t.applied} · ${value.scenes?.length || 0} ${t.sceneCount} · ${t.generate}`);
          setGenerated(null);
        } catch (e) { setStatus(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, cues, groupMode, maxSeconds, projectId, t]);

      /* ---------- step 3: prompts ---------- */
      const loadBundle = useCallback(async () => {
        if (!projectId) return null;
        try {
          const value = await api(`/projects/${encodeURIComponent(projectId)}/prompt`, { method: 'POST', body: '{}' });
          setBundle(value.bundle || null);
          if (value.dir) setProjectDir(value.dir);
          return value.bundle || null;
        } catch (e) { setStatus(e.message || t.apiError); return null; }
      }, [api, projectId, t]);

      const copyText = useCallback(async (text, label) => {
        try { await navigator.clipboard.writeText(text); setStatus(`${t.copied}${label ? ` · ${label}` : ''}`); }
        catch { setStatus(text.slice(0, 120)); }
      }, [t]);

      const sendTask = useCallback((task) => {
        if (!task) return;
        if (tabActions?.applyToComposer) {
          try { tabActions.applyToComposer(task); setStatus(t.copied); return; } catch { /* clipboard fallback */ }
        }
        copyText(task);
      }, [copyText, tabActions, t]);

      const generateAnimation = useCallback(async () => {
        if (!projectId || !scenes.length) return;
        setBusy(true); setStatus(t.generatingTask);
        try {
          await persist(projectRef.current);
          const result = await loadBundle();
          if (!result) throw new Error(t.apiError);
          const seconds = scenes.reduce((sum, row) => sum + (Number(row.duration) || 0), 0);
          setGenerated({ ...result.config, scenes: scenes.length, seconds: seconds.toFixed(1) });
          sendTask(result.agentTask);
          setStatus(`${t.generated} · ${scenes.length} ${t.sceneCount} · ${fmt(seconds)}`);
        } catch (e) { setStatus(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, fmt, loadBundle, persist, projectId, scenes, sendTask, t]);

      const uploadStill = useCallback(async (file) => {
        if (!file || !projectId || !scene) return;
        setBusy(true); setStatus(t.running);
        try {
          const result = await api(`/projects/${encodeURIComponent(projectId)}/image?name=${encodeURIComponent(file.name)}`, {
            method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' },
          });
          const next = {
            ...projectRef.current,
            scenes: (projectRef.current.scenes || []).map((row, i) => (i === sceneIndex ? { ...row, image: result.image } : row)),
          };
          setProject(next);
          await persist(next);
          setStatus(t.saved);
        } catch (e) { setStatus(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, persist, projectId, scene, sceneIndex, t]);

      const render = useCallback(async (command) => {
        if (!projectId) return;
        setBusy(true); setError(''); setStatus(t.running);
        try {
          await api(`/projects/${encodeURIComponent(projectId)}`, { method: 'PUT', body: JSON.stringify(projectRef.current) });
          const value = await api(`/projects/${encodeURIComponent(projectId)}/render`, { method: 'POST', body: JSON.stringify({ command }) });
          setReport(value.report || null); setPreview(value.preview || null); setPreviewFrame(0);
          const last = value.events?.filter((e) => e.event === 'done').at(-1);
          setStatus(last?.ok === false || value.report?.ok === false ? t.qaFail : t.qaOk);
        } catch (e) { setError(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, projectId, t]);

      const scenePreview = preview?.scenes?.[sceneIndex] || null;
      const previewIndex = scenePreview ? Math.min(Math.max(0, previewFrame), Math.max(0, scenePreview.frames - 1)) : 0;
      const previewSrc = scenePreview ? fileUrl(`out/preview/${scenePreview.dir}/${String(previewIndex).padStart(4, '0')}.jpg`) : '';
      const artwork = previewSrc || fileUrl(scene?.image);

      // Play the rendered preview frames at the preview fps (10 by default).
      useEffect(() => {
        if (!playing || !scenePreview) return undefined;
        const fps = Number(preview?.fps) || 10;
        const last = Math.max(0, scenePreview.frames - 1);
        const timer = setInterval(() => {
          setPreviewFrame((frame) => (frame >= last ? 0 : frame + 1));
        }, Math.max(33, Math.round(1000 / fps)));
        return () => clearInterval(timer);
      }, [playing, scenePreview, preview?.fps]);
      const shortCues = cues.filter((cue) => cue.end - cue.start < 1.4).length;

      /* ---------- render ---------- */
      const header = h('div', { className: 'nms-head' },
        h('div', { className: 'nms-title' }, t.title),
        h('select', { className: 'nms-select', value: projectId, onChange: (e) => openProject(e.target.value) },
          projects.map((row) => h('option', { key: row.id, value: row.id }, row.title))),
        h('button', { className: 'nms-btn nms-btn-sm', disabled: busy, onClick: newProject }, t.newProject),
        h('button', { className: 'nms-btn nms-btn-sm', disabled: !projectId, onClick: openConsole, title: t.consoleHint }, `⧉ ${t.console}`),
      );

      const step1 = h('div', { className: 'nms-body' },
        h('div', { className: 'nms-panel' },
          h('h4', null, t.pickStyle),
          h('div', { className: 'nms-small' }, t.pickStyleHint),
        ),
        h('div', { className: 'nms-styles' }, styles.map((style) => h('button', {
          key: style.id, type: 'button',
          className: `nms-card${project?.style === style.id ? ' is-on' : ''}`,
          disabled: busy,
          onClick: () => chooseStyle(style.id),
        },
        style.thumb ? h('img', { src: style.thumb, alt: pick(style.label), loading: 'lazy' }) : null,
        h('div', { className: 'nms-swatch' }, (style.swatches || []).map((color) => h('i', { key: color, style: { background: color } }))),
        h('b', null, pick(style.label)),
        h('p', null, pick(style.tagline)),
        project?.style === style.id ? h('span', { className: 'nms-small' }, `✓ ${t.selected}`) : null,
        ))),
      );

      const configPanel = h('div', { className: 'nms-panel' },
        h('h4', null, t.configTitle),
        h('div', { className: 'nms-small' }, t.configHint),
        h('div', { className: 'nms-cfg' },
          h('div', null,
            h('label', { className: 'nms-small' }, t.aspect),
            h('div', { className: 'nms-aspects' },
              h('button', { type: 'button', className: `nms-btn${aspect === '16:9' ? ' is-on' : ''}`, disabled: busy, onClick: () => setAspect('16:9', 1920, 1080) }, '16:9'),
              h('button', { type: 'button', className: `nms-btn${aspect === '9:16' ? ' is-on' : ''}`, disabled: busy, onClick: () => setAspect('9:16', 1080, 1920) }, '9:16'))),
          h('div', null,
            h('label', { className: 'nms-small' }, t.actor),
            h('select', { className: 'nms-select', style: { maxWidth: 'none' }, value: gender, onChange: (e) => patchProject({ voice: { ...(project?.voice || {}), gender: e.target.value } }) },
              h('option', { value: 'male' }, t.male),
              h('option', { value: 'female' }, t.female))),
          h('div', null,
            h('label', { className: 'nms-small' }, t.refImage),
            project?.character_ref
              ? h('img', { className: 'nms-refimg', src: fileUrl(project.character_ref), alt: '' })
              : h('button', { className: 'nms-drop', type: 'button', disabled: busy, onClick: () => refImageRef.current?.click() }, t.refPick),
            project?.character_ref ? h('button', { className: 'nms-btn nms-btn-sm', onClick: () => patchProject({ character_ref: '' }) }, t.clear) : null,
            h('input', {
              ref: refImageRef, className: 'nms-file', type: 'file', accept: 'image/png,image/jpeg,image/webp',
              onChange: (e) => { uploadReference(e.target.files?.[0]); e.target.value = ''; },
            }))),
      );

      const audioPanel = h('div', { className: 'nms-panel' },
        h('h4', null, t.audioTitle),
        h('div', { className: 'nms-small' }, `${t.audioHint} ${actorLabel}`),
        audio?.file
          ? h('div', { className: 'nms-row' },
            h('span', { className: 'nms-chip' }, h('b', null, audio.name || 'audio'), h('em', null, audio.duration ? fmt(audio.duration) : '—')),
            h('button', { className: 'nms-btn nms-btn-sm', onClick: clearAudio }, t.clear),
          )
          : h('button', { className: 'nms-drop', type: 'button', onClick: () => audioRef.current?.click() }, t.audioDrop),
        audio?.file ? h('audio', { className: 'nms-audio', controls: true, src: fileUrl(audio.file) }) : null,
        h('input', {
          ref: audioRef, className: 'nms-file', type: 'file',
          accept: 'audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/aac,audio/ogg,audio/flac,.mp3,.wav,.m4a,.aac,.ogg,.flac',
          onChange: (e) => { uploadAudio(e.target.files?.[0]); e.target.value = ''; },
        }),
        audio?.file ? null : h('div', { className: 'nms-small' }, t.audioSkip),
      );

      const cueList = cues.length ? h('div', { className: 'nms-cues' }, cues.map((cue, index) => h('div', { key: index, className: 'nms-cue' },
        h('time', null, stamp(cue.start)),
        h('input', { className: 'nms-input', value: cue.text, onChange: (e) => editCue(index, e.target.value) }),
      ))) : null;

      const subtitlePanel = h('div', { className: 'nms-panel' },
        h('h4', null, t.srtTitle),
        h('div', { className: 'nms-small' }, t.srtHint),
        h('div', { className: 'nms-tabs' },
          h('button', { className: `nms-tab${srtMode === 'sentence' ? ' is-on' : ''}`, onClick: () => setSrtMode('sentence') }, t.tabSentence),
          h('button', { className: `nms-tab${srtMode === 'upload' ? ' is-on' : ''}`, onClick: () => setSrtMode('upload') }, t.tabUpload),
        ),
        srtMode === 'upload'
          ? h('button', { className: 'nms-drop', type: 'button', onClick: () => srtRef.current?.click() }, t.srtDrop)
          : h('div', { className: 'nms-panel', style: { padding: 0, border: 'none', background: 'transparent', gap: '6px' } },
            examples.length ? h('div', { className: 'nms-row' },
              h('span', { className: 'nms-small' }, `${t.example}：`),
              examples.map((example) => h('button', {
                key: example.id, type: 'button', className: 'nms-btn nms-btn-sm',
                onClick: () => { setSentence(example.text); setGranularity(example.maxChars >= 30 ? 'sentence' : 'clause'); setStatus(`${pick(example.label)} · ${t.genSrt}`); },
              }, pick(example.label)))) : null,
            h('label', { className: 'nms-small' }, t.sentenceLabel),
            h('textarea', {
              className: 'nms-area', value: sentence, placeholder: t.sentencePlaceholder,
              onChange: (e) => setSentence(e.target.value),
            }),
            h('div', { className: 'nms-row' },
              h('span', { className: 'nms-small' }, t.granularity),
              h('button', { type: 'button', className: `nms-tab${granularity === 'clause' ? ' is-on' : ''}`, onClick: () => setGranularity('clause') }, t.clause),
              h('button', { type: 'button', className: `nms-tab${granularity === 'sentence' ? ' is-on' : ''}`, onClick: () => setGranularity('sentence') }, t.sentenceMode),
              h('button', { className: 'nms-btn nms-btn-sm nms-btn-primary', disabled: busy || !sentence.trim(), onClick: generateSrt }, busy ? t.generating : (cues.length ? t.regen : t.genSrt)),
            ),
          ),
        h('input', {
          ref: srtRef, className: 'nms-file', type: 'file', accept: '.srt,text/plain',
          onChange: (e) => { uploadSrt(e.target.files?.[0]); e.target.value = ''; },
        }),
        cues.length ? h('div', { className: 'nms-row' },
          h('span', { className: 'nms-chip' }, `${cues.length} ${t.cues}`),
          h('span', { className: 'nms-chip' }, `${t.total} ${fmt(cues[cues.length - 1]?.end)}`),
          project?.subtitles?.file ? h('span', { className: 'nms-chip' }, project.subtitles.file.split('/').pop()) : null,
        ) : null,
        shortCues ? h('div', { className: 'nms-warn' }, `⚠ ${t.cueShort}`) : null,
        cueList,
      );

      const applyPanel = cues.length ? h('div', { className: 'nms-panel' },
        h('h4', null, t.applyTitle),
        h('div', { className: 'nms-small' }, t.applyHint),
        h('div', { className: 'nms-tabs' },
          h('button', { className: `nms-tab${groupMode === 'auto' ? ' is-on' : ''}`, onClick: () => setGroupMode('auto') }, t.modeAuto),
          h('button', { className: `nms-tab${groupMode === 'each' ? ' is-on' : ''}`, onClick: () => setGroupMode('each') }, t.modeEach),
        ),
        groupMode === 'auto' ? h('div', { className: 'nms-row' },
          h('span', { className: 'nms-small' }, t.maxSeconds),
          h('input', { className: 'nms-input', type: 'number', min: 2, max: 20, step: 1, value: maxSeconds, style: { width: '64px' }, onChange: (e) => setMaxSeconds(Number(e.target.value) || 6) }),
          h('span', { className: 'nms-small' }, t.seconds),
        ) : null,
        h('div', { className: 'nms-row' },
          h('button', { className: 'nms-btn nms-btn-primary', disabled: busy, onClick: applyScenes }, t.apply),
          h('button', { className: 'nms-btn', disabled: busy || !project, onClick: () => persist(projectRef.current) }, t.save),
        ),
      ) : null;

      const generatePanel = scenes.length ? h('div', { className: 'nms-panel' },
        h('h4', null, t.generate),
        h('div', { className: 'nms-small' }, `${aspect} · ${actorLabel} · ${project?.character_ref ? t.refImage : t.noRef} · ${scenes.length} ${t.sceneCount}。生成后由 $hand-drawn-follow-animation 完成绘画与出片。`),
        h('div', { className: 'nms-row' },
          h('button', { className: 'nms-btn nms-btn-primary', disabled: busy, onClick: generateAnimation }, t.generate),
          h('button', { className: 'nms-btn', disabled: busy || !scenes.length, onClick: () => render('plan') }, t.plan),
        ),
        generated ? h('div', { className: 'nms-done' }, `✓ ${t.generated} · ${generated.scenes} ${t.sceneCount} / ${generated.seconds}s · ${generated.aspect} · ${generated.voiceLabel}`) : null,
      ) : null;

      const sceneStrip = h('div', { className: 'nms-panel' },
        h('h4', null, t.scenesTitle, h('span', { className: 'nms-small' }, `${scenes.length} ${t.sceneCount}`)),
        h('div', { className: 'nms-scenes' }, scenes.map((row, index) => h('button', {
          key: row.id || index, type: 'button', className: 'nms-scene', 'aria-current': index === sceneIndex,
          title: row.title || `${index + 1}`, onClick: () => { setSceneIndex(index); setPreviewFrame(0); },
        }, row.image ? h('img', { src: fileUrl(row.image), alt: '' }) : null, h('span', null, row.title || `${index + 1}`)))),
        h('div', { className: `nms-canvas${aspect === '9:16' ? ' is-portrait' : ''}` }, artwork
          ? h('img', { src: artwork, alt: scene?.title || '' })
          : h('div', { className: 'nms-placeholder' }, t.noStill),
          h('div', { className: 'nms-safe' })),
        h('div', { className: 'nms-small' }, `底部 ${safePct}% 为字幕安全区`),
        preview && scenePreview ? h('div', { className: 'nms-row' },
          h('button', { className: 'nms-btn nms-btn-sm', disabled: previewFrame <= 0, onClick: () => setPreviewFrame((f) => Math.max(0, f - 1)) }, '‹'),
          h('button', { className: 'nms-btn nms-btn-sm', onClick: () => setPlaying((v) => !v), title: playing ? '暂停' : '播放' }, playing ? '⏸' : '▶'),
          h('input', {
            type: 'range', min: 0, max: Math.max(0, scenePreview.frames - 1), value: previewIndex,
            onChange: (e) => { setPlaying(false); setPreviewFrame(Number(e.target.value)); }, style: { flex: 1 },
          }),
          h('span', { className: 'nms-small' }, `${previewIndex + 1}/${scenePreview.frames} ${t.frame}`),
          h('button', { className: 'nms-btn nms-btn-sm', disabled: previewFrame >= scenePreview.frames - 1, onClick: () => setPreviewFrame((f) => Math.min(scenePreview.frames - 1, f + 1)) }, '›'),
        ) : null,
        scene ? h('div', { className: 'nms-row' },
          h('button', { className: 'nms-btn nms-btn-sm', disabled: busy, onClick: () => stillRef.current?.click() }, t.importStill),
          h('span', { className: 'nms-small' }, t.duration),
          h('input', {
            className: 'nms-input', type: 'number', min: 0.8, max: 60, step: 0.5, style: { width: '68px' },
            value: Math.round((scene.duration || 4) * 10) / 10,
            onChange: (e) => {
              const value = Number(e.target.value) || 0;
              const next = { ...project, scenes: (project.scenes || []).map((row, i) => (i === sceneIndex ? { ...row, duration: value } : row)) };
              draftRef.current = next;
              setProject(next);
            },
            onBlur: () => { const next = draftRef.current; draftRef.current = null; if (next) persist(next).catch(() => {}); },
          }),
          h('input', {
            ref: stillRef, className: 'nms-file', type: 'file', accept: 'image/png,image/jpeg,image/webp',
            onChange: (e) => { uploadStill(e.target.files?.[0]); e.target.value = ''; },
          }),
        ) : null,
      );

      const reportText = report
        ? JSON.stringify({ ok: report.ok, style: report.style, failures: report.failures, scene: report.scenes?.[sceneIndex] }, null, 2)
        : t.noReport;

      const footer = h('div', { className: 'nms-foot' },
        h('button', { className: 'nms-btn', disabled: busy || !project, onClick: () => persist(projectRef.current) }, t.save),
        h('button', { className: 'nms-btn', disabled: busy || !scenes.length, onClick: () => render('plan') }, t.plan),
        h('button', { className: 'nms-btn', disabled: busy || !scenes.length, onClick: () => render('preview') }, t.preview),
        h('button', { className: 'nms-btn nms-btn-primary', disabled: busy || !scenes.length, onClick: () => render('film') }, t.film),
      );

      const step2 = h('div', { className: 'nms-body' },
        configPanel,
        generatePanel,
        audioPanel,
        subtitlePanel,
        applyPanel,
        scenes.length ? h('details', { className: 'nms-details' },
          h('summary', null, `${t.advanced} · ${scenes.length} ${t.sceneCount}`),
          sceneStrip,
          scenes.some((row) => !row.image)
            ? h('div', { className: 'nms-warn' }, `⚠ ${scenes.filter((row) => !row.image).length} / ${scenes.length} ${t.missingStills}`)
            : null,
          h('details', { className: 'nms-details' },
            h('summary', null, `${t.qa}${report ? ` · ${report.ok ? '✓' : '⚠'}` : ''}`),
            h('pre', { className: 'nms-report' }, reportText),
          ),
          footer,
        ) : null,
        h('div', { className: 'nms-row' },
          h('button', { className: 'nms-btn', onClick: () => setStep(1) }, `← ${t.back}`),
        ),
      );

      return h('div', { className: 'nms-root' },
        h('style', null, CSS),
        header,
        error ? h('div', { className: 'nms-warn', role: 'alert' },
          `${t.apiError} ${error}`,
          h('button', { className: 'nms-btn nms-btn-sm', style: { marginLeft: '6px' }, onClick: () => setRetryNonce((n) => n + 1) }, t.retry),
        ) : null,
        project ? h(Stepper, { step, onPick: setStep, t }) : null,
        !project
          ? h('div', { className: 'nms-placeholder' }, t.empty)
          : step === 1 ? step1 : step2,
        h('div', { className: 'nms-status' }, status),
      );
    }

    return {
      inject: ['slots', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: KIND,
          title: () => language().title,
          guide: [{ id: 'editor', order: 42, icon: DrawingHandIcon, title: () => language().title, description: () => language().description }],
        }), 'naicha-motion: sidebar tab type');
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: ID }, Panel)), 'naicha-motion: sidebar panel');
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: ID }, () => h('span', null, `✍ ${language().title}`))), 'naicha-motion: sidebar tab title');
      },
    };
  },
});
