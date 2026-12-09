/**
 * Visual style profiles shared by the host prompt builder and the workbench UI.
 *
 * `id` is also the renderer style key (python/naicha_render.py -> STYLES), so a
 * style choice changes only the paint layer: route, timing and hand stay equal.
 * The prompt fragments describe medium / palette / shape language so ImageGen
 * produces stills that survive the nib-locked reveal.
 */
export const STYLES = [
  {
    id: 'line-art',
    label: { zh: '编辑式线稿', en: 'Editorial line art' },
    tagline: {
      zh: '单色墨线 + 纸纹，像杂志内页的编辑插画',
      en: 'Single-ink line work on paper grain, like a magazine editorial illustration',
    },
    swatches: ['#f7f3e9', '#1d1915', '#6b6259'],
    thumb: '/naicha/assets/style-line-art.svg',
    medium: '单色墨线手绘：暖白米色纸面，带极细纸纹颗粒；线条粗细有变化、收笔利落，允许少量方向一致的排线做阴影。',
    palette: '只用墨黑 #1D1915、纸色 #F7F3E9、一层 20% 灰调 #6B6259；不出现第二个色相。',
    shape: '编辑插画式的夸张比例与干净轮廓，留白克制，主体边缘清楚、内部结构可辨认。',
    composition: '单一视觉中心，主体占画面 45%–65%，四周留白，避免细节堆到画布边缘。',
    avoid: '不要渐变、不要 3D 渲染、不要彩色填色、不要照片质感、不要网格或方格、不要画框与投影。',
  },
  {
    id: 'poster',
    label: { zh: '复古海报插画', en: 'Retro poster illustration' },
    tagline: {
      zh: '四色丝网套印 + 网点颗粒，复古旅行海报气质',
      en: 'Four-colour screen print with halftone grain, vintage travel poster mood',
    },
    swatches: ['#f7f1e3', '#e2584a', '#2b395c', '#eebe5a'],
    thumb: '/naicha/assets/style-poster.svg',
    medium: '平涂丝网印刷风格：大面积纯色块、粗外轮廓、轻微套印错位与网点颗粒，纸面带做旧感。',
    palette: '限定五色：米黄 #F7F1E3、砖红 #E2584A、藏蓝 #2B395C、芥黄 #EEBE5A、松绿 #568A7A；色块之间硬边相接。',
    shape: '几何化块面归纳，装饰性构图，形体简化到 2–4 个色阶，允许轻微纸边破损。',
    composition: '对称或斜切的装饰性构图，主体居中偏上，色块分区明确，留出一块纯色底做呼吸。',
    avoid: '不要渐变过渡、不要写实光影、不要 3D、不要细碎线条、不要摄影质感。',
  },
  {
    id: 'clay',
    label: { zh: '3D 黏土风', en: 'Clay 3D' },
    tagline: {
      zh: '软陶定格质感，哑光表面与柔和体积光',
      en: 'Stop-motion clay look: matte surface, soft volumetric light',
    },
    swatches: ['#e8e2d8', '#c97b5a', '#8e9b8d', '#fffcf4'],
    thumb: '/naicha/assets/style-clay.svg',
    medium: '软陶／黏土定格质感：哑光表面、指压痕迹、边缘微圆，柔和高光与浅景深，像微距拍摄的手工模型。',
    palette: '奶油底 #E8E2D8、陶土 #C97B5A、抹茶 #8E9B8D、暖白 #FFFCF4；低饱和，单光源。',
    shape: '圆润体积感，形体厚实，部件之间有真实遮挡关系与柔和接触阴影。',
    composition: '主体居中，微距景深，背景是一块干净的奶油色台面，四周留出柔和阴影。',
    avoid: '不要硬边描线、不要平涂、不要金属反光、不要矢量感、不要文字或贴纸。',
  },
];

export const STYLE_IDS = STYLES.map((s) => s.id);

export function styleById(id) {
  return STYLES.find((s) => s.id === id) || STYLES[0];
}

/** Global constraints that keep a still renderable by the nib-locked reveal. */
export function globalRules(spec = {}, safeRatio = 0.24) {
  const width = Number(spec?.width) || 1920;
  const height = Number(spec?.height) || 1080;
  const aspect = width > height ? '16:9 横构图' : (width === height ? '1:1 方构图' : '9:16 竖构图');
  const safe = Math.round((Number(safeRatio) || 0.24) * 100);
  return [
    `画幅 ${aspect}（${width}×${height}），整体像一张完整的单幅插画，不要拼贴、不要分格、不要多视角。`,
    `画面下方 ${safe}% 是字幕安全区：主体与所有重要细节必须落在上方 ${100 - safe}%，安全区保持干净。`,
    '禁止任何文字、字母、数字、公式、签名、水印、logo、UI 元素；禁止出现手、笔、画板或人物持物动作。',
    '禁止边框、投影、暗角、纹理叠加噪点以外的装饰；主体与背景要有明确明度差，便于提取轮廓。',
  ];
}

/** Backwards-compatible 16:9 default; prompt.js uses globalRules(project.spec). */
export const GLOBAL_RULES = globalRules();

/** Common aspect presets; width/height feed both the renderer and the prompts. */
export const ASPECTS = [
  { id: '16:9', label: '16:9 横屏', width: 1920, height: 1080 },
  { id: '9:16', label: '9:16 竖屏', width: 1080, height: 1920 },
];

export function aspectOf(spec = {}) {
  const width = Number(spec?.width) || 1920;
  const height = Number(spec?.height) || 1080;
  return width > height ? '16:9' : (width === height ? '1:1' : '9:16');
}
