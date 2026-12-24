import type { Category, Cell, ScoringMode } from './types';

export function voteTally(cell: Cell) {
  let yes = 0;
  let no = 0;
  for (const v of Object.values(cell.votes)) v ? yes++ : no++;
  return { yes, no };
}

/** Is this answer accepted right now? */
export function accepted(cell: Cell): boolean {
  if (cell.override !== undefined) return cell.override;
  if (cell.auto === 'valid') return true;
  if (cell.auto === 'invalid') return false;
  const { yes, no } = voteTally(cell);
  return yes >= no; // nobody objected (or a tie): benefit of the doubt
}

export const POINTS = { unique: 10, shared: 5, alone: 20 };

/** pid -> catId -> points */
export function scoreCells(
  cells: Record<string, Record<string, Cell>>,
  categories: Category[],
  mode: ScoringMode,
): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  const pids = Object.keys(cells);
  for (const pid of pids) out[pid] = {};
  for (const cat of categories) {
    const ok = pids.filter((pid) => cells[pid][cat.id] && accepted(cells[pid][cat.id]));
    const counts = new Map<string, number>();
    for (const pid of ok) {
      const k = cells[pid][cat.id].key;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    for (const pid of pids) {
      let pts = 0;
      if (ok.includes(pid)) {
        const shared = (counts.get(cells[pid][cat.id].key) ?? 0) > 1;
        if (mode === 'cancel') pts = shared ? 0 : POINTS.unique;
        else if (ok.length === 1 && pids.length > 1) pts = POINTS.alone;
        else pts = shared ? POINTS.shared : POINTS.unique;
      }
      out[pid][cat.id] = pts;
    }
  }
  return out;
}

export function isShared(cells: Record<string, Record<string, Cell>>, pid: string, catId: string): boolean {
  const mine = cells[pid]?.[catId];
  if (!mine || !accepted(mine)) return false;
  return Object.entries(cells).some(([other, row]) => other !== pid && row[catId] && accepted(row[catId]) && row[catId].key === mine.key);
}

export function sumRow(row: Record<string, number> | undefined): number {
  return row ? Object.values(row).reduce((a, b) => a + b, 0) : 0;
}
