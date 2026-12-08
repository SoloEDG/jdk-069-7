import type { Side } from '../../../shared/document';

/** 交点配件：压扣（接通）/ 绝缘套（隔开）。无配件的交点即使经纬导电也不导通。 */
export type FittingKind = 'stud' | 'sleeve';

/** 电路编号：两路独立检测回路 A / B。 */
export type CircuitId = 'A' | 'B';

export interface CellRef {
  row: number;
  end: number;
}

/** 一次剪断：在某根纱线上、指定织点之前剪断，剪断后前后两个纱段电气分离。 */
export interface Cut {
  id: string;
  axis: 'warp' | 'weft';
  /** warp 时为经线序号 end；weft 时为纬线序号 row */
  line: number;
  /** 该织点（含）与其前一个织点之间的边界 */
  before: number;
  note: string;
}

export interface Fitting extends CellRef {
  kind: FittingKind;
}

export interface Terminal extends CellRef {
  id: string;
  circuit: CircuitId;
  label: string;
  axis: 'warp' | 'weft';
}

export interface CircuitDocument {
  title: string;
  width: number;
  height: number;
  /** 被选为导电纱的经线 end 序号（有限几根） */
  conductiveWarp: number[];
  /** 被选为导电纱的纬线 row 序号（有限几根） */
  conductiveWeft: number[];
  /** 平纹开口：lift[row][end] 为 true 时该织点经线在正面之上 */
  lift: boolean[][];
  /** 交点配件表，键为 row:end */
  fittings: Record<string, Fitting>;
  cuts: Cut[];
  terminals: Terminal[];
}

export const cellKey = (cell: CellRef): string => `${cell.row}:${cell.end}`;

export const sameCell = (a: CellRef, b: CellRef): boolean => a.row === b.row && a.end === b.end;

/** 经/纬纱线的织物编号，如 W3、P5（W=经 warp，P=纬 pick）。 */
export function yarnLabel(axis: 'warp' | 'weft', line: number): string {
  return `${axis === 'warp' ? 'W' : 'P'}${line + 1}`;
}

export const sideNames: Record<Side, string> = { face: '正面', back: '反面' };

export const circuitNames: Record<CircuitId, string> = { A: '回路甲', B: '回路乙' };

export const circuitColors: Record<CircuitId, string> = { A: '#2f6f57', B: '#b0572e' };
