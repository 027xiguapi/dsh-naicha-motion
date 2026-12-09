/**
 * Remotion composition for the hand-drawn follow renderer.
 *
 * The Python engine reveals a still image pixel-by-pixel along a nib-locked
 * boustrophedon route. Here we reproduce the same *semantics* declaratively:
 * a still image is painted in as horizontal scan bands, top-to-bottom and
 * left-right/right-left alternating (boustrophedon), the frontier nib rides the
 * reveal edge, and the bottom caption-safe band stays untouched by art.
 *
 * All timing/geometry comes from the `plan` passed via inputProps, so plan /
 * preview / film share one deterministic source of truth.
 */
import React from 'react';
import {
  AbsoluteFill, Audio, Composition, Img, Sequence,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// Reveal a foreground in raster bands; each band paints L→R then R→L
// (boustrophedon). For normalized time t∈[0,1] return revealed fraction [0,1]
// and the frontier point {x,y} in normalized [0,1] coordinates.
function scanAt(t, bands) {
  const p = clamp(t, 0, 1);
  if (p <= 0) return { revealed: 0, x: 0, y: 0 };
  if (p >= 1) return { revealed: 1, x: 1, y: 1 };
  const scaled = p * bands;
  const band = Math.min(bands - 1, Math.floor(scaled));
  const within = scaled - band; // 0..1 inside this band
  const frac = band % 2 === 0 ? within : 1 - within;
  return {
    revealed: (band + within) / bands,
    x: clamp(frac, 0, 1),
    y: (band + 0.5) / bands,
  };
}

const PLACEHOLDER = {
  spec: { width: 1920, height: 1080, fps: 24 },
  totalFrames: 1,
  style: 'line-art',
  styles: {},
  captionSafeRatio: 0.24,
  scenes: [],
  audio: null,
};

function Scene({ scene, style, plan }) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const safe = plan.captionSafeRatio ?? 0.24;
  const artH = Math.round(height * (1 - safe));
  const bands = scene.bands || 16;
  const holdFrames = Math.round((scene.hold ?? 0.9) * fps);
  const drawFrames = Math.max(1, scene.frames - holdFrames);
  const t = clamp((frame - (scene.startFrame || 0)) / drawFrames, 0, 1);
  const { revealed, x, y } = scanAt(t, bands);
  const drawing = frame < scene.frames - 2 && t < 1;

  return React.createElement(
    AbsoluteFill,
    { style: { background: style.paper, overflow: 'hidden' } },
    // Paper grain overlay (subtle, deterministic).
    style.grain
      ? React.createElement('div', {
          key: 'grain',
          style: {
            position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.4,
            backgroundImage: style.grain, backgroundSize: '160px 160px',
          },
        })
      : null,
    // Art layer, clipped to the reveal frontier (boustrophedon bands).
    scene.image
      ? React.createElement(
          'div',
          {
            key: 'art',
            style: {
              position: 'absolute', left: 0, top: 0, width, height: artH,
              overflow: 'hidden',
              clipPath: `inset(0 ${Math.round((1 - revealed) * 100)}% 0 0)`,
            },
          },
          React.createElement(Img, {
            src: staticFile(scene.image),
            style: {
              width: '100%', height: '100%', objectFit: 'contain',
              mixBlendMode: style.blend || 'multiply',
              opacity: style.opacity ?? 1,
              filter: style.filter || 'none',
            },
          }),
        )
      : null,
    // Frontier nib: an ink dot that travels with the reveal edge (the "hand").
    drawing && revealed > 0
      ? React.createElement('div', {
          key: 'nib',
          style: {
            position: 'absolute',
            left: x * width,
            top: y * artH,
            width: Math.max(10, height * 0.045),
            height: Math.max(10, height * 0.045),
            marginLeft: -height * 0.022,
            marginTop: -height * 0.022,
            borderRadius: '50%',
            background: style.ink,
            opacity: 0.82,
            boxShadow: `0 0 0 ${Math.max(2, height * 0.006)}px ${style.paper}`,
          },
        })
      : null,
    // Bottom caption-safe band: art never enters here; caption composites on top.
    scene.caption
      ? React.createElement(
          'div',
          {
            key: 'caption',
            style: {
              position: 'absolute', left: 0, right: 0, top: artH, bottom: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: '0 8%', textAlign: 'center',
            },
          },
          React.createElement('div', {
            style: {
              color: style.captionColor,
              fontFamily: '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif',
              fontSize: Math.round(height * 0.032),
              lineHeight: 1.35, fontWeight: 500, whiteSpace: 'pre-wrap', maxWidth: '100%',
            },
          }, scene.caption),
        )
      : null,
  );
}

function Film({ plan }) {
  let cursor = 0;
  const nodes = [];
  for (const scene of plan.scenes) {
    const startFrame = cursor;
    cursor += scene.frames;
    nodes.push(
      React.createElement(
        Sequence,
        { key: scene.id, from: startFrame, durationInFrames: scene.frames },
        React.createElement(Scene, {
          scene: { ...scene, startFrame },
          style: plan.styles[plan.style],
          plan,
        }),
      ),
    );
  }
  // Narration audio sits on the root timeline and is muxed by renderMedia.
  if (plan.audio && plan.audio.src) {
    nodes.push(React.createElement(Audio, { key: 'audio', src: staticFile(plan.audio.src) }));
  }
  return React.createElement(AbsoluteFill, { style: { background: plan.styles[plan.style]?.paper || '#fff' } }, ...nodes);
}

const RemotionRoot = () => React.createElement(Composition, {
  id: 'NaichaFilm',
  component: Film,
  durationInFrames: PLACEHOLDER.totalFrames,
  fps: PLACEHOLDER.spec.fps,
  width: PLACEHOLDER.spec.width,
  height: PLACEHOLDER.spec.height,
  defaultProps: { plan: PLACEHOLDER },
  calculateMetadata: ({ props }) => ({
    durationInFrames: props.plan.totalFrames,
    fps: props.plan.spec.fps,
    width: props.plan.spec.width,
    height: props.plan.spec.height,
  }),
});

export default RemotionRoot;
