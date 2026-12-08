import type { Side } from '../../../shared/document';
import type { CircuitDocument, CellRef, CircuitId } from '../model/types';
import { cellKey, circuitColors, yarnLabel } from '../model/types';
import { componentAtCell, junctionSide } from '../model/network';
import type { VerificationReport } from '../model/verify';
import { fittingAt } from '../model/edits';

interface Props {
  document: CircuitDocument;
  side: Side;
  selected: CellRef;
  report: VerificationReport;
  onSelect: (cell: CellRef) => void;
}

interface CellView {
  row: number;
  end: number;
  conductiveWarp: boolean;
  conductiveWeft: boolean;
  top: 'warp' | 'weft';
  fitting: 'stud' | 'sleeve' | null;
  fittingSide: Side | null;
  circuit: CircuitId | null;
  terminal: string | null;
}

export function CircuitCanvas({ document, side, selected, report, onSelect }: Props) {
  const warpSet = new Set(document.conductiveWarp);
  const weftSet = new Set(document.conductiveWeft);
  const terminalAt = new Map<string, string>();
  document.terminals.forEach(terminal => terminalAt.set(cellKey(terminal), terminal.label));

  const circuitByComponent = new Map<number, CircuitId>();
  (['A', 'B'] as CircuitId[]).forEach(circuit => {
    const componentId = report.circuits[circuit].componentId;
    if (componentId === null) return;
    circuitByComponent.set(componentId, circuit);
  });

  const cells: CellView[] = [];
  for (let row = 0; row < document.height; row++) {
    for (let end = 0; end < document.width; end++) {
      const cell = { row, end };
      const key = cellKey(cell);
      const fitting = fittingAt(document, cell);
      const componentId = componentAtCell(report.network, cell);
      const conductiveWarp = warpSet.has(end);
      const conductiveWeft = weftSet.has(row);
      const warpTop = document.lift[row][end] === (side === 'face');
      cells.push({
        row,
        end,
        conductiveWarp,
        conductiveWeft,
        top: warpTop ? 'warp' : 'weft',
        fitting: fitting?.kind ?? null,
        fittingSide: fitting ? junctionSide(document, cell) : null,
        circuit: componentId === null ? null : circuitByComponent.get(componentId) ?? null,
        terminal: terminalAt.get(key) ?? null,
      });
    }
  }

  const weftCutKeys = new Set(
    document.cuts
      .filter(cut => cut.axis === 'weft')
      .map(cut => `${cut.line}:${cut.before}`),
  );

  return (
    <div className="circuit-board">
      <div className="circuit-corner" aria-hidden="true">
        <span>{side === 'face' ? '正面' : '反面'} · 行=纬 / 列=经</span>
      </div>
      <div className="circuit-grid" role="grid" aria-label="导电织样网格，点击织点选择">
        {cells.map(cell => {
          const conductive = cell.conductiveWarp || cell.conductiveWeft;
          const isSelected = selected.row === cell.row && selected.end === cell.end;
          const hiddenFitting = cell.fitting && cell.fittingSide !== side;
          const classes = [
            'circuit-cell',
            conductive ? 'is-conductive' : 'is-ground',
            cell.conductiveWarp ? 'warp-line' : '',
            cell.conductiveWeft ? 'weft-line' : '',
            cell.circuit ? `circuit-${cell.circuit.toLowerCase()}` : '',
            cell.fitting ? `has-${cell.fitting}` : '',
            hiddenFitting ? 'fitting-hidden' : '',
            isSelected ? 'is-selected' : '',
          ].filter(Boolean).join(' ');
          return (
            <button
              type="button"
              role="gridcell"
              key={cellKey(cell)}
              className={classes}
              aria-label={`第 ${cell.row + 1} 行第 ${cell.end + 1} 列`}
              aria-pressed={isSelected}
              onClick={() => onSelect({ row: cell.row, end: cell.end })}
            >
              <span className="over-mark" aria-hidden="true">{cell.top === 'warp' ? '经' : '纬'}</span>
              {cell.fitting && (
                <span className="fitting-mark" aria-hidden="true">
                  {cell.fitting === 'stud' ? '扣' : '套'}
                </span>
              )}
              {cell.terminal && <span className="terminal-mark" aria-hidden="true">{cell.terminal}</span>}
              {cell.conductiveWeft && weftCutKeys.has(`${cell.row}:${cell.end}`) && (
                <span className="cut-mark" aria-hidden="true">✂</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="circuit-ruler circuit-ruler-cols" aria-hidden="true">
        {Array.from({ length: document.width }, (_, end) => (
          <span key={end} className={warpSet.has(end) ? 'ruler-conductive' : ''}>{yarnLabel('warp', end)}</span>
        ))}
      </div>
      <div className="circuit-ruler circuit-ruler-rows" aria-hidden="true">
        {Array.from({ length: document.height }, (_, row) => (
          <span key={row} className={weftSet.has(row) ? 'ruler-conductive' : ''}>{yarnLabel('weft', row)}</span>
        ))}
      </div>
      <ul className="circuit-legend" aria-label="图例">
        <li><i className="swatch swatch-a" />回路甲（A1–A2）</li>
        <li><i className="swatch swatch-b" />回路乙（B1–B2）</li>
        <li><i className="swatch swatch-stud" />压扣接通</li>
        <li><i className="swatch swatch-sleeve" />绝缘套隔开</li>
        <li><i className="swatch swatch-cut" />✂ 剪断断口</li>
        <li><i className="swatch swatch-hidden" />灰标=配件在另一面</li>
      </ul>
      <style>{`
        .swatch-a { background: ${circuitColors.A}; }
        .swatch-b { background: ${circuitColors.B}; }
      `}</style>
    </div>
  );
}
