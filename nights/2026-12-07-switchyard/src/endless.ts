// Endless: one yard that goes on until the sheds are lost. A yard opens for it once
// it has been defended in a shift, and each keeps its own best.
import { YARD_ORDER } from './yards.ts';
import type { YardKey } from './types.ts';

export const ENDLESS_KEY = 'switchyard.endless';

/** The yards that are open, from what was saved. Before there was a list all six could
 *  be played, so whoever has played then, `before`, keeps all six. */
export function readOpen(saved: string, before: boolean): YardKey[] {
  if (saved === '') return before ? [...YARD_ORDER] : [];
  const kept = saved.split(',');
  return YARD_ORDER.filter((key) => kept.includes(key));
}

export const writeOpen = (open: readonly YardKey[]): string => open.join(',') || 'none';
