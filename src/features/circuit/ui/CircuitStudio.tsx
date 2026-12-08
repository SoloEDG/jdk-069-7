import { useMemo, useState } from 'react';
import { Layers, RotateCcw, Scissors, Repeat, Plug, ShieldBan, FlipHorizontal2, ClipboardList } from 'lucide-react';
import type { Side } from '../../../shared/document';
import {
  buildWiringTable,
  cycleFitting,
  fittingAt,
  flipWeave,
  initialCircuitDocument,
  sideAudit,
  toggleCriticalCut,
  verifyDocument,
} from '../index';
import type { CircuitDocument, CellRef } from '../model/types';
import { cellKey, circuitNames, sideNames, yarnLabel } from '../model/types';
import { junctionSide } from '../model/network';
import { CircuitCanvas } from './CircuitCanvas';
import { circuitStudioCss } from './circuitStudioCss';

export function CircuitStudio() {
  const factory = initialCircuitDocument;
  const [document, setDocument] = useState<CircuitDocument>(factory);
  const [side, setSide] = useState<Side>('face');
  const [selected, setSelected] = useState<CellRef>({ row: 8, end: 5 });
  const [log, setLog] = useState<string>('载入示例：两路在默认剪断与绝缘处置下相互独立。');

  const report = useMemo(() => verifyDocument(document), [document]);
  const table = useMemo(() => buildWiringTable(document, report, side), [document, report, side]);
  const audit = useMemo(() => sideAudit(document, report, side), [document, report, side]);
  const cutActive = document.cuts.length > 0;
  const fitting = fittingAt(document, selected);
  const conductiveCell = document.conductiveWarp.includes(selected.end) && document.conductiveWeft.includes(selected.row);

  function apply(outcome: ReturnType<typeof cycleFitting>) {
    setDocument(outcome.document);
    setLog(outcome.message);
  }

  function reset() {
    setDocument(factory());
    setSide('face');
    setSelected({ row: 8, end: 5 });
    setLog('已还原示例织样与全部配件、剪断处置。');
  }

  return (
    <div className="circuit-shell">
      <style>{circuitStudioCss}</style>
      <header className="circuit-topbar">
        <div className="circuit-brand">
          <span className="circuit-brand-mark" aria-hidden="true"><Layers size={18} /></span>
          <span>织间 · 导电检测回路工作台</span>
        </div>
        <div className="circuit-top-actions">
          <div className="segmented circuit-segmented" role="group" aria-label="查看面">
            {(['face', 'back'] as Side[]).map(value => (
              <button key={value} type="button" aria-pressed={side === value} onClick={() => setSide(value)}>
                {sideNames[value]}
              </button>
            ))}
          </div>
          <button type="button" className="button" onClick={reset}><RotateCcw size={15} /> 还原示例</button>
        </div>
      </header>

      <main className="circuit-layout">
        <section className="circuit-panel circuit-stage" aria-labelledby="canvas-heading">
          <header className="circuit-panel-head">
            <div>
              <p className="kicker">WOVEN CONDUCTIVE SAMPLE</p>
              <h2 id="canvas-heading">{document.title}（{document.width} 经 × {document.height} 纬）</h2>
            </div>
            <span className={`verdict-badge ${report.ready ? 'ok' : 'bad'}`}>
              {report.ready ? '两路可分别测通' : '存在断路/误连'}
            </span>
          </header>
          <CircuitCanvas document={document} side={side} selected={selected} report={report} onSelect={setSelected} />
          <p className="circuit-log" role="status">{log}</p>

          <div className="edit-dock">
            <div className="edit-dock-title">
              <strong>当前织点</strong>
              <span>
                第 {selected.row + 1} 行 · 第 {selected.end + 1} 列 ·
                {' '}{yarnLabel('warp', selected.end)} × {yarnLabel('weft', selected.row)}
                {fitting && ` · ${fitting.kind === 'stud' ? '压扣' : '绝缘套'}在${sideNames[junctionSide(document, selected)]}`}
              </span>
            </div>
            <div className="edit-dock-actions">
              <button type="button" className="button" disabled={!conductiveCell}
                onClick={() => apply(cycleFitting(document, selected))}>
                {fitting?.kind === 'stud' ? <ShieldBan size={15} /> : <Plug size={15} />}
                {!fitting ? '放压扣' : fitting.kind === 'stud' ? '换绝缘套' : '拆成裸交点'}
              </button>
              <button type="button" className="button"
                onClick={() => apply(flipWeave(document, selected))}>
                <FlipHorizontal2 size={15} /> 开口翻到另一面
              </button>
              <button type="button" className={`button ${cutActive ? '' : 'danger'}`}
                onClick={() => apply(toggleCriticalCut(document))}>
                <Scissors size={15} /> {cutActive ? '撤销 P8 剪断（验证用）' : '还原 P8 剪断'}
              </button>
            </div>
          </div>
        </section>

        <aside className="circuit-side">
          <section className="circuit-panel" aria-labelledby="verify-heading">
            <header className="circuit-panel-head">
              <div><p className="kicker">CONTINUITY</p><h2 id="verify-heading">通断验证</h2></div>
            </header>
            {(['A', 'B'] as const).map(circuit => {
              const result = report.circuits[circuit];
              return (
                <article key={circuit} className={`circuit-result ${result.connected ? 'ok' : 'bad'}`}>
                  <header>
                    <span className="circuit-dot" data-circuit={circuit} />
                    <strong>{circuitNames[circuit]}</strong>
                    <em>{result.connected ? '接通' : '断路'}</em>
                  </header>
                  <p>{result.reason}</p>
                  <ol className="trace-list">
                    {result.path.map((hop, index) => (
                      <li key={`${hop.segment.id}-${index}`}>
                        {index + 1}. {yarnLabel(hop.segment.axis, hop.segment.line)}
                        {hop.segment.from === hop.segment.to
                          ? ` 单点（${hop.segment.from + 1}）`
                          : ` 段（${hop.segment.from + 1}–${hop.segment.to + 1}）`}
                        {hop.junction && (
                          <small>
                            {' '}→ {sideNames[hop.junction.side]}压扣
                            （{hop.junction.cell.row + 1} 行·{hop.junction.cell.end + 1} 列）
                          </small>
                        )}
                      </li>
                    ))}
                  </ol>
                </article>
              );
            })}
            <p className={`isolation-line ${report.isolated ? 'ok' : 'bad'}`}>
              {report.isolated
                ? '甲乙分量编号不同：无共用纱段误连，隔离测量应全部高阻。'
                : '甲乙已并入同一分量：存在误连，请检查剪断与绝缘套。'}
            </p>
            {report.bareJunctions.length > 0 && (
              <p className="warn-line">
                另有 {report.bareJunctions.length} 个导电交点为裸交点（无压扣不接通），不会造成短路。
              </p>
            )}
          </section>

          <section className="circuit-panel" aria-labelledby="critical-heading">
            <header className="circuit-panel-head">
              <div><p className="kicker">MUST SEPARATE</p><h2 id="critical-heading">必须剪断 / 隔开的交会处</h2></div>
            </header>
            <ul className="critical-list">
              {report.critical.map(point => (
                <li key={point.id} className={point.essential ? 'essential' : 'optional'}>
                  <div className="critical-title">
                    <strong>{point.title}</strong>
                    <em>{point.essential ? '关键' : '冗余'}</em>
                  </div>
                  <p>{point.location}</p>
                  <small>{point.detail}</small>
                </li>
              ))}
            </ul>
          </section>

          <section className="circuit-panel" aria-labelledby="wiring-heading">
            <header className="circuit-panel-head">
              <div><p className="kicker">TEST LEADS · {sideNames[side]}</p><h2 id="wiring-heading">检测接线表</h2></div>
              <Repeat size={16} aria-hidden="true" />
            </header>
            <table className="wiring-table">
              <thead>
                <tr><th>#</th><th>路</th><th>接线步骤</th><th>读数 / 路线</th><th>面</th></tr>
              </thead>
              <tbody>
                {table.rows.map(row => (
                  <tr key={row.order}>
                    <td>{row.order}</td>
                    <td><span className="circuit-dot" data-circuit={row.circuit} />{row.circuit}</td>
                    <td>{row.step}</td>
                    <td className="wiring-detail">{row.detail}</td>
                    <td>{row.side === 'both' ? '双面' : sideNames[row.side]}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3 className="junction-caption">配件所在面复核（{sideNames[side]}）</h3>
            <ul className="junction-audit">
              {audit.shown.map(junction => (
                <li key={cellKey(junction.cell)} className="on-side">
                  {junction.kind === 'stud' ? '压扣' : '绝缘套'} ·
                  {' '}第 {junction.cell.row + 1} 行·第 {junction.cell.end + 1} 列 · 当前面可见
                </li>
              ))}
              {audit.hidden.map(junction => (
                <li key={cellKey(junction.cell)} className="off-side">
                  {junction.kind === 'stud' ? '压扣' : '绝缘套'} ·
                  {' '}第 {junction.cell.row + 1} 行·第 {junction.cell.end + 1} 列 · 在{sideNames[junction.side === 'face' ? 'back' : 'face']}
                </li>
              ))}
            </ul>
            <p className="audit-note">
              共 {audit.segmentCount} 个连续导电纱段；翻面或开口换位后接线柱露出面与压扣可见面同步重算。
            </p>
          </section>

          <section className="circuit-panel" aria-labelledby="yarn-heading">
            <header className="circuit-panel-head">
              <div><p className="kicker">SELECTED YARNS</p><h2 id="yarn-heading">导电纱选择</h2></div>
              <ClipboardList size={16} aria-hidden="true" />
            </header>
            <p className="yarn-line"><strong>经纱：</strong>{document.conductiveWarp.map(end => yarnLabel('warp', end)).join('、')}</p>
            <p className="yarn-line"><strong>纬纱：</strong>{document.conductiveWeft.map(row => yarnLabel('weft', row)).join('、')}</p>
            <p className="yarn-line"><strong>剪断：</strong>{cutActive ? document.cuts.map(cut => `${yarnLabel(cut.axis, cut.line)} 在织点 ${cut.before + 1} 前断开`).join('；') : '无（当前为误连状态）'}</p>
          </section>
        </aside>
      </main>
    </div>
  );
}
