import type { CircuitDocument, CircuitId, Terminal } from './types';
import { cellKey, yarnLabel } from './types';
import { buildNetwork, segmentAtTerminal, type Junction, type Network, type Segment, type SegmentId } from './network';

export interface TraceHop {
  segment: Segment;
  junction: Junction | null;
}

export interface CircuitResult {
  circuit: CircuitId;
  terminals: Terminal[];
  componentId: number | null;
  connected: boolean;
  reason: string;
  path: TraceHop[];
}

export interface CriticalPoint {
  id: string;
  kind: 'cut' | 'sleeve';
  title: string;
  location: string;
  essential: boolean;
  merged: boolean;
  detail: string;
}

export interface VerificationReport {
  network: Network;
  circuits: Record<CircuitId, CircuitResult>;
  isolated: boolean;
  ready: boolean;
  critical: CriticalPoint[];
  danglingSegments: Segment[];
  bareJunctions: Junction[];
}

function withoutCut(document: CircuitDocument, cutId: string): CircuitDocument {
  return { ...document, cuts: document.cuts.filter(cut => cut.id !== cutId) };
}

function withoutSleeve(document: CircuitDocument, cell: { row: number; end: number }): CircuitDocument {
  const key = cellKey(cell);
  const fittings = { ...document.fittings };
  delete fittings[key]; // 去掉绝缘套后该交点变成裸交点；若误装压扣则会接合
  return { ...document, fittings };
}

function withSleeveAsStud(document: CircuitDocument, cell: { row: number; end: number }): CircuitDocument {
  const key = cellKey(cell);
  const fittings = { ...document.fittings, [key]: { ...cell, kind: 'stud' as const } };
  return { ...document, fittings };
}

function terminalComponents(document: CircuitDocument, network: Network) {
  const map = new Map<string, { segment: SegmentId | null; component: number | null }>();
  for (const terminal of document.terminals) {
    const segment = segmentAtTerminal(document, network, terminal);
    map.set(terminal.id, {
      segment,
      component: segment === null ? null : network.componentOf.get(segment) ?? null,
    });
  }
  return map;
}

/** 用并查集网络在两路终端之间做 BFS，追出实际的信号路线（沿纱段 + 压扣交点）。 */
function tracePath(network: Network, start: SegmentId, end: SegmentId): TraceHop[] {
  if (start === end) return [{ segment: network.segments.find(s => s.id === start)!, junction: null }];
  const adjacency = new Map<SegmentId, { via: Junction; next: SegmentId }[]>();
  for (const junction of network.junctions) {
    if (!junction.connected) continue;
    const a = adjacency.get(junction.warpSegment) ?? [];
    a.push({ via: junction, next: junction.weftSegment });
    adjacency.set(junction.warpSegment, a);
    const b = adjacency.get(junction.weftSegment) ?? [];
    b.push({ via: junction, next: junction.warpSegment });
    adjacency.set(junction.weftSegment, b);
  }
  const previous = new Map<SegmentId, { from: SegmentId; via: Junction }>();
  const queue: SegmentId[] = [start];
  const seen = new Set<SegmentId>([start]);
  while (queue.length) {
    const current = queue.shift()!;
    if (current === end) break;
    for (const edge of adjacency.get(current) ?? []) {
      if (seen.has(edge.next)) continue;
      seen.add(edge.next);
      previous.set(edge.next, { from: current, via: edge.via });
      queue.push(edge.next);
    }
  }
  if (!previous.has(end) && start !== end) return [];
  // 反向还原：每一跳记录「进入该纱段时经过的压扣」，首段没有入口压扣
  const chain: { segment: SegmentId; junction: Junction | null }[] = [{ segment: end, junction: previous.get(end)?.via ?? null }];
  let cursor = end;
  while (cursor !== start) {
    const step = previous.get(cursor)!;
    chain.push({ segment: step.from, junction: previous.get(step.from)?.via ?? null });
    cursor = step.from;
  }
  chain.reverse();
  return chain.map(hop => ({
    segment: network.segments.find(s => s.id === hop.segment)!,
    junction: hop.junction,
  }));
}

