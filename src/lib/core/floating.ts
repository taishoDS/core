// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { esRtl } from './dom';
import { setVars } from './vars';

export type FloatingPlacement =
  | 'top' | 'bottom' | 'left' | 'right'
  | 'top-start' | 'top-end'
  | 'bottom-start' | 'bottom-end'
  | 'left-start' | 'right-start';

export function resolveFloatingPlacement(
  preferred: FloatingPlacement,
  rect: { top: number; bottom: number; left: number; right: number },
  viewport: { width: number; height: number }
): FloatingPlacement {
  const [side, align] = preferred.split('-') as [string, string | undefined];
  let resolvedSide = side;
  if (side === 'top'    && rect.top    < 0)               resolvedSide = 'bottom';
  else if (side === 'bottom' && rect.bottom > viewport.height) resolvedSide = 'top';
  else if (side === 'left'   && rect.left   < 0)               resolvedSide = 'right';
  else if (side === 'right'  && rect.right  > viewport.width)  resolvedSide = 'left';
  return (align ? `${resolvedSide}-${align}` : resolvedSide) as FloatingPlacement;
}

export function resolveFloating(
  floatingEl: HTMLElement,
  preferred: FloatingPlacement
): FloatingPlacement {
  return resolveFloatingPlacement(
    preferred,
    floatingEl.getBoundingClientRect(),
    { width: window.innerWidth, height: window.innerHeight }
  );
}

export interface FloatingCoords {
  x: number;
  y: number;
  placement: FloatingPlacement;
}

type Rect = { top: number; bottom: number; left: number; right: number; width: number; height: number };
type Size = { width: number; height: number };

export function computeFloatingCoords(
  trigger: Rect,
  floating: Size,
  preferred: FloatingPlacement,
  viewport: { width: number; height: number },
  gap = 6,
  margin = 8,
  dir: 'ltr' | 'rtl' = 'ltr'
): FloatingCoords {
  const [side0, align] = preferred.split('-') as [string, string | undefined];
  const opposite: Record<string, string> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
  const room: Record<string, number> = {
    top: trigger.top,
    bottom: viewport.height - trigger.bottom,
    left: trigger.left,
    right: viewport.width - trigger.right,
  };
  const vertical = side0 === 'top' || side0 === 'bottom';
  const need = (vertical ? floating.height : floating.width) + gap;
  const side = room[side0] < need && room[opposite[side0]] > room[side0] ? opposite[side0] : side0;

  let x = 0;
  let y = 0;
  if (side === 'bottom') y = trigger.bottom + gap;
  else if (side === 'top') y = trigger.top - floating.height - gap;
  else if (side === 'right') x = trigger.right + gap;
  else if (side === 'left') x = trigger.left - floating.width - gap;

  if (side === 'top' || side === 'bottom') {
    const startX = dir === 'rtl' ? trigger.right - floating.width : trigger.left;
    const endX = dir === 'rtl' ? trigger.left : trigger.right - floating.width;
    if (align === 'start') x = startX;
    else if (align === 'end') x = endX;
    else x = trigger.left + trigger.width / 2 - floating.width / 2;
  } else {
    if (align === 'start') y = trigger.top;
    else if (align === 'end') y = trigger.bottom - floating.height;
    else y = trigger.top + trigger.height / 2 - floating.height / 2;
  }

  x = Math.max(margin, Math.min(x, viewport.width - floating.width - margin));
  y = Math.max(margin, Math.min(y, viewport.height - floating.height - margin));

  return { x, y, placement: (align ? `${side}-${align}` : side) as FloatingPlacement };
}

export function floatingGap(triggerEl: HTMLElement): number {
  return parseFloat(getComputedStyle(triggerEl).getPropertyValue('--ts-space-quarter')) || 6;
}

/**
 * Pure: alto que le queda al panel del lado elegido (px): lo que hay entre el trigger y el borde de la ventana, menos la
 * separación y el margen. De arriba o abajo, ése; de costado, toda la ventana menos los dos márgenes. Nunca baja de 64,
 * para que un viewport mínimo no deje el panel invisible.
 */
export function floatingMaxHeight(
  trigger: { top: number; bottom: number },
  placement: FloatingPlacement,
  viewportHeight: number,
  gap = 6,
  margin = 8
): number {
  const side = placement.split('-')[0];
  const room =
    side === 'top' ? trigger.top - gap - margin
    : side === 'bottom' ? viewportHeight - trigger.bottom - gap - margin
    : viewportHeight - margin * 2;
  return Math.max(64, Math.floor(room));
}

/**
 * DOM-aware: mide trigger y flotante y devuelve coords fixed + placement resuelto.
 * `margin` = margen mínimo al borde del viewport (8 por defecto). El Tooltip pasa el mismo token que
 * usa de separación (`floatingGap`), igual que su CSS de anclaje, para que los dos caminos coincidan.
 *
 * `limitarAlto`: si el panel no entra en el lado elegido, escribe `--ts-overlay-h` (el alto que queda) para que el CSS de
 * `.is-placed` lo use como `max-block-size`, y las coordenadas ya cuentan con ese alto. Se mide siempre el alto natural
 * (se quita la variable antes de medir).
 */
export function computeFloatingPosition(
  triggerEl: HTMLElement,
  floatingEl: HTMLElement,
  preferred: FloatingPlacement,
  gap?: number,
  margin = 8,
  limitarAlto = false
): FloatingCoords {
  const dir = esRtl(triggerEl) ? 'rtl' : 'ltr';
  const separacion = gap ?? floatingGap(triggerEl);
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  if (limitarAlto) setVars(floatingEl, { '--ts-overlay-h': null });
  const trigger = triggerEl.getBoundingClientRect();
  const flotante = floatingEl.getBoundingClientRect();
  let coords = computeFloatingCoords(trigger, flotante, preferred, viewport, separacion, margin, dir);
  if (limitarAlto) {
    const max = floatingMaxHeight(trigger, coords.placement, viewport.height, separacion, margin);
    if (flotante.height > max) {
      coords = computeFloatingCoords(trigger, { width: flotante.width, height: max }, coords.placement, viewport, separacion, margin, dir);
      setVars(floatingEl, { '--ts-overlay-h': `${max}px` });
    }
  }
  return coords;
}
