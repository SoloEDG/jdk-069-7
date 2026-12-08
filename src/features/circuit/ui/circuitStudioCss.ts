export const circuitStudioCss = `
.circuit-shell {
  --paper: #f4efe5;
  --card: #fcf8ee;
  --ink: #23352b;
  --muted: #665e4e;
  --rule: #d4c9b4;
  --soft: #ebe1cf;
  --forest: #2f6f57;
  --copper: #b0572e;
  --danger: #a33c2b;
  --mono: 'IBM Plex Mono', 'PingFang SC', monospace;
  --body: 'DM Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  --display: 'Instrument Serif', 'Songti SC', 'Noto Serif CJK SC', serif;
  min-height: 100vh;
  background: radial-gradient(ellipse at 55% 8%, #faf6ea, transparent 72%);
  color: var(--ink);
  font: 14px var(--body);
}
.circuit-shell button { font: inherit; color: inherit; cursor: pointer; }
.circuit-shell button:disabled { cursor: default; opacity: .45; }
.circuit-shell h1, .circuit-shell h2, .circuit-shell h3, .circuit-shell p { margin: 0; }
.circuit-shell .kicker { color: var(--copper); font: 600 10px/1.25 var(--mono); letter-spacing: .14em; }
.circuit-shell h2 { font-family: var(--display); font-size: 21px; letter-spacing: -.02em; margin-top: 4px; }
.circuit-shell h3 { font-size: 13px; }

.circuit-topbar {
  border-bottom: 1px solid var(--rule);
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px max(22px, calc((100vw - 1360px) / 2));
}
.circuit-brand { display: flex; align-items: center; gap: 10px; font-family: var(--display); font-size: 21px; font-weight: 600; }
.circuit-brand-mark { display: grid; place-items: center; width: 31px; height: 31px; border-radius: 50%; background: var(--forest); color: #f2e6c6; }
.circuit-top-actions { display: flex; gap: 10px; align-items: center; }
.circuit-shell .button {
  display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px;
  border: 1px solid var(--rule); border-radius: 4px; background: var(--card); white-space: nowrap;
}
.circuit-shell .button:hover:not(:disabled) { background: var(--soft); }
.circuit-shell .button.danger { border-color: var(--danger); color: var(--danger); }
.segmented.circuit-segmented { border: 1px solid var(--rule); background: #efe5d2; display: inline-flex; padding: 3px; border-radius: 4px; }
.segmented.circuit-segmented button { padding: 5px 14px; border: 0; background: transparent; border-radius: 2px; color: var(--muted); }
.segmented.circuit-segmented button[aria-pressed=true] { color: #f9ecd4; background: var(--forest); }

.circuit-layout {
  width: min(1360px, calc(100% - 44px)); margin: 0 auto; padding: 22px 0 40px;
  display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(360px, .92fr); gap: 16px; align-items: start;
}
.circuit-side { display: grid; gap: 14px; min-width: 0; }
.circuit-panel { background: var(--card); border: 1px solid var(--rule); border-radius: 6px; padding: 16px; box-shadow: 0 2px 3px #55452909; min-width: 0; }
.circuit-panel-head { display: flex; align-items: start; justify-content: space-between; gap: 10px; margin-bottom: 13px; }
.verdict-badge { font: 600 11px var(--mono); padding: 5px 9px; border-radius: 999px; white-space: nowrap; }
.verdict-badge.ok { background: #dcebe2; color: var(--forest); border: 1px solid #b9d4c5; }
.verdict-badge.bad { background: #f3ddd6; color: var(--danger); border: 1px solid #ddb5a9; }

.circuit-board { background: repeating-linear-gradient(92deg, #e9ddc5 0 2px, #e8dcc4 2px 4px); border: 1px solid #cfc1a6; border-radius: 4px; padding: 14px; }
.circuit-corner { display: flex; justify-content: space-between; font: 11px var(--mono); color: #766449; margin-bottom: 8px; }
.circuit-grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px; background: #3a3930; padding: 6px; border-radius: 3px; }
.circuit-cell {
  position: relative; aspect-ratio: 1; border-radius: 3px; border: 1px solid #0003; padding: 0;
  display: grid; place-items: center; background: #e7ddc8; overflow: hidden;
}
.circuit-cell.is-ground { background: #ded2bb; }
.circuit-cell.warp-line::after, .circuit-cell.weft-line::before { content: ''; position: absolute; inset: 14%; background: #8b827055; border-radius: 2px; }
.circuit-cell.warp-line::after { width: 26%; inset-inline: auto; }
.circuit-cell.weft-line::before { height: 26%; inset-block: auto; }
.circuit-cell.circuit-a { background: linear-gradient(135deg, #cfe2d7, #9cc6b3); }
.circuit-cell.circuit-b { background: linear-gradient(135deg, #f0d7c9, #d89c7d); }
.circuit-cell.is-selected { outline: 2px solid var(--copper); outline-offset: 1px; z-index: 1; }
.over-mark { position: absolute; top: 2px; left: 4px; font: 9px var(--mono); color: #5b5242; opacity: .75; }
.fitting-mark {
  position: relative; z-index: 2; display: grid; place-items: center;
  width: 58%; height: 58%; border-radius: 50%; font: 700 12px var(--mono);
}
.circuit-cell.has-stud .fitting-mark { background: #1f3d33; color: #f4e9cf; box-shadow: 0 0 0 2px #f4e9cf66, 0 2px 4px #0006; }
.circuit-cell.has-sleeve .fitting-mark { background: #f6ecd6; color: #7d4b22; border: 2px dashed #9a6a3a; }
.circuit-cell.fitting-hidden .fitting-mark { opacity: .32; filter: grayscale(.7); }
.terminal-mark {
  position: absolute; right: 2px; bottom: 1px; z-index: 3;
  font: 700 9px var(--mono); background: #23352b; color: #f4e9cf; border-radius: 3px; padding: 1px 3px;
}
.cut-mark { position: absolute; left: -7px; top: 50%; transform: translateY(-50%); z-index: 4; font-size: 13px; filter: drop-shadow(0 0 2px #fff); }
.circuit-ruler { display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px; margin-top: 6px; }
.circuit-ruler span { text-align: center; font: 10px var(--mono); color: #8a7a5e; }
.circuit-ruler .ruler-conductive { color: var(--forest); font-weight: 700; }
.circuit-ruler-rows { display: none; }
.circuit-legend { list-style: none; display: flex; flex-wrap: wrap; gap: 8px 16px; margin: 10px 0 0; padding: 0; font-size: 11px; color: var(--muted); }
.circuit-legend li { display: inline-flex; align-items: center; gap: 6px; }
.swatch { width: 12px; height: 12px; border-radius: 3px; display: inline-block; }
.swatch-stud { background: #1f3d33; border-radius: 50%; }
.swatch-sleeve { background: #f6ecd6; border: 1px dashed #9a6a3a; }
.swatch-cut { background: transparent; font-size: 12px; width: auto; height: auto; }
.swatch-hidden { background: #c9c0ae; opacity: .5; }

.circuit-log { margin-top: 10px; font-size: 12px; color: var(--copper); background: #f6ecdc; border: 1px solid var(--rule); border-radius: 4px; padding: 8px 10px; }
.edit-dock { margin-top: 12px; border-top: 1px solid var(--rule); padding-top: 12px; display: grid; gap: 9px; }
.edit-dock-title { display: grid; gap: 3px; font-size: 12px; }
.edit-dock-title span { color: var(--muted); font: 11px var(--mono); }
.edit-dock-actions { display: flex; flex-wrap: wrap; gap: 8px; }

.circuit-result { border: 1px solid var(--rule); border-radius: 5px; padding: 10px 11px; margin-bottom: 9px; background: #f8f1e4; }
.circuit-result.ok { border-left: 4px solid var(--forest); }
.circuit-result.bad { border-left: 4px solid var(--danger); }
.circuit-result header { display: flex; align-items: center; gap: 8px; }
.circuit-result header em { margin-left: auto; font-style: normal; font: 600 11px var(--mono); color: var(--forest); }
.circuit-result.bad header em { color: var(--danger); }
.circuit-result > p { margin-top: 5px; font-size: 11px; color: var(--muted); }
.circuit-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; background: var(--forest); }
.circuit-dot[data-circuit=B] { background: var(--copper); }
.trace-list { margin: 8px 0 0; padding-left: 4px; list-style: none; display: grid; gap: 4px; font: 11px var(--mono); }
.trace-list small { color: var(--muted); }
.isolation-line { font-size: 12px; border-radius: 4px; padding: 8px 10px; }
.isolation-line.ok { background: #dcebe2; color: var(--forest); }
.isolation-line.bad { background: #f3ddd6; color: var(--danger); }
.warn-line { margin-top: 8px; font-size: 11px; color: #8a6a2f; }

.critical-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.critical-list li { border: 1px solid var(--rule); border-radius: 5px; padding: 9px 10px; background: #f8f1e4; }
.critical-list li.essential { border-left: 4px solid var(--danger); }
.critical-list li.optional { border-left: 4px solid #b8ac93; opacity: .85; }
.critical-title { display: flex; align-items: center; gap: 8px; }
.critical-title em { margin-left: auto; font-style: normal; font: 600 10px var(--mono); padding: 2px 6px; border-radius: 999px; }
.critical-list .essential .critical-title em { background: #f3ddd6; color: var(--danger); }
.critical-list .optional .critical-title em { background: var(--soft); color: var(--muted); }
.critical-list p { font: 11px var(--mono); color: var(--ink); margin: 5px 0 3px; }
.critical-list small { color: var(--muted); font-size: 11px; }

.wiring-table { width: 100%; border-collapse: collapse; font-size: 11px; }
.wiring-table th { text-align: left; font: 600 10px var(--mono); color: var(--muted); padding: 4px 5px; border-bottom: 1px solid var(--rule); }
.wiring-table td { padding: 6px 5px; border-bottom: 1px solid #e6dcc8; vertical-align: top; }
.wiring-table .wiring-detail { color: var(--muted); min-width: 150px; }
.junction-caption { margin: 13px 0 7px; color: var(--ink); }
.junction-audit { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; font: 11px var(--mono); }
.junction-audit .on-side { color: var(--forest); }
.junction-audit .off-side { color: var(--muted); }
.audit-note { margin-top: 9px; font-size: 11px; color: var(--muted); border-top: 1px solid var(--rule); padding-top: 8px; }
.yarn-line { font-size: 12px; margin-top: 6px; color: var(--muted); }
.yarn-line strong { color: var(--ink); }

@media (max-width: 1080px) {
  .circuit-layout { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 560px) {
  .circuit-topbar { flex-direction: column; gap: 10px; align-items: flex-start; }
  .wiring-table { font-size: 10px; }
}
`;
