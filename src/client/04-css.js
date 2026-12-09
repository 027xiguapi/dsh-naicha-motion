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

