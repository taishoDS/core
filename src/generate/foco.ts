// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { MEDIA_OSCURO, RAIZ_POR_SISTEMA, type DarkMode } from '../lib/theme/modo-oscuro';
import { MEDIA_MAS, type ContrastMode } from '../lib/theme/modo-contraste';

export const COLOR_FOCO = 'var(--_focus, var(--ts-focus-ring-color, var(--color-brand-solid)))';
const haloAl = (pct: number) => `color-mix(in oklab, ${COLOR_FOCO} ${pct}%, transparent)`;
const HALO = `var(--ts-focus-halo, light-dark(${haloAl(40)}, ${haloAl(50)}))`;
export const haloSinLightDark = (darkMode: DarkMode) => {
    const regla = (selector: string, pct: number, m = '  ') => `${m}${selector} {\n${m}  --ts-focus-halo: ${haloAl(pct)};\n${m}}\n`;
    return (
        regla('*', 40) +
        (darkMode === 'media' ? `  @media ${MEDIA_OSCURO} {\n${regla(`:where(${RAIZ_POR_SISTEMA}) *`, 50, '    ')}  }\n` : '') +
        regla('.dark *, .scheme-dark *', 50) +
        regla('.scheme-light *', 40) +
        regla('.scheme-light .scheme-dark *', 50)
    );
};
export const SOMBRA_FOCO = `0 0 0 var(--ts-border-width-1) ${COLOR_FOCO}, 0 0 0 var(--ts-border-width-4) ${HALO}, var(--ts-sh, 0 0 transparent)`;
export const DECLARACIONES_FOCO = `outline: none; box-shadow: ${SOMBRA_FOCO}; @media (forced-colors: active) { outline: var(--ts-border-width-2) solid Highlight; }`;
export const DECLARACIONES_FOCO_INSET = `outline: none; box-shadow: inset 0 0 0 var(--ts-sizing-2) ${COLOR_FOCO}; @media (forced-colors: active) { outline: var(--ts-border-width-2) solid Highlight; }`;
/** Más contraste: doble aro (un hueco del color del fondo y el aro de `--ts-border-width-2`), sin halo. */
/** El aro con separación: un hueco del color del fondo y el aro. Lo usa el foco con más contraste y la marca del paso actual del Stepper. */
export const ANILLO_SEPARADO = (color: string): string => `0 0 0 var(--ts-border-width-2) var(--color-background-100), 0 0 0 calc(var(--ts-border-width-2) * 2) ${color}`;
export const SOMBRA_FOCO_MAS = `${ANILLO_SEPARADO(COLOR_FOCO)}, var(--ts-sh, 0 0 transparent)`;
/** Foco de los campos: el contorno pasa a `--ts-border-width-3` en su mismo color (`--_f-ring`, el del estado) y un halo del mismo tono al 20 % lo rodea (4 px más afuera). */
const HALO_CAMPO = `color-mix(in oklab, var(--_f-ring) 20%, transparent)`;
/** Ancho del aro de foco del campo: `--ts-border-width-3` en todos los estados (el reposo es de 1 px; WCAG 2.4.13). */
const ANCHO_FOCO_CAMPO = 'var(--ts-border-width-3)';
export const SOMBRA_FOCO_CAMPO = `0 0 0 ${ANCHO_FOCO_CAMPO} var(--_f-ring), 0 0 0 calc(${ANCHO_FOCO_CAMPO} + var(--ts-border-width-4)) ${HALO_CAMPO}, var(--ts-sh, 0 0 transparent)`;
/** Más contraste: el mismo aro de `--_f-ring` (ya un paso más oscuro en los estados), sin halo, para que no haya dos focos superpuestos. */
export const SOMBRA_FOCO_CAMPO_MAS = `0 0 0 ${ANCHO_FOCO_CAMPO} var(--_f-ring), var(--ts-sh, 0 0 transparent)`;
export const DECLARACIONES_FOCO_CAMPO = (mas: boolean) =>
    `outline: none; box-shadow: ${SOMBRA_FOCO_CAMPO};${mas ? ` @media ${MEDIA_MAS} { box-shadow: ${SOMBRA_FOCO_CAMPO_MAS}; }` : ''} @media (forced-colors: active) { outline: var(--ts-border-width-2) solid Highlight; }`;
export const FOCO_MAS = `@media ${MEDIA_MAS} { box-shadow: ${SOMBRA_FOCO_MAS}; }`;
/** El tono del estado cambia sólo el color del contorno (1 px en reposo, 3 px con foco, igual en todos): el error no se distingue por el grosor sino por el ícono y el mensaje asociado (WCAG 1.4.1). */
export const tonoDeCampo = (name: string, contrastMode: ContrastMode = 'off'): string =>
    `--_f-ring: var(--color-${name}-600); --_f-ring-hover: var(--color-${name}-700); @apply ts-focus-ring-${name};` +
    (contrastMode === 'off' ? '' : ` @media ${MEDIA_MAS} { --_f-ring: var(--color-${name}-700); --_f-ring-hover: var(--color-${name}-800); }`);
export const RESET_FOCO = `:focus-visible:where(:not(.ts)) { ${DECLARACIONES_FOCO} }\n:where(.ts):focus-visible { outline: var(--ts-border-width-2) solid ${COLOR_FOCO}; outline-offset: var(--ts-sizing-2); }\n`;
export const resetFoco = (contrastMode: ContrastMode = 'off'): string =>
    RESET_FOCO + (contrastMode === 'off' ? '' : `:focus-visible:where(:not(.ts)) { ${FOCO_MAS} }\n`);
