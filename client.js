// Client half of dsh-naicha-motion. Classic-script module loaded by DSH's ModuleLoader.
// GENERATED FILE — do not edit. Edit src/client/*.js then run `npm run build:client`.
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
        fill: 'none', stroke: '#539CFA', strokeWidth: 4,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
      h('path', {
        d: 'M16 24H9C6.23858 24 4 26.2386 4 29C4 31.7614 6.23858 34 9 34H39C41.7614 34 44 36.2386 44 39C44 41.7614 41.7614 44 39 44H18',
        stroke: '#539CFA', strokeWidth: 4,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
    );

    const COPY = {
      zh: {
        title: '手绘动画工作台', subtitle: '两步配置完直接生成，不用再翻提示页', project: '工程', newProject: '新建', newTitle: '手绘动画',
        step1: '选风格', step2: '口播 & 配置',
        saveHintTitle: '点一下即保存', saveHint: '预览图随风格实时切换，当前选择可见；三种风格共用同一套运动系统。',
        footNote: '静帧与渲染（可选）收在折叠面板里 · 画面调试用右上角的「调试台」',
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
        generate: '⚡ 生成动画', generateHint: '把任务直接交给 $hand-drawn-follow-animation', generated: '已生成动画任务', generatingTask: '正在生成动画…',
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
        title: 'Hand-drawn studio', subtitle: 'Two steps, then generate — no extra how-to pages', project: 'Project', newProject: 'New', newTitle: 'Untitled animation',
        step1: 'Style', step2: 'Narration & config',
        saveHintTitle: 'One click to save', saveHint: 'The preview updates per style and the current pick stays visible; all styles share one motion system.',
        footNote: 'Stills & render (optional) live in the fold · use the Console in the top-right for shot debugging',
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
        generate: '⚡ Generate animation', generateHint: 'Hand the task straight to $hand-drawn-follow-animation', generated: 'Animation task ready', generatingTask: 'Generating animation…',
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
.nms-root{
  --nms-accent:#c2705a; --nms-accent-2:#a55848; --nms-accent-ink:#fff;
  --nms-ok:#7fa878; --nms-warn:#d08a5a;
  --nms-fill:color-mix(in srgb,currentColor 6%,transparent);
  --nms-fill-2:color-mix(in srgb,currentColor 10%,transparent);
  --nms-line:color-mix(in srgb,currentColor 16%,transparent);
  --nms-line-2:color-mix(in srgb,currentColor 26%,transparent);
  --nms-radius:12px;
  height:100%;min-height:0;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:12px;color:inherit;font:12px/1.5 inherit;overflow:hidden
}
.nms-root *{box-sizing:border-box}
.nms-head{display:flex;gap:7px;align-items:flex-start;min-width:0}
.nms-heading{flex:1;min-width:0}
.nms-title{font-size:15px;font-weight:650;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.2px}
.nms-subtitle{font-size:11px;opacity:.6;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* Inputs: theme-adaptive via currentColor instead of the host's opaque white. */
.nms-select,.nms-input,.nms-area{font:inherit;color:inherit;background:var(--nms-fill);border:1px solid var(--nms-line-2);border-radius:9px;padding:7px 9px;min-width:0;width:100%;transition:border-color .15s,box-shadow .15s}
.nms-select option{background:#201c18;color:#f4ece2}
.nms-input:focus,.nms-area:focus,.nms-select:focus{outline:none;border-color:var(--nms-accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--nms-accent) 24%,transparent)}
.nms-input::placeholder,.nms-area::placeholder{opacity:.5}
.nms-select{max-width:132px;width:auto}
.nms-area{min-height:72px;resize:vertical;line-height:1.55;padding:10px}
.nms-btn{font:inherit;color:inherit;background:var(--nms-fill);border:1px solid var(--nms-line-2);border-radius:9px;padding:6px 11px;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s,transform .1s}
.nms-btn:hover:not(:disabled){background:var(--nms-fill-2);border-color:var(--nms-line-2)}
.nms-btn:active:not(:disabled){transform:translateY(1px)}
.nms-btn:disabled{opacity:.45;cursor:default}
.nms-btn-primary,.nms-aspects .is-on,.nms-tab.is-on{background:linear-gradient(180deg,var(--nms-accent),var(--nms-accent-2));color:var(--nms-accent-ink);border-color:var(--nms-accent-2);box-shadow:0 2px 8px color-mix(in srgb,var(--nms-accent) 28%,transparent)}
.nms-btn-primary:hover:not(:disabled){filter:brightness(1.07)}
.nms-btn-sm{padding:4px 8px;font-size:11px}
/* Stepper: segmented pills with a subtle connecting track. */
.nms-steps{display:flex;gap:8px;position:relative}
.nms-step{flex:1;display:flex;align-items:center;gap:8px;font:inherit;color:inherit;background:var(--nms-fill);border:1px solid var(--nms-line);border-radius:11px;padding:8px 10px;cursor:pointer;min-width:0;transition:background .15s,border-color .15s}
.nms-step:hover{border-color:var(--nms-line-2)}
.nms-step i{flex:0 0 auto;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:600;background:var(--nms-fill-2);color:inherit}
.nms-step span{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nms-step.is-on{border-color:var(--nms-accent-2);background:linear-gradient(180deg,var(--nms-accent),var(--nms-accent-2));color:var(--nms-accent-ink)}
.nms-step.is-on span{font-weight:600}
.nms-step.is-on i{background:color-mix(in srgb,var(--nms-accent-ink) 22%,transparent);color:var(--nms-accent-ink)}
.nms-step.is-done:not(.is-on){border-color:color-mix(in srgb,var(--nms-ok) 50%,transparent)}
.nms-step.is-done i{background:var(--nms-ok);color:#fff}
.nms-body{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px;padding-right:3px}
.nms-body::-webkit-scrollbar,.nms-cues::-webkit-scrollbar,.nms-report::-webkit-scrollbar{width:8px}
.nms-body::-webkit-scrollbar-thumb,.nms-cues::-webkit-scrollbar-thumb,.nms-report::-webkit-scrollbar-thumb{background:var(--nms-line-2);border-radius:8px}
/* Style cards: lifted surface, larger artwork, accent check. */
.nms-styles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}
.nms-card{display:flex;flex-direction:column;gap:7px;text-align:left;font:inherit;color:inherit;background:var(--nms-fill);border:1px solid var(--nms-line);border-radius:var(--nms-radius);padding:11px;cursor:pointer;transition:transform .14s,box-shadow .14s,border-color .14s}
.nms-card:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.14);border-color:var(--nms-line-2)}
.nms-card.is-on{border-color:var(--nms-accent);box-shadow:inset 0 0 0 1px var(--nms-accent),0 6px 18px color-mix(in srgb,var(--nms-accent) 16%,transparent)}
.nms-card b{font-size:13px}
.nms-card img{width:100%;height:108px;object-fit:contain;border-radius:9px;border:1px solid var(--nms-line);background:var(--nms-fill);display:block}
.nms-card p{margin:0;font-size:11px;opacity:.72;line-height:1.5}
.nms-cfg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}
.nms-cfg>div{display:flex;flex-direction:column;gap:6px;min-width:0}
.nms-aspects{display:flex;gap:5px}
.nms-aspects .nms-btn{flex:1;font-size:11px;padding:5px}
.nms-aspects .nms-btn:not(.is-on){background:var(--nms-fill);border-color:var(--nms-line-2)}
.nms-refimg{width:100%;max-height:92px;object-fit:contain;border-radius:9px;border:1px solid var(--nms-line)}
.nms-done{font-size:11px;background:color-mix(in srgb,var(--nms-ok) 16%,transparent);border:1px solid color-mix(in srgb,var(--nms-ok) 42%,transparent);border-radius:10px;padding:8px 10px}
.nms-swatch{display:flex;gap:4px;margin-top:1px}
.nms-swatch i{width:24px;height:8px;border-radius:3px;border:1px solid rgba(0,0,0,.08)}
.nms-panel{border:1px solid var(--nms-line);border-radius:var(--nms-radius);padding:12px;display:flex;flex-direction:column;gap:9px;background:linear-gradient(180deg,var(--nms-fill),transparent)}
.nms-panel h4{margin:0;font-size:12px;font-weight:650;display:flex;gap:6px;align-items:center;letter-spacing:.2px}
.nms-panel h4>i{width:5px;height:14px;border-radius:3px;background:var(--nms-accent);display:inline-block;flex:0 0 auto}
.nms-small{font-size:11px;opacity:.7;line-height:1.5}
.nms-drop{border:1px dashed var(--nms-line-2);border-radius:10px;padding:14px;text-align:center;font-size:11px;opacity:.9;cursor:pointer;background:var(--nms-fill);color:inherit;font-family:inherit;width:100%;transition:border-color .15s,color .15s,background .15s}
.nms-drop:hover{border-color:var(--nms-accent);color:var(--nms-accent);background:color-mix(in srgb,var(--nms-accent) 8%,transparent);opacity:1}
.nms-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.nms-chip{display:inline-flex;gap:6px;align-items:center;font-size:11px;background:var(--nms-fill-2);border:1px solid var(--nms-line);border-radius:999px;padding:3px 9px;max-width:100%}
.nms-chip em{font-style:normal;opacity:.6}
.nms-tabs{display:flex;gap:5px;flex-wrap:wrap}
.nms-tab{font:inherit;font-size:11px;background:var(--nms-fill);border:1px solid var(--nms-line-2);border-radius:999px;padding:4px 10px;cursor:pointer;color:inherit;transition:background .15s,border-color .15s}
.nms-tab:hover:not(.is-on){background:var(--nms-fill-2)}
.nms-cues{max-height:220px;overflow:auto;display:flex;flex-direction:column;gap:5px;padding-right:3px}
.nms-cue{display:grid;grid-template-columns:46px minmax(0,1fr);gap:6px;align-items:center}
.nms-cue time{font-size:10px;opacity:.62;font-variant-numeric:tabular-nums}
.nms-cue .nms-input{padding:5px 7px;font-size:11px}
.nms-prompt{font:11px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-word;background:var(--nms-fill);border:1px solid var(--nms-line);border-radius:9px;padding:9px;max-height:250px;overflow:auto;margin:0}
.nms-scenes{display:flex;gap:6px;overflow:auto;padding-bottom:2px}
.nms-scene{flex:0 0 96px;height:60px;border:1px solid var(--nms-line-2);border-radius:9px;background:var(--nms-fill);overflow:hidden;cursor:pointer;position:relative;padding:0;transition:outline-color .15s}
.nms-scene[aria-current=true]{outline:2px solid var(--nms-accent)}
.nms-scene img{width:100%;height:100%;object-fit:cover;display:block}
.nms-scene span{position:absolute;left:3px;bottom:2px;border-radius:4px;padding:0 4px;background:rgba(24,20,17,.82);color:#f4ece2;font-size:9px;max-width:86px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nms-canvas{position:relative;aspect-ratio:16/9;border:1px solid var(--nms-line);border-radius:10px;background:#f6f0e5;overflow:hidden;display:flex;align-items:center;justify-content:center}
.nms-canvas.is-portrait{aspect-ratio:9/16;height:300px;width:auto;align-self:center}
.nms-canvas img{max-width:100%;max-height:100%;object-fit:contain}
.nms-canvas .nms-safe{position:absolute;left:0;right:0;bottom:0;height:24%;border-top:1px dashed rgba(194,112,90,.75);background:rgba(194,112,90,.06);pointer-events:none}
.nms-placeholder{opacity:.55;text-align:center;padding:18px;font-size:11px}
.nms-foot{display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--nms-line);padding-top:9px}
.nms-file{display:none}
.nms-details{border:1px solid var(--nms-line);border-radius:10px;padding:8px 10px;background:var(--nms-fill)}
.nms-details summary{cursor:pointer;font-size:11px;opacity:.78;list-style:none;font-weight:600}
.nms-details summary::-webkit-details-marker{display:none}
.nms-report{font:10px/1.45 ui-monospace,monospace;white-space:pre-wrap;background:var(--nms-fill);border:1px solid var(--nms-line);border-radius:8px;padding:8px;max-height:180px;overflow:auto;margin:8px 0 0}
.nms-audio{width:100%;height:32px}
.nms-warn{color:var(--nms-warn);font-size:11px;background:color-mix(in srgb,var(--nms-warn) 12%,transparent);border:1px solid color-mix(in srgb,var(--nms-warn) 34%,transparent);border-radius:8px;padding:6px 9px}
/* Warm paper theme for the narration page — matches the guide artwork. Fixed ink on paper stays legible in both host themes. */
.nms-paper{color:#4a3a2d;background:linear-gradient(180deg,#fcf8f1,#f6eee1);border:1px solid #e6d9c6;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:11px;box-shadow:0 6px 22px rgba(90,60,40,.08)}
.nms-paper .nms-panel{background:#f5ede0;border-color:#e6d9c6;box-shadow:none}
.nms-paper .nms-panel h4{color:#4a3a2d}
.nms-paper .nms-small{color:#8b7963;opacity:1}
.nms-paper .nms-input,.nms-paper .nms-area,.nms-paper .nms-select{background:#fffdf8;color:#4a3a2d;border-color:#d9c9b2}
.nms-paper .nms-input:focus,.nms-paper .nms-area:focus,.nms-paper .nms-select:focus{border-color:#a55848;box-shadow:0 0 0 2px rgba(165,88,72,.2)}
.nms-paper .nms-select option{background:#fffdf8;color:#4a3a2d}
.nms-paper .nms-area{min-height:56px}
.nms-paper .nms-btn,.nms-paper .nms-tab{background:#fbf6ee;color:#4a3a2d;border-color:#d9c9b2}
.nms-paper .nms-btn:hover:not(:disabled),.nms-paper .nms-tab:hover:not(.is-on){background:#f3e8d8}
.nms-paper .nms-btn-primary,.nms-paper .nms-aspects .is-on,.nms-paper .nms-tab.is-on{background:linear-gradient(180deg,#b16551,#a55848);color:#fff;border-color:#a55848;box-shadow:0 2px 8px rgba(165,88,72,.25)}
.nms-paper .nms-aspects .nms-btn:not(.is-on){background:#fffdf8;color:#4a3a2d;border-color:#d9c9b2}
.nms-paper .nms-drop{background:#fbf7ef;color:#9a8871;border-color:#cdb99e}
.nms-paper .nms-drop:hover{border-color:#a55848;color:#a55848;background:#f7ece0}
.nms-paper .nms-chip{background:#efe3d1;color:#5c4838;border-color:#e2d3bd}
.nms-paper .nms-details{background:#f5ede0;border-color:#e6d9c6}
.nms-paper .nms-report,.nms-paper .nms-prompt{background:#fffdf8;border-color:#e2d3bd;color:#4a3a2d}
.nms-paper .nms-warn{color:#9c4e3e;background:rgba(165,88,72,.1);border-color:rgba(165,88,72,.32)}
.nms-paper .nms-done{color:#4a3a2d;background:rgba(127,168,120,.16);border-color:rgba(127,168,120,.45)}
.nms-paper .nms-scene span{background:rgba(74,58,45,.86);color:#fff}
.nms-paper>.nms-panel:first-child h4{font-size:13px}
.nms-cta{display:flex;align-items:center;width:100%;background:linear-gradient(180deg,#b16551,#9c4d3d);color:#fff;border:1px solid #9c4d3d;border-radius:14px;padding:12px 16px;cursor:pointer;text-align:left;box-shadow:0 4px 14px rgba(156,77,61,.3);transition:filter .15s,transform .1s}
.nms-cta:hover:not(:disabled){filter:brightness(1.06)}
.nms-cta:active:not(:disabled){transform:translateY(1px)}
.nms-cta:disabled{opacity:.55;cursor:default}
.nms-cta b{display:block;font-size:14px;letter-spacing:.3px}
.nms-cta span{display:block;font-size:11px;opacity:.82;margin-top:2px}
.nms-save-note{background:color-mix(in srgb,#c2705a 8%,transparent);border:1px solid color-mix(in srgb,#c2705a 24%,transparent);border-radius:10px;padding:8px 11px}
.nms-save-note b{display:block;font-size:12px;font-weight:600;color:var(--nms-accent-2)}
.nms-footnote{font-size:10px;opacity:.55;text-align:center;line-height:1.5}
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

    // Lightweight building blocks — a tiny in-file component kit so every
    // panel/button/field shares one look without pulling in a UI library.
    // (The DSH host loads this script with no bundler and only exposes React.)
    function Section(props) {
      const { title, hint, children } = props;
      const list = children == null ? [] : (Array.isArray(children) ? children : [children]);
      return h('section', { className: 'nms-panel' },
        title ? h('h4', null, h('i'), title) : null,
        hint ? h('div', { className: 'nms-small' }, hint) : null,
        ...list);
    }
    function Button(props) {
      const { primary, sm, children, ...rest } = props;
      const cls = `nms-btn${primary ? ' nms-btn-primary' : ''}${sm ? ' nms-btn-sm' : ''}${rest.className ? ' ' + rest.className : ''}`;
      const { className, ...dom } = rest;
      return h('button', { ...dom, type: dom.type || 'button', className: cls }, ...(Array.isArray(children) ? children : [children]));
    }
    function Tab(props) {
      const { on, children, ...dom } = props;
      return h('button', { ...dom, type: 'button', className: `nms-tab${on ? ' is-on' : ''}` }, children);
    }
    function Field(props) {
      const { label, children } = props;
      return h('div', null, h('label', { className: 'nms-small' }, label), children);
    }
    function Stepper(props) {
      const { step, onPick, t } = props;
      const items = [[1, t.step1], [2, t.step2]];
      return h('div', { className: 'nms-steps' }, items.map(([n, label]) => h('button', {
        key: n,
        type: 'button',
        className: `nms-step${step === n ? ' is-on' : ''}${step > n ? ' is-done' : ''}`,
        onClick: () => onPick(n),
      }, h('i', null, step > n ? '✓' : ['①', '②', '③'][n - 1] || String(n)), h('span', null, label))));
    }

    // ---- Presentational components ---------------------------------------
    // Pure render helpers. They receive values and callbacks via props and
    // hold no state of their own; Panel keeps all state, effects and actions.
    // This keeps each screen section readable on its own without a bundler.

    function Header(props) {
      const { t, busy, projectId, onNew, onConsole } = props;
      return h('div', { className: 'nms-head' },
        h('div', { className: 'nms-heading' },
          h('div', { className: 'nms-title' }, t.title),
          h('div', { className: 'nms-subtitle' }, t.subtitle),
        ),
        h(Button, { sm: true, disabled: busy, onClick: onNew }, t.newProject),
        h(Button, { sm: true, disabled: !projectId, onClick: onConsole, title: t.consoleHint }, `⧉ ${t.console}`),
      );
    }

    function StyleGallery(props) {
      const { t, styles, styleId, busy, pick, onPick } = props;
      return h('div', { className: 'nms-styles' }, styles.map((style) => h('button', {
        key: style.id, type: 'button',
        className: `nms-card${styleId === style.id ? ' is-on' : ''}`,
        disabled: busy,
        onClick: () => onPick(style.id),
      },
        style.thumb ? h('img', { src: style.thumb, alt: pick(style.label), loading: 'lazy' }) : null,
        h('div', { className: 'nms-swatch' }, (style.swatches || []).map((color) => h('i', { key: color, style: { background: color } }))),
        h('b', null, pick(style.label)),
        h('p', null, pick(style.tagline)),
        styleId === style.id ? h('span', { className: 'nms-small' }, `✓ ${t.selected}`) : null,
      )));
    }

    function StyleStep(props) {
      const { t, styles, styleId, busy, projectId, pick, onPick, onNext } = props;
      return h('div', { className: 'nms-body' },
        h('div', { className: 'nms-paper' },
          h('div', { className: 'nms-panel' },
            h('h4', null, t.pickStyle),
            h('div', { className: 'nms-small' }, t.pickStyleHint),
          ),
          h(StyleGallery, { t, styles, styleId, busy, pick, onPick }),
          h('div', { className: 'nms-save-note' },
            h('b', null, t.saveHintTitle),
            h('div', { className: 'nms-small' }, t.saveHint),
          ),
        ),
        h('div', { className: 'nms-footnote' }, t.footNote),
        h('div', { className: 'nms-row' },
          h(Button, { primary: true, disabled: busy || !projectId, onClick: onNext }, `${t.next} → ${t.step2}`),
        ),
      );
    }

    function ConfigSection(props) {
      const { t, aspect, gender, refImage, busy, fileUrl, refInputRef, onAspect, onGender, onRefPick, onRefClear, onRefUpload } = props;
      return h(Section, { title: t.configTitle, hint: t.configHint },
        h('div', { className: 'nms-cfg' },
          h(Field, { label: t.aspect },
            h('div', { className: 'nms-aspects' },
              h(Button, { className: aspect === '16:9' ? 'is-on' : '', disabled: busy, onClick: () => onAspect('16:9', 1920, 1080) }, '16:9'),
              h(Button, { className: aspect === '9:16' ? 'is-on' : '', disabled: busy, onClick: () => onAspect('9:16', 1080, 1920) }, '9:16'))),
          h(Field, { label: t.actor },
            h('select', { className: 'nms-select', style: { maxWidth: 'none' }, value: gender, onChange: (e) => onGender(e.target.value) },
              h('option', { value: 'male' }, t.male),
              h('option', { value: 'female' }, t.female))),
          h(Field, { label: t.refImage },
            refImage
              ? h('img', { className: 'nms-refimg', src: fileUrl(refImage), alt: '' })
              : h('button', { className: 'nms-drop', type: 'button', disabled: busy, onClick: onRefPick }, t.refPick),
            refImage ? h('button', { className: 'nms-btn nms-btn-sm', onClick: onRefClear }, t.clear) : null,
            h('input', {
              ref: refInputRef, className: 'nms-file', type: 'file', accept: 'image/png,image/jpeg,image/webp',
              onChange: (e) => { onRefUpload(e.target.files?.[0]); e.target.value = ''; },
            }))),
      );
    }

    function AudioSection(props) {
      const { t, audio, actorLabel, fileUrl, audioRef, onUpload, onClear } = props;
      return h(Section, { title: t.audioTitle, hint: `${t.audioHint} ${actorLabel}` },
        audio?.file
          ? h('div', { className: 'nms-row' },
            h('span', { className: 'nms-chip' }, h('b', null, audio.name || 'audio'), h('em', null, audio.duration ? fmt(audio.duration) : '—')),
            h('button', { className: 'nms-btn nms-btn-sm', onClick: onClear }, t.clear),
          )
          : h('button', { className: 'nms-drop', type: 'button', onClick: () => audioRef.current?.click() }, t.audioDrop),
        audio?.file ? h('audio', { className: 'nms-audio', controls: true, src: fileUrl(audio.file) }) : null,
        h('input', {
          ref: audioRef, className: 'nms-file', type: 'file',
          accept: 'audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/aac,audio/ogg,audio/flac,.mp3,.wav,.m4a,.aac,.ogg,.flac',
          onChange: (e) => { onUpload(e.target.files?.[0]); e.target.value = ''; },
        }),
        audio?.file ? null : h('div', { className: 'nms-small' }, t.audioSkip),
      );
    }

    function CueList(props) {
      const { cues, onEdit } = props;
      return h('div', { className: 'nms-cues' }, cues.map((cue, index) => h('div', { key: index, className: 'nms-cue' },
        h('time', null, stamp(cue.start)),
        h('input', { className: 'nms-input', value: cue.text, onChange: (e) => onEdit(index, e.target.value) }),
      )));
    }

    function SubtitleSection(props) {
      const { t, pick, srtMode, onSrtMode, srtRef, examples, sentence, onSentence, granularity,
        onGranularity, onExamplePick, busy, onGenerate, generateLabel, cues, onEditCue,
        shortCues, srtFile, onSrtUpload } = props;
      return h(Section, { title: t.srtTitle, hint: t.srtHint },
        h('div', { className: 'nms-tabs' },
          h(Tab, { on: srtMode === 'sentence', onClick: () => onSrtMode('sentence') }, t.tabSentence),
          h(Tab, { on: srtMode === 'upload', onClick: () => onSrtMode('upload') }, t.tabUpload),
        ),
        srtMode === 'upload'
          ? h('button', { className: 'nms-drop', type: 'button', onClick: () => srtRef.current?.click() }, t.srtDrop)
          : h('div', { className: 'nms-panel', style: { padding: 0, border: 'none', background: 'transparent', gap: '6px' } },
            examples.length ? h('div', { className: 'nms-row' },
              h('span', { className: 'nms-small' }, `${t.example}：`),
              examples.map((example) => h('button', {
                key: example.id, type: 'button', className: 'nms-btn nms-btn-sm',
                onClick: () => onExamplePick(example),
              }, pick(example.label)))) : null,
            h('label', { className: 'nms-small' }, t.sentenceLabel),
            h('textarea', {
              className: 'nms-area', value: sentence, placeholder: t.sentencePlaceholder,
              onChange: (e) => onSentence(e.target.value),
            }),
            h('div', { className: 'nms-row' },
              h('span', { className: 'nms-small' }, t.granularity),
              h(Tab, { on: granularity === 'clause', onClick: () => onGranularity('clause') }, t.clause),
              h(Tab, { on: granularity === 'sentence', onClick: () => onGranularity('sentence') }, t.sentenceMode),
              h(Button, { primary: true, sm: true, disabled: busy || !sentence.trim(), onClick: onGenerate }, generateLabel),
            ),
          ),
        h('input', {
          ref: srtRef, className: 'nms-file', type: 'file', accept: '.srt,text/plain',
          onChange: (e) => { onSrtUpload(e.target.files?.[0]); e.target.value = ''; },
        }),
        cues.length ? h('div', { className: 'nms-row' },
          h('span', { className: 'nms-chip' }, `${cues.length} ${t.cues}`),
          h('span', { className: 'nms-chip' }, `${t.total} ${fmt(cues[cues.length - 1]?.end)}`),
          srtFile ? h('span', { className: 'nms-chip' }, srtFile) : null,
        ) : null,
        shortCues ? h('div', { className: 'nms-warn' }, `⚠ ${t.cueShort}`) : null,
        cues.length ? h(CueList, { cues, onEdit: onEditCue }) : null,
      );
    }

    function ApplySection(props) {
      const { t, groupMode, onGroupMode, maxSeconds, onMaxSeconds, busy, onApply, onSave, canSave } = props;
      return h(Section, { title: t.applyTitle, hint: t.applyHint },
        h('div', { className: 'nms-tabs' },
          h(Tab, { on: groupMode === 'auto', onClick: () => onGroupMode('auto') }, t.modeAuto),
          h(Tab, { on: groupMode === 'each', onClick: () => onGroupMode('each') }, t.modeEach),
        ),
        groupMode === 'auto' ? h('div', { className: 'nms-row' },
          h('span', { className: 'nms-small' }, t.maxSeconds),
          h('input', { className: 'nms-input', type: 'number', min: 2, max: 20, step: 1, value: maxSeconds, style: { width: '64px' }, onChange: (e) => onMaxSeconds(Number(e.target.value) || 6) }),
          h('span', { className: 'nms-small' }, t.seconds),
        ) : null,
        h('div', { className: 'nms-row' },
          h(Button, { primary: true, disabled: busy, onClick: onApply }, t.apply),
          h(Button, { disabled: busy || !canSave, onClick: onSave }, t.save),
        ),
      );
    }

    function GenerateCta(props) {
      const { t, busy, canGenerate, onGenerate } = props;
      return h('button', {
        className: 'nms-cta', type: 'button', disabled: busy || !canGenerate,
        title: canGenerate ? '' : t.needScenes, onClick: onGenerate,
      },
        h('span', null,
          h('b', null, t.generate),
          h('span', null, t.generateHint),
        ),
      );
    }

    function StillStrip(props) {
      const { t, scenes, sceneIndex, onScenePick, aspect, fileUrl, artwork, scene, safePct,
        preview, scenePreview, previewFrame, previewIndex, playing, onFramePrev, onFrameNext, onTogglePlay, onScrub, controls } = props;
      return h('div', { className: 'nms-panel' },
        h('h4', null, h('i'), t.scenesTitle, h('span', { className: 'nms-small' }, `${scenes.length} ${t.sceneCount}`)),
        h('div', { className: 'nms-scenes' }, scenes.map((row, index) => h('button', {
          key: row.id || index, type: 'button', className: 'nms-scene', 'aria-current': index === sceneIndex,
          title: row.title || `${index + 1}`, onClick: () => onScenePick(index),
        }, row.image ? h('img', { src: fileUrl(row.image), alt: '' }) : null, h('span', null, row.title || `${index + 1}`)))),
        h('div', { className: `nms-canvas${aspect === '9:16' ? ' is-portrait' : ''}` }, artwork
          ? h('img', { src: artwork, alt: scene?.title || '' })
          : h('div', { className: 'nms-placeholder' }, t.noStill),
          h('div', { className: 'nms-safe' })),
        h('div', { className: 'nms-small' }, `底部 ${safePct}% 为字幕安全区`),
        preview && scenePreview ? h('div', { className: 'nms-row' },
          h('button', { className: 'nms-btn nms-btn-sm', disabled: previewFrame <= 0, onClick: onFramePrev }, '‹'),
          h('button', { className: 'nms-btn nms-btn-sm', onClick: onTogglePlay, title: playing ? '暂停' : '播放' }, playing ? '⏸' : '▶'),
          h('input', {
            type: 'range', min: 0, max: Math.max(0, scenePreview.frames - 1), value: previewIndex,
            onChange: (e) => onScrub(Number(e.target.value)), style: { flex: 1 },
          }),
          h('span', { className: 'nms-small' }, `${previewIndex + 1}/${scenePreview.frames} ${t.frame}`),
          h('button', { className: 'nms-btn nms-btn-sm', disabled: previewFrame >= scenePreview.frames - 1, onClick: onFrameNext }, '›'),
        ) : null,
        controls,
      );
    }

    function SceneControls(props) {
      const { t, scene, busy, stillRef, onStillPick, onStillUpload, duration, onDuration, onDurationCommit } = props;
      return scene ? h('div', { className: 'nms-row' },
        h('button', { className: 'nms-btn nms-btn-sm', disabled: busy, onClick: onStillPick }, t.importStill),
        h('span', { className: 'nms-small' }, t.duration),
        h('input', {
          className: 'nms-input', type: 'number', min: 0.8, max: 60, step: 0.5, style: { width: '68px' },
          value: duration,
          onChange: (e) => onDuration(Number(e.target.value) || 0),
          onBlur: onDurationCommit,
        }),
        h('input', {
          ref: stillRef, className: 'nms-file', type: 'file', accept: 'image/png,image/jpeg,image/webp',
          onChange: (e) => { onStillUpload(e.target.files?.[0]); e.target.value = ''; },
        }),
      ) : null;
    }

    function QaPanel(props) {
      const { t, report, reportText } = props;
      return h('details', { className: 'nms-details' },
        h('summary', null, `${t.qa}${report ? ` · ${report.ok ? '✓' : '⚠'}` : ''}`),
        h('pre', { className: 'nms-report' }, reportText),
      );
    }

    function RenderFooter(props) {
      const { t, busy, canSave, canRender, onSave, onPlan, onPreview, onFilm } = props;
      return h('div', { className: 'nms-foot' },
        h(Button, { disabled: busy || !canSave, onClick: onSave }, t.save),
        h(Button, { disabled: busy || !canRender, onClick: onPlan }, t.plan),
        h(Button, { disabled: busy || !canRender, onClick: onPreview }, t.preview),
        h(Button, { primary: true, disabled: busy || !canRender, onClick: onFilm }, t.film),
      );
    }

    function Panel(props) {
      const t = language();
      const tabInfo = typeof props.useTabInfo === 'function' ? props.useTabInfo() : null;
      const tabActions = tabInfo?.tab?.actions || null;
      const navigationProjectId = tabInfo?.tab?.navigation?.params?.projectId || '';
      const projectFromAddress = tabInfo?.tab?.navigation?.address?.match?.(/[?&]project=([^&]+)/)?.[1];

      const [projectId, setProjectId] = useState('');
      const [project, setProject] = useState(null);
      const [projectDir, setProjectDir] = useState('');
      const [styles, setStyles] = useState(FALLBACK_STYLES);
      const [step, setStep] = useState(1);
      const [busy, setBusy] = useState(false);
      const [, setStatus] = useState(t.ready);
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
        setStep(1); // always open on the style step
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

      /* ---------- render: compose pure view components ---------- */
      const header = h(Header, { t, busy, projectId, onNew: newProject, onConsole: openConsole });

      const step1 = h(StyleStep, {
        t, styles, styleId: project?.style, busy, projectId, pick,
        onPick: chooseStyle, onNext: () => setStep(2),
      });

      const configPanel = h(ConfigSection, {
        t, aspect, gender, refImage: project?.character_ref, busy, fileUrl, refInputRef: refImageRef,
        onAspect: setAspect,
        onGender: (value) => patchProject({ voice: { ...(project?.voice || {}), gender: value } }),
        onRefPick: () => refImageRef.current?.click(),
        onRefClear: () => patchProject({ character_ref: '' }),
        onRefUpload: uploadReference,
      });

      const audioPanel = h(AudioSection, {
        t, audio, actorLabel, fileUrl, audioRef,
        onUpload: uploadAudio, onClear: clearAudio,
      });

      const subtitlePanel = h(SubtitleSection, {
        t, pick, srtMode, onSrtMode: setSrtMode, srtRef, examples,
        sentence, onSentence: setSentence, granularity, onGranularity: setGranularity,
        onExamplePick: (example) => {
          setSentence(example.text);
          setGranularity(example.maxChars >= 30 ? 'sentence' : 'clause');
          setStatus(`${pick(example.label)} · ${t.genSrt}`);
        },
        busy, onGenerate: generateSrt,
        generateLabel: busy ? t.generating : (cues.length ? t.regen : t.genSrt),
        cues, onEditCue: editCue, shortCues,
        srtFile: project?.subtitles?.file ? project.subtitles.file.split('/').pop() : null,
        onSrtUpload: uploadSrt,
      });

      const applyPanel = cues.length ? h(ApplySection, {
        t, groupMode, onGroupMode: setGroupMode, maxSeconds, onMaxSeconds: setMaxSeconds,
        busy, onApply: applyScenes, canSave: !!project,
        onSave: () => persist(projectRef.current),
      }) : null;

      const generateCta = h(GenerateCta, { t, busy, canGenerate: scenes.length, onGenerate: generateAnimation });

      const sceneControls = scene ? h(SceneControls, {
        t, scene, busy, stillRef,
        onStillPick: () => stillRef.current?.click(), onStillUpload: uploadStill,
        duration: Math.round((scene.duration || 4) * 10) / 10,
        onDuration: (value) => {
          const next = { ...project, scenes: (project.scenes || []).map((row, i) => (i === sceneIndex ? { ...row, duration: value } : row)) };
          draftRef.current = next;
          setProject(next);
        },
        onDurationCommit: () => { const next = draftRef.current; draftRef.current = null; if (next) persist(next).catch(() => {}); },
      }) : null;

      const sceneStrip = h(StillStrip, {
        t, scenes, sceneIndex, onScenePick: (index) => { setSceneIndex(index); setPreviewFrame(0); },
        aspect, fileUrl, artwork, scene, safePct,
        preview, scenePreview, previewFrame, previewIndex, playing,
        onFramePrev: () => setPreviewFrame((f) => Math.max(0, f - 1)),
        onFrameNext: () => setPreviewFrame((f) => Math.min(scenePreview.frames - 1, f + 1)),
        onTogglePlay: () => setPlaying((v) => !v),
        onScrub: (value) => { setPlaying(false); setPreviewFrame(value); },
        controls: sceneControls,
      });

      const reportText = report
        ? JSON.stringify({ ok: report.ok, style: report.style, failures: report.failures, scene: report.scenes?.[sceneIndex] }, null, 2)
        : t.noReport;

      const footer = h(RenderFooter, {
        t, busy, canSave: !!project, canRender: scenes.length,
        onSave: () => persist(projectRef.current),
        onPlan: () => render('plan'), onPreview: () => render('preview'), onFilm: () => render('film'),
      });

      const step2 = h('div', { className: 'nms-body' },
        h('div', { className: 'nms-paper' },
          configPanel,
          audioPanel,
          subtitlePanel,
          applyPanel,
          generateCta,
          generated ? h('div', { className: 'nms-done' }, `✓ ${t.generated} · ${generated.scenes} ${t.sceneCount} / ${generated.seconds}s · ${generated.aspect} · ${generated.voiceLabel}`) : null,
          scenes.length ? h('details', { className: 'nms-details' },
            h('summary', null, `${t.advanced} · ${scenes.length} ${t.sceneCount}`),
            sceneStrip,
            scenes.some((row) => !row.image)
              ? h('div', { className: 'nms-warn' }, `⚠ ${scenes.filter((row) => !row.image).length} / ${scenes.length} ${t.missingStills}`)
              : null,
            h(QaPanel, { t, report, reportText }),
            footer,
          ) : null,
        ),
        h('div', { className: 'nms-row' },
          h(Button, { onClick: () => setStep(1) }, `← ${t.back}`),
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
