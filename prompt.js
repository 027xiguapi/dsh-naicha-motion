/**
 * Prompt builder: turns a project (style + scenes + audio/srt) into
 *   - one ImageGen still prompt per scene,
 *   - route/motion notes the renderer and the drawing skill both honour,
 *   - one ready-to-paste agent task that hands the work to the drawing skill.
 *
 * The structure follows the hand-drawn-follow-animation workflow: style anchor
 * first, scene content second, hard composition constraints last.
 */
import { aspectOf, globalRules, styleById } from './styles.js';

function clean(value, fallback = '') {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text || fallback;
}

function fmtSeconds(value) {
  const seconds = Number(value) || 0;
  return seconds ? `${seconds.toFixed(1)}s` : '未指定';
}

/** One scene's still prompt: style anchor -> content -> composition -> hard rules. */
export function buildScenePrompt(style, scene, index, total, spec = {}, safeRatio = 0.24) {
  const content = clean(scene.visual)
    || clean(scene.imagePrompt)
    || clean(scene.narration)
    || clean(scene.title)
    || `与第 ${index + 1} 个镜头叙事相关的单一视觉隐喻`;
  const ordered = Array.isArray(scene.regions) && scene.regions.length
    ? `按下列顺序组织可分离的物体，便于逐层绘制：${scene.regions
      .slice()
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map((region, i) => `${i + 1}. ${clean(region.name, `物体 ${i + 1}`)}`)
      .join('；')}。物体之间保持清晰间隙，不要互相穿插或融合。`
    : '物体之间保持清晰间隙，主体内部结构可辨认，便于沿轮廓落笔。';
  return [
    `【风格】${style.label.zh}。${style.medium}`,
    `【配色】${style.palette}`,
    `【形状语言】${style.shape}`,
    `【画面内容】${content}`,
    `【构图】${style.composition}${ordered}`,
    ...globalRules(spec, safeRatio).map((rule) => `【约束】${rule}`),
    `【禁止】${style.avoid}禁止出现多个画面版本或缩略图拼排。`,
    `【镜头】第 ${index + 1} / ${total} 镜。`,
  ].join('\n');
}

/** Route + timing notes; the renderer enforces them, the skill should not fight them. */
export function buildRouteNotes(scene, index) {
  const regions = Array.isArray(scene.regions) ? scene.regions : [];
  const order = regions.length
    ? regions.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map((region) => clean(region.name, '物体')).join(' → ')
    : '轮廓 → 内部结构';
  return [
    `绘制顺序：${order}；一个物体画完再进入下一个，不要中途跳笔。`,
    `路径策略：先扫边界再填内部，笔尖锁定显色（nib-locked），显色点与路径种子距离不超过 3 倍笔宽。`,
    `文字：本镜不出现任何文字；如后续加入书写组，按从上到下、从左到右成组完成后再抬笔。`,
    `时长：${fmtSeconds(scene.duration)}，结尾保留至少 0.8 秒无手完整定格。`,
  ].join('\n');
}

/**
 * @param {object} project normalised project (style/scenes/audio/subtitles)
 * @param {string} dir absolute project directory, used in the agent task
 */
