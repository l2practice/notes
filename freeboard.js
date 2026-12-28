/* Free Board: the fourth workspace, an endless board for handwriting, shapes, symbols and text.
   - One world, in pixels. Strokes, shapes, symbols and text boxes keep fixed pixel positions (the way the artwrite Interactive
     Board keeps its text boxes at left/top in px), so a board looks the same on a phone, an iPad and a wide screen: only the
     view moves (drag, wheel, two fingers) and zooms (+/-, pinch, Ctrl + wheel). There is no edge in any direction.
   - Pen, highlighter, eraser, shapes and symbols are the Annotation tools: the same stroke format and the same geometry
     (shapePaths, drawStroke, drawSym, recognize, smoothStroke, erasePieces, makeShape, the shape and symbol panels).
   - A board is a library entry of kind 'board': its strokes are ink[1] and its text boxes are notes, so it syncs to Google Drive
     the same way the notes and drawings of a document do.
   - The floating toolbar follows Fragma UI's Satin Palette, with its Optic glass (MIT License, Copyright (c) 2026 Fragma UI contributors). */
(() => {
  'use strict';
  const view = document.getElementById('freeboardView'); if (!view) return;
  if (typeof shapePaths !== 'function' || typeof drawStroke !== 'function') return;   // the Annotation tools must be there

  /* ---------- look ---------- */
  const css = `
#freeboardView:not(.hidden){position:fixed;inset:0;z-index:150;display:flex;flex-direction:column;background:#fff9f4;color:#252b39;font-family:"Be Vietnam Pro","Inter",system-ui,sans-serif}
#freeboardView .fb-bar{height:46px;flex:none;display:flex;align-items:center;gap:8px;padding:0 10px;background:#fffaf5;border-bottom:1px solid #eadfd6;position:relative;z-index:3}
#freeboardView .fb-bar .fb-brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px;white-space:nowrap}
#freeboardView .fb-bar .fb-brand svg{width:20px;height:20px;fill:none;stroke:#364bfe;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#freeboardView .fb-bar .fb-gap{flex:1}
#freeboardView .fb-bar button.fb-b{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;border:1px solid #e4d9cf;border-radius:999px;background:#fff;font:inherit;font-size:13px;font-weight:600;color:#252b39;cursor:pointer;flex:none}
#freeboardView .fb-bar button.fb-b:hover{background:#fbf1ea}
#freeboardView .fb-bar button.fb-b svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
@container (max-width:640px){#freeboardView .fb-bar button.fb-tb span{display:none}#freeboardView .fb-bar button.fb-tb{padding:0 9px}}
#freeboardView .fb-bar button.fb-b.fb-primary{background:#252b39;border-color:#252b39;color:#fff}
#freeboardView .fb-bar button.fb-b.fb-primary:hover{background:#3a4152}
#freeboardView .fb-name{min-width:60px;max-width:min(46vw,420px);height:32px;border:1px solid transparent;border-radius:10px;padding:0 8px;background:transparent;font:inherit;font-size:15px;font-weight:700;color:inherit;text-overflow:ellipsis}
#freeboardView .fb-name:hover{border-color:#eadfd6}#freeboardView .fb-name:focus{outline:none;border-color:#364bfe;background:#fff}
#freeboardView .fb-saved{font-size:12px;color:#8a7f78;white-space:nowrap}
#freeboardView[data-mode="list"] .fb-ed,#freeboardView[data-mode="board"] .fb-li{display:none!important}
@media (max-width:560px){#freeboardView .fb-bar .fb-b span,#freeboardView .fb-saved{display:none}#freeboardView .fb-bar .fb-b{padding:0 9px}}

/* the list of boards */
#freeboardView .fb-list{flex:1;min-height:0;overflow:auto;padding:22px clamp(14px,4vw,40px) 40px;background:radial-gradient(#593c4930 .75px,transparent 1px) 0 0/13px 13px,linear-gradient(135deg,#fff9f4,#f4e6e8)}
#freeboardView .fb-list h2{margin:0 0 4px;font:italic 600 clamp(24px,4vw,34px)/1.1 "Fraunces",Georgia,serif;letter-spacing:-.02em}
#freeboardView .fb-list p.fb-sub{margin:0 0 18px;color:#6f6660;font-size:14px}
#freeboardView .fb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(220px,100%),1fr));gap:16px}
#freeboardView .fb-card{position:relative;display:flex;flex-direction:column;border-radius:18px;background:#fff;border:1px solid #eadfd6;box-shadow:0 8px 22px -14px #593c4966;overflow:hidden;cursor:pointer;text-align:left;font:inherit;color:inherit;padding:0;transition:transform .18s cubic-bezier(.16,.67,.32,1),box-shadow .18s}
#freeboardView .fb-card:hover{transform:translateY(-2px);box-shadow:0 14px 30px -14px #593c4988}
#freeboardView .fb-card canvas{display:block;width:100%;aspect-ratio:16/10;background:radial-gradient(#593c4924 .6px,transparent .9px) 0 0/9px 9px,linear-gradient(135deg,#fffbf7,#f8eeef)}
#freeboardView .fb-card .fb-ct{display:flex;align-items:center;gap:8px;padding:10px 8px 10px 14px}
#freeboardView .fb-card .fb-ct b{flex:1;min-width:0;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#freeboardView .fb-card .fb-ct small{display:block;font-size:12px;color:#8a7f78;font-weight:500;margin-top:2px}
#freeboardView .fb-card .fb-more{width:32px;height:32px;border-radius:50%;border:0;background:none;display:grid;place-items:center;color:#6f6660;cursor:pointer;flex:none}
#freeboardView .fb-card .fb-more:hover{background:#f4ece6}
#freeboardView .fb-card .fb-more svg{width:18px;height:18px;fill:currentColor}
#freeboardView .fb-new{display:grid;place-items:center;align-content:center;gap:8px;min-height:clamp(120px,22vw,180px);border:2px dashed #d9c9bd;background:#fffaf699;color:#364bfe;font-weight:700;font-size:14px;box-shadow:none}
#freeboardView .fb-new span.fb-plus{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:#364bfe;color:#fff;box-shadow:inset 0 -2px 3px #0003,inset 0 1px 1px #fff8}
#freeboardView .fb-new svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
#freeboardView .fb-menu{position:fixed;z-index:200;min-width:170px;padding:6px;border-radius:14px;background:#fff;border:1px solid #eadfd6;box-shadow:0 14px 40px #2a1e1430}
#freeboardView .fb-menu button{all:unset;box-sizing:border-box;display:block;width:100%;padding:9px 12px;border-radius:9px;font-size:14px;font-weight:600;cursor:pointer}
#freeboardView .fb-menu button:hover{background:#f6efe9}#freeboardView .fb-menu button.fb-del{color:#c23a2f}

/* the board */
#freeboardView .fb-stage{flex:1;min-height:0;position:relative;overflow:hidden;container-type:size;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
  background:radial-gradient(#593c4938 .75px,transparent 1px) 0 0/13px 13px,linear-gradient(135deg,#fff9f4,#f4e6e8);cursor:crosshair}
#freeboardView .fb-stage[data-cur="hand"],#freeboardView .fb-stage.panning{cursor:grab}
#freeboardView .fb-stage.dragging{cursor:grabbing}
#freeboardView .fb-stage[data-cur="select"]{cursor:default}
#freeboardView .fb-stage[data-cur="text"]{cursor:text}
#freeboardView .fb-stage canvas.fb-c{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
#freeboardView .fb-stage canvas.fb-hl{opacity:.5;mix-blend-mode:multiply}
#freeboardView .fb-world{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0;pointer-events:none}
#freeboardView .fb-note{position:absolute;white-space:pre-wrap;overflow-wrap:break-word;width:max-content;min-width:1em;line-height:1.35;font-family:"Be Vietnam Pro","Inter",system-ui,sans-serif;font-weight:500;outline:none;padding:2px 4px;border-radius:4px;cursor:text;-webkit-user-select:text;user-select:text}
#freeboardView .fb-note:not([contenteditable="true"]),#freeboardView .fb-note:not([contenteditable="true"]) *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;}   /* only a box being typed in takes a long press as text */
#freeboardView .fb-stage[data-cur="text"] .fb-note,#freeboardView .fb-note[contenteditable="true"]{pointer-events:auto}
#freeboardView .fb-stage[data-cur="text"] .fb-note:hover{box-shadow:0 0 0 calc(1px / var(--z,1)) #364bfe66}
#freeboardView .fb-note[contenteditable="true"]:focus{box-shadow:0 0 0 calc(1.5px / var(--z,1)) #364bfe;background:#ffffffb8}
#freeboardView .fb-note:empty::before{content:"Type here";opacity:.4}

/* Satin Palette: the floating glass toolbar */
#freeboardView .fb-tools{position:absolute;left:50%;bottom:max(12px,env(safe-area-inset-bottom));translate:-50% 0;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;width:max-content;max-width:calc(100cqw - 16px);box-sizing:border-box;isolation:isolate;padding:5px;border-radius:50px;z-index:4;color:#252b39}
#freeboardView .fb-tools.wrapped{border-radius:28px}
#freeboardView .fb-ui button:where(:not(.fb-pb button)){font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent}
#freeboardView .fb-ui button:focus-visible,#freeboardView .fb-ui input:focus-visible{outline:2px solid #3885ff;outline-offset:2px}
#freeboardView .fb-tools button{width:clamp(38px,4.2cqw,50px);height:45px;border-radius:24px;transition:background .2s}
#freeboardView .fb-tools button:hover{background:#fff5}
#freeboardView .fb-tools button:disabled{opacity:.36;cursor:default}
#freeboardView .fb-tools button svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#freeboardView .fb-tools button.fb-t[aria-pressed="true"]{background:#252b39;color:#fff;box-shadow:inset 0 -2px 3px #0005,inset 0 1px 1px #fff4}
#freeboardView .fb-tools .fb-sep{width:1px;height:26px;background:#252b3922;margin:0 4px}
#freeboardView .fb-tools i{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;color:white;box-shadow:inset 0 -2px 3px #0003,inset 0 1px 1px white;transition:scale .32s cubic-bezier(.3,1.6,.4,1)}
#freeboardView .fb-tools i svg{width:15px;height:15px;stroke-width:3;opacity:0;transition:opacity .2s}
#freeboardView .fb-tools [aria-pressed="true"] i{scale:1.26}
#freeboardView .fb-tools [aria-pressed="true"] i svg{opacity:1}
#freeboardView .fb-tools .fb-own i{background:conic-gradient(#fe423c,#ffb000,#3ccf5a,#28b8ff,#364bfe,#b04cff,#fe423c)}
#freeboardView .fb-tools .fb-own input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
#freeboardView .fb-tools .fb-wbtn b{display:block;border-radius:50%;background:currentColor;min-width:3px;min-height:3px}
#freeboardView .fb-tools .fb-t.fb-finger[aria-pressed="true"]{background:#364bfe}

/* pop-ups above the toolbar: thickness, shapes, symbols */
#freeboardView .fb-pop{position:absolute;z-index:5;background:#fffffff2;-webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%);border:1px solid #eadfd6;border-radius:20px;box-shadow:0 18px 44px -12px #2a1e1440;color:#252b39}
#freeboardView .fb-pop[hidden]{display:none}
#freeboardView .fb-wpop{left:50%;translate:-50% 0;bottom:calc(var(--tbh,56px) + 22px);padding:12px 16px;display:flex;flex-direction:column;align-items:stretch;gap:10px;font-size:13px;font-weight:600}
#freeboardView .fb-wpop .fb-wrow{display:flex;align-items:center;gap:12px}
#freeboardView .fb-wpop .fb-smooth{justify-content:space-between;border-top:1px solid #252b3914;padding-top:10px}
#freeboardView .fb-wpop .fb-smooth[hidden]{display:none}
#freeboardView .fb-segs{display:inline-flex;background:#252b390d;border-radius:11px;padding:3px;gap:2px}
#freeboardView .fb-segs button{font:inherit;font-size:12.5px;font-weight:600;border:0;background:none;color:inherit;border-radius:8px;padding:6px 11px;min-height:32px;cursor:pointer}
#freeboardView .fb-segs button.cur{background:#fff;box-shadow:0 1px 3px #0002}
#freeboardView .fb-wpop input{width:min(240px,52vw);height:32px;margin:0;accent-color:#252b39;touch-action:none;cursor:pointer}
#freeboardView .fb-panel{right:14px;top:14px;width:min(320px,calc(100% - 28px));max-height:calc(100% - var(--tbh,56px) - 48px);display:flex;flex-direction:column;overflow:hidden}
#freeboardView .fb-panel .fb-ph{display:flex;align-items:center;justify-content:space-between;padding:10px 10px 6px 16px;font-weight:700;font-size:14px}
#freeboardView .fb-panel .fb-ph button{width:30px;height:30px;border-radius:50%}
#freeboardView .fb-panel .fb-ph button:hover{background:#f4ece6}
#freeboardView .fb-panel .fb-ph svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
#freeboardView .fb-panel .fb-pb{overflow:auto;padding:0 12px 12px;overscroll-behavior:contain;flex:1;min-height:0}
#freeboardView .fb-panel .fb-ph{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
#freeboardView .fb-panel.fb-dragging .fb-ph{cursor:grabbing}
#freeboardView .fb-panel .fb-phb{display:flex;gap:2px}
#freeboardView .fb-panel .fb-grip{position:absolute;right:3px;bottom:3px;width:18px;height:18px;cursor:nwse-resize;touch-action:none;border-radius:0 0 16px 0;background:linear-gradient(135deg,transparent 52%,#c9bcb1 52%,#c9bcb1 60%,transparent 60%,transparent 70%,#c9bcb1 70%,#c9bcb1 78%,transparent 78%)}
#freeboardView .fb-panel.fb-min{height:auto !important;min-height:0}
#freeboardView .fb-panel.fb-min .fb-pb,#freeboardView .fb-panel.fb-min .fb-grip{display:none}
#freeboardView .fb-panel.fb-placed{right:auto;bottom:auto;max-height:none}
#freeboardView .fb-stage[data-cur="geo"]{cursor:crosshair}
#freeboardView .fb-msec{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0 2px;padding-top:8px;border-top:1px solid #0000000f}
#freeboardView .fb-msec .fb-mh{font:600 11px/1 "Be Vietnam Pro",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#7b6a5c;margin-right:4px}
#freeboardView .fb-panel .fb-msec .shape-btn{width:auto;height:38px;border-radius:10px;padding:0 10px;gap:6px;display:inline-flex;align-items:center;font:500 12.5px "Be Vietnam Pro",system-ui,sans-serif;color:inherit}
#freeboardView .fb-panel .fb-msec .shape-btn svg{width:26px;height:26px;flex:none}
#freeboardView .fb-ghint{position:sticky;top:0;z-index:1;margin:0 -12px 6px;padding:7px 14px;font-size:12.5px;line-height:1.4;color:#5b4a3e;background:#fbf4ee;border-block:1px solid #efe4da}
#freeboardView .fb-ghint.err{color:#b4261b;background:#fdeceb}
#freeboardView .fb-gsec{padding:6px 0 8px;border-bottom:1px solid #efe6de}
#freeboardView .fb-gsec:last-child{border-bottom:0}
#freeboardView .fb-gh{font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#8a7768;margin:2px 0 6px}
#freeboardView .fb-gchips{display:flex;flex-wrap:wrap;gap:5px}
#freeboardView .fb-panel .fb-gc{min-width:0;height:30px;padding:0 9px;font-size:12.5px;font-weight:600}
#freeboardView .fb-gopts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:8px;font-size:12.5px;color:#4b3f36}
#freeboardView .fb-gopts label{display:flex;align-items:center;gap:5px}
#freeboardView .fb-gopts span{display:flex;align-items:center;gap:4px}
#freeboardView .fb-gopts .fb-gc{height:26px;padding:0 8px}
#freeboardView .fb-gin{display:flex;gap:6px;margin-top:8px}
#freeboardView .fb-gin input{flex:1;min-width:0;height:34px;border:1px solid #e3d8ce;border-radius:9px;padding:0 10px;font:500 13.5px/1 "Be Vietnam Pro",system-ui,sans-serif;background:#fff;color:#252b39}
#freeboardView .fb-grange{margin-top:7px;font-size:12.5px;color:#4b3f36}
#freeboardView .fb-grange input{width:46px;height:26px;border:1px solid #e3d8ce;border-radius:7px;padding:0 6px;font-size:12.5px;margin:2px 0}
#freeboardView .fb-gnote{margin-top:7px;font-size:11.5px;line-height:1.45;color:#8a7768}
#freeboardView .fb-panel .shape-btn{width:38px;height:38px}
#freeboardView .fb-panel .sym-chip{border-color:#e7ded6;background:#fff;color:#252b39;transition:transform .18s cubic-bezier(.3,1.6,.5,1),background .15s,box-shadow .15s}
#freeboardView .fb-panel .sym-chip.ring{border-color:#252b39}
#freeboardView .fb-panel .sym-chip.cur{background:#252b39;border-color:#252b39;color:#fff;transform:scale(1.12);box-shadow:0 4px 12px #252b3940}
#freeboardView .fb-panel .shape-btn.cur,#freeboardView .fb-panel .ls-btn.cur{background:#252b39;color:#fff;box-shadow:0 3px 10px #252b3933}
#freeboardView .fb-panel .ls-btn.pill{font-size:12px;font-weight:600;padding:0 6px;white-space:nowrap}
@container (max-width:640px){
  #freeboardView .fb-panel{left:8px;right:8px;top:auto;width:auto;bottom:calc(var(--tbh,56px) + 20px);max-height:min(46%,380px)}
}

/* selection actions, text box actions */
#freeboardView .fb-selbar,#freeboardView .fb-notebar{position:absolute;z-index:4;display:flex;gap:2px;padding:4px;border-radius:16px;background:#252b39;color:#fff;box-shadow:0 10px 26px -8px #0006}
#freeboardView .fb-selbar[hidden],#freeboardView .fb-notebar[hidden]{display:none}
#freeboardView .fb-selbar button[hidden]{display:none}
#freeboardView .fb-selbar button,#freeboardView .fb-notebar button{height:34px;min-width:34px;padding:0 10px;border-radius:12px;font-size:13px;font-weight:600;gap:6px}
#freeboardView .fb-selbar button:hover,#freeboardView .fb-notebar button:hover{background:#ffffff1f}
#freeboardView .fb-selbar svg,#freeboardView .fb-notebar svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

/* minimap (bottom left, as in Mind maps) and zoom (bottom right) */
#freeboardView .fb-mini{position:absolute;left:14px;bottom:14px;width:200px;height:130px;border-radius:14px;background:#fffffff0;border:1px solid #e6d8cd;box-shadow:0 8px 22px -10px #2a1e1440;z-index:3;cursor:pointer;touch-action:none}
#freeboardView .fb-zoom{position:absolute;right:14px;bottom:14px;display:flex;align-items:center;gap:2px;padding:4px;border-radius:16px;background:#fffffff0;border:1px solid #e6d8cd;box-shadow:0 8px 22px -10px #2a1e1440;z-index:3}
#freeboardView .fb-zoom button{width:34px;height:34px;border-radius:11px;color:#252b39}
#freeboardView .fb-zoom button:hover{background:#f4ece6}
#freeboardView .fb-zoom button svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
#freeboardView .fb-zoom .fb-zl{width:auto;min-width:50px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums}
#freeboardView .fb-stage.fb-raise .fb-mini,#freeboardView .fb-stage.fb-raise .fb-zoom{bottom:calc(var(--tbh,56px) + 22px)}
@container (max-width:560px){#freeboardView .fb-mini{width:132px;height:86px;left:8px}#freeboardView .fb-zoom{right:8px}#freeboardView .fb-zoom .fb-fit{display:none}}
#freeboardView .fb-empty{position:absolute;left:50%;top:40%;translate:-50% -50%;text-align:center;color:#8a7f78;pointer-events:none;font-size:14px;line-height:1.5;transition:opacity .3s}
#freeboardView .fb-empty b{display:block;font:italic 600 24px/1.2 "Fraunces",Georgia,serif;color:#593c49;margin-bottom:4px}
@media (prefers-reduced-motion:reduce){#freeboardView *,#freeboardView *::before,#freeboardView *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;
  const st0 = document.createElement('style'); st0.textContent = css; document.head.append(st0);

  const I = {
    geo: '<circle cx="12" cy="5.2" r="1.9"/><path d="M11 7 5.5 20M13 7l5.5 13"/><path d="M6.8 15.6c3.3 1.7 7.1 1.7 10.4 0"/>',
    board: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 15.5c1.6-4.2 3.4-.6 5-3.6s3.2-2.1 4.6.4"/><circle cx="16.3" cy="7.7" r="1.4"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    hl: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    eraser: '<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L13 19"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
    select: '<path d="M7 22a5 5 0 0 1-2-4"/><path d="M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-5-1"/><circle cx="5" cy="16" r="2"/>',
    text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    shapes: '<rect x="3" y="11" width="10" height="10" rx="1.5"/><circle cx="16" cy="8" r="5"/>',
    syms: '<circle cx="12" cy="12" r="9"/><path d="M8.6 15.6V8.4l6.8 7.2V8.4"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
    finger: '<path d="M9 12V4.6a1.6 1.6 0 0 1 3.2 0V11"/><path d="M12.2 10.4a1.6 1.6 0 0 1 3.2 0V12"/><path d="M15.4 11.2a1.6 1.6 0 0 1 3.2 0v3.3A7.5 7.5 0 0 1 11.1 22h-.6a6 6 0 0 1-4.8-2.4l-2.8-3.8a1.7 1.7 0 0 1 2.6-2.1L9 16"/><path d="M3 4.5c1.2-1.3 2.4-1.3 3.6 0"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
    level: '<path d="M3 19h18"/><path d="M6 15V9M6 9l-2 2M6 9l2 2"/><path d="M12 15V5M12 5l-2 2M12 5l2 2"/><path d="M18 11v4M18 15l-2-2M18 15l2-2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', plusbox: '<rect x="5" y="5" width="14" height="14" rx="3"/>',
    pic: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/>',
    pdf: '<path d="M12 4v11m0 0 4-4m-4 4-4-4"/><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>',
    flip: '<path d="M12 3v18"/><path d="M8 7 3 12l5 5V7Z"/><path d="M16 7l5 5-5 5V7Z"/>',
    turn: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
    bigger: '<path d="M4 18 9 6l5 12M5.7 14h6.6"/><path d="M17 9V5m-2 2h4"/>', smaller: '<path d="M4 18 9 6l5 12M5.7 14h6.6"/><path d="M15 7h4"/>'
  };
  const ic = (k, extra) => '<svg viewBox="0 0 24 24" aria-hidden="true"' + (extra || '') + '>' + I[k] + '</svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  view.innerHTML =
    '<div class="fb-bar">' +
      '<button type="button" class="fb-b fb-ed" id="fbBack" title="All boards">' + ic('back') + '<span>Boards</span></button>' +
      '<span class="fb-brand fb-li">' + ic('board') + 'Free Board</span>' +
      '<input class="fb-name fb-ed" id="fbName" aria-label="Board name" maxlength="80" autocomplete="off" spellcheck="false">' +
      '<span class="fb-saved fb-ed" id="fbSaved" aria-live="polite"></span>' +
      '<span class="fb-gap"></span>' +
      '<button type="button" class="fb-b fb-ed fb-tb" id="fbPic" title="Add a picture (you can also paste or drop one)">' + ic('pic') + '<span>Photo</span></button><input type="file" id="fbPicIn" accept="image/*" multiple hidden>' +
      '<button type="button" class="fb-b fb-ed fb-tb" id="fbExport" title="Export the board as a PDF">' + ic('pdf') + '<span>Export</span></button>' +
      '<button type="button" class="fb-b fb-primary fb-li" id="fbNewTop">' + ic('plus') + '<span>New board</span></button>' +
      '<span id="fbSwitchSlot"></span>' +
    '</div>' +
    '<div class="fb-list fb-li"><h2>Free Board</h2><p class="fb-sub">Endless boards for sketches, shapes, symbols and text. They sync with your library.</p><div class="fb-grid" id="fbGrid"></div></div>' +
    '<div class="fb-stage fb-ed" id="fbStage" data-cur="pen">' +
      '<canvas class="fb-c fb-img"></canvas><canvas class="fb-c fb-hl"></canvas><canvas class="fb-c fb-ink"></canvas><div class="fb-world" id="fbWorld"></div><canvas class="fb-c fb-live"></canvas><canvas class="fb-c fb-pred"></canvas>' +
      '<div class="fb-empty" id="fbEmpty"><b>An endless board</b>Write, draw shapes, place symbols or type anywhere.<br>Drag with two fingers, the wheel or the hand to move around.</div>' +
      '<canvas class="fb-mini fb-ui" id="fbMini" width="400" height="260" title="Minimap: tap or drag to move the view"></canvas>' +
      '<div class="fb-zoom fb-ui" role="group" aria-label="Zoom">' +
        '<button type="button" id="fbZOut" title="Zoom out (Ctrl + −)">' + ic('minus') + '</button>' +
        '<button type="button" class="fb-zl" id="fbZL" title="Back to 100%">100%</button>' +
        '<button type="button" id="fbZIn" title="Zoom in (Ctrl + +)">' + ic('plus') + '</button>' +
        '<button type="button" class="fb-fit" id="fbZFit" title="Show everything (Ctrl + 0)">' + ic('fit') + '</button>' +
      '</div>' +
      '<div class="fb-selbar fb-ui" id="fbSelbar" hidden><button type="button" data-sa="turn" class="fb-sa-t" title="Turn 90°">' + ic('turn') + '</button><button type="button" data-sa="flip" class="fb-sa-t" title="Flip left-right">' + ic('flip') + '</button><button type="button" data-sa="level" class="fb-sa-l" title="Level the handwriting: every word onto one baseline">' + ic('level') + 'Level</button><button type="button" data-sa="dup" title="Duplicate (Ctrl + D)">' + ic('dup') + 'Duplicate</button><button type="button" data-sa="del" title="Delete">' + ic('trash') + 'Delete</button></div>' +
      '<div class="fb-notebar fb-ui" id="fbNotebar" hidden><button type="button" data-na="smaller" title="Smaller text">' + ic('smaller') + '</button><button type="button" data-na="bigger" title="Bigger text">' + ic('bigger') + '</button><button type="button" data-na="bold" title="Bold (Ctrl + B)"><b style="font-size:15px">B</b></button><button type="button" data-na="del" title="Delete text box">' + ic('trash') + '</button></div>' +
      '<div class="fb-pop fb-wpop fb-ui" id="fbWPop" hidden><div class="fb-wrow"><span id="fbWLabel">Thickness</span><input type="range" id="fbW" aria-label="Thickness"><span id="fbWVal"></span></div><div class="fb-wrow fb-smooth" id="fbSmooth"><span title="Smooths the wobble of slow writing and gives the ends a pen-like taper">Smoothing</span><span class="fb-segs"><button type="button" data-sm="0">Off</button><button type="button" data-sm="1">Light</button><button type="button" data-sm="2">Strong</button></span></div></div>' +
      '<div class="fb-pop fb-panel fb-ui" id="fbShapePanel" hidden role="dialog" aria-label="Shapes"><div class="fb-ph" title="Drag to move"><span>Shapes</span><span class="fb-phb"><button type="button" data-min="1" aria-label="Fold shapes" title="Fold">' + ic('minus') + '</button><button type="button" data-close="1" aria-label="Close shapes" title="Close">' + ic('x') + '</button></span></div><div class="fb-pb" id="fbShBody"></div><span class="fb-grip" aria-hidden="true" title="Drag to resize"></span></div>' +
      '<div class="fb-pop fb-panel fb-ui" id="fbSymPanel" hidden role="dialog" aria-label="Symbols"><div class="fb-ph" title="Drag to move"><span>Symbols</span><span class="fb-phb"><button type="button" data-min="1" aria-label="Fold symbols" title="Fold">' + ic('minus') + '</button><button type="button" data-close="1" aria-label="Close symbols" title="Close">' + ic('x') + '</button></span></div><div class="fb-pb" id="fbSpBody"></div><span class="fb-grip" aria-hidden="true" title="Drag to resize"></span></div>' +
      '<div class="fb-pop fb-panel fb-ui" id="fbGeoPanel" hidden role="dialog" aria-label="Geometry and graphs"><div class="fb-ph" title="Drag to move"><span>Geometry &amp; graphs</span><span class="fb-phb"><button type="button" data-min="1" aria-label="Fold geometry" title="Fold">' + ic('minus') + '</button><button type="button" data-close="1" aria-label="Close geometry" title="Close">' + ic('x') + '</button></span></div><div class="fb-pb" id="fbGeoBody"></div><span class="fb-grip" aria-hidden="true" title="Drag to resize"></span></div>' +
      '<nav class="fb-tools fb-ui" id="fbTools" aria-label="Board tools"></nav>' +
    '</div>';
  const $ = s => view.querySelector(s);
  const stage = $('#fbStage'), worldEl = $('#fbWorld'), tools = $('#fbTools');
  const cvImg = stage.querySelector('.fb-img'), cImg = cvImg.getContext('2d'), cvHl = stage.querySelector('.fb-hl'), cvInk = stage.querySelector('.fb-ink'), cvLive = stage.querySelector('.fb-live'), cvPred = stage.querySelector('.fb-pred'), mini = $('#fbMini');
  const cHl = cvHl.getContext('2d'), cInk = cvInk.getContext('2d');
  let cLive = null; try { cLive = cvLive.getContext('2d', { desynchronized: true }); } catch (e) {} if (!cLive) cLive = cvLive.getContext('2d');   // lower latency for the pen where the browser offers it
  let cPred = null; try { cPred = cvPred.getContext('2d', { desynchronized: true }); } catch (e) {} if (!cPred) cPred = cvPred.getContext('2d');   // the predicted tail only: cleared every frame
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const MEAS = window.FBMeas || null;

  /* ---------- settings (this device) ---------- */
  const INKS = { pen: ['#252b39', '#fe423c', '#364bfe'], hl: ['#FFD43B', '#7ED957', '#FF8FB1'] };
  const INK_NAMES = { pen: ['Carbon ink', 'Coral ink', 'Blue ink'], hl: ['Yellow marker', 'Green marker', 'Pink marker'] };
  const RANGE = { pen: [0.6, 16, 0.2], hl: [6, 48, 1], er: [6, 64, 1] };
  const touchy = (navigator.maxTouchPoints || 0) > 0;
  const phone = Math.min(screen.width || 9999, screen.height || 9999) < 600;
  const P = { tool: 'pen', color: { pen: INKS.pen[0], hl: INKS.hl[0] }, width: { pen: 2.4, hl: 18, er: 18 }, shape: { k: 'rect', o: 0 }, ls: '', finger: phone, geo: { mode: 'seg', val: false, arcs: 1, tri: {} }, meas: { u: 'cm' } };
  try { const o = JSON.parse(localStorage.getItem('nt-fb-prefs') || 'null'); if (o){ Object.assign(P.color, o.color || {}); Object.assign(P.width, o.width || {}); if (o.shape && o.shape.k) P.shape = o.shape; if (typeof o.ls === 'string') P.ls = o.ls; if (typeof o.finger === 'boolean') P.finger = o.finger; if (o.tool) P.tool = o.tool; if (o.geo) P.geo = Object.assign(P.geo, o.geo, { tri: Object.assign({}, o.geo.tri || {}) }); if (o.meas && o.meas.u) P.meas.u = o.meas.u; } } catch (e) {}
  if (['pen', 'hl', 'eraser', 'select', 'text', 'shape', 'hand', 'geo'].indexOf(P.tool) < 0 || (P.tool === 'geo' && !window.FBGeo)) P.tool = 'pen';
  const savePrefs = () => { try { localStorage.setItem('nt-fb-prefs', JSON.stringify(P)); } catch (e) {} };

  /* ---------- the open board ---------- */
  const S = { doc: null, ink: [], notes: [], V: { x: 0, y: 0, z: 1 }, sel: [], undo: [], redo: [], dirty: false, open: false, inkRef: null, notesRef: null, ver: 0, editing: null };
  const ZMIN = 0.08, ZMAX = 8;
  let W = 0, H = 0, dpr = 1, R = { left: 0, top: 0 };
  const rr = v => Math.round(v * 100) / 100;
  const kindOf = () => P.tool === 'hl' ? 'hl' : P.tool === 'eraser' ? 'er' : 'pen';
  const toWorld = (cx, cy) => [(cx - R.left - S.V.x) / S.V.z, (cy - R.top - S.V.y) / S.V.z];
  const toScreen = (x, y) => [x * S.V.z + S.V.x, y * S.V.z + S.V.y];
  const findIdx = (arr, id) => { for (let i = 0; i < arr.length; i++) if (arr[i].id === id) return i; return -1; };
  const isNoteId = id => findIdx(S.notes, id) >= 0;

  /* geometry caches: a stroke never changes once it is on the board (a move or a resize puts a copy in its place) */
  const BB = new WeakMap(), PATH = new WeakMap();
  const forget = st => { BB.delete(st); PATH.delete(st); };
  /* pictures (k 'img', kept in IndexedDB as in Annotation) turn and flip like shapes */
  const canTurn = st => st.t === 'shape' && st.bw !== undefined && st.k !== 'sym' && st.k !== 'note' && (st.k === 'img' || rotatable(st));
  function picCorners(st){
    const th = (st.rot || 0) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th), cx = st.x + st.bw / 2, cy = st.y + st.bh / 2, hw = st.bw / 2, hh = st.bh / 2;
    return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([lx, ly]) => [cx + lx * c - ly * sn, cy + lx * sn + ly * c]);
  }
  function picHit(st, x, y, tol){
    const th = -(st.rot || 0) * Math.PI / 180, dx = x - (st.x + st.bw / 2), dy = y - (st.y + st.bh / 2), lx = dx * Math.cos(th) - dy * Math.sin(th), ly = dx * Math.sin(th) + dy * Math.cos(th);
    return Math.abs(lx) <= st.bw / 2 + tol && Math.abs(ly) <= st.bh / 2 + tol;
  }
  const hitItem = (st, x, y, tol) => st.k === 'img' ? picHit(st, x, y, tol) : strokeHit(st, x, y, tol);
  const watched = new WeakSet();
  function drawPic(ctx, st){
    const im = ensureImg(st.img);
    if (!watched.has(im)){ watched.add(im); if (im._p) im._p.then(ok => { if (ok){ redraw(); paintMini(); } }); }
    ctx.save(); ctx.translate(st.x + st.bw / 2, st.y + st.bh / 2); if (st.rot) ctx.rotate(st.rot * Math.PI / 180); ctx.scale(st.fx ? -1 : 1, st.fy ? -1 : 1);
    if (im._ok) ctx.drawImage(im, -st.bw / 2, -st.bh / 2, st.bw, st.bh);
    else { ctx.fillStyle = '#252b3914'; ctx.fillRect(-st.bw / 2, -st.bh / 2, st.bw, st.bh); }
    ctx.restore();
  }
  function bb(st){
    let b = BB.get(st); if (b) return b;
    let r;
    if (st.k === 'img'){ const q = picCorners(st), xs = q.map(p => p[0]), ys = q.map(p => p[1]); r = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; }
    else r = bboxOf(st);
    const pad = (st.sw || 2) / 2 + 1;
    b = { x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad }; BB.set(st, b); return b;
  }
  function noteBox(n){
    const el = worldEl.querySelector('[data-id="' + n.id + '"]');
    return { x: n.x, y: n.y, w: el ? el.offsetWidth : 40, h: el ? el.offsetHeight : n.fs * 1.4 };
  }
  function itemBox(id){ const i = findIdx(S.ink, id); if (i >= 0) return bb(S.ink[i]); const j = findIdx(S.notes, id); return j >= 0 ? noteBox(S.notes[j]) : null; }
  function union(list){ let a = 1e12, b = 1e12, c = -1e12, d = -1e12; list.forEach(r => { if (!r) return; a = Math.min(a, r.x); b = Math.min(b, r.y); c = Math.max(c, r.x + r.w); d = Math.max(d, r.y + r.h); }); return a > c ? null : { x: a, y: b, w: c - a, h: d - b }; }
  const contentBox = () => union(S.ink.map(bb).concat(S.notes.map(noteBox)));

  /* ---------- drawing ---------- */
  const penWidth = st => { const n = st.pts.length / 3, p = st.pts[Math.floor(n / 2) * 3 + 2] || 50; return st.sw * (.45 + 1.1 * p / 100); };
  function strokePath(st){
    let p = PATH.get(st); if (p) return p;
    p = new Path2D(); const a = st.pts, n = a.length / 3;
    p.moveTo(a[0], a[1]);
    if (st.t === 'hl' || n < 3){ for (let i = 1; i < n; i++) p.lineTo(a[i * 3], a[i * 3 + 1]); if (n === 1) p.lineTo(a[0] + .01, a[1]); }
    else {   // through the midpoints, as the Annotation pen draws it
      for (let i = 1; i < n; i++){ const cx = a[(i - 1) * 3], cy = a[(i - 1) * 3 + 1], ex = (cx + a[i * 3]) / 2, ey = (cy + a[i * 3 + 1]) / 2; p.quadraticCurveTo(cx, cy, ex, ey); }
      p.lineTo(a[(n - 1) * 3], a[(n - 1) * 3 + 1]);
    }
    PATH.set(st, p); return p;
  }
  function drawItem(ctx, st, z){
    if (st.t === 'pen' || st.t === 'hl'){
      ctx.strokeStyle = st.c; ctx.fillStyle = st.c; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const w = Math.max(st.t === 'hl' ? st.sw : penWidth(st), 0.8 / z);
      if (st.pts.length === 3){ ctx.beginPath(); ctx.arc(st.pts[0], st.pts[1], w / 2, 0, 7); ctx.fill(); return; }
      ctx.lineWidth = w; ctx.stroke(strokePath(st)); return;
    }
    if (st.k === 'img'){ drawPic(ctx, st); return; }
    ctx.save(); try { drawStroke(ctx, st, 1); } catch (e) {} ctx.restore();
  }
  function setT(ctx, z, x, y){ ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * x, dpr * y); }
  function clear(ctx){ ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
  let rq = 0;
  const redraw = () => { if (!rq) rq = requestAnimationFrame(paint); };
  function paint(){
    rq = 0; if (!S.open || !W) return;
    const { x, y, z } = S.V;
    clear(cImg); clear(cHl); clear(cInk); setT(cImg, z, x, y); setT(cHl, z, x, y); setT(cInk, z, x, y);
    const vx = -x / z, vy = -y / z, vw = W / z, vh = H / z;
    for (const st of S.ink){
      const b = bb(st); if (b.x > vx + vw || b.y > vy + vh || b.x + b.w < vx || b.y + b.h < vy) continue;
      drawItem(st.k === 'img' ? cImg : st.t === 'hl' ? cHl : cInk, st, z);
    }
    worldEl.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')';
    worldEl.style.setProperty('--z', z);
    let s = 13 * z; while (s < 9) s *= 2; while (s > 34) s /= 2;
    const m = (v, k) => ((v % k) + k) % k;
    stage.style.backgroundSize = s + 'px ' + s + 'px, 100% 100%';
    stage.style.backgroundPosition = m(x, s) + 'px ' + m(y, s) + 'px, 0 0';
    paintLive(); paintMini();
    $('#fbZL').textContent = Math.round(z * 100) + '%';
    $('#fbEmpty').style.opacity = S.ink.length || S.notes.length ? 0 : 1;
  }
  /* While the pen writes, only the new piece of the stroke is drawn (as Annotation does): the board under it is not
     painted again, so a long stroke on a full board costs the same as the first one. */
  function penSegs(g){
    const c = cLive, st = g.st, a = st.pts, n = a.length / 3, z = S.V.z; let i = g.drawn || 0;
    if (i >= n) return;
    setT(c, z, S.V.x, S.V.y); c.strokeStyle = st.c; c.fillStyle = st.c; c.lineCap = 'round'; c.lineJoin = 'round';
    const lw = k => Math.max(st.sw * (.45 + 1.1 * a[k * 3 + 2] / 100), 0.8 / z);
    if (i === 0){ c.beginPath(); c.arc(a[0], a[1], lw(0) / 2, 0, 7); c.fill(); i = 1; }
    for (; i < n; i++){
      c.lineWidth = lw(i); c.beginPath(); c.moveTo(a[(i - 1) * 3], a[(i - 1) * 3 + 1]); c.lineTo(a[i * 3], a[i * 3 + 1]); c.stroke();
      c.beginPath(); c.arc(a[i * 3], a[i * 3 + 1], c.lineWidth / 2, 0, 7); c.fill();   // joins pieces of different widths without a notch
    }
    g.drawn = n;
  }
  function predTail(g){
    const c = cPred; clear(c); const st = g.st, a = st.pts, n = a.length / 3;
    if (!g.pred || !g.pred.length || !n) return;   // where the pencil is about to be: drawn now, replaced by the real points next frame
    const z = S.V.z; setT(c, z, S.V.x, S.V.y); c.strokeStyle = st.c; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = .9;
    c.lineWidth = Math.max(st.sw * (.45 + 1.1 * a[(n - 1) * 3 + 2] / 100), 0.8 / z);
    c.beginPath(); c.moveTo(a[(n - 1) * 3], a[(n - 1) * 3 + 1]); g.pred.forEach(q => c.lineTo(q[0], q[1])); c.stroke(); c.globalAlpha = 1;
  }
  let pq = 0;
  const penFrame = () => { if (rq || pq) return; pq = requestAnimationFrame(() => { pq = 0; const g = G; if (rq) return; if (g && g.kind === 'draw' && !g.snapped){ if (g.st.t === 'pen'){ penSegs(g); predTail(g); } else paintLive(); } else redraw(); }); };
  const liveOnly = g => g && g.kind === 'draw' && !g.snapped && (g.st.t === 'hl' || g.drawn);
  /* the stroke being drawn, the predicted tail, the selection frame, the lasso and the eraser ring */
  function paintLive(){
    const c = cLive, { x, y, z } = S.V; clear(c); clear(cPred); setT(c, z, x, y);
    const g = G;
    if (g && g.st){
      const st = g.st;
      if (st.t === 'pen' && !g.snapped){ g.drawn = 0; penSegs(g); }
      else if (st.t === 'hl' && st.pts){ c.globalAlpha = .5; drawItem(c, Object.assign({}, st), z); c.globalAlpha = 1; }
      else drawItem(c, st, z);
    }
    geoOverlay(c);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (g && g.kind === 'lasso' && g.pts.length > 1){
      c.strokeStyle = '#364bfe'; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.fillStyle = '#364bfe12'; c.beginPath();
      g.pts.forEach((q, i) => { const [sx, sy] = toScreen(q[0], q[1]); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }); c.closePath(); c.fill(); c.stroke(); c.setLineDash([]);
    }
    const sb = selBox(), selbar = $('#fbSelbar');
    if (sb && !(g && (g.kind === 'draw' || g.kind === 'lasso'))){
      const [ax, ay] = toScreen(sb.x, sb.y), bw = sb.w * z, bh = sb.h * z, one = oneTurn(), hs = handles(sb);
      c.strokeStyle = '#364bfe'; c.lineWidth = 1.5; c.setLineDash([6, 4]);
      if (one){ const f = frame(one); c.beginPath(); [f.nw, f.ne, f.se, f.sw].forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(f.top[0], f.top[1]); c.lineTo(f.rot[0], f.rot[1]); c.stroke(); }
      else { c.strokeRect(ax - 4, ay - 4, bw + 8, bh + 8); c.setLineDash([]); }
      c.fillStyle = '#fff'; c.lineWidth = 2;
      hs.forEach(h => {
        if (h.h === 'bend'){
          const a = hs.find(q => q.h === 'p1'), b = hs.find(q => q.h === 'p2');
          c.save(); c.strokeStyle = '#f97316aa'; c.lineWidth = 1.2; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(h.x, h.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]);
          c.shadowColor = '#0003'; c.shadowBlur = 6; c.shadowOffsetY = 1.5; c.fillStyle = '#f97316'; c.beginPath(); c.arc(h.x, h.y, 9, 0, 7); c.fill();
          c.shadowColor = 'transparent'; c.strokeStyle = '#fff'; c.lineWidth = 2.2; c.stroke(); c.restore(); c.fillStyle = '#fff'; c.strokeStyle = '#364bfe'; c.lineWidth = 2; return;
        }
        if (h.h[0] === 'v'){ c.save(); c.fillStyle = '#364bfe'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(h.x, h.y, 6, 0, 7); c.fill(); c.stroke(); c.restore(); return; }
        if (h.h !== 'rot' && h.h !== 'mv'){ c.beginPath(); c.arc(h.x, h.y, 6, 0, 7); c.fill(); c.stroke(); return; }
        drawKnob(c, h);
        if (h.h === 'rot' && g && g.kind === 'resize' && g.h === 'rot'){   // the angle while turning
          const t = Math.round(one.rot || 0) + '°'; c.font = '600 12px "Be Vietnam Pro",system-ui,sans-serif'; const tw = c.measureText(t).width + 14;
          c.fillStyle = '#252b39'; c.beginPath(); c.roundRect ? c.roundRect(h.x + 14, h.y - 11, tw, 22, 11) : c.rect(h.x + 14, h.y - 11, tw, 22); c.fill();
          c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(t, h.x + 21, h.y + .5);
        }
        c.fillStyle = '#fff';
      });
      if (!(g && (g.kind === 'move' || g.kind === 'resize'))){
        selbar.hidden = false;
        { const t = selected().some(it => it.kind === 'ink' && canTurn(it.o)); selbar.querySelectorAll('.fb-sa-t').forEach(b => b.hidden = !t); selbar.querySelector('.fb-sa-l').hidden = penSel().length < 2; }
        const ys = hs.map(h => h.y), hi = Math.min(ay - 4, ...ys), lo = Math.max(ay + bh + 4, ...ys);
        const bwS = selbar.offsetWidth || 190, top = hi - 14 - (selbar.offsetHeight || 42);
        selbar.style.left = Math.max(8, Math.min(W - bwS - 8, ax + bw / 2 - bwS / 2)) + 'px';
        selbar.style.top = (top < 8 ? lo + 14 : top) + 'px';
      } else selbar.hidden = true;
    } else selbar.hidden = true;
    if (eraserAt && P.tool === 'eraser'){ c.strokeStyle = '#252b39aa'; c.lineWidth = 1.2; c.beginPath(); c.arc(eraserAt[0], eraserAt[1], P.width.er / 2, 0, 7); c.stroke(); }
    placeNotebar();
  }
  let eraserAt = null;

  /* ---------- minimap ---------- */
  let miniT = 0, miniTf = null;
  function paintMini(){
    if (miniT) return;
    miniT = setTimeout(() => { miniT = 0; drawMini(); }, 40);
  }
  function drawMini(){
    if (!S.open || !mini.offsetParent) return;
    if (G && G.kind === 'draw'){ miniT = setTimeout(() => { miniT = 0; drawMini(); }, 300); return; }   // never while the pen writes
    const cw = mini.clientWidth, ch = mini.clientHeight, k = 2; if (!cw) return;
    if (mini.width !== cw * k){ mini.width = cw * k; mini.height = ch * k; }
    const c = mini.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, cw, ch);
    const { x, y, z } = S.V, vw = W / z, vh = H / z, vx = -x / z, vy = -y / z;
    const b = contentBox() || { x: vx, y: vy, w: vw, h: vh };
    const ux = Math.min(b.x, vx), uy = Math.min(b.y, vy), uw = Math.max(b.x + b.w, vx + vw) - ux, uh = Math.max(b.y + b.h, vy + vh) - uy;
    const s = Math.min((cw - 16) / uw, (ch - 16) / uh), ox = (cw - uw * s) / 2, oy = (ch - uh * s) / 2;
    miniTf = { s, ox, oy, ux, uy };
    c.save(); c.translate(ox - ux * s, oy - uy * s); c.scale(s, s);
    for (const st of S.ink){ if (st.t === 'hl') c.globalAlpha = .45; drawItem(c, st, s * 1.4); c.globalAlpha = 1; }
    c.fillStyle = '#593c4955'; S.notes.forEach(n => { const r = noteBox(n); c.fillRect(r.x, r.y, r.w, r.h); });
    c.restore();
    c.fillStyle = '#364bfe14'; c.strokeStyle = '#364bfe'; c.lineWidth = 1.5;
    const rx = ox + (vx - ux) * s, ry = oy + (vy - uy) * s;
    c.fillRect(rx, ry, vw * s, vh * s); c.strokeRect(rx, ry, vw * s, vh * s);
  }
  {
    let down = false;
    const at = e => { const t = miniTf; if (!t) return; const r = mini.getBoundingClientRect(); const wx = (e.clientX - r.left - t.ox) / t.s + t.ux, wy = (e.clientY - r.top - t.oy) / t.s + t.uy; S.V.x = W / 2 - wx * S.V.z; S.V.y = H / 2 - wy * S.V.z; redraw(); saveViewSoon(); };
    mini.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); down = true; try { mini.setPointerCapture(e.pointerId); } catch (er) {} at(e); });
    mini.addEventListener('pointermove', e => { if (down) at(e); });
    ['pointerup', 'pointercancel'].forEach(t => mini.addEventListener(t, () => { down = false; }));
  }

  /* ---------- the view ---------- */
  const clampZ = z => Math.max(ZMIN, Math.min(ZMAX, z));
  function zoomAt(px, py, f){   // px, py: a point on the stage that stays where it is
    const z = clampZ(S.V.z * f), wx = (px - S.V.x) / S.V.z, wy = (py - S.V.y) / S.V.z;
    S.V.z = z; S.V.x = px - wx * z; S.V.y = py - wy * z; redraw(); saveViewSoon();
  }
  let anim = 0;
  function animateTo(T){
    cancelAnimationFrame(anim);
    if (reduce.matches){ Object.assign(S.V, T); redraw(); saveViewSoon(); return; }
    const F = Object.assign({}, S.V), t0 = performance.now(), D = 320;
    const ease = t => { // cubic-bezier(.16,.67,.32,1), solved for x
      let u = t; for (let i = 0; i < 6; i++){ const x = 3 * (1 - u) * (1 - u) * u * .16 + 3 * (1 - u) * u * u * .32 + u * u * u - t, dx = 3 * (1 - u) * (1 - u) * .16 + 6 * (1 - u) * u * (.32 - .16) + 3 * u * u * (1 - .32); if (Math.abs(dx) < 1e-6) break; u -= x / dx; u = Math.max(0, Math.min(1, u)); }
      return 3 * (1 - u) * (1 - u) * u * .67 + 3 * (1 - u) * u * u + u * u * u;
    };
    const lz0 = Math.log(F.z), lz1 = Math.log(T.z);
    const step = now => {
      const t = Math.min(1, (now - t0) / D), e = ease(t), z = Math.exp(lz0 + (lz1 - lz0) * e);
      // keep the screen centre moving in a straight line between the two views
      const c0 = [(W / 2 - F.x) / F.z, (H / 2 - F.y) / F.z], c1 = [(W / 2 - T.x) / T.z, (H / 2 - T.y) / T.z], cx = c0[0] + (c1[0] - c0[0]) * e, cy = c0[1] + (c1[1] - c0[1]) * e;
      S.V.z = z; S.V.x = W / 2 - cx * z; S.V.y = H / 2 - cy * z; paint();
      if (t < 1) anim = requestAnimationFrame(step); else { Object.assign(S.V, T); paint(); saveViewSoon(); }
    };
    anim = requestAnimationFrame(step);
  }
  const zoomStep = dir => { const z = clampZ(S.V.z * (dir > 0 ? 1.25 : 0.8)), cx = (W / 2 - S.V.x) / S.V.z, cy = (H / 2 - S.V.y) / S.V.z; animateTo({ z, x: W / 2 - cx * z, y: H / 2 - cy * z }); };
  function fitView(animate){
    const b = contentBox(); let T;
    if (!b) T = { z: 1, x: W / 2, y: H / 2 - 40 };
    else { const pad = 60, z = clampZ(Math.min(2, (W - 2 * pad) / Math.max(b.w, 1), (H - 2 * pad - 70) / Math.max(b.h, 1))); T = { z, x: W / 2 - (b.x + b.w / 2) * z, y: (H - 70) / 2 - (b.y + b.h / 2) * z }; }
    if (animate) animateTo(T); else { Object.assign(S.V, T); redraw(); }
  }
  $('#fbZIn').addEventListener('click', () => zoomStep(1));
  $('#fbZOut').addEventListener('click', () => zoomStep(-1));
  $('#fbZL').addEventListener('click', () => { const cx = (W / 2 - S.V.x) / S.V.z, cy = (H / 2 - S.V.y) / S.V.z; animateTo({ z: 1, x: W / 2 - cx, y: H / 2 - cy }); });
  $('#fbZFit').addEventListener('click', () => fitView(true));
  let viewT = 0;
  function saveViewSoon(){ clearTimeout(viewT); viewT = setTimeout(() => { if (S.doc) try { localStorage.setItem('nt-fb-view:' + S.doc.id, JSON.stringify(S.V)); } catch (e) {} }, 400); }

  function resize(){
    const r = stage.getBoundingClientRect(); if (!r.width) return;
    const ow = W, oh = H; W = r.width; H = r.height; R = r; dpr = Math.min(window.devicePixelRatio || 1, 3);
    const px = Math.round(W * dpr), py = Math.round(H * dpr);
    [cvImg, cvHl, cvInk, cvLive, cvPred].forEach(c => { if (c.width !== px || c.height !== py){ c.width = px; c.height = py; } });
    if (ow && oh && (ow !== W || oh !== H)){ S.V.x += (W - ow) / 2; S.V.y += (H - oh) / 2; }   // the centre stays the centre
    layoutBars(); redraw();
  }
  new ResizeObserver(resize).observe(stage);
  function layoutBars(){
    tools.classList.toggle('wrapped', tools.offsetHeight > 60);
    stage.style.setProperty('--tbh', tools.offsetHeight + 'px');
    const side = (stage.clientWidth - tools.offsetWidth) / 2, zw = view.querySelector('.fb-zoom').offsetWidth + 22, mw = mini.offsetWidth + 22;
    stage.classList.toggle('fb-raise', side < Math.max(zw, mw));
  }
  new ResizeObserver(layoutBars).observe(tools);

  /* ---------- undo, saving ---------- */
  function pushUndo(){ S.undo.push({ ink: S.ink.slice(), notes: S.notes.slice() }); if (S.undo.length > 100) S.undo.shift(); S.redo = []; syncUndo(); }
  function restore(from, to){ const u = from.pop(); if (!u) return; to.push({ ink: S.ink, notes: S.notes }); S.ink = u.ink; S.notes = u.notes; S.sel = []; renderNotes(); changed(); syncUndo(); }
  const undo = () => { finishEdit(); restore(S.undo, S.redo); };
  const redo = () => { finishEdit(); restore(S.redo, S.undo); };
  function syncUndo(){ const u = tools.querySelector('[data-act="undo"]'), r = tools.querySelector('[data-act="redo"]'), t = tools.querySelector('[data-act="clear"]'); if (u) u.disabled = !S.undo.length; if (r) r.disabled = !S.redo.length; if (t) t.disabled = !(S.ink.length || S.notes.length); }
  let saveT = 0;
  function changed(quiet){ S.ver++; S.dirty = true; clearTimeout(saveT); saveT = setTimeout(saveNow, 700); if (!quiet) redraw(); syncUndo(); $('#fbSaved').textContent = 'Saving…'; }
  /* a finished stroke goes straight onto its layer, on top of what is there (it is the last item, so a full repaint
     would put it in the same place): the next stroke can start at once, also on a board full of writing */
  function inkOn(st){
    if (rq || !W) return false;
    const { x, y, z } = S.V, c = st.t === 'hl' ? cHl : cInk; setT(c, z, x, y); drawItem(c, st, z);
    clear(cPred); paintLive(); paintMini(); $('#fbEmpty').style.opacity = 0; return true;
  }
  async function saveNow(){
    clearTimeout(saveT); saveT = 0; const d = S.doc; if (!d || !S.dirty) return; S.dirty = false;
    if (!d.ink) d.ink = {};
    if (S.ink.length) d.ink[1] = S.ink; else delete d.ink[1];
    d.notes = S.notes; d.updatedAt = Date.now();
    S.inkRef = d.ink[1] || null; S.notesRef = d.notes;
    try { await DB.put('docs', d); $('#fbSaved').textContent = 'Saved'; } catch (e) { $('#fbSaved').textContent = 'Not saved'; try { toast('Could not save the board on this device.'); } catch (er) {} }
    if (typeof queueDriveSync === 'function') queueDriveSync();   // waits until the board is closed (see driveSyncNow)
  }

  /* ---------- text boxes: real text at fixed pixel positions ---------- */
  function noteHTML(html){   // only what a text box can hold: text, line breaks, bold, italic, underline
    const box = document.createElement('div'); box.innerHTML = html || '';
    const walk = n => { [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) return;
      if (c.nodeType !== 1){ c.remove(); return; }
      const t = c.tagName;
      if (t === 'BR'){ [...c.attributes].forEach(a => c.removeAttribute(a.name)); return; }
      if (t === 'B' || t === 'STRONG' || t === 'I' || t === 'EM' || t === 'U' || t === 'DIV' || t === 'P' || t === 'SPAN'){ [...c.attributes].forEach(a => { if (!(t === 'SPAN' && a.name === 'style' && /^font-weight:\s*\d+;?$/.test(a.value))) c.removeAttribute(a.name); }); walk(c); return; }
      walk(c); c.replaceWith(...c.childNodes);
    }); };
    walk(box);
    return box.innerHTML.replace(/(<br>)+$/i, '').trim() === '' && !box.textContent.trim() ? '' : box.innerHTML;
  }
  function noteEl(n){
    const el = document.createElement('div'); el.className = 'fb-note'; el.dataset.id = n.id;
    el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; el.style.fontSize = n.fs + 'px'; el.style.maxWidth = n.w + 'px'; el.style.color = n.c || '#252b39';
    el.innerHTML = n.html || ''; el.spellcheck = false;
    if (P.tool === 'text') el.contentEditable = 'true';
    return el;
  }
  function renderNotes(){
    const keep = S.editing && worldEl.querySelector('[data-id="' + S.editing.id + '"]');
    [...worldEl.children].forEach(el => { if (el !== keep) el.remove(); });
    S.notes.forEach(n => { if (!keep || n.id !== S.editing.id) worldEl.append(noteEl(n)); });
  }
  function syncNoteEl(n){ const el = worldEl.querySelector('[data-id="' + n.id + '"]'); if (!el) return; el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; el.style.fontSize = n.fs + 'px'; el.style.maxWidth = n.w + 'px'; el.style.color = n.c || '#252b39'; }
  function editNote(i, patch){   // a changed box is a new object: the undo step still holds the old one
    const n = Object.assign({}, S.notes[i], patch); S.notes = S.notes.slice(); S.notes[i] = n; syncNoteEl(n);
    if (S.editing && S.editing.id === n.id) S.editing.touched = true; else changed();
    paintMini();
  }
  function startEdit(n, el, at){
    if (S.editing && S.editing.id === n.id) return;
    finishEdit();
    S.editing = { id: n.id, before: { ink: S.ink.slice(), notes: S.notes.slice() }, html: n.html || '', isNew: !n.html };
    el.contentEditable = 'true'; el.focus({ preventScroll: true });
    try {
      const sel = getSelection(); let r = null;
      if (at && document.caretRangeFromPoint) r = document.caretRangeFromPoint(at[0], at[1]);
      if (!r || !el.contains(r.startContainer)){ r = document.createRange(); r.selectNodeContents(el); r.collapse(false); }
      sel.removeAllRanges(); sel.addRange(r);
    } catch (e) {}
    S.sel = []; redraw();
  }
  function finishEdit(){
    const E = S.editing; if (!E) return; S.editing = null;
    const i = findIdx(S.notes, E.id), el = worldEl.querySelector('[data-id="' + E.id + '"]');
    if (el && P.tool !== 'text') el.removeAttribute('contenteditable');
    if (i < 0) return;
    const html = noteHTML(el ? el.innerHTML : S.notes[i].html);
    if (!html && E.isNew){ S.notes = S.notes.filter(n => n.id !== E.id); if (el) el.remove(); redraw(); return; }   // an empty new box simply goes away
    if (html === E.html && !E.isNew && !E.touched) return;
    S.undo.push(E.before); if (S.undo.length > 100) S.undo.shift(); S.redo = [];
    if (!html){ S.notes = S.notes.filter(n => n.id !== E.id); if (el) el.remove(); }
    else { const n = Object.assign({}, S.notes[i], { html }); S.notes = S.notes.slice(); S.notes[i] = n; if (el && el.innerHTML !== html) el.innerHTML = html; }
    changed();
  }
  function newNote(x, y){
    const z = S.V.z, fs = r1(22 / z);
    const n = { id: uid(), x: r1(x - 4 / z), y: r1(y - fs * .7), w: r1(Math.min(560, Math.max(240, W * .5)) / z), fs, c: P.color.pen, html: '' };
    const before = { ink: S.ink.slice(), notes: S.notes.slice() };   // undo takes the new box away again
    S.notes = S.notes.concat([n]);
    const el = noteEl(n); worldEl.append(el);
    S.editing = null; startEdit(n, el, null); S.editing.isNew = true; S.editing.before = before;
  }
  worldEl.addEventListener('focusout', e => { if (S.editing && e.target.dataset && e.target.dataset.id === S.editing.id) setTimeout(() => { if (S.editing && !worldEl.querySelector('[data-id="' + S.editing.id + '"]:focus') && !view.querySelector('.fb-notebar:hover')) finishEdit(); placeNotebar(); }, 0); });
  worldEl.addEventListener('focusin', e => {
    const el = e.target.closest && e.target.closest('.fb-note'); if (!el) return;
    const n = S.notes[findIdx(S.notes, el.dataset.id)]; if (n && (!S.editing || S.editing.id !== n.id)){ finishEdit(); S.editing = { id: n.id, before: { ink: S.ink.slice(), notes: S.notes.slice() }, html: n.html || '', isNew: false }; }
    placeNotebar();
  });
  worldEl.addEventListener('input', () => { placeNotebar(); paintMini(); });
  function placeNotebar(){
    const bar = $('#fbNotebar'), E = S.editing, el = E && worldEl.querySelector('[data-id="' + E.id + '"]');
    if (!el){ bar.hidden = true; return; }
    const n = S.notes[findIdx(S.notes, E.id)]; if (!n){ bar.hidden = true; return; }
    bar.hidden = false;
    const [sx, sy] = toScreen(n.x, n.y), bw = bar.offsetWidth || 170;
    bar.style.left = Math.max(8, Math.min(W - bw - 8, sx)) + 'px';
    bar.style.top = Math.max(8, sy - 48) + 'px';
  }
  $('#fbNotebar').addEventListener('pointerdown', e => e.preventDefault());   // keep the caret in the text box
  $('#fbNotebar').addEventListener('mousedown', e => e.preventDefault());
  $('#fbNotebar').addEventListener('click', e => {
    const b = e.target.closest('[data-na]'), E = S.editing; if (!b || !E) return;
    const i = findIdx(S.notes, E.id); if (i < 0) return; const el = worldEl.querySelector('[data-id="' + E.id + '"]');
    if (b.dataset.na === 'bold'){ try { document.execCommand('bold'); } catch (er) {} return; }
    if (b.dataset.na === 'del'){ if (el) el.innerHTML = ''; finishEdit(); if (el) el.remove(); return; }
    const f = b.dataset.na === 'bigger' ? 1.18 : 1 / 1.18;
    editNote(i, { fs: r1(Math.max(4, Math.min(600, S.notes[i].fs * f))) }); placeNotebar();
  });

  /* ---------- selection ---------- */
  function selBox(){ if (!S.sel.length) return null; return union(S.sel.map(itemBox)); }
  /* one shape on its own can be turned (st.rot, degrees) like in Annotation: its frame turns with it */
  function oneTurn(){ if (S.sel.length !== 1) return null; const i = findIdx(S.ink, S.sel[0]); return i >= 0 && canTurn(S.ink[i]) ? S.ink[i] : null; }
  function frame(st){
    const z = S.V.z, pad = selPadOf(st, z), th = (st.rot || 0) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th), cx = st.x + st.bw / 2, cy = st.y + st.bh / 2, hw = st.bw / 2 + pad, hh = st.bh / 2 + pad;
    const W = (lx, ly) => toScreen(cx + lx * c - ly * sn, cy + lx * sn + ly * c);
    const o = 26 / z / Math.SQRT2;
    return { nw: W(-hw, -hh), ne: W(hw, -hh), se: W(hw, hh), sw: W(-hw, hh), top: W(0, -hh), rot: W(0, -hh - 40 / z), mv: W(-hw - o, hh + o) };
  }
  /* the round blue handles: 'rot' turns one shape, 'mv' moves the whole selection (both answer a finger, as in Notebooks) */
  /* the curved arrow (as in Annotation: start x,y -> end x2,y2, bent by the control point x3,y3 of a quadratic curve).
     Its knob sits on the middle of the curve, (start + 2 control + end) / 4, so dragging it pulls the curve to the pen. */
  function oneMeas(){ if (!MEAS || S.sel.length !== 1) return null; const i = findIdx(S.ink, S.sel[0]); return i >= 0 && S.ink[i].t === 'meas' ? S.ink[i] : null; }
  function oneLoop(){ if (S.sel.length !== 1) return null; const i = findIdx(S.ink, S.sel[0]); return i >= 0 && S.ink[i].k === 'loop' && S.ink[i].x3 !== undefined ? S.ink[i] : null; }
  const loopMid = st => [(st.x + 2 * st.x3 + st.x2) / 4, (st.y + 2 * st.y3 + st.y2) / 4];
  function handles(sb){
    const ms = oneMeas(); if (ms){ const [ax, ay] = toScreen(sb.x, sb.y), by = ay + sb.h * S.V.z; return [{ h: 'mv', x: ax - 4 - 18, y: by + 4 + 18 }].concat(MEAS.ends(ms).map(([h, x, y]) => { const q = toScreen(x, y); return { h, x: q[0], y: q[1] }; })); }
    const lp = oneLoop(); if (lp){ const [ax, ay] = toScreen(sb.x, sb.y), by = ay + sb.h * S.V.z, m = loopMid(lp), a = toScreen(lp.x, lp.y), b = toScreen(lp.x2, lp.y2), c = toScreen(m[0], m[1]);
      return [{ h: 'mv', x: ax - 4 - 18, y: by + 4 + 18 }, { h: 'p1', x: a[0], y: a[1] }, { h: 'p2', x: b[0], y: b[1] }, { h: 'bend', x: c[0], y: c[1] }]; }
    const one = oneTurn(); if (one){ const f = frame(one), vs = hasVerts(one) ? vertsWorld(one).map((q, i) => { const p = toScreen(q[0], q[1]); return { h: 'v' + i, x: p[0], y: p[1] }; }) : [];
      return vs.concat(['rot', 'mv', 'nw', 'ne', 'sw', 'se'].map(h => ({ h, x: f[h][0], y: f[h][1] }))); }   // the corners first: drag one to change the angles
    const z = S.V.z, [ax, ay] = toScreen(sb.x, sb.y), bx = ax + sb.w * z, by = ay + sb.h * z;
    return [{ h: 'mv', x: ax - 4 - 18, y: by + 4 + 18 }, { h: 'nw', x: ax - 4, y: ay - 4 }, { h: 'ne', x: bx + 4, y: ay - 4 }, { h: 'sw', x: ax - 4, y: by + 4 }, { h: 'se', x: bx + 4, y: by + 4 }];
  }
  function drawKnob(c, h){
    c.save(); c.translate(h.x, h.y);
    c.shadowColor = '#0003'; c.shadowBlur = 6; c.shadowOffsetY = 2; c.fillStyle = '#364bfe'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 1.8; c.lineCap = 'round'; c.lineJoin = 'round';
    if (h.h === 'mv'){   // four arrows
      c.beginPath(); c.moveTo(-6.5, 0); c.lineTo(6.5, 0); c.moveTo(0, -6.5); c.lineTo(0, 6.5); c.stroke();
      [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { const tx = dx * 7, ty = dy * 7, px = -dy, py = dx; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx - dx * 2.8 + px * 2.6, ty - dy * 2.8 + py * 2.6); c.lineTo(tx - dx * 2.8 - px * 2.6, ty - dy * 2.8 - py * 2.6); c.closePath(); c.fill(); });
    } else {   // a turning arrow
      c.beginPath(); c.arc(0, 0, 5.6, -2.7, 1.9); c.stroke();
      const a = 1.9, ex = Math.cos(a) * 5.6, ey = Math.sin(a) * 5.6; c.beginPath(); c.moveTo(ex - 3.4, ey + .4); c.lineTo(ex + .6, ey + 3.2); c.lineTo(ex + 1.2, ey - 1.6); c.closePath(); c.fill();
    }
    c.restore();
  }
  function hitTop(x, y){
    const tol = 6 / S.V.z;
    for (let i = S.notes.length - 1; i >= 0; i--){ const r = noteBox(S.notes[i]); if (x >= r.x - tol && x <= r.x + r.w + tol && y >= r.y - tol && y <= r.y + r.h + tol) return S.notes[i].id; }
    for (let i = S.ink.length - 1; i >= 0; i--){ const st = S.ink[i], b = bb(st); if (x < b.x - tol || x > b.x + b.w + tol || y < b.y - tol || y > b.y + b.h + tol) continue; if (hitItem(st, x, y, tol)) return st.id; }
    return null;
  }
  function selected(){ return S.sel.map(id => { const i = findIdx(S.ink, id); if (i >= 0) return { kind: 'ink', i, o: S.ink[i] }; const j = findIdx(S.notes, id); return j >= 0 ? { kind: 'note', i: j, o: S.notes[j] } : null; }).filter(Boolean); }
  /* the selection is about to change: copies go in place of the originals, so undo keeps the originals */
  function detachSel(){
    pushUndo(); S.ink = S.ink.slice(); S.notes = S.notes.slice();
    return selected().map(it => { const c = clone(it.o); (it.kind === 'ink' ? S.ink : S.notes)[it.i] = c; return { kind: it.kind, cur: c, orig: clone(it.o) }; });
  }
  function deleteSel(){
    if (!S.sel.length) return; pushUndo(); const ids = new Set(S.sel);
    S.ink = S.ink.filter(s => !ids.has(s.id)); S.notes = S.notes.filter(n => !ids.has(n.id)); S.sel = []; renderNotes(); changed();
  }
  function duplicateSel(){
    const items = selected(); if (!items.length) return; pushUndo(); const d = 24 / S.V.z, ids = [];
    items.forEach(it => { const c = clone(it.o); c.id = uid(); ids.push(c.id); if (it.kind === 'ink'){ moveStroke(c, d, d); S.ink = S.ink.concat([c]); } else { c.x = r1(c.x + d); c.y = r1(c.y + d); S.notes = S.notes.concat([c]); } });
    S.sel = ids; renderNotes(); changed();
  }
  function recolorSel(color){
    const items = selected().filter(it => it.kind === 'note' || it.o.t !== 'hl'); if (!items.length) return false;
    pushUndo(); S.ink = S.ink.slice(); S.notes = S.notes.slice();
    items.forEach(it => { const c = Object.assign({}, it.o, { c: color }); (it.kind === 'ink' ? S.ink : S.notes)[it.i] = c; });
    renderNotes(); changed(); return true;
  }
  /* the same handwriting smoothing as Annotation (one setting for both) */
  $('#fbSmooth').addEventListener('click', e => { const b = e.target.closest('[data-sm]'); if (!b) return; INK.smooth = +b.dataset.sm; try { localStorage.setItem('nt-ink-smooth', String(INK.smooth)); } catch (er) {} syncWidthPop(); });
  /* Level: the selected words of handwriting onto one baseline, as in Annotation */
  function penSel(){ return S.ink.filter(st => S.sel.includes(st.id) && st.t === 'pen' && st.pts && st.pts.length >= 6); }
  function levelSel(){
    const pen = penSel(); if (pen.length < 2 || typeof levelStrokes !== 'function') return;
    const cl = pen.map(clone), [words, moved] = levelStrokes(cl);
    if (!moved){ toast('Already level.'); return; }
    pushUndo(); const by = new Map(cl.map(c => [c.id, c])); S.ink = S.ink.map(st => by.get(st.id) || st); changed();
    toast('Leveled ' + moved + ' of ' + words + ' word' + (words > 1 ? 's' : '') + ' onto one baseline.');
  }
  $('#fbSelbar').addEventListener('click', e => { const b = e.target.closest('[data-sa]'); if (!b) return; const a = b.dataset.sa; if (a === 'level') levelSel(); else if (a === 'del') deleteSel(); else if (a === 'turn') turnSel(90); else if (a === 'flip') turnSel(0, 'x'); else duplicateSel(); });

  /* ---------- pointer input ---------- */
  let G = null, lastPenAt = 0, spaceDown = false;
  const TP = new Map(), palm = new Set(); let nav = null;
  const pts = () => [...TP.values()];
  function navBase(){ const p = pts(); if (!p.length){ nav = null; return; } const c = p.reduce((a, q) => [a[0] + q.x / p.length, a[1] + q.y / p.length], [0, 0]); nav = { c, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0, V: Object.assign({}, S.V) }; }
  function navMove(){
    const p = pts(); if (!nav || !p.length) return;
    const c = p.reduce((a, q) => [a[0] + q.x / p.length, a[1] + q.y / p.length], [0, 0]);
    const d = p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0;
    const z = clampZ(nav.V.z * (nav.d && d ? d / nav.d : 1));
    const wx = (nav.c[0] - R.left - nav.V.x) / nav.V.z, wy = (nav.c[1] - R.top - nav.V.y) / nav.V.z;
    S.V.z = z; S.V.x = c[0] - R.left - wx * z; S.V.y = c[1] - R.top - wy * z; redraw();
  }
  function usable(e){ return typeof usableSamples === 'function' ? usableSamples(e, stage) : [e]; }
  const capture = id => { try { stage.setPointerCapture(id); } catch (er) {} };

  stage.addEventListener('pointerdown', e => {
    if (!S.open || e.target.closest('.fb-ui')) return;
    const nt = e.target.closest('.fb-note');
    if (nt && nt.isContentEditable) return;   // placing the caret in a text box
    R = stage.getBoundingClientRect(); cancelAnimationFrame(anim);
    if (e.pointerType === 'pen'){
      lastPenAt = performance.now();
      if (TP.size){ TP.forEach((v, id) => palm.add(id)); TP.clear(); nav = null; }   // the pencil is down: anything already touching was the hand
    }
    if (e.pointerType === 'touch'){
      if (palm.has(e.pointerId)) return;
      if (Math.max(e.width || 0, e.height || 0) > 110 || performance.now() - lastPenAt < 500 || (G && !G.touch && G.kind !== 'pan')){ palm.add(e.pointerId); return; }
      TP.set(e.pointerId, { x: e.clientX, y: e.clientY }); capture(e.pointerId); e.preventDefault();
      if (TP.size >= 2 || ((!P.finger || P.tool === 'hand') && P.tool !== 'geo' && !(TP.size === 1 && (handleAt(e, selBox()) || (MEAS && P.tool !== 'pen' && P.tool !== 'hl' && P.tool !== 'eraser' && measLabelAt(...toWorld(e.clientX, e.clientY))))))){ if (G && G.touch) abortGesture(); navBase(); return; }
    }
    if (e.pointerType === 'mouse' && (e.button === 1 || (e.button === 0 && (spaceDown || P.tool === 'hand')))){ e.preventDefault(); capture(e.pointerId); G = { kind: 'pan', pid: e.pointerId, sx: e.clientX, sy: e.clientY, V: Object.assign({}, S.V) }; stage.classList.add('dragging'); return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType === 'pen' && P.tool === 'hand'){ e.preventDefault(); capture(e.pointerId); G = { kind: 'pan', pid: e.pointerId, sx: e.clientX, sy: e.clientY, V: Object.assign({}, S.V) }; return; }
    e.preventDefault();
    try { const a = document.activeElement; if (a && a !== document.body && a.matches && a.matches('input,textarea,select,[contenteditable]')) a.blur(); } catch (er) {}   // a focused field makes iPadOS Scribble take the pencil as handwriting
    try { const s = getSelection(); if (s && s.rangeCount) s.removeAllRanges(); } catch (er) {}
    if (G) finishGesture(G, true);
    const wasEditing = !!S.editing;
    capture(e.pointerId);
    hidePops(true);
    const [x, y] = toWorld(e.clientX, e.clientY);
    begin(e, x, y);
    if (G && G.kind === 'tap') G.wasEditing = wasEditing;
    if (G){ G.touch = e.pointerType === 'touch'; G.pid = e.pointerId; G.z = S.V.z; }
  }, { passive: false });

  function begin(e, x, y){
    const t = P.tool, z = S.V.z;
    if (S.sel.length && handleAt(e, selBox()) && selGesture(e, x, y)) return;   // the handles answer whatever the tool
    if (MEAS && t !== 'pen' && t !== 'hl' && t !== 'eraser' && t !== 'geo'){ const mid = measLabelAt(x, y); if (mid){ G = { kind: 'mlabel', id: mid, x0: x, y0: y, cx: e.clientX, cy: e.clientY }; return; } }
    if (t === 'pen' || t === 'hl'){
      const st = { id: uid(), t, c: P.color[t], sw: rr(P.width[t] / z), pts: [rr(x), rr(y), pressure(e)] };
      const had = S.sel.length; G = { kind: 'draw', st, hx: x, hy: y, timer: 0 }; S.sel = []; armHold();
      if (!had && !rq){ paintLive(); return; }
    } else if (t === 'eraser'){ G = { kind: 'erase', changed: false }; eraseAt(x, y); }
    else if (t === 'select' || (t === 'shape' && S.sel.length && overSel(e, x, y))){
      if (!selGesture(e, x, y)){
        const id = hitTop(x, y);
        if (id && t === 'select'){ S.sel = [id]; G = { kind: 'move', x0: x, y0: y, items: null, moved: false }; }
        else if (t === 'select'){ S.sel = []; G = { kind: 'lasso', pts: [[x, y]] }; }
      }
    }
    else if (t === 'shape'){ G = { kind: 'shape', x0: x, y0: y, moved: false, hadSel: S.sel.length > 0, st: shapeAt(x, y, x, y) }; S.sel = []; }
    else if (t === 'text'){ const id = hitTop(x, y); G = { kind: 'tap', x, y, note: id && isNoteId(id) ? id : null, cx: e.clientX, cy: e.clientY }; }
    else if (t === 'geo' && GP.arm){ G = { kind: 'gtpl', k: GP.arm, x0: x, y0: y, moved: false, cur: null }; }
    else if (t === 'geo'){
      const grab = geoGrab(x, y, e.pointerType !== 'mouse');   // a free point first: it is dragged, even in a selected figure
      if (grab || P.geo.mode !== 'move' || !S.sel.length || !selGesture(e, x, y)) G = { kind: 'geo', x0: x, y0: y, sx: e.clientX, sy: e.clientY, V: Object.assign({}, S.V), moved: false, touch: e.pointerType !== 'mouse', drag: grab };
    }
    redraw();
  }
  function overSel(e, x, y){ const sb = selBox(); if (!sb) return false; const p = 8 / S.V.z; if (handleAt(e, sb)) return true; return x >= sb.x - p && x <= sb.x + sb.w + p && y >= sb.y - p && y <= sb.y + sb.h + p; }
  function handleAt(e, sb){ if (!sb) return null; const sx = e.clientX - R.left, sy = e.clientY - R.top, m = e.pointerType === 'mouse'; const h = handles(sb).find(h => Math.hypot(h.x - sx, h.y - sy) <= (h.h === 'rot' || h.h === 'mv' || h.h === 'bend' ? (m ? 15 : 22) : (m ? 9 : 16))); return h ? h.h : null; }
  function selGesture(e, x, y){
    const sb = selBox(); if (!sb) return false;
    const h = handleAt(e, sb);
    if (h === 'mv'){ G = { kind: 'move', x0: x, y0: y, items: null, moved: false }; return true; }
    if (h){ G = { kind: 'resize', h, ob: sb, items: null, moved: false, one: !!oneTurn() }; return true; }
    const p = 8 / S.V.z;
    if (x >= sb.x - p && x <= sb.x + sb.w + p && y >= sb.y - p && y <= sb.y + sb.h + p){ G = { kind: 'move', x0: x, y0: y, items: null, moved: false }; return true; }
    return false;
  }
  function shapeAt(x0, y0, x1, y1, apex){
    let s;
    if (MEAS && (P.shape.k === 'mlen' || P.shape.k === 'mang')){   // a measure: thin line, the text at a size you can read at this zoom
      const z = S.V.z, k = P.shape.k === 'mlen' ? 'len' : 'ang';
      return MEAS.make(k, x0, y0, x1, y1, apex || null, { id: uid(), c: P.color.pen, sw: rr(Math.max(.9, Math.min(2.2, P.width.pen * .7)) / z), fs: rr(15 / z), u: MEAS.unit(), f: 1 });
    }
    if (P.shape.k === 'caret') s = caretFromDrag(x0, y0, x1, y1, apex || null, !apex);
    else s = makeShape(x0, y0, x1, y1, P.shape);
    s.c = P.color.pen; s.sw = rr(P.width.pen / S.V.z); if (P.ls && s.k !== 'sym') s.ls = P.ls; else delete s.ls;
    return s;
  }

  stage.addEventListener('pointermove', e => {
    if (!S.open) return;
    if (e.pointerType === 'pen') lastPenAt = performance.now();
    if (e.pointerType === 'touch'){
      if (palm.has(e.pointerId)) return;
      const t = TP.get(e.pointerId);
      if (t){ t.x = e.clientX; t.y = e.clientY; if (nav){ navMove(); return; } }
    }
    if (P.tool === 'eraser' && e.pointerType !== 'touch'){ eraserAt = [e.clientX - R.left, e.clientY - R.top]; if (!G) redraw(); }
    if (!G || (G.pid !== undefined && G.pid !== e.pointerId)) return;
    if (G.kind === 'pan'){ S.V.x = G.V.x + e.clientX - G.sx; S.V.y = G.V.y + e.clientY - G.sy; redraw(); return; }
    for (const ev of usable(e)){ const [x, y] = toWorld(ev.clientX, ev.clientY); step(ev, x, y); }
    if (G && G.kind === 'draw' && !G.snapped && e.getPredictedEvents){
      try { G.pred = e.getPredictedEvents().filter(ev => Number.isFinite(ev.clientX) && !(ev.clientX === 0 && ev.clientY === 0)).slice(-3).map(ev => toWorld(ev.clientX, ev.clientY)); } catch (er) { G.pred = null; }
    }
    if (liveOnly(G)) penFrame(); else redraw();
    sizePill(e);
  }, { passive: false });

  function step(e, x, y){
    const g = G, z = g.z || S.V.z;
    if (g.kind === 'draw'){
      const st = g.st;
      if (g.snapped){
        if (g.hlLine){ hlStraight(st, x, y); return; }
        if (st.k === 'line'){ let nx = x, ny = y; const dx = x - st.x, dy = y - st.y, ang = Math.atan2(dy, dx), sn = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12); if (Math.abs(ang - sn) < 0.07){ const l = Math.hypot(dx, dy); nx = st.x + l * Math.cos(sn); ny = st.y + l * Math.sin(sn); } st.x2 = r1(nx); st.y2 = r1(ny); }
        return;
      }
      const n = st.pts.length, lx = st.pts[n - 3], ly = st.pts[n - 2];
      g.raw = [x, y, pressure(e)];
      let fx = x, fy = y;
      if (st.t === 'pen' && INK.smooth){   // stabiliser (as in Annotation): slow, jittery movement is smoothed, quick strokes follow the pen
        if (g.fx === undefined){ g.fx = lx; g.fy = ly; }
        const a0 = INK.smooth === 2 ? 0.3 : 0.55, d = Math.hypot(x - g.fx, y - g.fy) * z, a = a0 + (1 - a0) * Math.min(1, d / 10);
        g.fx += (x - g.fx) * a; g.fy += (y - g.fy) * a; fx = g.fx; fy = g.fy;
      }
      if (Math.hypot(fx - lx, fy - ly) * z < 0.4) return;
      st.pts.push(rr(fx), rr(fy), pressure(e));
      if (Math.hypot(x - g.hx, y - g.hy) * z > 4){ g.hx = x; g.hy = y; armHold(); }
    } else if (g.kind === 'shape'){
      if (Math.hypot(x - g.x0, y - g.y0) * z > 2) g.moved = true;
      if (P.shape.k === 'mang'){   // an angle: the corner is where the pen went down; pause at the end of the first arm, then draw the second
        g.st = shapeAt(g.x0, g.y0, x, y, g.apex);
        if (!g.apex){ g.cx = x; g.cy = y; clearTimeout(g.timer); g.timer = setTimeout(() => { if (G === g && !g.apex && Math.hypot(g.cx - g.x0, g.cy - g.y0) * z > 14){ g.apex = [g.st.x2, g.st.y2]; try { navigator.vibrate && navigator.vibrate(12); } catch (er) {} } }, 380); }
      } else if (P.shape.k === 'caret'){   // up to the apex, pause there (it locks), then down to the right foot
        g.st = shapeAt(g.x0, g.y0, x, y, g.apex); if (!g.apex){ g.st.x3 = g.st.x2; g.st.y3 = g.st.y2; g.cx = x; g.cy = y; clearTimeout(g.timer); g.timer = setTimeout(() => { if (G === g && !g.apex && Math.hypot(g.cx - g.x0, g.cy - g.y0) * z > 14){ g.apex = [g.cx, g.cy]; try { navigator.vibrate && navigator.vibrate(12); } catch (er) {} } }, 380); }
      } else g.st = shapeAt(g.x0, g.y0, x, y);
    } else if (g.kind === 'gtpl'){
      if (!g.moved && Math.hypot(x - g.x0, y - g.y0) * z < 6) return;
      const f = tplIn(g.k, g.x0, g.y0, x, y); if (!f) return;
      if (!g.moved){ g.moved = true; pushUndo(); S.ink = S.ink.concat([f]); }
      else { S.ink = S.ink.slice(); S.ink[S.ink.length - 1] = f; }
      g.cur = f;
    } else if (g.kind === 'geo'){
      if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 5) return;
      g.moved = true;
      if (g.drag) geoDrag(g, x, y);
      else { S.V.x = g.V.x + e.clientX - g.sx; S.V.y = g.V.y + e.clientY - g.sy; }   // a drag on empty board moves the board
    } else if (g.kind === 'mlabel'){
      if (Math.hypot(x - g.x0, y - g.y0) * z > 4){ S.sel = [g.id]; G = { kind: 'move', x0: g.x0, y0: g.y0, items: null, moved: false, pid: g.pid, touch: g.touch, z: g.z }; step(e, x, y); }
    } else if (g.kind === 'erase'){ eraseAt(x, y); }
    else if (g.kind === 'lasso'){ const l = g.pts[g.pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) * z > 3) g.pts.push([x, y]); }
    else if (g.kind === 'move'){
      if (!g.moved){ if (Math.hypot(x - g.x0, y - g.y0) * z < 3) return; g.moved = true; g.items = detachSel(); finishEdit(); }
      const dx = x - g.x0, dy = y - g.y0;
      g.items.forEach(it => { if (it.kind === 'ink'){ const b = clone(it.orig); moveStroke(b, dx, dy); copyInto(it.cur, b); forget(it.cur); } else { it.cur.x = r1(it.orig.x + dx); it.cur.y = r1(it.orig.y + dy); syncNoteEl(it.cur); } });
    } else if (g.kind === 'resize'){
      if (!g.moved){ g.moved = true; g.items = detachSel(); }
      if (g.items.length === 1 && g.items[0].kind === 'ink' && g.items[0].orig.t === 'meas' && /^p[123]$/.test(g.h)){ const it = g.items[0]; copyInto(it.cur, MEAS.dragEnd(it.orig, g.h, x, y)); forget(it.cur); return; }
      if (g.h === 'bend' || g.h === 'p1' || g.h === 'p2'){ bendLoop(g, x, y); return; }
      if (g.one && /^v\d+$/.test(g.h) && g.items.length === 1 && hasVerts(g.items[0].orig)){ const it = g.items[0]; copyInto(it.cur, dragVertex(it.orig, +g.h.slice(1), x, y)); forget(it.cur); return; }
      if (g.one){ turnOrStretch(g, x, y); return; }
      const ob = g.ob, ox = (g.h === 'nw' || g.h === 'sw') ? ob.x + ob.w : ob.x, oy = (g.h === 'nw' || g.h === 'ne') ? ob.y + ob.h : ob.y;
      const cx = (g.h === 'nw' || g.h === 'sw') ? ob.x : ob.x + ob.w, cy = (g.h === 'nw' || g.h === 'ne') ? ob.y : ob.y + ob.h;
      const vx = cx - ox, vy = cy - oy, vl = vx * vx + vy * vy || 1, f = Math.max(0.05, ((x - ox) * vx + (y - oy) * vy) / vl);
      g.items.forEach(it => {
        if (it.kind === 'ink'){ const b = clone(it.orig); scaleStroke(b, ox, oy, f); copyInto(it.cur, b); forget(it.cur); }
        else { it.cur.x = r1(ox + (it.orig.x - ox) * f); it.cur.y = r1(oy + (it.orig.y - oy) * f); it.cur.fs = r1(Math.max(2, it.orig.fs * f)); it.cur.w = r1(it.orig.w * f); syncNoteEl(it.cur); }
      });
    }
  }
  /* one shape: the round handle turns it (snaps every 15°), a corner stretches it inside its own turned frame (Annotation's maths) */
  function bendLoop(g, x, y){
    const it = g.items[0], o = it.orig, b = clone(o);
    if (g.h === 'bend'){ b.x3 = r1(2 * x - (o.x + o.x2) / 2); b.y3 = r1(2 * y - (o.y + o.y2) / 2); }
    else {   // an end moves; the curve keeps its bend
      if (g.h === 'p1'){ b.x = r1(x); b.y = r1(y); } else { b.x2 = r1(x); b.y2 = r1(y); }
      if (typeof loopControl === 'function' && typeof loopBendOf === 'function') loopControl(b, loopBendOf(o));
    }
    if (g.h === 'bend' && typeof loopBendOf === 'function'){ INK.loopBend = Math.round(loopBendOf(b) * 100) / 100; try { localStorage.setItem('nt-loop-bend', String(INK.loopBend)); } catch (e) {} }   // the next curved arrow starts with this bend, as in Annotation
    copyInto(it.cur, b); forget(it.cur);
  }
  function turnOrStretch(g, x, y){
    const it = g.items[0], o0 = it.orig, cx = o0.x + o0.bw / 2, cy = o0.y + o0.bh / 2;
    if (g.h === 'rot'){
      let a = Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90; a = ((a % 360) + 540) % 360 - 180;
      const near = Math.round(a / 15) * 15; if (Math.abs(a - near) <= 3) a = near;
      it.cur.rot = Math.round(a * 10) / 10; if (!it.cur.rot) delete it.cur.rot; forget(it.cur); return;
    }
    const th = (o0.rot || 0) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th), sx = (g.h === 'ne' || g.h === 'se') ? 1 : -1, sy = (g.h === 'sw' || g.h === 'se') ? 1 : -1;
    const ow = [cx + (-sx * o0.bw / 2) * c - (-sy * o0.bh / 2) * sn, cy + (-sx * o0.bw / 2) * sn + (-sy * o0.bh / 2) * c];   // the corner that stays put
    const dx = x - ow[0], dy = y - ow[1], lx = dx * c + dy * sn, ly = -dx * sn + dy * c, m = 4 / S.V.z;
    let nw = Math.max(m, sx * lx), nh = Math.max(m, sy * ly);
    if (o0.k === 'img'){ const f = Math.max(nw / o0.bw, nh / o0.bh); nw = o0.bw * f; nh = o0.bh * f; }   // a picture keeps its proportions
    const ncx = ow[0] + (sx * nw / 2) * c - (sy * nh / 2) * sn, ncy = ow[1] + (sx * nw / 2) * sn + (sy * nh / 2) * c;
    it.cur.bw = r1(nw); it.cur.bh = r1(nh); it.cur.x = r1(ncx - nw / 2); it.cur.y = r1(ncy - nh / 2); forget(it.cur);
  }
  /* the buttons in the Shapes panel: turn by a step, back to 0, or flip */
  function turnSel(d, flip){
    const items = selected().filter(it => it.kind === 'ink' && canTurn(it.o)); if (!items.length){ toast(flip ? 'Select a shape or a picture to flip it.' : 'Select a shape or a picture to turn it.'); return; }
    pushUndo(); S.ink = S.ink.slice();
    items.forEach(it => { const c = Object.assign({}, it.o);
      if (flip){ const k = flip === 'x' ? 'fx' : 'fy'; if (c[k]) delete c[k]; else c[k] = true; }
      else { let a = d === 0 ? 0 : ((c.rot || 0) + d); a = ((a % 360) + 540) % 360 - 180; a = Math.round(a * 10) / 10; if (a) c.rot = a; else delete c.rot; }
      S.ink[it.i] = c; });
    changed();
  }
  const turnRow = () => '<div class="ls-row rot-row" title="Turn the selected shape, or drag the round handle above it (snaps every 15°)">' +
    [['-15', '↺ 15°'], ['15', '↻ 15°'], ['90', '↻ 90°'], ['0', 'Reset']].map(([d, t]) => '<button type="button" class="ls-btn pill" data-rot="' + d + '">' + t + '</button>').join('') +
    '<button type="button" class="ls-btn pill" data-flip="x" title="Flip left-right">⇋</button><button type="button" class="ls-btn pill" data-flip="y" title="Flip upside-down">⇵</button></div>';
  function hlStraight(st, x, y){ const x0 = st.pts[0], y0 = st.pts[1], dx = x - x0, dy = y - y0; let nx = x, ny = y; if (Math.abs(dy) < Math.abs(dx) * 0.09) ny = y0; else if (Math.abs(dx) < Math.abs(dy) * 0.09) nx = x0; st.pts[3] = rr(nx); st.pts[4] = rr(ny); PATH.delete(st); }
  /* hold the pen still at the end of a stroke: it becomes a line, circle, rectangle, triangle, star or bracket (Annotation's recognizer) */
  function armHold(){ const g = G; if (!g || g.kind !== 'draw' || g.snapped) return; clearTimeout(g.timer); g.timer = setTimeout(() => snap(g), g.st.t === 'hl' ? 330 : 400); }
  function snap(g){
    if (G !== g || g.snapped) return;
    const st = g.st, z = g.z || S.V.z;
    if (st.t === 'hl'){ const n = st.pts.length; if (n < 6) return; const x0 = st.pts[0], y0 = st.pts[1], x1 = st.pts[n - 3], y1 = st.pts[n - 2]; if (Math.hypot(x1 - x0, y1 - y0) * z < 6) return; st.pts = [x0, y0, 50, x1, y1, 50]; hlStraight(st, x1, y1); g.snapped = true; g.hlLine = true; }
    else {
      const Pz = []; for (let i = 0; i < st.pts.length; i += 3) Pz.push([st.pts[i] * z, st.pts[i + 1] * z]);   // the recognizer's sizes are screen sizes
      const sh = recognize(Pz); if (!sh) return;
      ['x', 'y', 'x2', 'y2', 'x3', 'y3', 'bw', 'bh'].forEach(k => { if (sh[k] !== undefined) sh[k] = r1(sh[k] / z); });
      sh.id = st.id; sh.c = st.c; sh.sw = st.sw; sh.o = sh.o || 0; if (sh.t === undefined) sh.t = 'shape';
      g.st = sh; g.snapped = true;
    }
    try { navigator.vibrate && navigator.vibrate(12); } catch (er) {}
    redraw();
  }
  function eraseAt(x, y){
    const g = G, r = P.width.er / 2 / S.V.z, lx = g.lx === undefined ? x : g.lx, ly = g.ly === undefined ? y : g.ly; g.lx = x; g.ly = y;
    const n = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / (r * 0.6))), cs = [];
    for (let i = 1; i <= n; i++) cs.push([lx + (x - lx) * i / n, ly + (y - ly) * i / n]);
    const bx0 = Math.min(lx, x) - r, by0 = Math.min(ly, y) - r, bx1 = Math.max(lx, x) + r, by1 = Math.max(ly, y) + r;
    let hit = false; const out = [];
    for (const st of S.ink){
      const b = bb(st);
      if (st.k === 'img' || st.t === 'geo' || b.x > bx1 || b.y > by1 || b.x + b.w < bx0 || b.y + b.h < by0 || !cs.some(c => strokeHit(st, c[0], c[1], r))){ out.push(st); continue; }
      hit = true; if (st.k !== 'sym' && st.k !== 'img' && st.t !== 'meas') erasePieces(st, cs, r).forEach(pc => out.push(pc));   // a symbol goes whole
    }
    if (!hit) return;
    if (!g.changed){ g.changed = true; pushUndo(); }
    S.ink = out; S.ver++; S.dirty = true;
  }

  function up(e, cancelled){
    if (e.pointerType === 'pen') lastPenAt = performance.now();
    if (e.pointerType === 'touch'){
      if (palm.delete(e.pointerId)) return;
      const had = TP.delete(e.pointerId);
      if (had && nav){ navBase(); if (!nav) saveViewSoon(); return; }
    }
    if (!G || (G.pid !== undefined && G.pid !== e.pointerId)) return;
    finishGesture(G, cancelled, e);
  }
  stage.addEventListener('pointerup', e => up(e, false));
  /* As in Annotation: iPadOS must be told that the board handles the pencil itself. Without this, a pencil held still
     (to snap a shape) is taken as a long press, which brings up the Copy / Paste menu, and Scribble takes strokes as
     handwriting and holds the pencil for a second or two. Text boxes being typed in keep their own touches. */
  const ownTouch = e => S.open && !(e.target.closest && (e.target.closest('.fb-ui') || e.target.closest('.fb-note[contenteditable="true"]')));
  stage.addEventListener('touchstart', e => { if (e.cancelable && ownTouch(e) && [...e.changedTouches].some(t => t.touchType === 'stylus')) e.preventDefault(); }, { passive: false });
  stage.addEventListener('touchmove', e => { if (e.cancelable && ownTouch(e)) e.preventDefault(); }, { passive: false });
  document.addEventListener('selectstart', e => { const t = e.target && e.target.nodeType === 3 ? e.target.parentNode : e.target; if (t && t.closest && t.closest('.fb-stage') && ownTouch({ target: t })) e.preventDefault(); }, true);
  stage.addEventListener('pointercancel', e => up(e, true));
  /* while a shape is drawn or stretched, its size by the pen: length and slope, width × height, radius … */
  function sizePill(e){
    if (!MEAS) return; const g = G;
    const st = !g ? null : g.kind === 'gtpl' || (g.kind === 'geo' && g.drag && !g.drag.label) ? g.cur : g.kind === 'shape' && g.moved ? g.st : g.kind === 'resize' && g.moved && g.items && g.items.length === 1 && g.items[0].kind === 'ink' ? g.items[0].cur : null;
    let t = st ? MEAS.sizeText(st, 96) : '';
    if (st && g.kind === 'resize' && /^v\d+$/.test(g.h) && hasVerts(st)){ const v = vertexInfo(st, +g.h.slice(1)); if (v) t = (Math.round(v.deg * 10) / 10) + '°  ·  ' + MEAS.lenStr(v.a, 96) + '  ·  ' + MEAS.lenStr(v.b, 96); }   // a corner: its angle and the two sides at it
    if (t) MEAS.pill(t, e.clientX, e.clientY); else MEAS.pillHide();
  }
  function abortGesture(){ if (MEAS) MEAS.pillHide(); const g = G; G = null; if (g) clearTimeout(g.timer); redraw(); }
  function finishGesture(g, cancelled, e){
    if (MEAS) MEAS.pillHide();
    G = null; clearTimeout(g.timer); stage.classList.remove('dragging');
    if (g.kind === 'pan'){ saveViewSoon(); redraw(); return; }
    if (g.kind === 'draw'){
      let st = g.st;
      if (!g.snapped && st.t === 'pen'){
        if (g.raw){ const n = st.pts.length; if (Math.hypot(g.raw[0] - st.pts[n - 3], g.raw[1] - st.pts[n - 2]) * (g.z || 1) > 0.3) st.pts.push(rr(g.raw[0]), rr(g.raw[1]), g.raw[2]); }
        // tidy the stroke as Annotation does, in screen sizes so a word written zoomed out is smoothed the same way
        const z = g.z || 1; try { st.pts = st.pts.map((v, i) => i % 3 === 2 ? v : v * z); smoothStroke(st); } catch (er) {} st.pts = st.pts.map((v, i) => i % 3 === 2 ? v : rr(v / z));
      }
      if (st.pts && st.pts.length < 3){ redraw(); return; }
      pushUndo(); S.ink.push(st); changed(st.pts && inkOn(st)); return;
    }
    if (g.kind === 'shape'){
      let st = g.st; if (cancelled && !g.moved) { redraw(); return; }
      if (st.k === 'caret' && g.moved && !g.apex && Math.hypot(st.x2 - st.x, st.y2 - st.y) * S.V.z > 14) st = shapeAt(st.x, st.y, st.x2, st.y2);
      const tiny = !g.moved || Math.hypot(st.bw || Math.abs(st.x2 - st.x), st.bh || Math.abs(st.y2 - st.y)) * S.V.z < 6;
      if (tiny){
        /* A click is not a drawing. Shapes are drawn by dragging; a click puts the selection down, or picks the item under it
           (so Duplicate is there when it is wanted). Only a symbol, which is a stamp, is placed by a click on empty board. */
        const x = g.x0, y = g.y0, z = S.V.z, hit = hitTop(x, y);
        if (g.hadSel || hit || st.k !== 'sym'){ S.sel = hit ? [hit] : []; redraw(); return; }
        if (st.k === 'caret') st = shapeAt(x - 38 / z, y + 34 / z, x, y - 34 / z);
        else if (st.k === 'loop') st = shapeAt(x, y, x - 70 / z, y + 80 / z);
        else if (st.k === 'sym'){ const sz = symSize(st.txt, st.ring, st.txt2); st = shapeAt(x - sz[0] / 2 / z, y - sz[1] / 2 / z, x + sz[0] / 2 / z, y + sz[1] / 2 / z); }
        else if (st.x2 !== undefined) st = shapeAt(x - 50 / z, y, x + 50 / z, y);
        else { const v = (P.shape.o & 1) === 0, bw = (st.k === 'brkt' || st.k === 'brace') ? (v ? 18 : 90) : 90, bh = (st.k === 'brkt' || st.k === 'brace') ? (v ? 90 : 18) : 90; st = shapeAt(x - bw / 2 / z, y - bh / 2 / z, x + bw / 2 / z, y + bh / 2 / z); }
      }
      pushUndo(); S.ink.push(st); S.sel = [st.id]; changed(); return;   // it stays selected: drag it, or a corner to size it
    }
    if (g.kind === 'erase'){ if (g.changed) changed(); else redraw(); return; }
    if (g.kind === 'mlabel'){ S.sel = [g.id]; redraw(); if (!cancelled) measPop(g.id, g.cx, g.cy); return; }
    if (g.kind === 'gtpl'){
      if (!g.moved || !g.cur){ geoMsg = (GEO.TEMPLATE_NAMES[g.k] || 'Figure') + ': drag on the board to draw it. Its size shows as you go.'; geoHint(); redraw(); return; }
      GP.arm = null; S.geoId = g.cur.id; GP.gid = g.cur.id; GP.ids = []; P.geo.mode = 'move'; S.sel = [g.cur.id]; savePrefs(); syncGeoPanel();
      geoMsg = (GEO.TEMPLATE_NAMES[g.k] || 'Figure') + ' drawn. Drag its points to fit your problem, or the figure to move it.'; geoHint(); changed(); return;
    }
    if (g.kind === 'geo'){ if (g.moved){ if (g.cur) changed(); else { saveViewSoon(); redraw(); } return; } if (!cancelled) geoTap(g.x0, g.y0, g.touch); return; }
    if (g.kind === 'lasso'){
      const poly = g.pts; if (poly.length < 3){ S.sel = []; redraw(); return; }
      const inside = (x, y) => pointInPoly(x, y, poly), ids = [];
      S.ink.forEach(st => {
        if (st.pts){ let k = 0, n = 0; for (let i = 0; i < st.pts.length; i += 3){ n++; if (inside(st.pts[i], st.pts[i + 1])) k++; } if (k && k >= n * 0.5) ids.push(st.id); }
        else { const b = bb(st); if (inside(b.x + b.w / 2, b.y + b.h / 2)) ids.push(st.id); }
      });
      S.notes.forEach(n => { const b = noteBox(n); if (inside(b.x + b.w / 2, b.y + b.h / 2)) ids.push(n.id); });
      S.sel = ids; redraw(); return;
    }
    if (g.kind === 'move' || g.kind === 'resize'){
      if (g.moved){ changed(); return; }
      if (g.kind === 'move' && P.tool === 'select' && e && e.pointerType){   // a second tap on a text box: type in it
        const id = S.sel.length === 1 ? S.sel[0] : null, now = performance.now();
        if (id && isNoteId(id) && lastTap.id === id && now - lastTap.t < 450){ const el = worldEl.querySelector('[data-id="' + id + '"]'); if (el) startEdit(S.notes[findIdx(S.notes, id)], el, [e.clientX, e.clientY]); }
        lastTap = { id, t: now };
      }
      redraw(); return;
    }
    if (g.kind === 'tap'){
      if (cancelled) return;
      if (g.note){ const el = worldEl.querySelector('[data-id="' + g.note + '"]'); if (el) startEdit(S.notes[findIdx(S.notes, g.note)], el, [g.cx, g.cy]); }
      else if (g.wasEditing || S.editing) finishEdit();
      else newNote(g.x, g.y);
      return;
    }
  }
  let lastTap = { id: null, t: 0 };

  stage.addEventListener('pointerleave', () => { if (eraserAt){ eraserAt = null; redraw(); } });
  stage.addEventListener('wheel', e => {
    if (!S.open || e.target.closest('.fb-pop')) return;
    e.preventDefault(); R = stage.getBoundingClientRect(); cancelAnimationFrame(anim);
    if (e.ctrlKey || e.metaKey){ zoomAt(e.clientX - R.left, e.clientY - R.top, Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0022) * (Math.abs(e.deltaY) < 30 ? 4 : 1))); return; }
    const k = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? H : 1;
    let dx = e.deltaX * k, dy = e.deltaY * k; if (e.shiftKey && !dx){ dx = dy; dy = 0; }
    S.V.x -= dx; S.V.y -= dy; redraw(); saveViewSoon();
  }, { passive: false });
  // Safari: pinch on a trackpad
  let gs = 1;
  stage.addEventListener('gesturestart', e => { e.preventDefault(); gs = 1; });
  stage.addEventListener('gesturechange', e => { e.preventDefault(); if (TP.size) return; R = stage.getBoundingClientRect(); zoomAt(e.clientX - R.left, e.clientY - R.top, e.scale / gs); gs = e.scale; });
  stage.addEventListener('contextmenu', e => { if (!e.target.closest('.fb-note[contenteditable="true"]')) e.preventDefault(); });

  /* ---------- keys ---------- */
  document.addEventListener('keydown', e => {
    if (!S.open || view.classList.contains('hidden')) return;
    const typing = e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]');
    if (typing){ if (e.key === 'Escape' && S.editing){ e.preventDefault(); e.target.blur(); finishEdit(); } return; }
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 'z'){ e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && k === 'y'){ e.preventDefault(); redo(); return; }
    if (mod && (k === '=' || k === '+')){ e.preventDefault(); zoomStep(1); return; }
    if (mod && k === '-'){ e.preventDefault(); zoomStep(-1); return; }
    if (mod && k === '0'){ e.preventDefault(); fitView(true); return; }
    if (mod && k === 'd'){ e.preventDefault(); duplicateSel(); return; }
    if (mod && k === 'a'){ e.preventDefault(); setTool('select'); S.sel = S.ink.map(s => s.id).concat(S.notes.map(n => n.id)); redraw(); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel.length){ e.preventDefault(); deleteSel(); return; }
    if (e.key === 'Escape'){ if (MEAS && MEAS.cardShown()){ measHide(); return; } if (P.tool === 'geo' && GP.ids.length){ geoReset(); return; } if (S.sel.length){ S.sel = []; redraw(); } hidePops(); return; }
    if (e.key === ' ' && !e.repeat){ spaceDown = true; stage.classList.add('panning'); e.preventDefault(); return; }
    if (mod || e.altKey) return;
    const T = { p: 'pen', h: 'hl', e: 'eraser', v: 'select', s: 'select', t: 'text', g: window.FBGeo ? 'geo' : null }[k];
    if (T){ setTool(T); e.preventDefault(); }
  });
  document.addEventListener('keyup', e => { if (e.key === ' '){ spaceDown = false; stage.classList.remove('panning'); } });

  /* ---------- toolbar (Satin Palette) ---------- */
  const TOOLS = [['pen', 'Pen (P)'], ['hl', 'Highlighter (H)'], ['eraser', 'Eraser (E)'], ['select', 'Select and move (V)'], ['text', 'Text (T)'], ['shape', 'Shapes'], ['sym', 'Symbols'], ...(window.FBGeo ? [['geo', 'Geometry and graphs (G)']] : []), ['hand', 'Move the board (or hold Space)']];
  function buildTools(){
    const kind = kindOf(), cols = INKS[kind === 'hl' ? 'hl' : 'pen'], names = INK_NAMES[kind === 'hl' ? 'hl' : 'pen'], cur = (P.color[kind === 'hl' ? 'hl' : 'pen'] || '').toLowerCase();
    const own = !cols.some(c => c.toLowerCase() === cur);
    let h = TOOLS.map(([k, t]) => {
      const on = k === 'sym' ? (P.tool === 'shape' && P.shape.k === 'sym') : k === 'shape' ? (P.tool === 'shape' && P.shape.k !== 'sym') : P.tool === k;
      return '<button type="button" class="fb-t" data-tool="' + k + '" aria-pressed="' + on + '" title="' + t + '" aria-label="' + t + '">' + ic(k === 'shape' ? 'shapes' : k === 'sym' ? 'syms' : k) + '</button>';
    }).join('');
    h += '<span class="fb-sep" aria-hidden="true"></span>';
    if (kind !== 'er'){
      h += cols.map((c, i) => '<button type="button" class="fb-dot" data-color="' + c + '" aria-label="' + names[i] + '" aria-pressed="' + (c.toLowerCase() === cur) + '"><i style="background:' + c + '">' + ic('check') + '</i></button>').join('');
      h += '<button type="button" class="fb-dot fb-own" aria-label="Another colour" title="Another colour" aria-pressed="' + own + '"><i' + (own ? ' style="background:' + esc(cur) + '"' : '') + '>' + ic('check') + '</i><input type="color" tabindex="-1" value="' + (own && /^#[0-9a-f]{6}$/i.test(cur) ? cur : '#364bfe') + '"></button>';
    }
    const w = P.width[kind], rg = RANGE[kind], d = Math.max(3, Math.min(22, 3 + (w - rg[0]) / (rg[1] - rg[0]) * 19));
    h += '<button type="button" class="fb-wbtn" data-act="width" title="' + (kind === 'er' ? 'Eraser size' : 'Thickness') + '" aria-label="' + (kind === 'er' ? 'Eraser size' : 'Thickness') + '"><b style="width:' + d + 'px;height:' + d + 'px;' + (kind === 'er' ? 'background:none;border:1.6px solid currentColor' : 'color:' + esc(P.color[kind])) + '"></b></button>';
    h += '<span class="fb-sep" aria-hidden="true"></span>';
    h += '<button type="button" data-act="undo" aria-label="Undo (Ctrl + Z)" title="Undo (Ctrl + Z)">' + ic('undo') + '</button>';
    h += '<button type="button" data-act="redo" aria-label="Redo (Ctrl + Shift + Z)" title="Redo">' + ic('redo') + '</button>';
    h += '<button type="button" data-act="clear" aria-label="Clear the board" title="Clear the board (Undo brings it back)">' + ic('trash') + '</button>';
    if (touchy) h += '<button type="button" class="fb-t fb-finger" data-act="finger" aria-pressed="' + P.finger + '" title="' + (P.finger ? 'One finger draws, two fingers move the board' : 'Fingers move the board; the pencil draws') + '" aria-label="Draw with a finger">' + ic('finger') + '</button>';
    tools.innerHTML = h;
    syncUndo();
    stage.dataset.cur = P.tool;
  }
  if (window.ntOptic) window.ntOptic(tools, { tint: '#fff9', blur: 4, power: 32 });
  else tools.style.cssText += ';background:#ffffffcc;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 10px 30px -10px #2a1e1455';
  const optPane = () => tools.firstElementChild && tools.firstElementChild.tagName === 'SPAN' && tools.firstElementChild.getAttribute('aria-hidden') === 'true' ? tools.firstElementChild : null;
  function rebuildTools(){ const pane = optPane(); buildTools(); if (pane) tools.prepend(pane); }
  function setTool(t){
    if (t !== 'geo') GP.arm = null;
    if (t === 'sym'){ if (P.shape.k !== 'sym'){ const last = P.lastSym; P.shape = last || { k: 'sym', o: 0, txt: 'NP', ring: false, it: false, txt2: '' }; } t = 'shape'; openPanel('sym'); }
    else if (t === 'shape'){ if (P.shape.k === 'sym') P.shape = P.lastShape || { k: 'rect', o: 0 }; openPanel('shape'); }
    else if (t === 'geo'){ openPanel('geo'); }
    if (t !== 'geo' && GP.ids.length) GP.ids = [];
    if (t !== P.tool && (t !== 'select' && t !== 'shape')) S.sel = [];
    if (t !== 'text') finishEdit();
    P.tool = t; savePrefs(); rebuildTools();
    worldEl.querySelectorAll('.fb-note').forEach(el => { if (t === 'text') el.contentEditable = 'true'; else if (!S.editing || el.dataset.id !== S.editing.id) el.removeAttribute('contenteditable'); });
    markPanels(); redraw();
  }
  tools.addEventListener('pointerdown', e => { if (!e.target.closest('input')) e.preventDefault(); });
  tools.addEventListener('click', e => {
    const tb = e.target.closest('[data-tool]');
    if (tb){
      const k = tb.dataset.tool;
      if ((k === 'shape' || k === 'sym' || k === 'geo') && tb.getAttribute('aria-pressed') === 'true'){ const p = k === 'sym' ? $('#fbSymPanel') : k === 'geo' ? $('#fbGeoPanel') : $('#fbShapePanel'); if (p.hidden) openPanel(k); else p.hidden = true; return; }
      setTool(k); return;
    }
    const own = e.target.closest('.fb-own'); if (own){ const inp = own.querySelector('input'); inp.click(); return; }
    const dot = e.target.closest('[data-color]'); if (dot){ pickColor(dot.dataset.color); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'undo') undo();
    else if (a.dataset.act === 'redo') redo();
    else if (a.dataset.act === 'clear'){ if (!(S.ink.length || S.notes.length)) return; finishEdit(); pushUndo(); S.ink = []; S.notes = []; S.sel = []; renderNotes(); changed(); try { toast('Board cleared. Undo brings it back.'); } catch (er) {} }
    else if (a.dataset.act === 'finger'){ P.finger = !P.finger; savePrefs(); rebuildTools(); try { toast(P.finger ? 'One finger draws; two fingers move and zoom.' : 'Fingers move the board; the pencil draws.'); } catch (er) {} }
    else if (a.dataset.act === 'width'){ const p = $('#fbWPop'); if (!p.hidden){ p.hidden = true; return; } hidePops(true); syncWidthPop(); p.hidden = false; }
  });
  tools.addEventListener('input', e => { if (e.target.type === 'color') pickColor(e.target.value, true); });
  tools.addEventListener('change', e => { if (e.target.type === 'color') rebuildTools(); });
  function pickColor(c, live){
    const kind = kindOf() === 'hl' ? 'hl' : 'pen';
    if (S.editing){ const i = findIdx(S.notes, S.editing.id); if (i >= 0) editNote(i, { c }); }
    else if (S.sel.length && (P.tool === 'select' || P.tool === 'shape')){
      // the colour picker sends many values while you drag: one undo step for all of them
      if (!live || !pickColor.t) recolorSel(c); else { selected().forEach(it => { if (it.kind === 'note' || it.o.t !== 'hl') it.o.c = c; }); renderNotes(); changed(); }
      clearTimeout(pickColor.t); pickColor.t = live ? setTimeout(() => { pickColor.t = 0; }, 600) : 0;
    }
    P.color[kind] = c; savePrefs(); if (!live) rebuildTools();
    else { const i = tools.querySelector('.fb-own i'); if (i) i.style.background = c; }
  }
  function syncWidthPop(){
    const kind = kindOf(), rg = RANGE[kind], s = $('#fbW');
    s.min = rg[0]; s.max = rg[1]; s.step = rg[2]; s.value = P.width[kind];
    $('#fbWLabel').textContent = kind === 'er' ? 'Eraser' : 'Thickness'; $('#fbWVal').textContent = String(Math.round(P.width[kind] * 10) / 10);
    const sm = $('#fbSmooth'); sm.hidden = kind !== 'pen'; sm.querySelectorAll('[data-sm]').forEach(b => b.classList.toggle('cur', +b.dataset.sm === (INK.smooth | 0)));
  }
  /* The board drives the slider itself: on iPad, Safari only moves a range by its small thumb (a tap on the track does
     nothing) and the slider sits inside the board, which claims every touch. Here a tap or drag anywhere on it, with the
     pencil, a finger or the mouse, sets the thickness. */
  (function(){
    const sl = $('#fbW'); let pid = null;
    const setAt = e => { const r = sl.getBoundingClientRect(), mn = +sl.min, mx = +sl.max, st = +sl.step || 1, f = Math.max(0, Math.min(1, (e.clientX - r.left - 8) / Math.max(1, r.width - 16)));
      const v = Math.round((mn + f * (mx - mn)) / st) * st, nv = String(Math.round(Math.max(mn, Math.min(mx, v)) * 100) / 100);
      if (sl.value !== nv){ sl.value = nv; sl.dispatchEvent(new Event('input', { bubbles: true })); } };
    sl.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); pid = e.pointerId; try { sl.setPointerCapture(pid); } catch (er) {} setAt(e); });
    sl.addEventListener('pointermove', e => { if (pid === e.pointerId) setAt(e); });
    const end = e => { if (pid === e.pointerId){ pid = null; sl.dispatchEvent(new Event('change', { bubbles: true })); } };
    sl.addEventListener('pointerup', end); sl.addEventListener('pointercancel', end);
    sl.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });   // no native drag on top of ours
  })();
  $('#fbW').addEventListener('input', e => {
    const kind = kindOf(), v = +e.target.value; P.width[kind] = v; $('#fbWVal').textContent = String(Math.round(v * 10) / 10); savePrefs();
    if (S.sel.length && kind === 'pen' && (P.tool === 'select' || P.tool === 'shape')){ selected().forEach(it => { if (it.kind === 'ink' && it.o.t === 'geo'){ it.o.lw = rr(v / S.V.z / it.o.s); forget(it.o); } else if (it.kind === 'ink' && it.o.k !== 'sym'){ it.o.sw = rr(v / S.V.z); forget(it.o); } }); redraw(); clearTimeout(syncWidthPop.t); syncWidthPop.t = setTimeout(() => changed(), 500); }
    const b = tools.querySelector('.fb-wbtn b'); if (b){ const rg = RANGE[kind], d = Math.max(3, Math.min(22, 3 + (v - rg[0]) / (rg[1] - rg[0]) * 19)); b.style.width = b.style.height = d + 'px'; }
  });

  /* ---------- shapes and symbols: Annotation's panels ---------- */
  function openPanel(which){
    $('#fbWPop').hidden = true;   // the other panel stays open: shapes and symbols can be out together
    const p = which === 'sym' ? $('#fbSymPanel') : which === 'geo' ? $('#fbGeoPanel') : $('#fbShapePanel');
    if (which === 'geo'){ const was = p.hidden; $('#fbGeoBody').innerHTML = geoPanelHTML(); p.hidden = false; if (was) placePanel(p); geoHint(); syncGeoRange(); return; }
    if (which === 'sym') $('#fbSpBody').innerHTML = symPanelHTML('fbSym');
    else $('#fbShBody').innerHTML = lineRow() + turnRow() + shapeGridHTML(P.tool === 'shape' && P.shape.k !== 'sym' ? P.shape : null) + measRow() + '<div class="shape-tip">Drag on the board to draw it. You can also hold the pen still at the end of a stroke: it becomes a line, circle, rectangle, triangle, star or bracket.</div>';
    const was = p.hidden; p.hidden = false; if (was) placePanel(p); markPanels();
  }
  /* measuring: a length with both arrow heads, an angle with its size */
  function measRow(){
    if (!MEAS) return '';
    const cur = k => P.tool === 'shape' && P.shape.k === k ? ' cur' : '';
    return '<div class="fb-msec"><span class="fb-mh">Measure</span><span style="flex-basis:100%;height:0"></span>' +
      '<button type="button" class="shape-btn' + cur('mlen') + '" data-k="mlen" data-o="0" title="Length: drag from one end to the other. The length shows in the middle; tap it to change the unit."><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v10M24 9v10M4.6 14h18.8"/><path d="m8.5 11.5-3.9 2.5 3.9 2.5M19.5 11.5l3.9 2.5-3.9 2.5" fill="currentColor"/></svg>Length</button>' +
      '<button type="button" class="shape-btn' + cur('mang') + '" data-k="mang" data-o="0" title="Angle: put the pen on the corner, draw the first arm, pause, then draw the second. The size shows by the arc."><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M24 23H5L19 6"/><path d="M12.5 23a7.5 7.5 0 0 0-2.3-6.2"/></svg>Angle</button></div>';
  }
  function measLabelAt(x, y){ const tol = 5 / S.V.z; for (let i = S.ink.length - 1; i >= 0; i--){ const st = S.ink[i]; if (st.t === 'meas' && MEAS.onLabel(st, x, y, tol)) return st.id; } return null; }
  function measHide(){ if (MEAS) MEAS.cardHide(); }
  function measPop(id, cx, cy){
    const i = findIdx(S.ink, id); if (i < 0) return;
    MEAS.cardOpen(S.ink[i], cx, cy, c => { const j = findIdx(S.ink, id); if (j < 0) return null; pushUndo(); S.ink = S.ink.slice(); S.ink[j] = c; changed(); return c; });
  }
  function lineRow(){ return '<div class="ls-row">' + LINE_STYLES.map(([id, label, da]) => '<button type="button" class="ls-btn' + ((P.ls || 'solid') === id ? ' cur' : '') + '" data-ls="' + id + '" title="' + label + '"><svg viewBox="0 0 40 12"><path d="M3 6H37" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"' + (da ? ' stroke-dasharray="' + da + '"' : '') + '/></svg></button>').join('') + '</div>'; }
  function markPanels(){
    view.querySelectorAll('#fbShBody .shape-btn').forEach(b => b.classList.toggle('cur', P.tool === 'shape' && P.shape.k === b.dataset.k && P.shape.o === +b.dataset.o));
    view.querySelectorAll('#fbSpBody .sym-chip').forEach(c => c.classList.toggle('cur', P.tool === 'shape' && P.shape.k === 'sym' && P.shape.txt === c.dataset.t && !!P.shape.ring === chipRing(c) && !!P.shape.it === !!c.dataset.it && (P.shape.txt2 || '') === (c.dataset.t2 || '')));
  }
  function hidePops(keepPanels){ $('#fbWPop').hidden = true; if (!keepPanels){ $('#fbShapePanel').hidden = true; $('#fbSymPanel').hidden = true; $('#fbGeoPanel').hidden = true; } }
  view.querySelectorAll('.fb-panel [data-close]').forEach(b => b.addEventListener('click', () => { b.closest('.fb-panel').hidden = true; }));
  /* the Shapes and Symbols panels: move them by the title, size them by the corner, fold them to the title (kept per panel) */
  const PGEO_KEY = 'nt-fb-panels';
  const pgeoAll = () => { try { return JSON.parse(localStorage.getItem(PGEO_KEY) || '{}') || {}; } catch (e) { return {}; } };
  const pkey = p => p.id === 'fbSymPanel' ? 'sym' : p.id === 'fbGeoPanel' ? 'geo' : 'shape';
  function fitPanel(p, g){
    const box = p.offsetParent ? p.offsetParent.getBoundingClientRect() : { width: innerWidth, height: innerHeight }, m = 8;
    g.w = Math.max(220, Math.min(g.w, box.width - 2 * m)); g.h = Math.max(160, Math.min(g.h, box.height - 2 * m));
    g.x = Math.max(m, Math.min(g.x, box.width - g.w - m)); g.y = Math.max(m, Math.min(g.y, box.height - 48 - m));
    p.classList.add('fb-placed'); p.classList.toggle('fb-min', !!g.min);
    p.style.left = g.x + 'px'; p.style.top = g.y + 'px'; p.style.width = g.w + 'px'; p.style.height = g.h + 'px';
    return g;
  }
  function savePanel(p, g){ const a = pgeoAll(); a[pkey(p)] = { x: Math.round(g.x), y: Math.round(g.y), w: Math.round(g.w), h: Math.round(g.h), min: !!g.min }; try { localStorage.setItem(PGEO_KEY, JSON.stringify(a)); } catch (e) {} }
  function panelGeo(p){
    const g = pgeoAll()[pkey(p)]; if (g) return Object.assign({}, g);
    const box = p.offsetParent ? p.offsetParent.getBoundingClientRect() : { width: innerWidth, height: innerHeight }, sym = pkey(p) === 'sym';
    if (pkey(p) === 'geo'){   // its own corner: top left on a big screen, the lower half on a phone
      if (box.width < 640){ const tb = tools.getBoundingClientRect(), bot = (tb.height ? tb.top - box.top : box.height - 96) - 10, h = Math.max(200, Math.min(400, bot * .55)); return { x: 8, w: box.width - 16, h, y: bot - h }; }
      return { x: 14, y: 14, w: 340, h: Math.min(560, box.height - 120) }; }
    if (box.width < 640){   // a phone: one above the other, just over the toolbar
      const tb = tools.getBoundingClientRect(), bot = (tb.height ? tb.top - box.top : box.height - 96) - 10, h = Math.max(160, Math.min(330, (bot - 16) / 2 - 5));
      return { x: 8, w: box.width - 16, h, y: bot - h - (sym ? h + 10 : 0) }; }
    const w = 320, h = Math.min(sym ? 470 : 430, box.height - 120);
    return { w, h, y: 14, x: box.width - 14 - w - (sym ? w + 12 : 0) };   // side by side at the top right
  }
  function placePanel(p){ const g = fitPanel(p, panelGeo(p)), btn = p.querySelector('[data-min]'); btn.innerHTML = ic(g.min ? 'plusbox' : 'minus'); btn.title = g.min ? 'Unfold' : 'Fold'; }
  addEventListener('resize', () => { ['#fbShapePanel', '#fbSymPanel', '#fbGeoPanel'].forEach(q => { const p = $(q); if (p && !p.hidden) placePanel(p); }); });
  view.querySelectorAll('.fb-panel').forEach(p => {
    const head = p.querySelector('.fb-ph'), grip = p.querySelector('.fb-grip'); let d = null;
    const start = (e, kind) => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); const r = p.getBoundingClientRect(), g = panelGeo(p);
      g.x = p.offsetLeft; g.y = p.offsetTop; g.w = r.width; g.h = p.classList.contains('fb-min') ? (g.h || r.height) : r.height;
      d = { kind, sx: e.clientX, sy: e.clientY, g, o: Object.assign({}, g), pid: e.pointerId }; p.classList.add('fb-dragging'); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {} };
    const move = e => { if (!d || e.pointerId !== d.pid) return; const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
      if (d.kind === 'move'){ d.g.x = d.o.x + dx; d.g.y = d.o.y + dy; } else { d.g.w = d.o.w + dx; d.g.h = d.o.h + dy; }
      fitPanel(p, d.g); };
    const end = e => { if (!d || (e && e.pointerId !== d.pid)) return; savePanel(p, d.g); d = null; p.classList.remove('fb-dragging'); };
    head.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; start(e, 'move'); });
    grip.addEventListener('pointerdown', e => start(e, 'size'));
    [head, grip].forEach(el => { el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); });
    head.addEventListener('dblclick', e => { if (!e.target.closest('button')) p.querySelector('[data-min]').click(); });
    p.querySelector('[data-min]').addEventListener('click', () => { const g = panelGeo(p); g.min = !p.classList.contains('fb-min'); savePanel(p, g); placePanel(p); });
  });
  $('#fbShBody').addEventListener('click', e => {
    const rb = e.target.closest('[data-rot],[data-flip]'); if (rb){ if (rb.dataset.flip) turnSel(0, rb.dataset.flip); else turnSel(+rb.dataset.rot); return; }
    const ls = e.target.closest('.ls-btn'); if (ls){ P.ls = ls.dataset.ls === 'solid' ? '' : ls.dataset.ls; savePrefs(); view.querySelectorAll('#fbShBody .ls-btn').forEach(b => b.classList.toggle('cur', b === ls));
      const items = selected().filter(it => it.kind === 'ink' && it.o.t === 'shape' && it.o.k !== 'sym'); if (items.length){ pushUndo(); S.ink = S.ink.slice(); items.forEach(it => { const c = Object.assign({}, it.o); if (P.ls) c.ls = P.ls; else delete c.ls; S.ink[it.i] = c; }); changed(); } return; }
    const b = e.target.closest('.shape-btn'); if (!b) return;
    P.shape = { k: b.dataset.k, o: +b.dataset.o }; P.lastShape = P.shape; S.sel = []; P.tool = 'shape'; savePrefs(); rebuildTools(); markPanels(); redraw();
  });
  $('#fbSpBody').addEventListener('click', e => {
    const c = e.target.closest('.sym-chip');
    if (c){ P.shape = { k: 'sym', o: 0, txt: c.dataset.t, ring: chipRing(c), it: !!c.dataset.it, txt2: c.dataset.t2 || '' }; P.lastSym = P.shape; S.sel = []; P.tool = 'shape'; savePrefs(); rebuildTools(); markPanels(); redraw(); return; }
    const tb = e.target.closest('[data-symtab]'); if (tb){ INK.symTab = tb.dataset.symtab; try { localStorage.setItem('nt-sym-tab', INK.symTab); } catch (er) {} openPanel('sym'); return; }
    if (e.target.closest('#fbSymAdd')){ const t = ($('#fbSymTxt').value || '').trim(), ring = $('#fbSymRing').checked; if (!t) return; const a = symOwn().filter(x => !(x.t === t && !!x.ring === ring)); a.push({ t, ring }); saveSymOwn(a); P.shape = { k: 'sym', o: 0, txt: t, ring, it: false, txt2: '' }; P.lastSym = P.shape; P.tool = 'shape'; savePrefs(); rebuildTools(); openPanel('sym'); return; }
    const dl = e.target.closest('.sym-del'); if (dl){ const a = symOwn(); a.splice(+dl.dataset.del, 1); saveSymOwn(a); openPanel('sym'); }
  });
  $('#fbSpBody').addEventListener('change', e => {
    const cg = e.target.closest && e.target.closest('[data-circgrp]'); if (!cg) return;
    INK.symCirc[cg.dataset.circgrp] = !!cg.checked; try { localStorage.setItem('nt-sym-circ', JSON.stringify(INK.symCirc)); } catch (er) {}
    if (P.shape.k === 'sym' && !P.shape.it && symGroupOf(P.shape) === cg.dataset.circgrp) P.shape.ring = !!cg.checked;
    markPanels();
  });
  $('#fbSpBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fbSymTxt'){ e.preventDefault(); $('#fbSymAdd').click(); } });
  // the palm must not press buttons on the panels while the pencil writes
  view.querySelectorAll('.fb-ui').forEach(el => el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && (Math.max(e.width || 0, e.height || 0) > 110 || performance.now() - lastPenAt < 700)){ e.stopPropagation(); e.preventDefault(); el.dataset.block = performance.now(); }
  }, true));
  view.querySelectorAll('.fb-ui').forEach(el => el.addEventListener('click', e => { if (performance.now() - (+el.dataset.block || 0) < 600){ e.stopPropagation(); e.preventDefault(); } }, true));

  /* ---------- geometry and graphs (the engine is freeboard-geo.js) ----------
     A figure is one board item (t 'geo'). The Geometry tool builds on the figure you are working on: tap points, lines
     and circles in the order the step asks. Points snap to the points, lines and circles under the pen, and to where two
     of them cross. Drag a free point and everything built on it follows. */
  const GEO = window.FBGeo || null;
  const GEO_MODES = [
    ['move', 'Move', 'Drag a point, or a name to place it.'],
    ['pt', 'Point', 'Tap the board, a line or a circle.'],
    ['seg', 'Segment', 'Tap two points.'], ['line', 'Line', 'Tap two points.'], ['ray', 'Ray', 'Tap where it starts, then a point it passes.'], ['vec', 'Vector', 'Tap where it starts, then where it ends.'],
    ['poly', 'Polygon', 'Tap the corners; tap the first corner again to close.'],
    ['circ', 'Circle', 'Tap the centre, then a point on the circle.'], ['circ3', 'Circle, 3 points', 'Tap three points.'],
    ['mid', 'Midpoint', 'Tap a segment, or two points.'], ['perp', 'Perpendicular', 'Tap a line and a point.'], ['par', 'Parallel', 'Tap a line and a point.'],
    ['pbis', 'Perp. bisector', 'Tap a segment, or two points.'], ['abis', 'Angle bisector', 'Tap A, the vertex, then B.'], ['foot', 'Altitude', 'Tap a point and a line: the foot and the right angle are drawn.'],
    ['isect', 'Intersection', 'Tap two lines or circles.'], ['tan', 'Tangent', 'Tap a circle and a point.'], ['ang', 'Angle', 'Tap A, the vertex, then B.'],
    ['tick', 'Equal marks', 'Tap a segment: 1, 2, 3 marks, then none.'], ['dash', 'Dashed', 'Tap a line or a circle.'], ['hide', 'Hide', 'Tap something to hide it.'],
    ['name', 'Rename', 'Tap a point to name it.'], ['del', 'Delete', 'Tap something to delete it (and what is built on it).']
  ];
  const GEO_TPL = [
    ['Triangles', ['tri', 'iso', 'equi', 'right', 'rightiso']],
    ['Quadrilaterals', ['quad', 'trap', 'isotrap', 'righttrap', 'para', 'rect', 'rhombus', 'square']],
    ['Circles', ['circle', 'cirtri', 'cirquad', 'tangents', 'twocirc']],
    ['Solids', ['tetra', 'pyr4', 'prism3', 'cuboid', 'cube', 'cone', 'cyl', 'sphere']]
  ];
  const GEO_TRI = [['alt', 'Altitudes'], ['med', 'Medians'], ['bis', 'Bisectors'], ['pb', 'Perp. bisectors'], ['cc', 'Circumcircle'], ['ic', 'Incircle']];
  const GP = { ids: [], gid: null };   // what has been tapped so far for the current step
  let geoMsg = '';
  const geoMode = () => GEO_MODES.find(m => m[0] === P.geo.mode) || GEO_MODES[0];
  function geoReset(msg){ GP.ids = []; geoMsg = msg || ''; geoHint(); redraw(); }
  function geoHint(){
    const el = $('#fbGeoHint'); if (!el) return; const m = geoMode();
    el.textContent = geoMsg || (m[1] + (GP.ids.length ? ' · ' + GP.ids.length + ' picked' : '') + ': ' + m[2]);
    el.classList.toggle('err', /^!/.test(geoMsg)); if (/^!/.test(geoMsg)) el.textContent = geoMsg.slice(1);
  }
  const geoItem = id => { const i = findIdx(S.ink, id); return i >= 0 && S.ink[i].t === 'geo' ? S.ink[i] : null; };
  const tolL = (g, touch) => (touch ? 18 : 11) / S.V.z / g.s;
  const toLocal = (g, x, y) => [(x - g.x) / g.s, (y - g.y) / g.s];
  /* the figure a tap belongs to: one under the pen, else the one being built if the tap is near it */
  function geoTarget(x, y){
    const pending = GP.ids.length && geoItem(GP.gid); if (pending) return pending;   // a step that has begun finishes in its own figure
    const tol = 30 / S.V.z;
    for (let i = S.ink.length - 1; i >= 0; i--){ const st = S.ink[i]; if (st.t !== 'geo') continue; const b = bb(st); if (x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol) return st; }
    const cur = geoItem(S.geoId); if (cur){ const b = bb(cur), m = 400 / S.V.z; if (x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m) return cur; }
    return null;
  }
  function newGeo(x, y, objs){
    const z = S.V.z; return { id: uid(), t: 'geo', x: r1(x), y: r1(y), s: 1 / z, lw: Math.max(1.4, Math.min(5, P.width.pen)), fs: 17, c: P.color.pen, objs: objs || [], n: 0 };
  }
  const isLineV = v => GEO.isLine(v), isCircV = v => GEO.isCirc(v), isPtV = v => GEO.isPt(v);
  const seen = o => !o.h && !o.uh;
  /* a point under the pen, or a new one: on a line or circle, where two of them cross, or free */
  function pickPoint(w, lx, ly, tol, create){
    const hit = GEO.pick(w, lx, ly, tol, (o, v) => seen(o) && isPtV(v)); if (hit) return { id: hit.id, made: false };
    if (!create) return null;
    const curves = GEO.pickAll(w, lx, ly, tol, (o, v) => seen(o) && (isLineV(v) || isCircV(v)));
    if (curves.length >= 2){
      let best = null, bd = 1e9;
      for (let a = 0; a < curves.length; a++) for (let b = a + 1; b < curves.length; b++) for (const i of [0, 1]){
        const t = { objs: w.objs.concat([{ id: '__t', k: 'isect', a: curves[a].id, b: curves[b].id, i }]) }, v = GEO.compute(t).get('__t');
        if (v){ const d = Math.hypot(v.x - lx, v.y - ly); if (d < bd){ bd = d; best = { a: curves[a].id, b: curves[b].id, i }; } }
      }
      if (best && bd <= tol * 1.4) return { id: GEO.addObj(w, { k: 'isect', a: best.a, b: best.b, i: best.i, n: GEO.nextName(w) }), made: true };
    }
    if (curves.length){ const c = GEO.pick(w, lx, ly, tol, (o, v) => seen(o) && (isLineV(v) || isCircV(v))), t = GEO.paramOn(w, c.id, lx, ly); if (t !== null) return { id: GEO.addObj(w, { k: 'on', o: c.id, t, n: GEO.nextName(w) }), made: true }; }
    return { id: GEO.addObj(w, { k: 'pt', x: r1(lx), y: r1(ly), n: GEO.nextName(w) }), made: true };
  }
  const pickKind = (w, lx, ly, tol, test) => GEO.pick(w, lx, ly, tol, (o, v) => seen(o) && !!v && test(o, v));
  const colourOf = w => P.color.pen.toLowerCase() !== String(w.c).toLowerCase() ? { c: P.color.pen } : {};
  const addTo = (w, o) => GEO.addObj(w, Object.assign(o, colourOf(w)));
  /* one tap of the current step; returns true when the figure changed */
  function geoStep(w, lx, ly, tol){
    const mode = P.geo.mode, V = GEO.compute(w), obj = id => w.objs.find(o => o.id === id);
    const takePt = () => { const r = pickPoint(w, lx, ly, tol, true); return r; };
    const twoPts = (make) => { const r = takePt(); if (GP.ids.length && GP.ids[0] === r.id) return r.made; GP.ids.push(r.id); if (GP.ids.length === 2){ make(GP.ids[0], GP.ids[1]); GP.ids = []; } return true; };
    if (mode === 'move') return false;
    if (mode === 'pt'){ return takePt().made; }
    if (mode === 'seg' || mode === 'line' || mode === 'ray' || mode === 'vec') return twoPts((a, b) => addTo(w, { k: mode, a, b }));
    if (mode === 'circ') return twoPts((o, p) => addTo(w, { k: 'circ', o, p }));
    if (mode === 'poly'){
      const r = takePt();
      if (GP.ids.length >= 3 && r.id === GP.ids[0]){ addTo(w, { k: 'seg', a: GP.ids[GP.ids.length - 1], b: r.id }); GP.ids = []; return true; }
      if (GP.ids.length && GP.ids[GP.ids.length - 1] === r.id) return r.made;
      if (GP.ids.length) addTo(w, { k: 'seg', a: GP.ids[GP.ids.length - 1], b: r.id });
      GP.ids.push(r.id); return true;
    }
    if (mode === 'circ3' || mode === 'abis' || mode === 'ang'){
      const r = takePt(); if (GP.ids.includes(r.id)) return r.made; GP.ids.push(r.id);
      if (GP.ids.length === 3){ const [a, o, b] = GP.ids; GP.ids = [];
        if (mode === 'circ3') addTo(w, { k: 'circ3', a, b: o, c: b });
        else if (mode === 'abis') addTo(w, { k: 'abis', a, o, b });
        else addTo(w, { k: 'ang', a, o, b, m: P.geo.arcs, v: P.geo.val ? 1 : 0 }); }
      return true;
    }
    if (mode === 'mid' || mode === 'pbis'){
      if (!GP.ids.length && !pickPoint(w, lx, ly, tol, false)){ const s = pickKind(w, lx, ly, tol, o => o.k === 'seg' || o.k === 'vec'); if (s){ if (mode === 'mid') addTo(w, { k: 'mid', a: s.a, b: s.b, n: GEO.nextName(w, 'M') }); else addTo(w, { k: 'pbis', a: s.a, b: s.b }); return true; } }
      return twoPts((a, b) => { if (mode === 'mid') addTo(w, { k: 'mid', a, b, n: GEO.nextName(w, 'M') }); else addTo(w, { k: 'pbis', a, b }); });
    }
    if (mode === 'perp' || mode === 'par' || mode === 'foot' || mode === 'tan'){
      // a point and a line (or a circle, for a tangent), in either order
      const isTarget = (o, v) => mode === 'tan' ? isCircV(v) : isLineV(v);
      let made = false, id = null; const pt = pickPoint(w, lx, ly, tol, false);
      if (pt) id = pt.id; else { const L = pickKind(w, lx, ly, tol, isTarget); if (L) id = L.id; else { const r = takePt(); id = r.id; made = true; } }
      if (GP.ids.includes(id)) return made;
      GP.ids.push(id);
      const p = GP.ids.find(i => isPtV(GEO.compute(w).get(i))), l = GP.ids.find(i => { const o = obj(i), v = GEO.compute(w).get(i); return o && v && isTarget(o, v); });
      if (GP.ids.length >= 2 && !(p && l)){ GP.ids = [id]; return made; }
      if (!(p && l)) return true;
      GP.ids = [];
      if (mode === 'perp' || mode === 'par') addTo(w, { k: mode, p, l });
      else if (mode === 'foot'){
        const f = addTo(w, { k: 'foot', p, l, n: GEO.nextName(w, 'H') }), V2 = GEO.compute(w), L = V2.get(l), F = V2.get(f), dl = L.dir.x * L.dir.x + L.dir.y * L.dir.y || 1;
        const tf = ((F.x - L.p.x) * L.dir.x + (F.y - L.p.y) * L.dir.y) / dl;
        const q = GEO.addObj(w, { k: 'on', o: l, t: tf + (tf > .5 ? -.35 : .35), h: 1 });
        addTo(w, { k: 'seg', a: p, b: f }); addTo(w, { k: 'ang', a: p, o: f, b: q, m: 1 });
      } else {
        const C = GEO.compute(w).get(l), P0 = GEO.compute(w).get(p), d = Math.hypot(P0.x - C.cx, P0.y - C.cy);
        if (Math.abs(d - C.r) <= tol * 1.5){ const po = obj(p); if (po.k === 'pt'){ po.k = 'on'; po.o = l; po.t = Math.atan2(P0.y - C.cy, P0.x - C.cx); delete po.x; delete po.y; } addTo(w, { k: 'tan', p, c: l }); }
        else if (d > C.r){ [0, 1].forEach(i => { const t = addTo(w, { k: 'tanpt', p, c: l, i, n: GEO.nextName(w) }); addTo(w, { k: 'seg', a: p, b: t }); }); }
        else geoMsg = '!That point is inside the circle: there is no tangent from it.';
      }
      return true;
    }
    if (mode === 'isect'){
      const c = pickKind(w, lx, ly, tol, (o, v) => isLineV(v) || isCircV(v)); if (!c || GP.ids.includes(c.id)) return false;
      GP.ids.push(c.id); if (GP.ids.length < 2) return true;
      const [a, b] = GP.ids; GP.ids = []; let n = 0;
      for (const i of [0, 1]){ const t = { objs: w.objs.concat([{ id: '__t', k: 'isect', a, b, i }]) }; if (GEO.compute(t).get('__t') && !(i === 1 && isLineV(V.get(a)) && isLineV(V.get(b)))){ addTo(w, { k: 'isect', a, b, i, n: GEO.nextName(w) }); n++; } }
      if (!n) geoMsg = '!Those two do not cross.';
      return true;
    }
    // the rest act on one thing under the pen; a point first, then whatever is closest
    const any = () => { const r = pickPoint(w, lx, ly, tol, false); return r ? obj(r.id) : pickKind(w, lx, ly, tol, () => true); };
    if (mode === 'tick'){ const s = pickKind(w, lx, ly, tol, o => o.k === 'seg' || o.k === 'vec'); if (!s) return false; s.tk = ((s.tk || 0) + 1) % 4; return true; }
    if (mode === 'dash'){ const s = pickKind(w, lx, ly, tol, (o, v) => !isPtV(v) && o.k !== 'ang' && o.k !== 'axes' && o.k !== 'axes3'); if (!s) return false; s.d = s.d ? 0 : 1; return true; }
    if (mode === 'hide'){ const s = any(); if (!s) return false; s.uh = 1; return true; }
    if (mode === 'name'){ const r = pickPoint(w, lx, ly, tol, false); if (!r) return false; const o = obj(r.id), nm = prompt('Name of the point', o.n || ''); if (nm === null) return false; o.n = nm.trim().slice(0, 8); return true; }
    if (mode === 'del'){ const s = any(); if (!s) return false; GEO.removeObj(w, s.id); return true; }
    return false;
  }
  function geoTap(x, y, touch){
    if (!GEO) return;
    geoMsg = '';
    if (P.geo.mode === 'move'){   // Move: a tap picks a figure (or anything) for Duplicate, Delete, moving and sizing
      let id = hitTop(x, y);
      if (!id) for (let i = S.ink.length - 1; i >= 0 && !id; i--){ const st = S.ink[i]; if (st.t !== 'geo') continue; const q = FBGeo.seenBox(st), bx = st.x + q.x * st.s, by = st.y + q.y * st.s; if (x >= bx && x <= bx + q.w * st.s && y >= by && y <= by + q.h * st.s) id = st.id; }   // inside the figure counts too
      S.sel = id ? [id] : []; const it = id && S.ink.find(s => s.id === id);
      if (it && it.t === 'geo'){ S.geoId = id; GP.gid = id; GP.ids = []; }
      geoHint(); redraw(); return;
    }
    S.sel = [];
    let g = geoTarget(x, y);
    if (g && g.id !== GP.gid){ GP.ids = []; }
    const builds = ['pt', 'seg', 'line', 'ray', 'vec', 'poly', 'circ', 'circ3'].includes(P.geo.mode);
    if (!g && !builds){ geoMsg = '!Tap a figure. To start one, choose Point, Segment, Circle… or a ready-made figure.'; geoHint(); return; }
    const fresh = !g, w = g ? clone(g) : newGeo(x, y);
    GP.ids = GP.ids.filter(id => w.objs.some(o => o.id === id));   // after an undo, a picked thing may be gone
    const [lx, ly] = toLocal(w, x, y);
    const before = JSON.stringify(w.objs);
    geoStep(w, lx, ly, tolL(w, touch));
    S.geoId = w.id; GP.gid = w.id;
    if (JSON.stringify(w.objs) !== before){
      pushUndo();
      if (!w.objs.length){ S.ink = S.ink.filter(s => s.id !== w.id); S.geoId = null; }
      else if (fresh) S.ink = S.ink.concat([w]);
      else { S.ink = S.ink.slice(); S.ink[findIdx(S.ink, w.id)] = w; }
      changed();
    }
    geoHint(); redraw();
  }
  /* a free point (or a name, in Move) under the pen, to drag */
  function geoGrab(x, y, touch){
    if (!GEO) return null;
    for (let i = S.ink.length - 1; i >= 0; i--){
      const st = S.ink[i]; if (st.t !== 'geo') continue; const b = bb(st), m = 30 / S.V.z;
      if (x < b.x - m || x > b.x + b.w + m || y < b.y - m || y > b.y + b.h + m) continue;
      const [lx, ly] = toLocal(st, x, y), tol = tolL(st, touch);
      const p = GEO.pick(st, lx, ly, tol, (o, v) => seen(o) && isPtV(v) && GEO.draggable(o)); if (p) return { gid: st.id, oid: p.id };
      if (P.geo.mode === 'move'){ const L = GEO.labelAt(st, lx, ly); if (L) return { gid: st.id, oid: L.id, label: true, lo: (L.lo || [0, 0]).slice() }; }
    }
    return null;
  }
  function geoDrag(g, x, y){
    if (!g.cur){ pushUndo(); S.ink = S.ink.slice(); const i = findIdx(S.ink, g.drag.gid); if (i < 0) return; g.cur = clone(S.ink[i]); S.ink[i] = g.cur; S.geoId = g.cur.id; }
    const w = g.cur, [lx, ly] = toLocal(w, x, y), o = w.objs.find(q => q.id === g.drag.oid); if (!o) return;
    if (g.drag.label){ o.lo = [r1(g.drag.lo[0] + (x - g.x0) / w.s), r1(g.drag.lo[1] + (y - g.y0) / w.s)]; }
    else GEO.dragTo(w, o.id, lx, ly);
    forget(w);
  }
  /* ready-made figures and graphs go in the middle of the view */
  function viewMid(){   // the middle of the part of the board you can see: not under the Geometry panel
    let cx = W / 2, cy = H / 2; const p = $('#fbGeoPanel');
    if (p && !p.hidden){ const r = p.getBoundingClientRect(), st = stage.getBoundingClientRect(), top = r.top - st.top, bot = r.bottom - st.top, lf = r.left - st.left, rt = r.right - st.left;
      if (r.width > W * .6){ if (top > H - bot) cy = Math.max(60, top / 2); else cy = (bot + H) / 2; }
      else if (lf < W - rt) cx = (rt + W) / 2; else cx = lf / 2; }
    return [(cx - S.V.x) / S.V.z, (cy - S.V.y) / S.V.z];
  }
  function geoPlace(g){ pushUndo(); S.ink = S.ink.concat([g]); S.geoId = g.id; GP.gid = g.id; GP.ids = []; changed(); }
  /* a ready-made figure is not put down at once: pick it, then drag it out on the board, its size shown as it grows */
  function geoTemplate(k){
    if (k === 'oxy' || k === 'oxyz'){   // axes have no size to choose: they go in the middle of the view
      const t = GEO.templates[k](P.geo.tri), [cx, cy] = viewMid(), g = newGeo(cx, cy, t.objs); g.n = t.n;
      { const room = Math.min(W, (H - 40)) * (W < 640 ? .42 : .7), wb = FBGeo.worldBox(Object.assign({}, g, { x: 0, y: 0, s: 1 })), f = Math.min(1, room / Math.max(wb.w, wb.h)); g.s *= f; g.lw /= f; g.fs /= f; }   // lines and names keep their size on screen
      g.lw = Math.max(1.4, Math.min(3, P.width.pen));
      GP.arm = null; geoPlace(g); P.geo.mode = 'move'; savePrefs(); syncGeoPanel(); geoMsg = (GEO.TEMPLATE_NAMES[k] || 'Figure') + ' placed. Drag its free points to fit your problem.'; geoHint(); return;
    }
    GP.arm = GP.arm === k ? null : k; syncGeoPanel();
    geoMsg = GP.arm ? (GEO.TEMPLATE_NAMES[k] || 'Figure') + ': drag on the board, from one corner to the other. Its size shows as you go.' : ''; geoHint();
  }
  /* the figure k, fitted to the box dragged from (x0, y0) to (x1, y1); it keeps its shape and grows from the corner where the drag began */
  function tplIn(k, x0, y0, x1, y1){
    const t = GEO.templates[k](P.geo.tri), z = S.V.z, g = newGeo(0, 0, t.objs); g.n = t.n;
    const dw = Math.abs(x1 - x0), dh = Math.abs(y1 - y0); if (Math.max(dw, dh) * z < 6) return null;
    const b = FBGeo.seenBox(g); if (!(b.w > 0 || b.h > 0)) return null;
    const s = Math.max(b.w > 0 ? dw / b.w : 0, b.h > 0 ? dh / b.h : 0);   // what shows of the figure spans the drag; it keeps its shape
    g.s = s; g.lw = Math.max(1.4, Math.min(5, P.width.pen)) / (s * z); g.fs = 17 / (s * z);   // lines and names keep their size on screen
    g.x = r1((x1 >= x0 ? x0 : x0 - b.w * s) - b.x * s); g.y = r1((y1 >= y0 ? y0 : y0 - b.h * s) - b.y * s);
    return g;
  }
  const GRAPH_COLS = ['#364bfe', '#fe423c', '#14935a', '#9a3fe0', '#e07b00'];
  function geoGraph(text){
    let r; try { r = GEO.readInput(text); } catch (e) { geoMsg = '!' + (e.message ? e.message.replace(/\.?$/, '.') : 'Could not read that.') + ' Try y = x^2 - 2x + 1, x^2 + y^2 = 9 or A(2; 3).'; geoHint(); return false; }
    const three = r.kind === 'point' && r.v.length === 3, need = three ? 'axes3' : 'axes';
    let g = geoItem(S.geoId), ax = g && g.objs.find(o => o.k === need);
    let w;
    if (ax){ w = clone(g); }
    else { const t = GEO.templates[three ? 'oxyz' : 'oxy'](), [cx, cy] = viewMid(); w = newGeo(cx, cy, t.objs); w.n = t.n; w.lw = Math.max(1.4, Math.min(3, P.width.pen)); ax = w.objs[0]; g = null; }
    if (r.kind === 'point'){
      if (three) GEO.addObj(w, { k: 'p3', ax: ax.id, u: r.v[0], v: r.v[1], w: r.v[2], n: r.name || GEO.nextName(w), pr: 1 });
      else GEO.addObj(w, { k: 'cpt', ax: ax.id, u: r.v[0], v: r.v[1], n: r.name || GEO.nextName(w) });
    } else {
      const n = w.objs.filter(o => o.k === 'fn' || o.k === 'eq').length, own = colourOf(w).c;
      GEO.addObj(w, { k: r.kind, e: r.e, ax: ax.id, c: own || GRAPH_COLS[n % GRAPH_COLS.length] });
    }
    if (g){ pushUndo(); S.ink = S.ink.slice(); S.ink[findIdx(S.ink, w.id)] = w; S.geoId = w.id; changed(); } else geoPlace(w);
    geoMsg = ''; geoHint(); syncGeoRange(); return true;
  }
  function geoAxes(){ const g = geoItem(S.geoId); return g && g.objs.find(o => o.k === 'axes'); }
  function syncGeoRange(){ const a = geoAxes(), box = $('#fbGeoRange'); if (!box) return; box.hidden = !a; if (!a) return; [['x0', a.xr[0]], ['x1', a.xr[1]], ['y0', a.yr[0]], ['y1', a.yr[1]]].forEach(([k, v]) => { const el = box.querySelector('[data-r="' + k + '"]'); if (el && document.activeElement !== el) el.value = v; }); }
  function geoSetRange(){
    const g = geoItem(S.geoId); if (!g) return; const box = $('#fbGeoRange'), val = k => parseFloat((box.querySelector('[data-r="' + k + '"]').value || '').replace(',', '.'));
    const x0 = val('x0'), x1 = val('x1'), y0 = val('y0'), y1 = val('y1'); if (![x0, x1, y0, y1].every(isFinite) || x1 - x0 < 1 || y1 - y0 < 1 || x1 - x0 > 200 || y1 - y0 > 200) return;
    const w = clone(g), a = w.objs.find(o => o.k === 'axes'); if (!a) return;
    // the picture keeps its size: the unit shrinks when the range grows
    const u = a.u * Math.min((a.xr[1] - a.xr[0]) / (x1 - x0), (a.yr[1] - a.yr[0]) / (y1 - y0));
    a.xr = [x0, x1]; a.yr = [y0, y1]; a.u = Math.round(u * 100) / 100;
    pushUndo(); S.ink = S.ink.slice(); S.ink[findIdx(S.ink, w.id)] = w; changed();
  }
  function geoPanelHTML(){
    const chip = (attr, val, label, cur) => '<button type="button" class="sym-chip fb-gc' + (cur ? ' cur' : '') + '" ' + attr + '="' + val + '">' + label + '</button>';
    let h = '<div class="fb-ghint" id="fbGeoHint"></div>';
    h += '<div class="fb-gsec"><div class="fb-gh">Build</div><div class="fb-gchips">' + GEO_MODES.map(m => chip('data-gm', m[0], m[1], P.geo.mode === m[0])).join('') + '</div>';
    h += '<div class="fb-gopts"><label><input type="checkbox" data-go="val"' + (P.geo.val ? ' checked' : '') + '> Show degrees</label><span>Arcs ' + [1, 2, 3].map(n => chip('data-arcs', n, String(n), P.geo.arcs === n)).join('') + '</span></div>';
    h += '<div class="fb-gopts">' + chip('data-gx', 'new', 'New figure') + chip('data-gx', 'unhide', 'Show hidden') + '</div></div>';
    h += '<div class="fb-gsec"><div class="fb-gh">Graphs</div><div class="fb-gchips">' + chip('data-gt', 'oxy', 'Axes Oxy') + chip('data-gt', 'oxyz', 'Axes Oxyz') + '</div>';
    h += '<div class="fb-gin"><input type="text" id="fbGeoIn" placeholder="y = x^2 - 2x · x^2 + y^2 = 9 · A(2; 3)" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button type="button" class="sym-chip fb-gc" data-gx="add">Add</button></div>';
    h += '<div class="fb-grange" id="fbGeoRange" hidden>x from <input data-r="x0" inputmode="decimal"> to <input data-r="x1" inputmode="decimal"> · y from <input data-r="y0" inputmode="decimal"> to <input data-r="y1" inputmode="decimal"></div>';
    h += '<div class="fb-gnote">Lines: y = 2x + 1 or 2x − y + 3 = 0. Conics: x^2/9 + y^2/4 = 1, y^2 = 4x, x^2/4 − y^2 = 1. Circles: (x − 1)^2 + (y + 2)^2 = 4. Points in space: M(1; 2; 3) on Oxyz.</div></div>';
    GEO_TPL.forEach(([title, ks], gi) => {
      h += '<div class="fb-gsec"><div class="fb-gh">' + title + '</div><div class="fb-gchips">' + ks.map(k => chip('data-gt', k, GEO.TEMPLATE_NAMES[k], GP.arm === k)).join('') + '</div>';
      if (!gi) h += '<div class="fb-gopts fb-gtri">With ' + GEO_TRI.map(([k, l]) => '<label><input type="checkbox" data-gtri="' + k + '"' + (P.geo.tri[k] ? ' checked' : '') + '> ' + l + '</label>').join('') + '</div>';
      h += '</div>';
    });
    return h;
  }
  function syncGeoPanel(){ const b = $('#fbGeoBody'); if (!b || $('#fbGeoPanel').hidden) return; b.querySelectorAll('[data-gm]').forEach(c => c.classList.toggle('cur', c.dataset.gm === P.geo.mode)); b.querySelectorAll('[data-arcs]').forEach(c => c.classList.toggle('cur', +c.dataset.arcs === P.geo.arcs)); b.querySelectorAll('[data-gt]').forEach(c => c.classList.toggle('cur', c.dataset.gt === GP.arm)); geoHint(); syncGeoRange(); }
  if (GEO){
    $('#fbGeoBody').addEventListener('click', e => {
      const m = e.target.closest('[data-gm]'); if (m){ P.geo.mode = m.dataset.gm; GP.arm = null; savePrefs(); if (P.tool !== 'geo') setTool('geo'); geoReset(); syncGeoPanel(); return; }
      const a = e.target.closest('[data-arcs]'); if (a){ P.geo.arcs = +a.dataset.arcs; savePrefs(); syncGeoPanel(); return; }
      const t = e.target.closest('[data-gt]'); if (t){ if (P.tool !== 'geo') setTool('geo'); geoTemplate(t.dataset.gt); return; }
      const x = e.target.closest('[data-gx]'); if (!x) return;
      if (x.dataset.gx === 'new'){ S.geoId = null; GP.gid = null; geoReset('The next point starts a new figure.'); }
      else if (x.dataset.gx === 'unhide'){ const g = geoItem(S.geoId); if (!g || !g.objs.some(o => o.uh)) { geoMsg = '!Nothing is hidden in this figure.'; geoHint(); return; } const w = clone(g); w.objs.forEach(o => delete o.uh); pushUndo(); S.ink = S.ink.slice(); S.ink[findIdx(S.ink, w.id)] = w; changed(); }
      else if (x.dataset.gx === 'add'){ const inp = $('#fbGeoIn'); if (inp.value.trim() && geoGraph(inp.value)) inp.value = ''; }
    });
    $('#fbGeoBody').addEventListener('change', e => {
      const o = e.target.closest('[data-go]'); if (o){ P.geo.val = !!o.checked; savePrefs(); return; }
      const tr = e.target.closest('[data-gtri]'); if (tr){ P.geo.tri[tr.dataset.gtri] = !!tr.checked; savePrefs(); return; }
      if (e.target.closest('[data-r]')) geoSetRange();
    });
    $('#fbGeoBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fbGeoIn'){ e.preventDefault(); if (e.target.value.trim() && geoGraph(e.target.value)) e.target.value = ''; } if (e.key === 'Enter' && e.target.closest('[data-r]')){ e.preventDefault(); geoSetRange(); } });
  }
  /* what is picked for the step, in orange; the figure being built gets a faint frame */
  function geoOverlay(c){
    if (!GEO || P.tool !== 'geo') return; const g = geoItem(S.geoId); if (!g) return;
    const z = S.V.z, b = bb(g); c.save(); c.strokeStyle = '#f9731655'; c.lineWidth = 1 / z; c.setLineDash([5 / z, 4 / z]); c.strokeRect(b.x, b.y, b.w, b.h); c.setLineDash([]);
    if (GP.gid === g.id && GP.ids.length){
      const V = GEO.compute(g), hi = Object.assign({}, g, { c: '#f97316', lw: (g.lw || 2) * 1.9, objs: g.objs.map(o => Object.assign({}, o, { c: undefined, n: undefined, h: GP.ids.includes(o.id) ? 0 : 1 })) });
      GEO.draw(c, hi);
      GP.ids.forEach(id => { const v = V.get(id); if (isPtV(v)){ const X = g.x + v.x * g.s, Y = g.y + v.y * g.s; c.strokeStyle = '#f97316'; c.lineWidth = 2.2 / z; c.beginPath(); c.arc(X, Y, 8 / z, 0, 7); c.stroke(); } });
    }
    c.restore();
  }

  /* ---------- pictures: the Photo button, paste and drop (stored as in Annotation, so they sync to Drive) ---------- */
  function fileImg(file){ return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u; }); }
  async function addPicture(file, at){
    if (!S.open || !S.doc || !file || !/^image\//.test(file.type)) return;
    let im; try { im = await fileImg(file); } catch (e) { toast('Could not read that picture.'); return; }
    const sc = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * sc)); c.height = Math.max(1, Math.round(im.naturalHeight * sc));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    let type = 'image/jpeg', blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
    if (file.type === 'image/png'){ const pb = await new Promise(r => c.toBlob(r, 'image/png')); if (pb && pb.size < 450000){ blob = pb; type = 'image/png'; } }
    if (!blob){ toast('Could not read that picture.'); return; }
    const id = uid(); try { await DB.put('files', await blob.arrayBuffer(), 'img:' + id); } catch (e) { toast('Could not keep the picture on this device.'); return; }
    if (!S.doc.imgs) S.doc.imgs = {};
    S.doc.imgs[id] = { w: c.width, h: c.height, type };
    const z = S.V.z, [cx, cy] = at || toWorld(R.left + W / 2, R.top + H / 2);
    let w = Math.min(c.width / Math.min(2, dpr || 1), W * 0.5 / z), h = w * c.height / c.width;   // a screenshot comes in at its size on screen
    if (h > H * 0.6 / z){ h = H * 0.6 / z; w = h * c.width / c.height; }
    const st = { id: uid(), t: 'shape', k: 'img', img: id, c: '#000000', sw: 1, x: r1(cx - w / 2), y: r1(cy - h / 2), bw: r1(w), bh: r1(h) };
    pushUndo(); S.ink = [st].concat(S.ink);   // pictures sit under the ink
    finishEdit(); setTool('select'); S.sel = [st.id]; changed();
  }
  const isOpenHere = () => S.open && !view.classList.contains('hidden') && view.dataset.mode === 'board';
  $('#fbPic').addEventListener('click', () => $('#fbPicIn').click());
  $('#fbPicIn').addEventListener('change', e => { Array.from(e.target.files || []).forEach(f => addPicture(f)); e.target.value = ''; });
  document.addEventListener('paste', e => {
    if (!isOpenHere()) return;
    const items = Array.from((e.clipboardData && e.clipboardData.items) || []).filter(i => i.kind === 'file' && i.type.indexOf('image/') === 0);
    if (!items.length) return;
    e.preventDefault(); e.stopImmediatePropagation(); items.forEach(i => addPicture(i.getAsFile()));
  }, true);
  stage.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault(); });
  stage.addEventListener('drop', e => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); R = stage.getBoundingClientRect();
    const at = toWorld(e.clientX, e.clientY); Array.from(e.dataTransfer.files).forEach((f, i) => addPicture(f, [at[0] + i * 30 / S.V.z, at[1] + i * 30 / S.V.z]));
  });

  /* ---------- export: the whole board on one PDF page, at print sharpness ---------- */
  async function exportPdf(){
    if (!S.open) return;
    finishEdit(); S.sel = []; redraw();
    const box = contentBox(); if (!box){ toast('The board is empty: there is nothing to export yet.'); return; }
    if (typeof PDFLib === 'undefined'){ toast('Export needs the PDF tools, which could not load. Check the connection and try again.'); return; }
    const btn = $('#fbExport'); btn.disabled = true;
    try {
      const pad = 36, bx = box.x - pad, by = box.y - pad, bw = box.w + pad * 2, bh = box.h + pad * 2;
      const k = Math.max(0.5, Math.min(3, 9000 / Math.max(bw, bh))), cv = document.createElement('canvas');
      cv.width = Math.round(bw * k); cv.height = Math.round(bh * k);
      const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
      await Promise.all(S.ink.filter(st => st.k === 'img').map(st => ensureImg(st.img)._p));
      const T = () => c.setTransform(k, 0, 0, k, -bx * k, -by * k);
      T(); S.ink.filter(st => st.k === 'img').forEach(st => drawItem(c, st, k));
      // the highlighter goes on its own sheet so overlapping marks do not darken, then sits under the ink, as on the board
      const hl = document.createElement('canvas'); hl.width = cv.width; hl.height = cv.height; const h = hl.getContext('2d'); h.setTransform(k, 0, 0, k, -bx * k, -by * k);
      S.ink.filter(st => st.t === 'hl').forEach(st => drawItem(h, st, k));
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = .5; c.globalCompositeOperation = 'multiply'; c.drawImage(hl, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      T(); S.ink.filter(st => st.k !== 'img' && st.t !== 'hl').forEach(st => drawItem(c, st, k));
      drawNotesInto(c);
      const png = await new Promise(r => cv.toBlob(r, 'image/png')); if (!png) throw new Error('canvas');
      const pdf = await PDFLib.PDFDocument.create(), im = await pdf.embedPng(await png.arrayBuffer());
      let pw = bw * 0.75, ph = bh * 0.75; const f = Math.min(1, 14400 / Math.max(pw, ph)); pw *= f; ph *= f;   // 1 px = 0.75 pt; PDF pages stop at 200 inches
      const page = pdf.addPage([pw, ph]); page.drawImage(im, { x: 0, y: 0, width: pw, height: ph });
      pdf.setTitle(S.doc.name || 'Board'); pdf.setCreator('Note Hub — Free Board');
      const bytes = await pdf.save(), url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), a = document.createElement('a');
      a.href = url; a.download = (S.doc.name || 'Board').replace(/[\\/:*?"<>|]+/g, '-') + '.pdf'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast('PDF ready: "' + a.download + '"');
    } catch (e) { toast('Could not export the board.'); }
    finally { btn.disabled = false; }
  }
  /* text boxes: each word is drawn where the browser laid it out, so the PDF wraps exactly like the board */
  function drawNotesInto(c){
    R = stage.getBoundingClientRect(); const z = S.V.z;
    worldEl.querySelectorAll('.fb-note').forEach(el => {
      const n = S.notes[findIdx(S.notes, el.dataset.id)]; if (!n) return;
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let node;
      while ((node = tw.nextNode())){
        const cs = getComputedStyle(node.parentElement), font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + n.fs + 'px ' + cs.fontFamily;
        c.font = font; c.fillStyle = cs.color; c.textBaseline = 'alphabetic';
        const asc = c.measureText('Hg').fontBoundingBoxAscent || n.fs * 0.93, txt = node.nodeValue, re = /\S+/g; let m;
        while ((m = re.exec(txt))){
          const rg = document.createRange(); rg.setStart(node, m.index); rg.setEnd(node, m.index + m[0].length);
          const rs = rg.getClientRects(); if (!rs.length) continue;
          if (rs.length === 1){ const [wx, wy] = toWorld(rs[0].left, rs[0].top); c.fillText(m[0], wx, wy + asc); continue; }
          for (let i = 0; i < m[0].length; i++){   // a long word broken over lines: letter by letter
            const r2 = document.createRange(); r2.setStart(node, m.index + i); r2.setEnd(node, m.index + i + 1); const q = r2.getClientRects()[0]; if (!q) continue;
            const [wx, wy] = toWorld(q.left, q.top); c.fillText(m[0][i], wx, wy + asc);
          }
        }
      }
    });
  }
  $('#fbExport').addEventListener('click', exportPdf);

  /* ---------- the list of boards ---------- */
  const boards = () => (typeof docs !== 'undefined' ? docs : []).filter(d => d.kind === 'board' && !d.deletedAt).sort((a, b) => (b.lastOpenedAt || b.updatedAt || 0) - (a.lastOpenedAt || a.updatedAt || 0));
  function ago(t){ if (!t) return ''; const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); }
  function renderList(){
    const list = boards(), g = $('#fbGrid');
    g.innerHTML = '<button type="button" class="fb-card fb-new" data-new="1"><span class="fb-plus">' + ic('plus') + '</span>New board</button>' +
      list.map(d => '<div class="fb-card" role="button" tabindex="0" data-open="' + d.id + '"><canvas width="440" height="275" aria-hidden="true"></canvas><div class="fb-ct"><b>' + esc(d.name) + '<small>' + ago(d.updatedAt) + '</small></b><button type="button" class="fb-more" data-more="' + d.id + '" aria-label="More for ' + esc(d.name) + '"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button></div></div>').join('');
    list.forEach(d => { const cv = g.querySelector('[data-open="' + d.id + '"] canvas'); if (cv) thumb(d, cv); });
  }
  function thumb(d, cv){
    const ink = (d.ink && d.ink[1]) || [], notes = d.notes || [], c = cv.getContext('2d'), w = cv.width, h = cv.height;
    c.clearRect(0, 0, w, h);
    const boxes = ink.map(st => { try { return bb(st); } catch (e) { return null; } }).concat(notes.map(n => ({ x: n.x, y: n.y, w: Math.min(n.w, (String(n.html || '').replace(/<[^>]+>/g, '').length || 4) * n.fs * .55), h: n.fs * 1.4 })));
    const b = union(boxes); if (!b) return;
    const pad = 18, s = Math.min((w - 2 * pad) / Math.max(b.w, 1), (h - 2 * pad) / Math.max(b.h, 1), 1.5);
    c.save(); c.translate(w / 2 - (b.x + b.w / 2) * s, h / 2 - (b.y + b.h / 2) * s); c.scale(s, s);
    ink.filter(st => st.t === 'hl').forEach(st => { c.globalAlpha = .45; drawItem(c, st, s); }); c.globalAlpha = 1;
    ink.filter(st => st.t !== 'hl').forEach(st => drawItem(c, st, s));
    notes.forEach(n => { c.fillStyle = n.c || '#252b39'; c.font = '500 ' + n.fs + 'px "Be Vietnam Pro", Inter, sans-serif'; c.textBaseline = 'top'; String(n.html || '').replace(/<br\s*\/?>|<\/div>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').split('\n').slice(0, 6).forEach((ln, i) => c.fillText(ln, n.x + 4, n.y + 2 + i * n.fs * 1.35, n.w)); });
    c.restore();
  }
  function uniqueName(){ const names = new Set(boards().map(d => d.name)); let i = boards().length + 1; while (names.has('Board ' + i)) i++; return 'Board ' + i; }
  async function newBoard(){
    const now = Date.now(), d = { id: uid(), folderId: null, name: uniqueName(), kind: 'board', pages: 1, createdAt: now, updatedAt: now, lastOpenedAt: now, notes: [], ink: {} };
    docs.push(d);
    try { await DB.put('docs', d); } catch (e) {}
    if (typeof queueDriveSync === 'function') queueDriveSync();
    openBoard(d, true);
  }
  function closeMenu(){ const m = view.querySelector('.fb-menu'); if (m) m.remove(); }
  function boardMenu(id, anchor){
    closeMenu(); const d = docs.find(x => x.id === id); if (!d) return;
    const m = document.createElement('div'); m.className = 'fb-menu'; m.innerHTML = '<button type="button" data-m="open">Open</button><button type="button" data-m="rename">Rename</button><button type="button" data-m="dup">Duplicate</button><button type="button" class="fb-del" data-m="del">Move to Bin</button>';
    view.append(m); const r = anchor.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px'; m.style.top = Math.min(innerHeight - m.offsetHeight - 8, r.bottom + 6) + 'px';
    m.addEventListener('click', async e => {
      const b = e.target.closest('[data-m]'); if (!b) return; closeMenu();
      if (b.dataset.m === 'open') openBoard(d);
      else if (b.dataset.m === 'rename'){ const n = prompt('Board name', d.name); if (n && n.trim()){ d.name = n.trim().slice(0, 80); d.updatedAt = Date.now(); await DB.put('docs', d); if (typeof queueDriveSync === 'function') queueDriveSync(); renderList(); } }
      else if (b.dataset.m === 'dup'){ const now = Date.now(), c = { id: uid(), folderId: null, name: d.name + ' (copy)', kind: 'board', pages: 1, createdAt: now, updatedAt: now, notes: clone(d.notes || []), ink: { 1: clone((d.ink && d.ink[1]) || []) } }; if (!c.ink[1].length) c.ink = {}; docs.push(c); await DB.put('docs', c); if (typeof queueDriveSync === 'function') queueDriveSync(); renderList(); }
      else if (b.dataset.m === 'del'){ if (typeof removeDoc === 'function') await removeDoc(d); else { d.deletedAt = Date.now(); await DB.put('docs', d); } renderList(); try { toast('“' + d.name + '” is in the Bin.'); } catch (er) {} }
    });
  }
  $('#fbGrid').addEventListener('click', e => {
    const more = e.target.closest('[data-more]'); if (more){ e.stopPropagation(); boardMenu(more.dataset.more, more); return; }
    if (e.target.closest('[data-new]')){ newBoard(); return; }
    const c = e.target.closest('[data-open]'); if (c){ const d = docs.find(x => x.id === c.dataset.open); if (d) openBoard(d); }
  });
  $('#fbGrid').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.open){ e.preventDefault(); e.target.click(); } });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.fb-menu,.fb-more')) closeMenu(); }, true);
  $('#fbNewTop').addEventListener('click', newBoard);

  /* ---------- open, close ---------- */
  function setMode(m){ view.dataset.mode = m; }
  async function openBoard(d, fresh){
    await leaveBoard();
    S.doc = d; S.open = true; S.sel = []; lastBoard = d.id; try { localStorage.setItem('nt-fb-last', d.id); } catch (e) {} S.undo = []; S.redo = []; S.editing = null; S.dirty = false;
    setMode('board'); $('#fbName').value = d.name || 'Board'; $('#fbSaved').textContent = '';
    d.lastOpenedAt = Date.now(); try { DB.put('docs', d); } catch (e) {}
    if (d.annStale && Object.keys(d.annStale).length && typeof fetchAnnotations === 'function' && typeof driveTokenValid === 'function' && driveTokenValid()){
      $('#fbSaved').textContent = 'Loading…'; try { await fetchAnnotations(d); } catch (e) {} $('#fbSaved').textContent = '';
    }
    loadFrom(d);
    rebuildTools(); resize();
    let v = null; try { v = JSON.parse(localStorage.getItem('nt-fb-view:' + d.id) || 'null'); } catch (e) {}
    if (v && isFinite(v.x) && isFinite(v.y) && v.z > 0 && !fresh) Object.assign(S.V, { x: v.x, y: v.y, z: clampZ(v.z) }); else fitView(false);
    redraw();
  }
  function loadFrom(d){
    S.ink = ((d.ink && d.ink[1]) || []).slice(); S.notes = (d.notes || []).slice();
    S.inkRef = (d.ink && d.ink[1]) || null; S.notesRef = d.notes || null; S.ver++;
    renderNotes(); syncUndo(); redraw();
  }
  async function leaveBoard(){
    measHide();
    if (!S.doc) return;
    finishEdit(); if (G) finishGesture(G, true); hidePops();
    const nm = ($('#fbName').value || '').trim(); if (nm && nm !== S.doc.name){ S.doc.name = nm.slice(0, 80); S.dirty = true; }
    await saveNow();
    S.doc = null; S.open = false; S.ink = []; S.notes = []; renderNotes(); clear(cImg); clear(cHl); clear(cInk); clear(cLive); clear(cPred);
    if (typeof queueDriveSync === 'function') queueDriveSync();   // closing the board is the moment to sync, as for a file
  }
  window.fbBoardOpen = () => !!S.open;
  async function showList(){ await leaveBoard(); lastBoard = null; try { localStorage.removeItem('nt-fb-last'); } catch (e) {} setMode('list'); renderList(); }
  $('#fbBack').addEventListener('click', showList);
  $('#fbName').addEventListener('change', () => { const nm = $('#fbName').value.trim(); if (S.doc && nm && nm !== S.doc.name){ S.doc.name = nm.slice(0, 80); S.dirty = true; saveNow(); } });
  $('#fbName').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); e.target.blur(); } });

  // another device changed this board (Drive sync): take its version, unless there is an unsaved edit here
  setInterval(() => {
    if (!S.open || !S.doc || typeof docs === 'undefined') return;
    const cur = docs.find(x => x.id === S.doc.id);
    if (!cur || cur.deletedAt){ showList(); return; }
    if (S.ink.some(st => st.k === 'img' && !IMGS[st.img])) redraw();   // a picture that has just come down from Drive
    if (cur !== S.doc){ S.doc = cur; }
    const ink1 = (cur.ink && cur.ink[1]) || null, notes = cur.notes || null;
    if ((ink1 !== S.inkRef || notes !== S.notesRef) && !S.dirty && !G && !S.editing && !saveT){ loadFrom(cur); if (cur.name && document.activeElement !== $('#fbName')) $('#fbName').value = cur.name; }
  }, 1500);
  addEventListener('pagehide', () => { if (S.dirty) saveNow(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.dirty) saveNow(); });

  /* ---------- a workspace of Note Hub ---------- */
  let lastBoard = null; try { lastBoard = localStorage.getItem('nt-fb-last') || null; } catch (e) {}
  function openHere(){
    libView = 'freeboard'; renderLibrary();
    const d = lastBoard && typeof docs !== 'undefined' ? docs.find(x => x.id === lastBoard && x.kind === 'board' && !x.deletedAt) : null;
    if (S.open){ resize(); redraw(); }
    else if (d) openBoard(d);
    else { setMode('list'); renderList(); }
  }
  window.freeboardOpenHere = openHere;
  const prev = renderLibrary;
  renderLibrary = function(){
    const out = prev.apply(this, arguments);
    const on = libView === 'freeboard', was = !view.classList.contains('hidden');
    view.classList.toggle('hidden', !on);
    if (was && !on){ lastBoard = S.doc ? S.doc.id : null; leaveBoard().then(() => setMode('list')); }
    else if (on && view.dataset.mode === 'list') renderList();
    return out;
  };
  // Switch, as in the other workspaces
  const sw = document.createElement('button'); sw.type = 'button'; sw.className = 'nt-switch-btn'; sw.title = 'Switch workspace';
  sw.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg><span>Switch</span>';
  sw.addEventListener('click', () => { if (window.ntToggleSwitch) window.ntToggleSwitch(sw); });
  $('#fbSwitchSlot').replaceWith(sw);
  setMode('list'); rebuildTools();
  if (new URLSearchParams(location.search).get('tab') === 'freeboard'){   // ?tab=freeboard: open it once the library is loaded
    let n = 0; const t = setInterval(() => { if ((typeof appReady !== 'undefined' && appReady) || ++n > 100){ clearInterval(t); openHere(); } }, 100);
  }
  window.__fb = { S, P, openBoard, showList, newBoard, setTool, fitView, zoomAt };   // for tests
})();
