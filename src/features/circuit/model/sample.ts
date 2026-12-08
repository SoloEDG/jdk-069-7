import type { CircuitDocument, Fitting } from './types';
import { cellKey } from './types';

/** 小织样：10 经 × 10 纬，平纹地组织（lift 为 true 时该织点经纱浮在正面之上）。 */
export const sampleWidth = 10;
export const sampleHeight = 10;

/** 有限几根导电纱：经线 W3 / W6 / W8，纬线 P3 / P6 / P8。 */
export const conductiveWarpEnds = [2, 5, 7];
export const conductiveWeftRows = [2, 5, 8];

/** 关键剪断：P8 在第 8 列（end=7）之前断开，左段 P8-L 归甲路，右段 P8-R 归乙路。 */
export const criticalCutId = 'cut-P8-before-W8';

type FittingSpec = [row: number, end: number, kind: Fitting['kind']];

/**
 * 九个导电交点的处置：
 * 压扣（stud）= 无绝缘且带压扣，经纬导通；绝缘套（sleeve）= 同面也不导通。
 */
const fittingSpecs: FittingSpec[] = [
  [2, 2, 'stud'],   // 甲路骨干：W3 × P3
  [2, 5, 'stud'],   // W6 并入甲路（经 P3）
  [2, 7, 'sleeve'], // W8 与 P3 隔开
  [5, 2, 'sleeve'], // W3 与 P6 隔开
  [5, 5, 'stud'],   // P6 经 W6 并入甲路
  [5, 7, 'sleeve'], // 关键绝缘：W8 与 P6 隔开，否则甲乙在此误连
  [8, 2, 'sleeve'], // W3 与 P8 隔开
  [8, 5, 'stud'],   // 甲路延伸到 P8 左段
  [8, 7, 'stud'],   // 乙路骨干：W8 × P8 右段
];

function plainLift(width: number, height: number): boolean[][] {
  return Array.from({ length: height }, (_, row) =>
    Array.from({ length: width }, (_, end) => (row + end) % 2 === 0));
}

export function initialCircuitDocument(): CircuitDocument {
  const fittings: Record<string, Fitting> = {};
  for (const [row, end, kind] of fittingSpecs) {
    fittings[cellKey({ row, end })] = { row, end, kind };
  }
  return {
    title: '双检测回路小织样',
    width: sampleWidth,
    height: sampleHeight,
    conductiveWarp: [...conductiveWarpEnds],
    conductiveWeft: [...conductiveWeftRows],
    lift: plainLift(sampleWidth, sampleHeight),
    fittings,
    cuts: [{
      id: criticalCutId,
      axis: 'weft',
      line: 8,
      before: 7,
      note: 'P8 在 W8 之前剪断：左段属甲路、右段属乙路，不剪则两路经 P8 误连',
    }],
    terminals: [
      { id: 'A1', circuit: 'A', label: 'A1', axis: 'warp', row: 0, end: 2 },
      { id: 'A2', circuit: 'A', label: 'A2', axis: 'weft', row: 2, end: 0 },
      { id: 'B1', circuit: 'B', label: 'B1', axis: 'warp', row: 9, end: 7 },
      { id: 'B2', circuit: 'B', label: 'B2', axis: 'weft', row: 8, end: 9 },
    ],
  };
}
