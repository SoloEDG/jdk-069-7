import type { Side } from '../../../shared/document';
import type { CircuitDocument, CircuitId, Terminal } from './types';
import { sideNames, yarnLabel } from './types';
import { segmentAtTerminal, type Network, type Segment } from './network';
import type { CircuitResult, TraceHop, VerificationReport } from './verify';

export interface WiringRow {
  order: number;
  circuit: CircuitId;
  step: string;
  detail: string;
  side: Side | 'both';
}

export interface WiringTable {
  side: Side;
  rows: WiringRow[];
  terminalSides: { terminal: Terminal; exposedSide: Side }[];
  junctionRows: { cell: string; kind: 'stud' | 'sleeve'; side: Side; circuit: CircuitId | '—' }[];
}

function segmentName(segment: Segment): string {
  const span = segment.from === segment.to
    ? `织点 ${segment.from + 1}`
    : `织点 ${segment.from + 1}–${segment.to + 1}`;
  return `${yarnLabel(segment.axis, segment.line)} ${segment.axis === 'warp' ? '行' : '列'}${span} 段`;
}

function traceText(hops: TraceHop[]): string {
  if (hops.length <= 1) return hops.length ? `全部位于 ${segmentName(hops[0].segment)}` : '';
  const parts: string[] = [segmentName(hops[0].segment)];
  for (let index = 1; index < hops.length; index++) {
    const junction = hops[index].junction;
    if (!junction) continue;
    parts.push(
      `经 ${junction.side === 'face' ? '正面' : '反面'}压扣（第 ${junction.cell.row + 1} 行·第 ${junction.cell.end + 1} 列）转入 ${segmentName(hops[index].segment)}`,
    );
  }
  return parts.join(' → ');
}

/** 终端露出面：终端所在纱在该织点浮于哪一面，表笔就从哪一面接。 */
function terminalExposedSide(document: CircuitDocument, terminal: Terminal): Side {
  const lifted = document.lift[terminal.row][terminal.end];
  if (terminal.axis === 'warp') return lifted ? 'face' : 'back';
  return lifted ? 'back' : 'face';
}

export function buildWiringTable(document: CircuitDocument, report: VerificationReport, side: Side): WiringTable {
  const network: Network = report.network;
  const rows: WiringRow[] = [];
  const terminalSides = document.terminals.map(terminal => ({
    terminal,
    exposedSide: terminalExposedSide(document, terminal),
  }));

  for (const circuit of ['A', 'B'] as CircuitId[]) {
    const result: CircuitResult = report.circuits[circuit];
    result.terminals.forEach((terminal, index) => {
      const exposed = terminalExposedSide(document, terminal);
      rows.push({
        order: rows.length + 1,
        circuit,
        step: `表笔 ${index + 1} → ${terminal.id}`,
        detail: `${yarnLabel(terminal.axis, terminal.axis === 'warp' ? terminal.end : terminal.row)} 端，${sideNames[exposed]}接线`,
        side: exposed,
      });
    });
    rows.push({
      order: rows.length + 1,
      circuit,
      step: result.connected ? '通断档读数' : '通断档读数（断路）',
      detail: result.connected
        ? `鸣响/低阻。信号路线：${traceText(result.path)}`
        : `不鸣响：${result.reason}`,
      side: 'both',
    });
  }

  // 两路互不串扰的对照测量
  const crossPairs: [Terminal, Terminal][] = [];
  const a = document.terminals.filter(t => t.circuit === 'A');
  const b = document.terminals.filter(t => t.circuit === 'B');
  for (const ta of a) for (const tb of b) crossPairs.push([ta, tb]);
  for (const [ta, tb] of crossPairs) {
    rows.push({
      order: rows.length + 1,
      circuit: 'A',
      step: `隔离测量 ${ta.id} ↔ ${tb.id}`,
      detail: report.isolated ? '不鸣响/高阻，两路未误连' : '鸣响：两路存在共用纱段误连',
      side: 'both',
    });
  }

  // 配件表保留全部交点，标注所在面；UI 按当前查看面分组置顶
  const junctionRows: WiringTable['junctionRows'] = network.junctions
    .filter((junction): junction is typeof junction & { kind: 'stud' | 'sleeve' } => junction.kind !== 'bare')
    .map(junction => {
      const owner = ownerCircuit(report, junction.warpSegment);
      return {
        cell: `第 ${junction.cell.row + 1} 行·第 ${junction.cell.end + 1} 列`,
        kind: junction.kind,
        side: junction.side,
        circuit: owner,
      };
    });

  return {
    side,
    rows,
    terminalSides,
    junctionRows,
  };
}

function ownerCircuit(report: VerificationReport, warpSegment: string): CircuitId | '—' {
  const component = report.network.componentOf.get(warpSegment);
  for (const circuit of ['A', 'B'] as CircuitId[]) {
    if (report.circuits[circuit].componentId === component) return circuit;
  }
  return '—';
}

/** 翻面复核摘要：列出当前面能看到的压扣/绝缘套与被翻到另一面的配件。 */
export function sideAudit(document: CircuitDocument, report: VerificationReport, side: Side) {
  const all = report.network.junctions.filter(j => j.kind !== 'bare');
  return {
    shown: all.filter(j => j.side === side),
    hidden: all.filter(j => j.side !== side),
    side,
    terminalSides: document.terminals.map(terminal => ({ terminal, exposedSide: terminalExposedSide(document, terminal) })),
    segmentCount: report.network.segments.length,
  };
}

export { segmentName, terminalExposedSide, segmentAtTerminal };
