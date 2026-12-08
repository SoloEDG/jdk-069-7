import type { CircuitDocument, Fitting, FittingKind } from './types';
import { cellKey, yarnLabel } from './types';
import { criticalCutId } from './sample';

export type EditOutcome = { document: CircuitDocument; message: string };

function cloneLift(document: CircuitDocument): boolean[][] {
  return document.lift.map(row => [...row]);
}

/** 循环切换交点配件：无 → 压扣 → 绝缘套 → 无。只有导电经纬交点允许放置。 */
export function cycleFitting(document: CircuitDocument, cell: { row: number; end: number }): EditOutcome {
  if (!document.conductiveWarp.includes(cell.end) || !document.conductiveWeft.includes(cell.row)) {
    return { document, message: '该织点不是导电经纬交点，配件只能放在导电交点上' };
  }
  const key = cellKey(cell);
  const current = document.fittings[key];
  const next: FittingKind | null = !current ? 'stud' : current.kind === 'stud' ? 'sleeve' : null;
  const fittings = { ...document.fittings };
  if (next === null) delete fittings[key];
  else fittings[key] = { ...cell, kind: next };
  const label = next === 'stud' ? '压扣（经纬接通）' : next === 'sleeve' ? '绝缘套（交点隔开）' : '裸交点（不接通）';
  return {
    document: { ...document, fittings },
    message: `${yarnLabel('warp', cell.end)} × ${yarnLabel('weft', cell.row)} 改为：${label}`,
  };
}

/** 翻转该织点开口：经纱上下换位，压扣/绝缘套随之移到另一面（电路拓扑不变，需复核检测表）。 */
export function flipWeave(document: CircuitDocument, cell: { row: number; end: number }): EditOutcome {
  const lift = cloneLift(document);
  lift[cell.row][cell.end] = !lift[cell.row][cell.end];
  const fitting = document.fittings[cellKey(cell)];
  const moved = fitting
    ? `，${fitting.kind === 'stud' ? '压扣接合' : '绝缘套'}移到${lift[cell.row][cell.end] ? '正面' : '反面'}`
    : '';
  return {
    document: { ...document, lift },
    message: `第 ${cell.row + 1} 行·第 ${cell.end + 1} 列开口翻转${moved}，请按反面/正面复核检测接线表`,
  };
}

/** 关键剪断的撤销/还原切换，用于「必须剪断」验证。 */
export function toggleCriticalCut(document: CircuitDocument): EditOutcome {
  const exists = document.cuts.some(cut => cut.id === criticalCutId);
  const cut = initialCut();
  if (exists) {
    return {
      document: { ...document, cuts: document.cuts.filter(item => item.id !== criticalCutId) },
      message: '已撤销 P8 剪断：两段重新连成一根，甲乙两路将经 P8 误连',
    };
  }
  return {
    document: { ...document, cuts: [...document.cuts, cut] },
    message: '已还原 P8 剪断：两段在断口分离，两路恢复独立',
  };
}

export function initialCut() {
  return {
    id: criticalCutId,
    axis: 'weft' as const,
    line: 8,
    before: 7,
    note: 'P8 在 W8 之前剪断：左段属甲路、右段属乙路，不剪则两路经 P8 误连',
  };
}

export function fittingAt(document: CircuitDocument, cell: { row: number; end: number }): Fitting | undefined {
  return document.fittings[cellKey(cell)];
}
