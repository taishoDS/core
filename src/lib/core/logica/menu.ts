// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { nextIndex } from '../roving';

export type MenuKeyAction = { type: 'close' } | { type: 'moveFocus'; index: number } | null;

export function menuKeyAction(key: string, currentIndex: number, count: number): MenuKeyAction {
  if (key === 'Tab') return { type: 'close' };
  const index = nextFocusIndex(key, currentIndex, count);
  return index === null ? null : { type: 'moveFocus', index };
}

export function nextFocusIndex(
  key: string,
  currentIndex: number,
  count: number
): number | null {
  return nextIndex(key, currentIndex, count, { orientation: 'vertical' });
}