function evaluateCircuit(document: CircuitDocument, network: Network, circuit: CircuitId): CircuitResult {
  const terminals = document.terminals.filter(terminal => terminal.circuit === circuit);
  const located = terminalComponents(document, network);
  const entries = terminals.map(terminal => ({ terminal, ...located.get(terminal.id)! }));
  const offYarn = entries.find(entry => entry.segment === null);
  if (offYarn) {
    return { circuit, terminals, componentId: null, connected: false, reason: `${offYarn.terminal.id} 未落在导电纱上`, path: [] };
  }
  const componentIds = new Set(entries.map(entry => entry.component));
  const connected = componentIds.size === 1;
  return {
    circuit,
    terminals,
    componentId: entries[0].component,
    connected,
    reason: connected
      ? `${terminals.map(terminal => terminal.id).join('、')} 同属一个导电连通分量`
      : `两端落在不同纱段分量，存在断路（${entries.map(e => `${e.terminal.id}→分量${e.component}`).join('，')}）`,
    path: connected ? tracePath(network, entries[0].segment!, entries[1].segment!) : [],
  };
}

export function verifyDocument(document: CircuitDocument): VerificationReport {
  const network = buildNetwork(document);
  const circuits = {
    A: evaluateCircuit(document, network, 'A'),
    B: evaluateCircuit(document, network, 'B'),
  } as Record<CircuitId, CircuitResult>;
  const isolated = circuits.A.connected && circuits.B.connected && circuits.A.componentId !== circuits.B.componentId;
  const ready = circuits.A.connected && circuits.B.connected && isolated;

  const usedComponents = new Set<number>();
  for (const result of Object.values(circuits)) {
    if (result.componentId !== null) usedComponents.add(result.componentId);
  }
  const danglingSegments = network.segments.filter(segment => !usedComponents.has(network.componentOf.get(segment.id)!));
  const bareJunctions = network.junctions.filter(junction => junction.kind === 'bare');

  const critical: CriticalPoint[] = [];
  for (const cut of document.cuts) {
    const merged = networksMerge(withoutCut(document, cut.id));
    critical.push({
      id: cut.id,
      kind: 'cut',
      title: `剪断 ${yarnLabel(cut.axis, cut.line)}`,
      location: cut.note,
      essential: merged,
      merged,
      detail: merged
        ? '撤销该剪断后甲乙两路并入同一分量，误连成立——此处必须剪断。'
        : '撤销该剪断不会造成两路合并（冗余剪断，可保留作工艺余量）。',
    });
  }
  for (const junction of network.junctions.filter(j => j.kind === 'sleeve')) {
    const cell = junction.cell;
    const studded = networksMerge(withSleeveAsStud(document, cell));
    const removed = networksMerge(withoutSleeve(document, cell));
    critical.push({
      id: `sleeve-${cellKey(cell)}`,
      kind: 'sleeve',
      title: `绝缘套 ${yarnLabel('warp', cell.end)} × ${yarnLabel('weft', cell.row)}`,
      location: `第 ${cell.row + 1} 行 · 第 ${cell.end + 1} 根经线（${junction.side === 'face' ? '正面' : '反面'}交点）`,
      essential: studded,
      merged: studded,
      detail: studded
        ? `此处若改装压扣两路即并分量，必须保持绝缘；仅拆套不装压扣时${removed ? '仍会误连' : '保持断路'}。`
        : '即使加装压扣也不会让两路合并（该套为工艺冗余）。',
    });
  }

  return { network, circuits, isolated, ready, critical, danglingSegments, bareJunctions };
}

/** 反事实：在给定文档下甲乙两路终端是否会并入同一连通分量。 */
function networksMerge(document: CircuitDocument): boolean {
  const network = buildNetwork(document);
  const located = terminalComponents(document, network);
  const pick = (id: string) => located.get(id)?.component ?? null;
  const a = [pick('A1'), pick('A2')];
  const b = [pick('B1'), pick('B2')];
  if (a.some(value => value === null) || b.some(value => value === null)) return false;
  return new Set([...a, ...b]).size === 1;
}