export function buildPromptBundle(project, dir = '') {
  const style = styleById(project.style);
  const scenes = Array.isArray(project.scenes) ? project.scenes : [];
  const total = scenes.length || 1;
  const audio = project.audio || null;
  const subtitles = project.subtitles || null;
  const cues = Array.isArray(subtitles?.cues) ? subtitles.cues : [];
  const totalSeconds = Number(audio?.duration) || Number(subtitles?.duration) || scenes.reduce((sum, scene) => sum + (Number(scene.duration) || 0), 0);
  const spec = project.spec || {};
  const aspect = aspectOf(spec);
  const safeRatio = Number(project.caption_safe_ratio) || 0.24;
  const width = Number(spec.width) || 1920;
  const height = Number(spec.height) || 1080;
  const fps = Number(spec.fps) || 24;
  const characterRef = clean(project.character_ref);
  const gender = project.voice?.gender === 'female' ? 'female' : 'male';
  const actor = gender === 'female' ? '女生' : '男生';
  const voiceLabel = gender === 'female' ? '女声' : '男声';

  const rows = scenes.map((scene, index) => ({
    id: scene.id || `scene-${index + 1}`,
    index,
    title: clean(scene.title, `镜头 ${index + 1}`),
    duration: Number(scene.duration) || 0,
    image: scene.image || '',
    imagePrompt: buildScenePrompt(style, scene, index, total, spec, safeRatio),
    routeNotes: buildRouteNotes(scene, index),
    caption: clean(scene.caption_text || scene.narration),
  }));

  const styleAnchor = [
    `风格：${style.label.zh}（${style.id}）`,
    `媒介：${style.medium}`,
    `配色：${style.palette}`,
    `形状语言：${style.shape}`,
    `构图：${style.composition}`,
    `禁止：${style.avoid}`,
    `画幅：${aspect}（${width}×${height}）`,
    characterRef ? `人物参考：${characterRef}` : '人物参考：未上传，按风格定义自行设计人物',
    `主角：${actor}；配音：${voiceLabel}，与主角一致`,
  ].join('\n');

  const steps = [
    `1. 逐镜生成静帧：用 ImageGen 按下面的「静帧提示词」一镜一张，${aspect}，不要拼图；提示词里的约束不要删。`,
    `2. 落盘并写回工程：把图片存到工程 ${dir ? `${dir}/assets/` : 'assets/'}，再用 naicha_update_project 把 scenes[i].image 改成 "assets/<文件名>"。`,
    '3. 预检：运行 naicha_render command="plan"。ok:false 时按 failures 修静帧或 regions（例如主体压到字幕带、细节太碎导致路径种子过远），不要放宽阈值。',
    '4. 出片：plan 通过后运行 naicha_render command="film"，把 QA 摘要、失败项和成片路径回报给我。',
    audio?.file
      ? `5. 配音：工程已带用户音频 ${audio.file}（${fmtSeconds(audio.duration)}，${voiceLabel} / ${actor}）。成片保留该音轨，时间轴与 SRT 对齐，不要重新配音。`
      : `5. 配音：工程暂无音频。按 SRT 时间轴用 ${voiceLabel} 合成配音，性别与主角（${actor}）一致，再与成片合并。`,
  ];

  const agentTask = [
    `使用 $hand-drawn-follow-animation 的规范，把下面的中文口播制作成 ${aspect} 手绘跟随动画。`,
    characterRef
      ? `参考附图 ${characterRef} 的媒介、线条和配色，但重新设计人物、道具与构图。`
      : '参考所选风格的媒介、线条和配色，重新设计人物、道具与构图。',
    `主角是${actor}，配音性别与主角一致（${voiceLabel}）。`,
    '',
    `工程目录：${dir || '(插件 projects/<id>/)'}`,
    `工程标题：${clean(project.title, '未命名动画')}`,
    `风格：${style.label.zh}（renderer style=${style.id}）`,
    `画幅：${aspect}（${width}×${height} @ ${fps}fps），字幕安全区：底部 ${Math.round(safeRatio * 100)}%`,
    `人物参考图：${characterRef || '未上传'}`,
    `镜头数：${scenes.length}，总时长：${fmtSeconds(totalSeconds)}`,
    `音轨：${audio?.file ? `${audio.file}（${fmtSeconds(audio.duration)}，${voiceLabel}）` : '无，需合成'}`,
    `字幕：${cues.length ? `${cues.length} 条${subtitles?.file ? `（${subtitles.file}）` : ''}，来源：${subtitles?.source === 'upload' ? '用户上传 SRT' : subtitles?.source === 'demo' ? '演示工程' : '一句话生成'}` : '无'}`,
    '',
    '执行步骤：',
    ...steps,
    '',
    '各镜静帧提示词：',
    ...rows.map((row) => [
      '',
      `--- 镜头 ${row.index + 1} · ${row.title} · ${fmtSeconds(row.duration)} ---`,
      row.imagePrompt,
      '',
      '绘制与时间轴要求：',
      row.routeNotes,
    ].join('\n')),
  ].join('\n');

  return {
    style: { id: style.id, label: style.label, anchor: styleAnchor },
    scenes: rows,
    agentTask,
    config: { aspect, width, height, fps, safeRatio, characterRef, gender, actor, voiceLabel },
    srt: cues.length ? { count: cues.length, file: subtitles?.file || '', duration: totalSeconds } : null,
  };
}
