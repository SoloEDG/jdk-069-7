import type { Side } from '../../../shared/document';
import type { CircuitDocument, CellRef, Cut } from './types';
import { cellKey } from './types';

/**
 * 导电网络：
 * 节点 = 实际连续的纱段（剪断边界把一根纱拆成多段，两段在剪断口电气分离）。
 * 边 = 交点上带压扣且无绝缘套的导电经纬段之间的接合。
 */
export type SegmentId = string;

export interface Segment {
  id: SegmentId;
  axis: 'warp' | 'weft';
  line: number;
  /** 该纱段覆盖的织点序号（warp 为 row 区间，weft 为 end 区间），含端点 */
  from: number;
  to: number;
}

export interface Junction {
  cell: CellRef;
  side: Side;
  warpSegment: SegmentId;
  weftSegment: SegmentId;
  kind: 'stud' | 'sleeve' | 'bare';
  connected: boolean;
}

export interface Network {
  segments: Segment[];
  /** 织点 → 经过该点的经纱段（仅导电经纱单元格有值） */
  warpSegmentByCell: Map<string, SegmentId>;
  /** 织点 → 经过该点的纬纱段（仅导电纬纱单元格有值；同一交点与经映射分开存放） */
  weftSegmentByCell: Map<string, SegmentId>;
  parent: Map<SegmentId, SegmentId>;
  componentOf: Map<SegmentId, number>;
  components: SegmentId[][];
  junctions: Junction[];
}

/** 按纱向取某织点所属的连续纱段。 */
export function segmentAt(network: Network, axis: 'warp' | 'weft', cell: CellRef): SegmentId | undefined {
  return axis === 'warp'
    ? network.warpSegmentByCell.get(cellKey(cell))
    : network.weftSegmentByCell.get(cellKey(cell));
}

/** 某织点上任一导电纱段所属的连通分量（画布着色用）。 */
export function componentAtCell(network: Network, cell: CellRef): number | null {
  const key = cellKey(cell);
  const id = network.warpSegmentByCell.get(key) ?? network.weftSegmentByCell.get(key);
  return id === undefined ? null : network.componentOf.get(id) ?? null;
}

/** 平纹开口下该织点哪一面是经纱在上；压扣随上方纱线露出所在面。 */
export function warpOnTop(document: CircuitDocument, cell: CellRef, side: Side): boolean {
  const lifted = document.lift[cell.row][cell.end];
  return side === 'face' ? lifted : !lifted;
}

export function junctionSide(document: CircuitDocument, cell: CellRef): Side {
  return warpOnTop(document, cell, 'face') ? 'face' : 'back';
}

function cutBoundaries(cuts: Cut[], axis: 'warp' | 'weft', line: number): number[] {
  return cuts
    .filter(cut => cut.axis === axis && cut.line === line)
    .map(cut => cut.before)
    .sort((a, b) => a - b);
}

function makeSegments(
  axis: 'warp' | 'weft',
  line: number,
  size: number,
  boundaries: number[],
): Segment[] {
  const segments: Segment[] = [];
  let start = 0;
  for (const boundary of boundaries) {
    if (boundary <= start || boundary >= size) continue;
    segments.push({ id: `${axis}-${line}#${start}-${boundary - 1}`, axis, line, from: start, to: boundary - 1 });
    start = boundary;
  }
  segments.push({ id: `${axis}-${line}#${start}-${size - 1}`, axis, line, from: start, to: size - 1 });
  return segments;
}

function find(parent: Map<SegmentId, SegmentId>, id: SegmentId): SegmentId {
  let root = id;
  while (parent.get(root) !== root) root = parent.get(root)!;
  let current = id;
  while (parent.get(current) !== root) {
    const next = parent.get(current)!;
    parent.set(current, root);
    current = next;
  }
  return root;
}

export function buildNetwork(document: CircuitDocument): Network {
  const segments: Segment[] = [];
  const warpSegmentByCell = new Map<string, SegmentId>();
  const weftSegmentByCell = new Map<string, SegmentId>();

  for (const end of document.conductiveWarp) {
    const parts = makeSegments('warp', end, document.height, cutBoundaries(document.cuts, 'warp', end));
    for (const segment of parts) {
      segments.push(segment);
      for (let row = segment.from; row <= segment.to; row++) {
        warpSegmentByCell.set(cellKey({ row, end }), segment.id);
      }
    }
  }
  for (const row of document.conductiveWeft) {
    const parts = makeSegments('weft', row, document.width, cutBoundaries(document.cuts, 'weft', row));
    for (const segment of parts) {
      segments.push(segment);
      for (let end = segment.from; end <= segment.to; end++) {
        weftSegmentByCell.set(cellKey({ row, end }), segment.id);
      }
    }
  }

  const parent = new Map<SegmentId, SegmentId>();
  for (const segment of segments) parent.set(segment.id, segment.id);
  const union = (a: SegmentId, b: SegmentId) => {
    const ra = find(parent, a);
    const rb = find(parent, b);
    if (ra !== rb) parent.set(rb, ra);
  };

  const junctions: Junction[] = [];
  for (const row of document.conductiveWeft) {
    for (const end of document.conductiveWarp) {
      const cell = { row, end };
      const warpSegment = warpSegmentByCell.get(cellKey(cell));
      const weftSegment = weftSegmentByCell.get(cellKey(cell));
      if (!weftSegment || !warpSegment) continue;
      const fitting = document.fittings[cellKey(cell)];
      const kind: Junction['kind'] = fitting?.kind ?? 'bare';
      const connected = kind === 'stud';
      junctions.push({ cell, side: junctionSide(document, cell), warpSegment, weftSegment, kind, connected });
      if (connected) union(warpSegment, weftSegment);
    }
  }

  // 收敛并查集，按根收集连通分量
  const roots = new Map<SegmentId, number>();
  const components: SegmentId[][] = [];
  for (const segment of segments) {
    const root = find(parent, segment.id);
    let index = roots.get(root);
    if (index === undefined) {
      index = components.length;
      roots.set(root, index);
      components.push([]);
    }
    components[index].push(segment.id);
  }
  // 让分量编号按最小纱段 id 稳定，再据此建立唯一的纱段→分量映射
  components.sort((a, b) => a[0].localeCompare(b[0]));
  const componentOf = new Map<SegmentId, number>();
  components.forEach((group, index) => group.forEach(id => componentOf.set(id, index)));

  return { segments, warpSegmentByCell, weftSegmentByCell, parent, componentOf, components, junctions };
}

/** 某终端所在导电纱段的 id（终端在非导电纱上时返回 null）。 */
export function segmentAtTerminal(document: CircuitDocument, network: Network, terminal: {
  axis: 'warp' | 'weft';
  row: number;
  end: number;
}): SegmentId | null {
  if (terminal.axis === 'warp' && !document.conductiveWarp.includes(terminal.end)) return null;
  if (terminal.axis === 'weft' && !document.conductiveWeft.includes(terminal.row)) return null;
  return segmentAt(network, terminal.axis, { row: terminal.row, end: terminal.end }) ?? null;
}
