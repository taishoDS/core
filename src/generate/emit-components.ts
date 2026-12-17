// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { AVATAR_TONES } from '../lib/core/logica/avatar';
import { densityTokens, tr, defaultScales, type Scales } from '../config/scales';
import { ANILLO_SEPARADO, tonoDeCampo } from './foco';
import { componentesMasContraste } from './emit-mas-contraste';
import type { ContrastMode } from '../lib/theme/modo-contraste';

const AFFIX_COLOR = 'ts-color-subtle';
const AFFIX_TEXT_14 = 'ts-text-14 ts-leading-14 ts-tracking-normal ts-weight-normal';
const AFFIX_TEXT_16 = 'ts-text-16 ts-leading-16 ts-tracking-normal ts-weight-normal';

// `attr()` con tipo (Chrome/Edge 133+, Firefox 155+): el valor de reposo se lee del HTML antes de que corra el JS.
// Sin soporte el bloque entero se descarta y queda el respaldo de siempre (la variable que escribe el JS, o el valor por defecto).
const ATTR_TIPADO = '@supports (width: attr(x type(*)))';
// Relleno del Slider simple: la variable que escribe el JS y, de respaldo, el valor de reposo leído del HTML.
const SLIDER_RELLENO = 'var(--ts-slider-fill, var(--ts-slider-fill-reposo, 0%))';
const ANCHOR_SCOPE = '@supports (anchor-scope: all) { anchor-scope: --ts-anchor; }';
const ANCHOR_NAME = '@supports (anchor-scope: all) { anchor-name: --ts-anchor; }';
const ANCHOR_ROOT = '@supports (anchor-scope: all) { anchor-scope: --ts-anchor; anchor-name: --ts-anchor; }';
const SIN_SM_LG = ':not(.size-sm, .size-lg)';
const SIN_VARIANTE = ':not([class*="variant-"])';
const OVERLAY_PLACED = '&.is-placed { position: fixed; inset: auto; left: var(--ts-overlay-x); top: var(--ts-overlay-y); margin: 0; transform: none; max-block-size: var(--ts-overlay-h); }';
const OVERLAY_PLACED_W = '&.is-placed { position: fixed; inset: auto; left: var(--ts-overlay-x); top: var(--ts-overlay-y); margin: 0; transform: none; width: var(--ts-overlay-w); max-block-size: var(--ts-overlay-h); }';

const FORMA_ESQUINA = 'corner-shape: var(--ts-corner-shape);';
/** El radio de un control: el del tema si fija `controlShape: 'pill'` (`--ts-control-radius`), y si no el de la escala para su tamaño. */
const RADIO_CONTROL = (tam: string) => `border-radius: var(--ts-control-radius, var(--ts-radius-${tam})); corner-shape: var(--ts-control-corner-shape, var(--ts-corner-shape));`;
/** El radio de un elemento dentro de un contenedor con relleno. Con `control`, el contenedor sigue a `--ts-control-radius`. */
const RADIO_INTERNO = (contenedor: string, relleno: string, control = false) => {
    const radio = control ? `var(--ts-control-radius, var(--ts-radius-${contenedor}))` : `var(--ts-radius-${contenedor})`;
    const forma = control ? 'corner-shape: var(--ts-control-corner-shape, var(--ts-corner-shape));' : FORMA_ESQUINA;
    return `border-radius: max(var(--ts-radius-sm), calc(${radio} - ${relleno})); ${forma}`;
};
const RELLENO_PANEL = 'var(--ts-space-quarter)';

const CLEAR_BUTTON_POS = `    position: absolute; inset-block: 0; margin-block: auto;\n`;

export function buildComponentsCSS(
    userColors: Record<string, string>,
    userStates: Record<string, string>,
    scales: Scales = defaultScales,
    densidadDelTema = false,
    contrastMode: ContrastMode = 'off',
): string {
    const { screens } = scales;
    const STATUS = Object.keys(userStates);
    // Contorno de los controles sin relleno (Checkbox, Radio, Toggle apagado): el gris que el motor midió contra los contenedores del tema (3:1).
    const ANILLO_CAMPO = 'box-shadow: 0 0 0 var(--ts-border-width-1) var(--ts-color-field-border, var(--color-gray-600)), var(--ts-shadow-sm);';
    const ANILLO_CAMPO_HOVER = 'box-shadow: 0 0 0 var(--ts-border-width-1) var(--ts-color-field-border-hover, var(--color-gray-700)), var(--ts-shadow-sm);';
    // Riel del Toggle apagado: sólo el contorno medido (sin el `--ts-shadow-sm`, que sumaba un segundo anillo).
    const ANILLO_RIEL = 'box-shadow: 0 0 0 var(--ts-border-width-1) var(--ts-color-field-border, var(--color-gray-600));';
    const ANILLO_RIEL_HOVER = 'box-shadow: 0 0 0 var(--ts-border-width-1) var(--ts-color-field-border-hover, var(--color-gray-700));';
    // Ícono y franja de un aviso `warning`: el texto es `warning-700` (se lee marrón), el ícono y la franja de la Note conservan el ámbar del borde del sólido.
    const ICONO_AVISO = 'var(--color-warning-solid-border)';
    // Relleno sólido de una familia: el borde (`solid-border`) es el indicador de 3:1 contra la página; en las familias donde el sólido ya llega es del color del relleno.
    const ANILLO_SOLIDO = (name: string) => `box-shadow: inset 0 0 0 var(--ts-border-width-1) var(--color-${name}-solid-border);`;
    const fieldTone = (name: string) => tonoDeCampo(name, contrastMode);
    const ELECCION_INVALIDA = ':has(> input[aria-invalid="true"]), [role="radiogroup"][aria-invalid="true"] *';
    const EN_ERROR = `:is(.is-invalid, ${ELECCION_INVALIDA})`;
    const deVariante = (name: string): string => (name === 'danger' ? `:is(.variant-danger, ${ELECCION_INVALIDA})` : `.variant-${name}`);
    const FIELD_BG = `background-color: var(--ts-material-bg, var(--ts-base-material-bg, var(--color-background-100)));`;

    const densityOverride = (families: string[], conXs = false): string => {
        let out = '';
        for (const mode of ['compact', 'comfortable'] as const) {
            out += `  &.density-${mode} {\n`;
            for (const family of families) {
                for (const [size, px] of Object.entries(densityTokens[family][mode])) {
                    if (size === 'xs' && !conXs) continue;
                    out += `    --ts-${family}-${size}: ${densidadDelTema ? `var(--ts-density-${mode}-${family}-${size}, ${px}px)` : `${px}px`};\n`;
                }
            }
            out += `  }\n`;
        }
        return out;
    };

    let componentsCSS = '/* Archivo auto-generado: COMPONENTS */\n\n';

    componentsCSS += `@keyframes ts-calendar-view-in { from { opacity: 0; } to { opacity: 1; } }\n\n`;
    componentsCSS += `@keyframes ts-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }\n\n`;
    componentsCSS += `@keyframes ts-ping { 0% { transform: scale(1); opacity: 0.55; } 70%, 100% { transform: scale(2.4); opacity: 0; } }\n\n`;
    componentsCSS += `@keyframes ts-progress-indeterminate { 0% { inset-inline-start: -40%; } 100% { inset-inline-start: 100%; } }\n\n`;
    // El punto actual del Carousel se llena durante el intervalo de la rotación.
    componentsCSS += `@keyframes ts-carousel-progreso { from { inline-size: var(--ts-carousel-dot-size, var(--ts-sizing-8)); } to { inline-size: var(--_pill); } }\n\n`;
    componentsCSS += `@keyframes ts-skeleton-wave { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }\n\n`;
    componentsCSS += `@keyframes ts-ambilight-pulse {\n`;
    componentsCSS += `  0%   { transform: scale(1.1); }\n`;
    componentsCSS += `  50%  { transform: scale(1.18); }\n`;
    componentsCSS += `  100% { transform: scale(1.1); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-icon {\n  @apply ts-inline-block ts-valign-middle;\n  flex-shrink: 0;\n`;
    for (const n of Object.values(scales.sizing)) componentsCSS += `  :where(&.icon-${n}) { width: var(--ts-sizing-${n}); height: var(--ts-sizing-${n}); }\n`;
    componentsCSS += `}\n\n`;

    // `aria-disabled` (sin cargar) se ve y se comporta como `disabled`: el botón sigue enfocable (el foco no cae a `body`).
    componentsCSS += `@utility ts-button {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-justify-center ts-gap-quarter ts-select-none ts-cursor-pointer ts-whitespace-nowrap ts-border-none ts-outline-offset-2 ts-no-underline ts-antialiased ts-transition-all ts-relative;\n`;
    componentsCSS += `  /* Icon slots */\n`;
    componentsCSS += `  & [data-ts-icon-prefix] { @apply ts-flex ts-flex-shrink-0; }\n`;
    componentsCSS += `  & [data-ts-icon-suffix] { @apply ts-flex ts-flex-shrink-0; }\n\n`;

    componentsCSS += `  /* Sizes */\n`;
    componentsCSS += `  &.size-sm { height: var(--ts-control-h-sm); padding-inline: var(--ts-button-px-sm); @apply ts-type-button-14; ${RADIO_CONTROL('md')} }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} { height: var(--ts-control-h-md); padding-inline: var(--ts-button-px-md); @apply ts-type-button-14; ${RADIO_CONTROL('md')} }\n`;
    componentsCSS += `  &.size-lg { height: var(--ts-control-h-lg); padding-inline: var(--ts-button-px-lg); @apply ts-type-button-16; ${RADIO_CONTROL('lg')} }\n`;
    componentsCSS += `  &.size-xs { height: var(--ts-control-h-xs); padding-inline: var(--ts-button-px-xs); @apply ts-type-button-12; ${RADIO_CONTROL('sm')} }\n\n`;
    componentsCSS += densityOverride(['control-h', 'button-px'], true);
    // 2.5.8 Target Size: el xs de la densidad compacta mide 20 px; el área de toque se extiende (pseudo-elemento invisible) hasta 24 px sin cambiar lo que se ve.
    // Entre dos xs seguidos la extensión va hacia afuera, para que las dos áreas no se pisen.
    // Con un texto muy corto («Sí») el botón queda más angosto que alto: el ancho mínimo más la extensión de los dos lados llega a 24 px.
    componentsCSS += `  &.size-xs { --ts-hit: min(0px, calc((var(--ts-control-h-xs) - var(--ts-sizing-24)) / 2)); min-inline-size: calc(var(--ts-sizing-24) + 2 * var(--ts-hit)); }\n`;
    // `inset-inline` también con texto: sin él el pseudo-elemento mide 0 de ancho y no amplía nada.
    componentsCSS += `  &.size-xs::before { content: ''; @apply ts-absolute; inset-block: var(--ts-hit); inset-inline: var(--ts-hit-s, var(--ts-hit)) var(--ts-hit-e, var(--ts-hit)); }\n`;
    componentsCSS += `  &.size-xs:has(+ .ts-button.size-xs) { --ts-hit-s: calc(var(--ts-hit) * 2); --ts-hit-e: 0px; }\n`;
    componentsCSS += `  .ts-button.size-xs + &.size-xs { --ts-hit-s: 0px; --ts-hit-e: calc(var(--ts-hit) * 2); }\n`;



    componentsCSS += `  /* Variants */\n`;
    componentsCSS += `  &.variant-primary, &${SIN_VARIANTE} {\n`;
    componentsCSS += `    @apply ts-bg-primary-solid ts-color-primary-solid-contrast;\n`;
    componentsCSS += `    &:hover:not(:disabled, [aria-disabled="true"]:not(.is-loading))  { @apply ts-bg-primary-solid-hover ts-color-primary-solid-hover-contrast; }\n`;
    componentsCSS += `    &:active:not(:disabled, [aria-disabled="true"]:not(.is-loading)) { @apply ts-bg-primary-solid-active ts-color-primary-solid-active-contrast ts-translate-y-1; }\n`;
    componentsCSS += `    @apply ts-focus-ring-primary;\n    &:focus-visible         { @apply ts-focus-ring; }\n`;
    componentsCSS += `    &:is(:disabled, [aria-disabled="true"]:not(.is-loading))              { @apply ts-bg-gray-300 ts-color-gray-500 ts-cursor-not-allowed; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &.variant-secondary {\n`;
    componentsCSS += `    @apply ts-material-small ts-color-gray-1000;\n`;
    componentsCSS += `    &:hover:not(:disabled, [aria-disabled="true"]:not(.is-loading))  { @apply ts-bg-gray-100; }\n`;
    componentsCSS += `    &:active:not(:disabled, [aria-disabled="true"]:not(.is-loading)) { @apply ts-bg-gray-200 ts-translate-y-1; }\n`;
    componentsCSS += `    &:focus-visible         { @apply ts-focus-ring; }\n`;
    componentsCSS += `    &:is(:disabled, [aria-disabled="true"]:not(.is-loading))              { @apply ts-disabled; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &.variant-ghost {\n`;
    componentsCSS += `    @apply ts-bg-transparent ts-color-gray-1000;\n`;
    componentsCSS += `    &:hover:not(:disabled, [aria-disabled="true"]:not(.is-loading))  { @apply ts-bg-grayAlpha-100; }\n`;
    componentsCSS += `    &:active:not(:disabled, [aria-disabled="true"]:not(.is-loading)) { @apply ts-bg-grayAlpha-200 ts-translate-y-1; }\n`;
    componentsCSS += `    &:focus-visible         { @apply ts-focus-ring; }\n`;
    componentsCSS += `    &:is(:disabled, [aria-disabled="true"]:not(.is-loading))              { @apply ts-color-gray-400 ts-disabled-flat; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &.variant-tertiary {\n`;
    componentsCSS += `    @apply ts-bg-transparent ts-color-gray-700;\n`;
    componentsCSS += `    &:hover:not(:disabled, [aria-disabled="true"]:not(.is-loading))  { @apply ts-color-gray-1000; }\n`;
    componentsCSS += `    &:active:not(:disabled, [aria-disabled="true"]:not(.is-loading)) { @apply ts-color-gray-900 ts-translate-y-1; }\n`;
    componentsCSS += `    &:focus-visible         { @apply ts-focus-ring; }\n`;
    componentsCSS += `    &:is(:disabled, [aria-disabled="true"]:not(.is-loading))              { @apply ts-color-gray-400 ts-disabled-flat; }\n`;
    componentsCSS += `  }\n\n`;

    const buttonVariantKeys = [...Object.keys(userStates), ...Object.keys(userColors)];
    if (buttonVariantKeys.length > 0) {
        const shadeKeys = ['100', '200', '300', '400', '500', '600', '700', '800', '900', '1000'];
        buttonVariantKeys.forEach(name => {
            shadeKeys.forEach(shade => {
                const idx = shadeKeys.indexOf(shade);
                const hoverBg = shadeKeys[Math.min(idx + 1, shadeKeys.length - 1)];
                const activeBg = shadeKeys[Math.min(idx + 2, shadeKeys.length - 1)];

                componentsCSS += `  &.variant-${name}-${shade} {\n`;
                componentsCSS += `    @apply ts-bg-${name}-${shade} ts-color-${name}-${shade}-contrast;\n`;
                componentsCSS += `    &:hover:not(:disabled, [aria-disabled="true"]:not(.is-loading))  { @apply ts-bg-${name}-${hoverBg} ts-color-${name}-${hoverBg}-contrast; }\n`;
                componentsCSS += `    &:active:not(:disabled, [aria-disabled="true"]:not(.is-loading)) { @apply ts-bg-${name}-${activeBg} ts-color-${name}-${activeBg}-contrast ts-translate-y-1; }\n`;
                componentsCSS += `    @apply ts-focus-ring-${name};\n    &:focus-visible         { @apply ts-focus-ring; }\n`;
                componentsCSS += `    &:is(:disabled, [aria-disabled="true"]:not(.is-loading))              { @apply ts-disabled; }\n`;
                componentsCSS += `  }\n\n`;
            });

            componentsCSS += `  &.variant-${name} {\n`;
            componentsCSS += `    @apply ts-bg-${name}-solid ts-color-${name}-solid-contrast;\n`;
            componentsCSS += `    ${ANILLO_SOLIDO(name)}\n`;
            componentsCSS += `    &:hover:not(:disabled, [aria-disabled="true"]:not(.is-loading))  { @apply ts-bg-${name}-solid-hover ts-color-${name}-solid-hover-contrast; }\n`;
            componentsCSS += `    &:active:not(:disabled, [aria-disabled="true"]:not(.is-loading)) { @apply ts-bg-${name}-solid-active ts-color-${name}-solid-active-contrast ts-translate-y-1; }\n`;
            componentsCSS += `    @apply ts-focus-ring-${name};\n    &:focus-visible         { @apply ts-focus-ring; }\n`;
            componentsCSS += `    &:is(:disabled, [aria-disabled="true"]:not(.is-loading))              { @apply ts-disabled; }\n`;
            componentsCSS += `  }\n\n`;
        });
    }

    componentsCSS += `  &.is-color-inherit, &.is-color-inherit:hover:not(:disabled, [aria-disabled="true"]:not(.is-loading)), &.is-color-inherit:active:not(:disabled, [aria-disabled="true"]:not(.is-loading)) { color: inherit; }\n\n`;

    componentsCSS += `  /* Icon only modifier */\n`;
    componentsCSS += `  &.is-icon-only {\n`;
    componentsCSS += `    @apply ts-justify-center ts-aspect-square;\n`;
    componentsCSS += `    padding: 0 !important;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  /* Shapes */\n`;
    componentsCSS += `  &.shape-pill   { @apply ts-radius-full; }\n`;
    componentsCSS += `  &.shape-square {\n    @apply ts-radius-md ts-aspect-square;\n  padding-inline: 0 !important;\n  }\n`;
    componentsCSS += `  &.shape-circle {\n    @apply ts-radius-full ts-aspect-square;\n  padding-inline: 0 !important;\n  }\n`;
    componentsCSS += `  &:is(.shape-square, .shape-circle):not(.variant-ghost, .variant-tertiary, :focus-visible) { @apply ts-shadow-sm; }\n\n`;

    componentsCSS += `  /* forced-colors borra fondos y sombras: el botón se reconoce por su contorno de sistema */\n`;
    componentsCSS += `  @media (forced-colors: active) {\n    &[class] { border: var(--ts-border-width-1) solid ButtonBorder; color: ButtonText; }\n    &[class]:is(.is-active, .is-selected, [aria-pressed="true"], [aria-checked="true"]) { border: var(--ts-border-width-2) solid Highlight; }\n    &[class]:is(:disabled, [aria-disabled="true"]:not(.is-loading)) { border-color: GrayText; color: GrayText; }\n  }\n\n`;

    componentsCSS += `  /* Content wrapper */\n`;
    componentsCSS += `  & [data-ts-content] {\n`;
    componentsCSS += `    @apply ts-inline-flex ts-items-center ts-gap-quarter;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Loading state */\n`;
    componentsCSS += `  & [data-ts-spinner] {\n`;
    componentsCSS += `    @apply ts-hidden ts-absolute ts-inset-0 ts-items-center ts-justify-center;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-loading {\n`;
    componentsCSS += `    @apply ts-cursor-wait ts-pointer-events-none;\n`;
    componentsCSS += `    & [data-ts-content] { opacity: 0; }  /* opacity, NO visibility: hidden saca el texto del árbol de accesibilidad y el botón queda sin nombre mientras carga */\n`;
    componentsCSS += `    & [data-ts-spinner] { display: flex; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-button-group {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-max-w-full ts-isolate; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  &.size-lg { ${RADIO_CONTROL('lg')} }\n`;
    componentsCSS += `  & > .ts-button {\n`;
    componentsCSS += `    @apply ts-radius-none ts-relative ts-flex-shrink-0 ts-shadow-none ts-border-grayAlpha-200;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & > .ts-button:not(:first-child) {\n`;
    componentsCSS += `    @apply ts-ms-neg-1;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & > .ts-button:first-child { @apply ts-radius-s-inherit; }\n`;
    componentsCSS += `  & > .ts-button:last-child  { @apply ts-radius-e-inherit; }\n`;
    // Apila adentro de su propio contexto (`isolate`): el botón activo o con el cursor tapa el borde del vecino sin pasar por encima de lo pegajoso de la página.
    componentsCSS += `  & > .ts-button:hover, & > .ts-button.is-active { z-index: var(--ts-z-raised); }\n`;
    componentsCSS += `  & > .ts-button:focus-visible { z-index: var(--ts-z-pinned); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-checkbox {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-gap-half ts-select-none ts-cursor-pointer ts-weight-normal ts-color-copy ts-transition-opacity;\n\n`;

    componentsCSS += `  &.is-disabled {\n`;
    componentsCSS += `    @apply ts-disabled;\n`;
    componentsCSS += `    & .ts-checkbox-box {\n`;
    componentsCSS += `      @apply ts-bg-gray-200 ts-shadow-none ts-cursor-not-allowed;\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-checkbox-input {\n`;
    componentsCSS += `    position: absolute;\n`;
    componentsCSS += `    opacity: 0;\n`;
    componentsCSS += `    width: 0;\n`;
    componentsCSS += `    height: 0;\n`;
    componentsCSS += `    pointer-events: none;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-checkbox-box {\n`;
    componentsCSS += `    ${FIELD_BG} @apply ts-radius-sm ts-flex-shrink-0 ts-transition-all;\n`;
    componentsCSS += `    ${ANILLO_CAMPO}\n`;
    componentsCSS += `    display: grid;\n`;
    componentsCSS += `    place-items: center;\n`;
    componentsCSS += `    &:active:not(:disabled) {\n`;
    componentsCSS += `      @apply ts-scale-95;\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Hover state on box (only when resting — not checked, indeterminate or disabled) */\n`;
    componentsCSS += `  &:hover:not(.is-checked):not(.is-indeterminate):not(.is-disabled) .ts-checkbox-box {\n`;
    componentsCSS += `    ${ANILLO_CAMPO_HOVER}\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  &${EN_ERROR}:not(.is-checked):not(.is-indeterminate):not(.is-disabled) .ts-checkbox-box {\n`;
    componentsCSS += `    @apply ts-ring-shadow-sm-danger-600;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &${EN_ERROR}:hover:not(.is-checked):not(.is-indeterminate):not(.is-disabled) .ts-checkbox-box {\n`;
    componentsCSS += `    @apply ts-ring-shadow-sm-danger-700;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  &.is-card, &.has-description {\n`;
    componentsCSS += `    @apply ts-items-start;\n`;
    componentsCSS += `    & .ts-checkbox-box { @apply ts-mt-2; }\n`;
    componentsCSS += `    & .ts-checkbox-body { @apply ts-flex ts-flex-col ts-gap-quarter; }\n`;
    componentsCSS += `    & .ts-checkbox-description { @apply ts-type-copy-12 ts-color-subtle; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-card {\n`;
    componentsCSS += `    @apply ts-gap-half ts-p-half ts-radius-lg ts-w-full ts-box-border ts-border-gray-200 ts-transition-all;\n`;
    componentsCSS += `    &:hover:not(.is-disabled) { @apply ts-border-gray-300; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  /* Sizes */\n`;
    componentsCSS += `  &.size-sm {\n`;
    componentsCSS += `    & .ts-checkbox-box { width: var(--ts-control-box-sm); height: var(--ts-control-box-sm); }\n`;
    componentsCSS += `    & .ts-checkbox-label { @apply ts-type-label-12; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} {\n`;
    componentsCSS += `    & .ts-checkbox-box { width: var(--ts-control-box-md); height: var(--ts-control-box-md); }\n`;
    componentsCSS += `    & .ts-checkbox-label { @apply ts-type-label-14; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-lg {\n`;
    componentsCSS += `    & .ts-checkbox-box { width: var(--ts-control-box-lg); height: var(--ts-control-box-lg); }\n`;
    componentsCSS += `    & .ts-checkbox-label { @apply ts-type-label-16; }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += densityOverride(['control-box']);

    componentsCSS += `  & .ts-checkbox-icon {\n`;
    componentsCSS += `    grid-area: 1 / 1;\n`;
    componentsCSS += `    @apply ts-color-background-100 ts-opacity-0 ts-scale-60;\n`;
    componentsCSS += `    transition: ${tr('transform', 'fast', 'spring')}, ${tr('opacity')};\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &:is(.is-checked, .is-indeterminate) {\n`;
    componentsCSS += `    &.variant-primary, &${SIN_VARIANTE} {\n`;
    componentsCSS += `      & .ts-checkbox-box { @apply ts-bg-primary-solid ts-shadow-none; }\n`;
    componentsCSS += `      & .ts-checkbox-icon { @apply ts-color-primary-solid-contrast; }\n`;
    componentsCSS += `      &:hover:not(.is-disabled) .ts-checkbox-box { @apply ts-bg-primary-solid-hover; }\n`;
    componentsCSS += `      &:hover:not(.is-disabled) .ts-checkbox-icon { @apply ts-color-primary-solid-hover-contrast; }\n`;
    componentsCSS += `      &.is-card { border-color: var(--color-primary-solid); }\n`;
    componentsCSS += `    }\n\n`;

    const checkboxVariantKeys = [...Object.keys(userStates), ...Object.keys(userColors)];
    if (checkboxVariantKeys.length > 0) {
        checkboxVariantKeys.forEach(name => {
            componentsCSS += `    &${deVariante(name)} {\n`;
            componentsCSS += `      & .ts-checkbox-box { @apply ts-bg-${name}-solid ts-shadow-none; ${ANILLO_SOLIDO(name)} }\n`;
            componentsCSS += `      & .ts-checkbox-icon { @apply ts-color-${name}-solid-contrast; }\n`;
            componentsCSS += `      &:hover:not(.is-disabled) .ts-checkbox-box { @apply ts-bg-${name}-solid-hover; }\n`;
            componentsCSS += `      &:hover:not(.is-disabled) .ts-checkbox-icon { @apply ts-color-${name}-solid-hover-contrast; }\n`;
            componentsCSS += `      &.is-card { border-color: var(--color-${name}-solid); }\n`;
            componentsCSS += `    }\n\n`;
        });
    }
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &.is-checked      { & .ts-checkbox-icon-check { @apply ts-opacity-100 ts-scale-100; } }\n`;
    componentsCSS += `  &.is-indeterminate { & .ts-checkbox-icon-minus { @apply ts-opacity-100 ts-scale-100; } }\n`;
    componentsCSS += `  @media (forced-colors: active) {\n`;
    componentsCSS += `    & .ts-checkbox-box { border: var(--ts-border-width-1) solid ButtonText; }\n`;
    componentsCSS += `    &:is(.is-checked, .is-indeterminate) .ts-checkbox-box { background-color: Highlight; border-color: Highlight; }\n`;
    componentsCSS += `    &:is(.is-checked, .is-indeterminate) .ts-checkbox-icon { color: HighlightText; }\n`;
    componentsCSS += `    &.is-disabled .ts-checkbox-box { border-color: GrayText; }\n`;
    componentsCSS += `  }\n`;

    componentsCSS += `  & .ts-checkbox-input:focus-visible ~ .ts-checkbox-box {\n`;
    componentsCSS += `    @apply ts-focus-ring;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-checkbox-wrapper {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-items-start;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-checkbox-group {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-half;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-checkbox-group-label {\n`;
    componentsCSS += `  @apply ts-type-label-12 ts-block;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-checkbox-group-all {\n`;
    componentsCSS += `  @apply ts-pb-half ts-border-separator;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-checkbox-group-items {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-half;\n`;
    componentsCSS += `  &.orientation-horizontal { @apply ts-flex-row ts-flex-wrap ts-gap-base; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-radio {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-gap-half ts-select-none ts-cursor-pointer ts-weight-normal ts-color-copy ts-transition-opacity;\n\n`;
    componentsCSS += `  &.is-disabled {\n`;
    componentsCSS += `    @apply ts-disabled;\n`;
    componentsCSS += `    & .ts-radio-box {\n`;
    componentsCSS += `      ${FIELD_BG} @apply ts-cursor-not-allowed ts-ring-gray-300;\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    & .ts-radio-dot {\n`;
    componentsCSS += `      @apply ts-bg-gray-400;\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  & .ts-radio-input {\n`;
    componentsCSS += `    position: absolute;\n`;
    componentsCSS += `    opacity: 0;\n`;
    componentsCSS += `    width: 0;\n`;
    componentsCSS += `    height: 0;\n`;
    componentsCSS += `    pointer-events: none;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  & .ts-radio-box {\n`;
    componentsCSS += `    ${FIELD_BG} @apply ts-radius-full ts-flex ts-items-center ts-justify-center ts-flex-shrink-0 ts-transition-all;\n`;
    componentsCSS += `    ${ANILLO_CAMPO}\n`;
    componentsCSS += `    &:active:not(:disabled) {\n`;
    componentsCSS += `      @apply ts-scale-95;\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Hover state on box (only when container is hovered and not checked/disabled) */\n`;
    componentsCSS += `  &:hover:not(.is-checked):not(.is-disabled) .ts-radio-box {\n`;
    componentsCSS += `    ${ANILLO_CAMPO_HOVER}\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  &${EN_ERROR}:not(.is-checked):not(.is-disabled) .ts-radio-box {\n`;
    componentsCSS += `    @apply ts-ring-shadow-sm-danger-600;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &${EN_ERROR}:hover:not(.is-checked):not(.is-disabled) .ts-radio-box {\n`;
    componentsCSS += `    @apply ts-ring-shadow-sm-danger-700;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  &.is-card, &.has-description {\n`;
    componentsCSS += `    @apply ts-items-start;\n`;
    componentsCSS += `    & .ts-radio-box { @apply ts-mt-2; }\n`;
    componentsCSS += `    & .ts-radio-card-body { @apply ts-flex ts-flex-col ts-gap-quarter; }\n`;
    componentsCSS += `    & .ts-radio-description { @apply ts-type-copy-12 ts-color-subtle; }\n`;
    componentsCSS += `    & .ts-radio-card-extra { @apply ts-block; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-card {\n`;
    componentsCSS += `    @apply ts-gap-half ts-p-half ts-radius-lg ts-w-full ts-box-border ts-border-gray-200 ts-transition-all;\n`;
    componentsCSS += `    &:hover:not(.is-disabled) { @apply ts-border-gray-300; }\n`;
    componentsCSS += `    /* En un grupo horizontal las tarjetas comparten el ancho y bajan de línea cuando no entran. La base es \`auto\`, no 0: así\n`;
    componentsCSS += `       un ancho que ponga quien las usa (\`w-full\`, \`sm:w-auto\`) sigue mandando. */\n`;
    componentsCSS += `    .ts-flex-row > & { @apply ts-w-auto ts-min-w-160; flex: 1 1 auto; }\n`;
    componentsCSS += `  }\n`;
    // Sufijo: contenido al final de la opción (etiquetas, un precio). La opción ocupa el ancho; el cuerpo toma lo que sobra y se
    // parte primero (base 0). El sufijo se encoge recién cuando el cuerpo ya no se puede partir (su palabra más larga), y sus piezas
    // bajan de línea contra el borde final. Con tarjeta o descripción va con la primera línea; sin ellas, centrado.
    componentsCSS += `  &.has-suffix {\n`;
    componentsCSS += `    @apply ts-w-full;\n`;
    componentsCSS += `    & > .ts-radio-card-body, & > .ts-radio-label { @apply ts-flex-1; }\n`;
    componentsCSS += `    & .ts-radio-suffix { @apply ts-flex ts-flex-wrap ts-items-center ts-justify-end ts-gap-quarter; }\n`;
    componentsCSS += `    &:is(.is-card, .has-description) .ts-radio-suffix { @apply ts-self-start; }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Sizes */\n`;
    componentsCSS += `  &.size-sm {\n`;
    componentsCSS += `    & .ts-radio-box { width: var(--ts-control-box-sm); height: var(--ts-control-box-sm); }\n`;
    componentsCSS += `    & .ts-radio-dot { width: var(--ts-radio-dot-sm); height: var(--ts-radio-dot-sm); }\n`;
    componentsCSS += `    & .ts-radio-label { @apply ts-type-label-12; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} {\n`;
    componentsCSS += `    & .ts-radio-box { width: var(--ts-control-box-md); height: var(--ts-control-box-md); }\n`;
    componentsCSS += `    & .ts-radio-dot { width: var(--ts-radio-dot-md); height: var(--ts-radio-dot-md); }\n`;
    componentsCSS += `    & .ts-radio-label { @apply ts-type-label-14; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-lg {\n`;
    componentsCSS += `    & .ts-radio-box { width: var(--ts-control-box-lg); height: var(--ts-control-box-lg); }\n`;
    componentsCSS += `    & .ts-radio-dot { width: var(--ts-radio-dot-lg); height: var(--ts-radio-dot-lg); }\n`;
    componentsCSS += `    & .ts-radio-label { @apply ts-type-label-16; }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += densityOverride(['control-box', 'radio-dot']);
    componentsCSS += `  & .ts-radio-dot {\n`;
    componentsCSS += `    @apply ts-opacity-0 ts-scale-60 ts-radius-full;\n`;
    componentsCSS += `    transition: ${tr('transform', 'fast', 'spring')}, ${tr('opacity')}, ${tr('background-color')};\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  @media (forced-colors: active) {\n`;
    componentsCSS += `    & .ts-radio-box { border: var(--ts-border-width-1) solid ButtonText; }\n`;
    componentsCSS += `    & .ts-radio-dot { background-color: ButtonText; }\n`;
    componentsCSS += `    &.is-checked .ts-radio-box { border-color: Highlight; }\n`;
    componentsCSS += `    &.is-checked .ts-radio-dot { background-color: Highlight; }\n`;
    componentsCSS += `    &.is-disabled .ts-radio-box { border-color: GrayText; }\n`;
    componentsCSS += `    &.is-disabled .ts-radio-dot { background-color: GrayText; }\n`;
    componentsCSS += `  }\n`;

    componentsCSS += `  &.is-checked {\n`;
    componentsCSS += `    & .ts-radio-dot {\n`;
    componentsCSS += `      @apply ts-opacity-100 ts-scale-100;\n`;
    componentsCSS += `    }\n\n`;
    componentsCSS += `    &.variant-primary, &${SIN_VARIANTE} {\n`;
    componentsCSS += `      & .ts-radio-box {\n`;
    componentsCSS += `        ${FIELD_BG}\n`;
    componentsCSS += `        box-shadow: 0 0 0 var(--ts-border-width-1) var(--color-primary-solid);\n`;
    componentsCSS += `        & .ts-radio-dot { @apply ts-bg-primary-solid; }\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `      &:hover:not(.is-disabled) .ts-radio-box {\n`;
    componentsCSS += `        box-shadow: 0 0 0 var(--ts-border-width-1) var(--color-primary-solid-hover);\n`;
    componentsCSS += `        & .ts-radio-dot { @apply ts-bg-primary-solid-hover; }\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `    }\n\n`;
    const radioVariantKeys = [...Object.keys(userStates), ...Object.keys(userColors)];
    if (radioVariantKeys.length > 0) {
        radioVariantKeys.forEach(name => {
            componentsCSS += `    &${deVariante(name)} {\n`;
            componentsCSS += `      & .ts-radio-box {\n`;
            componentsCSS += `        ${FIELD_BG}\n`;
            componentsCSS += `        box-shadow: 0 0 0 var(--ts-border-width-1) var(--color-${name}-solid-border);\n`;
            componentsCSS += `        & .ts-radio-dot { @apply ts-bg-${name}-solid; }\n`;
            componentsCSS += `      }\n`;
            componentsCSS += `      &:hover:not(.is-disabled) .ts-radio-box {\n`;
            componentsCSS += `        box-shadow: 0 0 0 var(--ts-border-width-1) var(--color-${name}-solid-border);\n`;
            componentsCSS += `        & .ts-radio-dot { @apply ts-bg-${name}-solid-hover; }\n`;
            componentsCSS += `      }\n`;
            componentsCSS += `    }\n\n`;
        });
    }
    componentsCSS += `    &.is-card.variant-primary, &.is-card${SIN_VARIANTE} { border-color: var(--color-primary-solid); }\n`;
    radioVariantKeys.forEach(name => {
        componentsCSS += `    &.is-card${deVariante(name)} { border-color: var(--color-${name}-solid); }\n`;
    });
    componentsCSS += `  }\n`;
    componentsCSS += `  & .ts-radio-input:focus-visible ~ .ts-radio-box {\n`;
    componentsCSS += `    @apply ts-focus-ring;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-input {\n`;
    componentsCSS += `  @apply ts-flex ts-items-stretch ts-w-full ts-transition-input; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  ${FIELD_BG}\n`;
    componentsCSS += `  & > .ts-input-prefix-block, & > .ts-input-field:first-child {\n`;
    componentsCSS += `    @apply ts-radius-s-inherit;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & > .ts-input-kbd-block,\n`;
    componentsCSS += `  & > .ts-input-suffix-block:not(:has(~ .ts-input-kbd-block)),\n`;
    componentsCSS += `  & > .ts-input-field:not(:has(~ .ts-input-suffix-block, ~ .ts-input-kbd-block, ~ .ts-input-actions:has(> :not([hidden])))) {\n`;
    componentsCSS += `    @apply ts-radius-e-inherit;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  @apply ts-field-box;\n`;

    componentsCSS += `  /* Sizes */\n`;
    componentsCSS += `  &.size-sm {\n`;
    componentsCSS += `    height: var(--ts-control-h-sm); ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `    & .ts-input-field { @apply ts-type-copy-14; padding-inline: var(--ts-field-px-sm); }\n`;
    componentsCSS += `    & .ts-input-prefix-block, & .ts-input-suffix-block { @apply ${AFFIX_TEXT_14}; padding-inline: var(--ts-field-px-sm); }\n`;
    componentsCSS += `    & .ts-input-actions, & .ts-input-kbd-block { padding-inline-end: var(--ts-field-px-sm); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} {\n`;
    componentsCSS += `    height: var(--ts-control-h-md); ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `    & .ts-input-field { @apply ts-type-copy-14; padding-inline: var(--ts-field-px-md); }\n`;
    componentsCSS += `    & .ts-input-prefix-block, & .ts-input-suffix-block { @apply ${AFFIX_TEXT_14}; padding-inline: var(--ts-field-px-md); }\n`;
    componentsCSS += `    & .ts-input-actions, & .ts-input-kbd-block { padding-inline-end: var(--ts-field-px-md); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-lg {\n`;
    componentsCSS += `    height: var(--ts-control-h-lg); ${RADIO_CONTROL('lg')}\n`;
    componentsCSS += `    & .ts-input-field { @apply ts-type-copy-16; padding-inline: var(--ts-field-px-lg); }\n`;
    componentsCSS += `    & .ts-input-prefix-block, & .ts-input-suffix-block { @apply ${AFFIX_TEXT_16}; padding-inline: var(--ts-field-px-lg); }\n`;
    componentsCSS += `    & .ts-input-actions, & .ts-input-kbd-block { padding-inline-end: var(--ts-field-px-lg); }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += densityOverride(['control-h', 'field-px']);

    componentsCSS += `  /* Variants */\n`;
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} { ${fieldTone(name)} }\n\n`;
    });
    componentsCSS += `  &.variant-bare, &.variant-bare:focus-within { box-shadow: none; outline: none; background: transparent; height: auto; }\n`;
    componentsCSS += `  &.variant-bare > .ts-input-field { padding-inline: 0; }\n`;
    componentsCSS += `  @media (forced-colors: active) { &.variant-bare { outline: none; } }\n\n`;

    componentsCSS += `  &:has(.ts-input-field:user-invalid) {\n`;
    componentsCSS += `    ${fieldTone('danger')}\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &.is-disabled {\n`;
    componentsCSS += `    @apply ts-disabled ts-bg-gray-100;\n`;
    componentsCSS += `    & .ts-input-field { @apply ts-cursor-not-allowed; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &.is-readonly {\n`;
    componentsCSS += `    @apply ts-bg-gray-100;\n`;
    componentsCSS += `    & .ts-input-field { @apply ts-cursor-default; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-input-field {\n`;
    componentsCSS += `    @apply ts-flex-1 ts-outline-none ts-border-none ts-bg-transparent ts-appearance-none ts-h-full ts-min-w-0 ts-color-gray-1000 ts-font-inherit ts-tap-highlight-none;\n`;
    componentsCSS += `    &::placeholder { @apply ts-color-subtle; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-input-prefix-block {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-justify-center ts-select-none ts-flex-shrink-0 ts-bg-gray-100 ${AFFIX_COLOR};\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-input-suffix-block {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-justify-center ts-select-none ts-flex-shrink-0 ts-bg-gray-100 ${AFFIX_COLOR};\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-input-kbd-block {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-justify-center ts-select-none ts-flex-shrink-0;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-input-actions {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-justify-center ts-gap-quarter ts-flex-shrink-0;\n`;
    componentsCSS += `    &:not(:has(> :not([hidden]))) { display: none; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & .ts-input-loading {\n`;
    componentsCSS += `    @apply ts-inline-flex ts-items-center ts-justify-center ts-color-gray-500 ts-flex-shrink-0;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;

    componentsCSS += `@utility ts-input-wrapper {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-w-full;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-input-label {\n`;
    componentsCSS += `  @apply ts-type-label-12 ts-mb-quarter ts-block ts-min-w-0 ts-break-words;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-input-hint {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-quarter ts-type-copy-12 ts-mt-quarter ts-min-w-0;\n`;
    componentsCSS += `  @apply ts-color-subtle;\n`;
    componentsCSS += `  & span { @apply ts-min-w-0 ts-break-words; }\n`;
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} {\n`;
        componentsCSS += `    color: var(--ts-color-${name}-text);\n`;
        if (name === 'warning') componentsCSS += `    & .ts-icon { color: ${ICONO_AVISO}; }\n`;
        componentsCSS += `  }\n`;
    });
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-input-footer {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-half ts-mt-quarter ts-min-w-0;\n`;
    componentsCSS += `  & .ts-input-hint { @apply ts-mt-0 ts-min-w-0; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-input-count {\n`;
    componentsCSS += `  @apply ts-ms-auto ts-flex-shrink-0 ts-type-copy-12 ts-color-subtle ts-select-none ts-leading-none;\n`;
    componentsCSS += `  &.is-over { @apply ts-color-danger-700; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-required-proxy {\n`;
    componentsCSS += `  @apply ts-sr-only; inset-block-end: 0; inset-inline-start: 0;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-select {\n`;
    componentsCSS += `  @apply ts-flex ts-items-stretch ts-w-full ts-relative ts-transition-input; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  ${ANCHOR_NAME}\n`;
    componentsCSS += `  ${FIELD_BG}\n`;
    componentsCSS += `  & > :first-child {\n`;
    componentsCSS += `    @apply ts-radius-s-inherit;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & > .ts-select-chevron {\n`;
    componentsCSS += `    @apply ts-radius-e-inherit;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  @apply ts-field-box;\n`;

    componentsCSS += `  /* Sizes */\n`;
    componentsCSS += `  &.size-sm {\n`;
    componentsCSS += `    height: var(--ts-control-h-sm); ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `    & .ts-select-field { @apply ts-type-copy-14; padding-inline-start: var(--ts-field-px-sm); padding-inline-end: var(--ts-select-pr-sm); }\n`;
    componentsCSS += `    & .ts-select-prefix-block { @apply ${AFFIX_TEXT_14}; padding-inline: var(--ts-field-px-sm); }\n`;
    componentsCSS += `    & .ts-select-chevron { padding-inline: var(--ts-field-px-sm); }\n`;
    componentsCSS += `    & .ts-select-clear { inset-inline-end: calc(var(--ts-select-pr-sm) - 8px); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-sm) + 20px); }\n`;
    componentsCSS += `    & .ts-select-spinner { inset-inline-end: calc(var(--ts-select-pr-sm) - var(--ts-sizing-8)); }\n`;
    componentsCSS += `    &:has(.ts-select-spinner:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-sm) + var(--ts-sizing-20)); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])) .ts-select-spinner { inset-inline-end: calc(var(--ts-select-pr-sm) + var(--ts-sizing-12)); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])):has(.ts-select-spinner:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-sm) + var(--ts-sizing-40)); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} {\n`;
    componentsCSS += `    height: var(--ts-control-h-md); ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `    & .ts-select-field { @apply ts-type-copy-14; padding-inline-start: var(--ts-field-px-md); padding-inline-end: var(--ts-select-pr-md); }\n`;
    componentsCSS += `    & .ts-select-prefix-block { @apply ${AFFIX_TEXT_14}; padding-inline: var(--ts-field-px-md); }\n`;
    componentsCSS += `    & .ts-select-chevron { padding-inline: var(--ts-field-px-md); }\n`;
    componentsCSS += `    & .ts-select-clear { inset-inline-end: calc(var(--ts-select-pr-md) - 8px); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-md) + 20px); }\n`;
    componentsCSS += `    & .ts-select-spinner { inset-inline-end: calc(var(--ts-select-pr-md) - var(--ts-sizing-8)); }\n`;
    componentsCSS += `    &:has(.ts-select-spinner:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-md) + var(--ts-sizing-20)); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])) .ts-select-spinner { inset-inline-end: calc(var(--ts-select-pr-md) + var(--ts-sizing-12)); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])):has(.ts-select-spinner:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-md) + var(--ts-sizing-40)); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-lg {\n`;
    componentsCSS += `    height: var(--ts-control-h-lg); ${RADIO_CONTROL('lg')}\n`;
    componentsCSS += `    & .ts-select-field { @apply ts-type-copy-16; padding-inline-start: var(--ts-field-px-lg); padding-inline-end: var(--ts-select-pr-lg); }\n`;
    componentsCSS += `    & .ts-select-prefix-block { @apply ${AFFIX_TEXT_16}; padding-inline: var(--ts-field-px-lg); }\n`;
    componentsCSS += `    & .ts-select-chevron { padding-inline: var(--ts-field-px-lg); }\n`;
    componentsCSS += `    & .ts-select-clear { inset-inline-end: calc(var(--ts-select-pr-lg) - 8px); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-lg) + 20px); }\n`;
    componentsCSS += `    & .ts-select-spinner { inset-inline-end: calc(var(--ts-select-pr-lg) - var(--ts-sizing-8)); }\n`;
    componentsCSS += `    &:has(.ts-select-spinner:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-lg) + var(--ts-sizing-20)); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])) .ts-select-spinner { inset-inline-end: calc(var(--ts-select-pr-lg) + var(--ts-sizing-12)); }\n`;
    componentsCSS += `    &:has(.ts-select-clear:not([hidden])):has(.ts-select-spinner:not([hidden])) .ts-select-field { padding-inline-end: calc(var(--ts-select-pr-lg) + var(--ts-sizing-40)); }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += densityOverride(['control-h', 'field-px', 'select-pr']);

    componentsCSS += `  /* Variants */\n`;
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} { ${fieldTone(name)} }\n\n`;
    });

    componentsCSS += `  &.is-disabled {\n`;
    componentsCSS += `    @apply ts-disabled ts-bg-gray-100;\n`;
    componentsCSS += `    & .ts-select-field { @apply ts-cursor-not-allowed; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &.is-readonly {\n`;
    componentsCSS += `    @apply ts-bg-gray-100;\n`;
    componentsCSS += `    & .ts-select-field { @apply ts-cursor-default; }\n`;
    componentsCSS += `    & .ts-select-chevron { display: none; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &:has(> select[multiple]) { height: auto; & > .ts-select-chevron { display: none; } }\n`;
    componentsCSS += `  & > select.ts-select-field:has(> option[value=""]:checked) { @apply ts-color-subtle; }\n\n`;

    componentsCSS += `  & .ts-select-field {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-w-full ts-h-full ts-outline-none ts-border-none ts-bg-transparent ts-cursor-pointer ts-color-copy ts-align-start ts-min-w-0 ts-font-inherit ts-tap-highlight-none ts-truncate;\n`;
    componentsCSS += `    &.is-placeholder { @apply ts-color-subtle; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-select-prefix-block {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-justify-center ts-select-none ts-flex-shrink-0 ts-bg-gray-100 ${AFFIX_COLOR};\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-select-chevron {\n`;
    componentsCSS += `    @apply ts-absolute ts-end-0 ts-top-0 ts-h-full ts-flex ts-items-center ts-justify-center ts-pointer-events-none ts-color-gray-600;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & .ts-select-clear {\n`;
    componentsCSS += CLEAR_BUTTON_POS;
    componentsCSS += `  }\n`;
    componentsCSS += `  & .ts-select-spinner {\n`;
    componentsCSS += `    position: absolute; inset-block-start: 50%; transform: translateY(-50%);\n`;
    componentsCSS += `    @apply ts-inline-flex ts-items-center ts-justify-center ts-p-quarter ts-color-gray-500 ts-pointer-events-none ts-leading-none;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-select-wrapper {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-w-full;\n`;
    componentsCSS += `  ${ANCHOR_SCOPE}\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-select-label {\n`;
    componentsCSS += `  @apply ts-type-label-12 ts-mb-quarter ts-block ts-min-w-0 ts-break-words;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-select-dropdown {\n`;
    componentsCSS += `  @apply ts-absolute ts-w-full ts-material-menu ts-p-quarter ts-overflow-y-auto ts-box-border; z-index: var(--ts-z-dropdown);\n`;
    componentsCSS += `  @apply ts-popover-reset;\n`;
    componentsCSS += `  max-height: calc(var(--ts-sizing-64) * 4);\n`;
    componentsCSS += `  &.placement-bottom { top: 100%; @apply ts-mt-quarter; }\n`;
    componentsCSS += `  &.placement-top { bottom: 100%; @apply ts-mb-quarter; }\n`;
    componentsCSS += `  @supports (anchor-scope: all) {\n`;
    componentsCSS += `    &.is-anchored {\n`;
    componentsCSS += `      position-anchor: --ts-anchor;\n`;
    componentsCSS += `      position: fixed; inset: auto; margin: var(--ts-space-quarter) 0;\n`;
    componentsCSS += `      width: anchor-size(width);\n`;
    componentsCSS += `      position-try-fallbacks: flip-block;\n`;
    componentsCSS += `      &.placement-bottom { position-area: block-end span-inline-end; }\n`;
    componentsCSS += `      &.placement-top    { position-area: block-start span-inline-end; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  ${OVERLAY_PLACED_W}\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-select-option {\n`;
    componentsCSS += `  @apply ts-option-row ts-flex ts-items-center ts-justify-between ts-font-sans ts-text-14 ts-weight-normal ts-color-subtle ts-select-none ts-box-border ts-align-start ts-transition-option;\n`;
    componentsCSS += `  ${RADIO_INTERNO('xl', RELLENO_PANEL)}\n`;
    componentsCSS += `  &:hover, &.is-focused {\n`;
    componentsCSS += `    @apply ts-color-copy;\n`;
    componentsCSS += `    @apply ts-bg-highlight;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-selected {\n`;
    componentsCSS += `    @apply ts-weight-medium ts-color-copy;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-disabled {\n`;
    componentsCSS += `    @apply ts-disabled;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-disabled:hover {\n`;
    componentsCSS += `    @apply ts-bg-transparent ts-color-subtle;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-select-option-label] {\n`;
    componentsCSS += `    @apply ts-flex-1 ts-align-start ts-truncate;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-select-option-icon] {\n`;
    componentsCSS += `    @apply ts-flex ts-flex-shrink-0 ts-me-half ts-color-gray-600;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-select-option-text] {\n`;
    componentsCSS += `    @apply ts-flex ts-flex-col ts-flex-1 ts-min-w-0 ts-align-start;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-select-option-description] {\n`;
    componentsCSS += `    @apply ts-type-copy-12 ts-weight-normal ts-color-subtle ts-break-words;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-select-option-check] {\n`;
    componentsCSS += `    @apply ts-flex ts-flex-shrink-0 ts-color-copy;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-select-option-checkbox] { @apply ts-me-half; }\n`;
    // Dato al final de la fila (meta): una línea, como máximo la mitad de la fila, siempre en la primera línea de la etiqueta; antes del tilde.
    // Si la etiqueta y el dato entran, los dos se ven enteros. Si no, cede primero la etiqueta (flex-shrink 1000 contra 1),
    // hasta su piso: el menor entre su ancho y la mitad de la fila. Ese piso es el min-width automático, que toma el menor
    // entre `width: 50%` y el ancho mínimo del contenido; por eso la etiqueta va con `overflow: clip` (`hidden` lo anularía)
    // y en una línea. Después cede el dato, que se corta con «…». La mitad es de toda la fila: el ícono, la casilla y el
    // lugar del tilde salen del dato. Con descripción, el piso es el del bloque de texto; la descripción no cuenta para su
    // ancho (`contain: inline-size`) y baja de línea igual que siempre.
    componentsCSS += `  & [data-select-option-meta] { @apply ts-self-start ts-ms-half ts-weight-normal ts-color-subtle ts-tabular-nums ts-truncate; flex: 0 1 max-content; min-width: 0; max-width: 50%; }\n`;
    componentsCSS += `  &:has(> [data-select-option-meta]) > :is([data-select-option-label], [data-select-option-text]) { flex: 1 1000 max-content; width: 50%; min-width: auto; }\n`;
    componentsCSS += `  &:has(> [data-select-option-meta]) [data-select-option-label] { overflow: clip; }\n`;
    componentsCSS += `  &:has(> [data-select-option-meta]) [data-select-option-description] { contain: inline-size; }\n`;
    componentsCSS += `  & [data-select-option-meta] + [data-select-option-check] { @apply ts-ms-half; }\n`;
    // Sin tilde (y sin casilla: en el múltiple el tilde no va al final), el dato reserva el lugar del tilde (14 px) y su margen: las cifras quedan en la misma columna.
    componentsCSS += `  &:not(:has(> [data-select-option-check], > [data-select-option-checkbox])) > [data-select-option-meta] { margin-inline-end: calc(var(--ts-sizing-14) + var(--ts-space-half)); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-select-search {\n`;
    componentsCSS += `  ${FIELD_BG} @apply ts-sticky ts-top-0 ts-flex ts-items-center ts-gap-quarter ts-px-quarter ts-pb-quarter ts-mb-quarter ts-border-b-gray-200; z-index: var(--ts-z-sticky);\n`;
    componentsCSS += `  & [data-select-search-icon] { @apply ts-flex ts-flex-shrink-0 ts-color-gray-500; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-select-group-label {\n`;
    componentsCSS += `  @apply ts-px-half ts-pt-half ts-pb-quarter ts-text-12 ts-weight-semibold ts-uppercase ts-tracking-wide ts-color-subtle ts-select-none;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-select-loading {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-center ts-gap-half ts-px-half ts-py-half ts-text-14 ts-color-subtle ts-select-none;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-select-empty {\n`;
    componentsCSS += `  @apply ts-px-half ts-py-half ts-align-center ts-text-14 ts-color-subtle ts-select-none;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-datepicker {\n`;
    componentsCSS += `  @apply ts-inline-block; position: relative;\n`;
    componentsCSS += `  &:has(> .ts-datepicker-field) { min-width: min-content; }\n`;
    componentsCSS += `  & > .ts-datepicker-clear {\n`;
    componentsCSS += CLEAR_BUTTON_POS;
    componentsCSS += `  }\n`;
    for (const [tam, pad, icono] of [['sm', 'quarter', 12], ['md', 'half', 14], ['lg', 'base', 16]] as const) {
        componentsCSS += `  & > .ts-datepicker-clear[data-ts-size=${tam}] { inset-inline-end: calc(var(--ts-space-${pad}) - var(--ts-space-quarter)); }\n`;
        componentsCSS += `  &:has(.ts-datepicker-clear[data-ts-size=${tam}]:not([hidden])) .ts-datepicker-trigger { padding-inline-end: calc(var(--ts-space-${pad}) + ${icono}px + var(--ts-space-half)); }\n`;
    }
    componentsCSS += `  & > .ts-datepicker-spinner {\n`;
    componentsCSS += `    position: absolute; inset-block-start: 50%; transform: translateY(-50%);\n`;
    componentsCSS += `    @apply ts-inline-flex ts-items-center ts-justify-center ts-p-quarter ts-color-gray-500 ts-pointer-events-none ts-leading-none;\n`;
    componentsCSS += `  }\n`;
    for (const [tam, pad, icono, giro] of [['sm', 'quarter', 12, 16], ['md', 'half', 14, 16], ['lg', 'base', 16, 20]] as const) {
        componentsCSS += `  & > .ts-datepicker-spinner.size-${tam} { inset-inline-end: calc(var(--ts-space-${pad}) - var(--ts-space-quarter)); }\n`;
        componentsCSS += `  &:has(.ts-datepicker-spinner.size-${tam}:not([hidden])) .ts-datepicker-trigger { padding-inline-end: calc(var(--ts-space-${pad}) + var(--ts-sizing-${giro}) + var(--ts-space-half)); }\n`;
        componentsCSS += `  &:has(.ts-datepicker-clear[data-ts-size=${tam}]:not([hidden])) .ts-datepicker-spinner.size-${tam} { inset-inline-end: calc(var(--ts-space-${pad}) + var(--ts-space-quarter) + var(--ts-sizing-${icono})); }\n`;
        componentsCSS += `  &:has(.ts-datepicker-clear[data-ts-size=${tam}]:not([hidden])):has(.ts-datepicker-spinner.size-${tam}:not([hidden])) .ts-datepicker-trigger { padding-inline-end: calc(var(--ts-space-${pad}) + var(--ts-sizing-${icono}) + var(--ts-sizing-${giro}) + var(--ts-space-half) * 2); }\n`;
    }
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-datepicker-trigger {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-gap-half ts-w-full ts-box-border ts-font-sans ts-color-copy ts-cursor-pointer ts-transition-input ts-align-start; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  ${FIELD_BG} border: none;\n`;
    componentsCSS += `  height: var(--ts-control-h-md); @apply ts-px-half ts-text-14;\n`;
    componentsCSS += `  &.size-sm { height: var(--ts-control-h-sm); @apply ts-px-quarter ts-text-14; }\n`;
    componentsCSS += `  &.size-lg { height: var(--ts-control-h-lg); @apply ts-px-base ts-text-16; }\n`;
    componentsCSS += `  & [data-lucide], & svg { @apply ts-flex-shrink-0 ts-color-gray-600; }\n`;
    componentsCSS += `  @apply ts-field-box-trigger;\n`;
    componentsCSS += `  &.is-placeholder .ts-datepicker-value { @apply ts-color-subtle; }\n`;
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} { ${fieldTone(name)} }\n`;
    });
    componentsCSS += `  &:disabled { @apply ts-disabled; }\n`;
    componentsCSS += `  &.is-readonly { @apply ts-bg-gray-100 ts-cursor-default; }\n`;
    componentsCSS += `  &.has-prefix { padding-inline-start: 0; }\n`;
    componentsCSS += densityOverride(['control-h', 'field-px']);
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-datepicker-value { @apply ts-flex-1 ts-truncate; }\n\n`;
    componentsCSS += `@utility ts-datepicker-prefix-block {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-center ts-self-stretch ts-select-none ts-flex-shrink-0 ts-bg-gray-100 ${AFFIX_COLOR} ${AFFIX_TEXT_14} ts-radius-s-inherit;\n`;
    componentsCSS += `  padding-inline: var(--ts-field-px-md);\n`;
    componentsCSS += `  :where(.ts-datepicker-trigger, .ts-datepicker-field).size-sm > & { padding-inline: var(--ts-field-px-sm); }\n`;
    componentsCSS += `  :where(.ts-datepicker-trigger, .ts-datepicker-field).size-lg > & { @apply ${AFFIX_TEXT_16}; padding-inline: var(--ts-field-px-lg); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-datepicker-field {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-w-full ts-box-border ts-transition-input; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  ${FIELD_BG}\n`;
    componentsCSS += `  --_h: var(--ts-control-h-md); height: var(--_h);\n`;
    componentsCSS += `  &.size-sm { --_h: var(--ts-control-h-sm); }\n`;
    componentsCSS += `  &.size-lg { --_h: var(--ts-control-h-lg); }\n`;
    componentsCSS += `  &:has(> .ts-datepicker-range) { height: auto; min-height: var(--_h); }\n`;
    componentsCSS += `  @apply ts-field-box;\n`;
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} { ${fieldTone(name)} }\n`;
    });
    componentsCSS += `  &.is-disabled { @apply ts-disabled; }\n`;
    componentsCSS += `  &.is-readonly { @apply ts-bg-gray-100; }\n`;
    componentsCSS += `  & > .ts-datepicker-spinner {\n`;
    componentsCSS += `    @apply ts-inline-flex ts-items-center ts-justify-center ts-flex-shrink-0 ts-color-gray-500 ts-pe-quarter;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & > .ts-datepicker-clear { @apply ts-flex-shrink-0 ts-me-quarter; }\n`;
    componentsCSS += densityOverride(['control-h', 'field-px']);
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-datepicker-input {\n`;
    componentsCSS += `  @apply ts-flex-1 ts-w-full ts-min-w-0 ts-h-full ts-border-none ts-outline-none ts-bg-transparent ts-font-sans ts-color-copy ts-text-14 ts-radius-md;\n`;
    componentsCSS += `  padding-inline: var(--ts-field-px-md);\n`;
    componentsCSS += `  min-width: calc(var(--ts-date-ch, 10) * 1ch + 2 * var(--ts-field-px-md));\n`;
    componentsCSS += `  &::placeholder { @apply ts-color-subtle; }\n`;
    componentsCSS += `  &:disabled { @apply ts-cursor-not-allowed; }\n`;
    componentsCSS += `  &:read-only { @apply ts-cursor-default; }\n`;
    componentsCSS += `  :where(.ts-datepicker-field).size-sm > & { padding-inline: var(--ts-field-px-sm); min-width: calc(var(--ts-date-ch, 10) * 1ch + 2 * var(--ts-field-px-sm)); }\n`;
    componentsCSS += `  :where(.ts-datepicker-field).size-lg > & { @apply ts-text-16; padding-inline: var(--ts-field-px-lg); min-width: calc(var(--ts-date-ch, 10) * 1ch + 2 * var(--ts-field-px-lg)); }\n`;
    componentsCSS += `  :where(.ts-datepicker-field).size-sm > :where(.ts-datepicker-range) > & { padding-inline: var(--ts-field-px-sm); min-width: calc(var(--ts-date-ch, 10) * 1ch + 2 * var(--ts-field-px-sm)); }\n`;
    componentsCSS += `  :where(.ts-datepicker-field).size-lg > :where(.ts-datepicker-range) > & { @apply ts-text-16; padding-inline: var(--ts-field-px-lg); min-width: calc(var(--ts-date-ch, 10) * 1ch + 2 * var(--ts-field-px-lg)); }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-datepicker-range {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-wrap ts-items-center ts-flex-1 ts-min-w-0 ts-font-sans ts-text-14;\n`;
    componentsCSS += `  min-width: calc(var(--ts-date-ch, 10) * 1ch + 2 * var(--ts-field-px-md) + var(--ts-sizing-12));\n`;
    componentsCSS += `  :where(.ts-datepicker-field).size-sm > & { min-width: calc(var(--ts-date-ch, 10) * 1ch + 2 * var(--ts-field-px-sm) + var(--ts-sizing-12)); }\n`;
    componentsCSS += `  :where(.ts-datepicker-field).size-lg > & { @apply ts-text-16; min-width: calc(var(--ts-date-ch, 10) * 1ch + 2 * var(--ts-field-px-lg) + var(--ts-sizing-12)); }\n`;
    componentsCSS += `  & > .ts-datepicker-input { height: var(--_h); }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-datepicker-separator { @apply ts-flex-shrink-0 ts-color-subtle ts-select-none ts-align-center; inline-size: var(--ts-sizing-12); }\n`;
    componentsCSS += `@utility ts-datepicker-toggle { @apply ts-flex-shrink-0 ts-me-quarter; }\n\n`;

    componentsCSS += `@utility ts-datepicker-panel {\n`;
    componentsCSS += `  @apply ts-flex;\n`;
    componentsCSS += `  @media (width < ${screens.sm}) { @apply ts-flex-col; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-datepicker-presets {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter ts-p-quarter ts-box-border ts-flex-shrink-0 ts-overflow-y-auto;\n`;
    componentsCSS += `  max-width: calc(var(--ts-sizing-64) * 3); max-height: calc(var(--ts-sizing-64) * 4);\n`;
    componentsCSS += `  @media (width < ${screens.sm}) { @apply ts-flex-row ts-flex-wrap; max-width: calc(var(--ts-sizing-32) * 7); max-height: calc(var(--ts-sizing-64) * 2); }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-datepicker-preset {\n`;
    componentsCSS += `  @apply ts-justify-start ts-max-w-full ts-flex-shrink-0;\n`;
    componentsCSS += `  ${RADIO_INTERNO('xl', RELLENO_PANEL)}\n`;
    componentsCSS += `  &[aria-disabled='true'] { @apply ts-disabled; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-calendar {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter ts-select-none; width: calc(var(--ts-sizing-32) * 7);\n`;
    componentsCSS += `  &.is-multi { @apply ts-relative ts-max-w-full; width: fit-content; }\n`;
    // Con varios meses, las vistas de mes y de año guardan el tamaño que tenían los meses (se fija al abrir la vista) y el panel no se angosta.
    componentsCSS += `  &.is-multi.has-views { min-inline-size: var(--ts-calendar-w, 0); min-block-size: var(--ts-calendar-h, 0); }\n`;
    componentsCSS += `  &.has-week-numbers:not(.is-multi), &.has-week-numbers .ts-calendar-month { width: calc(var(--ts-sizing-32) * 7 + var(--ts-sizing-24)); }\n`;
    componentsCSS += `  &.has-week-numbers :is(.ts-calendar-dow-row, .ts-calendar-week) { grid-template-columns: var(--ts-sizing-24) repeat(7, 1fr); }\n`;
    componentsCSS += `  &.is-multi:not(.has-views) > .ts-calendar-header { @apply ts-absolute ts-pointer-events-none; inset-inline: 0; top: 0; }\n`;
    componentsCSS += `  &.is-multi:not(.has-views) > .ts-calendar-header .ts-calendar-nav { pointer-events: auto; }\n`;
    componentsCSS += `  &:is(.is-multi, .has-views) > .ts-calendar-header .ts-calendar-heading { @apply ts-sr-only; }\n`;
    componentsCSS += `}\n\n`;
    // El título que abre las vistas de mes y de año. En la vista de años queda deshabilitado (no hay un nivel más arriba).
    componentsCSS += `@utility ts-calendar-view-button {\n`;
    componentsCSS += `  & [data-ts-date-view-label] { @apply ts-weight-semibold ts-color-heading; }\n`;
    // El chevrón apunta a lo que abre el botón: abajo en los días (los meses), arriba en los meses (los años) y no está en los años (no hay un nivel más).
    componentsCSS += `  & svg { @apply ts-transition-transform; }\n`;
    componentsCSS += `  .ts-calendar[data-ts-view='month'] & svg { transform: rotate(180deg); }\n`;
    componentsCSS += `  .ts-calendar[data-ts-view='year'] & svg { display: none; }\n`;
    componentsCSS += `}\n\n`;
    // Las vistas de mes y de año ocupan el lugar de la grilla de días: mismo alto (el de 6 semanas), así el panel no cambia de tamaño.
    // Las columnas salen del tipo de grilla: 3 en la de meses y 4 en la de años (la última fila de años puede quedar incompleta).
    componentsCSS += `@utility ts-calendar-view-grid {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter ts-relative ts-box-border ts-overflow-y-auto;\n`;
    componentsCSS += `  overscroll-behavior: contain; block-size: calc(var(--ts-sizing-24) + var(--ts-space-quarter) + var(--ts-sizing-32) * 6);\n`;
    // Las vistas entran con un fundido corto (los tokens de duración valen 0 con `prefers-reduced-motion`).
    componentsCSS += `  &:not([hidden]) { animation: ts-calendar-view-in var(--ts-duration-fast) var(--ts-ease-standard); }\n`;
    componentsCSS += `  &[hidden] { display: none; }\n`;
    componentsCSS += `  &[data-ts-date-view='year'] > .ts-calendar-view-row { grid-template-columns: repeat(4, 1fr); flex: 0 0 var(--ts-sizing-44); }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-calendar-view-row { @apply ts-grid ts-gap-quarter; flex: 1 0 var(--ts-sizing-44); grid-template-columns: repeat(3, 1fr); }\n\n`;
    // La hora: reloj, campo hh:mm y AM/PM en una sola línea. El campo y el AM/PM se estiran a la misma altura.
    componentsCSS += `@utility ts-calendar-time {\n`;
    componentsCSS += `  @apply ts-flex ts-items-stretch ts-gap-half ts-pt-half;\n`;
    componentsCSS += `  & > .ts-icon { @apply ts-self-center; }\n`;
    componentsCSS += `  & > .ts-segmented-control { @apply ts-ms-auto ts-flex-shrink-0; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-calendar-time-field {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-justify-center ts-box-border ts-px-quarter ts-transition-input ts-text-14 ts-color-gray-1000;\n`;
    componentsCSS += `  ${FIELD_BG} ${RADIO_CONTROL('md')} direction: ltr; min-block-size: calc(var(--ts-control-h-sm) + var(--ts-space-quarter) * 2);\n`;
    componentsCSS += `  @apply ts-field-box;\n`;
    componentsCSS += `  &:has(> .ts-calendar-time-segment:disabled) { @apply ts-disabled ts-bg-gray-100; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-calendar-time-segment {\n`;
    componentsCSS += `  @apply ts-outline-none ts-border-none ts-bg-transparent ts-appearance-none ts-font-inherit ts-color-gray-1000 ts-text-14 ts-align-center ts-tabular-nums ts-tap-highlight-none ts-box-border ts-radius-sm;\n`;
    // Cada parte ocupa todo el alto de la caja (zona de clic de 24 por 42 px, separadas por los «:»). La enfocada se invierte (el mismo recurso que el día elegido), así se ve cuál se está cambiando aunque la selección se colapse al usar las flechas.
    // El fondo de la parte enfocada se dibuja más bajo que la zona de clic: el borde transparente la deja de 24 px, centrada, con el fondo recortado en el borde interior.
    componentsCSS += `  padding: 0; inline-size: var(--ts-sizing-24); align-self: stretch; caret-color: transparent; cursor: text; border: none; border-block: var(--ts-sizing-10) solid transparent; background-clip: padding-box;\n`;
    // La selección nativa no se dibuja (la parte enfocada ya se invierte) y conserva el color de la parte, también el invertido.
    componentsCSS += `  &::selection { @apply ts-color-gray-1000; background: transparent; }\n`;
    componentsCSS += `  &:focus::selection { @apply ts-color-background-100; background: transparent; }\n`;
    componentsCSS += `  &:focus:not(:disabled) { @apply ts-bg-gray-1000 ts-color-background-100; }\n`;
    componentsCSS += `  &:disabled { @apply ts-cursor-not-allowed; }\n`;
    componentsCSS += `  @media (forced-colors: active) {\n    &:focus:not(:disabled) { forced-color-adjust: none; background-color: Highlight; color: HighlightText; }\n  }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-calendar-months { @apply ts-flex ts-flex-wrap ts-justify-center ts-gap-base; &[hidden] { display: none; } }\n\n`;
    componentsCSS += `@utility ts-calendar-month { @apply ts-flex ts-flex-col ts-gap-quarter ts-flex-shrink-0; width: calc(var(--ts-sizing-32) * 7); }\n\n`;
    componentsCSS += `@utility ts-calendar-month-title { @apply ts-flex ts-items-center ts-justify-center ts-text-14 ts-weight-semibold ts-color-heading ts-mb-quarter; height: var(--ts-control-h-sm); }\n\n`;
    componentsCSS += `@utility ts-calendar-header { @apply ts-flex ts-items-center ts-justify-between ts-mb-quarter; }\n\n`;
    componentsCSS += `@utility ts-calendar-heading { @apply ts-text-14 ts-weight-semibold ts-color-heading; }\n\n`;
    componentsCSS += `@utility ts-calendar-nav {\n`;
    componentsCSS += `  [dir="rtl"] & svg { transform: scaleX(-1); }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-calendar-grid { @apply ts-flex ts-flex-col ts-gap-none; &[hidden] { display: none; } }\n\n`;
    componentsCSS += `@utility ts-calendar-dow-row { @apply ts-grid ts-mb-quarter; grid-template-columns: repeat(7, 1fr); }\n\n`;
    componentsCSS += `@utility ts-calendar-dow { @apply ts-flex ts-items-center ts-justify-center ts-text-12 ts-weight-medium ts-color-subtle ts-capitalize; height: var(--ts-sizing-24); }\n\n`;
    componentsCSS += `@utility ts-calendar-week { @apply ts-grid; grid-template-columns: repeat(7, 1fr); }\n\n`;
    componentsCSS += `@utility ts-calendar-day-empty { @apply ts-size-32; }\n\n`;
    componentsCSS += `@utility ts-calendar-week-number { @apply ts-flex ts-items-center ts-justify-center ts-text-12 ts-weight-medium ts-color-subtle; height: var(--ts-sizing-32); }\n\n`;
    // El aspecto de una celda del calendario se escribe una sola vez: lo comparten el día (`calendar-day`) y la celda de mes y de año
    // (`calendar-view-cell`). Lo propio del día (rango, marcas, días de otro mes) queda en el día.
    const CELDA_BASE = [
        `  @apply ts-inline-flex ts-items-center ts-justify-center ts-radius-md ts-border-none ts-bg-transparent ts-font-sans ts-text-14 ts-color-copy ts-cursor-pointer ts-transition-colors ts-box-border ts-relative;\n`,
        `  &:hover:not([aria-disabled='true']) { @apply ts-bg-gray-100; }\n`,
        `  &:focus-visible { @apply ts-focus-ring-inset; }\n`,
        `  &.is-selected { --_focus: var(--color-background-100); }\n`,
    ].join('');
    const CELDA_ESTADOS = [
        `  &.is-today { @apply ts-weight-semibold ts-color-heading; }\n`,
        `  &.is-today::after { content: ''; @apply ts-absolute ts-size-4 ts-radius-full; inset-inline: 0; margin-inline: auto; bottom: var(--ts-sizing-4); background-color: currentColor; }\n`,
        `  &.is-selected { @apply ts-bg-gray-1000 ts-color-background-100 ts-weight-medium; }\n`,
        `  &.is-selected:hover { @apply ts-bg-gray-1000; }\n`,
    ].join('');
    const CELDA_INACTIVA = `  &[aria-disabled='true'] { @apply ts-disabled; }\n`;
    const CELDA_FORZADA = [
        `  @media (forced-colors: active) {\n`,
        `    &.is-selected, &.is-selected:hover { forced-color-adjust: none; background-color: Highlight; color: HighlightText; }\n`,
        `    &.is-today:not(.is-selected) { text-decoration: underline; text-decoration-color: CanvasText; text-underline-offset: var(--ts-sizing-2); }\n`,
        `    &.is-today:not(.is-selected)::after { display: none; }\n`,
        `    &:focus-visible { outline: var(--ts-border-width-2) solid Highlight; outline-offset: var(--ts-sizing-1); }\n`,
        `    &.is-selected:focus-visible { outline-color: CanvasText; }\n`,
        `  }\n`,
    ].join('');
    componentsCSS += `@utility ts-calendar-day {\n`;
    componentsCSS += `  @apply ts-size-32;\n`;
    componentsCSS += CELDA_BASE;
    componentsCSS += `  &.is-outside { @apply ts-color-subtle; }\n`;
    componentsCSS += CELDA_ESTADOS;
    componentsCSS += `  & .ts-calendar-day-mark { @apply ts-absolute ts-size-4 ts-radius-full ts-pointer-events-none ts-bg-gray-600; inset-inline: 0; margin-inline: auto; bottom: var(--ts-sizing-4); }\n`;
    STATUS.forEach(name => {
        componentsCSS += `  & .ts-calendar-day-mark.variant-${name} { background-color: var(--color-${name}-500); }\n`;
    });
    componentsCSS += `  &.is-selected .ts-calendar-day-mark.variant-default { background-color: currentColor; }\n`;
    componentsCSS += `  &.is-today.has-mark::after { inset-inline: auto; margin-inline: 0; inset-inline-start: calc(50% - var(--ts-sizing-4) - var(--ts-sizing-1)); }\n`;
    componentsCSS += `  &.is-today.has-mark .ts-calendar-day-mark { inset-inline: auto; margin-inline: 0; inset-inline-start: calc(50% + var(--ts-sizing-1)); }\n`;
    componentsCSS += `  &.is-in-range, &.is-range-preview { border-radius: 0; }\n`;
    componentsCSS += `  &.is-in-range { @apply ts-bg-gray-200; }\n`;
    componentsCSS += `  &.is-range-preview { @apply ts-bg-gray-100; }\n`;
    componentsCSS += `  &.is-range-start:not(.is-range-end):not(:last-child) { border-start-end-radius: 0; border-end-end-radius: 0; }\n`;
    componentsCSS += `  &.is-range-end:not(.is-range-start):not(:first-child):not(.ts-calendar-week-number + *) { border-start-start-radius: 0; border-end-start-radius: 0; }\n`;
    componentsCSS += `  &:is(.is-in-range, .is-range-preview):is(:first-child, .ts-calendar-week-number + *) { border-start-start-radius: var(--ts-radius-md); border-end-start-radius: var(--ts-radius-md); ${FORMA_ESQUINA} }\n`;
    componentsCSS += `  &:is(.is-in-range, .is-range-preview):last-child { border-start-end-radius: var(--ts-radius-md); border-end-end-radius: var(--ts-radius-md); ${FORMA_ESQUINA} }\n`;
    componentsCSS += CELDA_INACTIVA;
    componentsCSS += CELDA_FORZADA;
    componentsCSS += `  @media (forced-colors: active) {\n`;
    componentsCSS += `    &.is-in-range, &.is-range-preview { forced-color-adjust: none; color: Highlight; background-color: Canvas; box-shadow: inset 0 var(--ts-sizing-2) 0 Highlight, inset 0 calc(var(--ts-sizing-2) * -1) 0 Highlight; }\n`;
    componentsCSS += `    & .ts-calendar-day-mark { forced-color-adjust: none; background-color: CanvasText; }\n`;
    componentsCSS += `    &.is-selected .ts-calendar-day-mark { background-color: HighlightText; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;
    // La celda de una grilla de meses o de años: llena su lugar de la fila.
    componentsCSS += `@utility ts-calendar-view-cell {\n`;
    componentsCSS += `  @apply ts-w-full ts-h-full;\n`;
    componentsCSS += CELDA_BASE;
    componentsCSS += CELDA_ESTADOS;
    componentsCSS += CELDA_INACTIVA;
    componentsCSS += CELDA_FORZADA;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-combobox {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter ts-w-full;\n`;
    componentsCSS += `  ${ANCHOR_SCOPE}\n`;
    componentsCSS += `  & > .ts-input-footer { @apply ts-mt-0; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-combobox-label { @apply ts-type-label-12 ts-block ts-min-w-0 ts-break-words; }\n\n`;
    componentsCSS += `@utility ts-combobox-control {\n`;
    componentsCSS += `  ${ANCHOR_NAME}\n`;
    componentsCSS += `  &:has(> .ts-combobox-values) { height: auto; min-height: var(--_h); }\n`;
    componentsCSS += `  @apply ts-relative ts-flex ts-items-center ts-w-full ts-box-border ts-transition-input; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  ${FIELD_BG}\n`;
    componentsCSS += `  --_h: var(--ts-control-h-md); height: var(--_h);\n`;
    componentsCSS += `  &.size-sm { --_h: var(--ts-control-h-sm); }\n`;
    componentsCSS += `  &.size-lg { --_h: var(--ts-control-h-lg); }\n`;
    componentsCSS += `  &:has(> .ts-datepicker-range) { height: auto; min-height: var(--_h); }\n`;
    componentsCSS += `  @apply ts-field-box;\n`;
    componentsCSS += `  &.variant-danger { ${fieldTone('danger')} }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-opacity-50; }\n`;
    componentsCSS += densityOverride(['control-h', 'field-px']);
    componentsCSS += `  &.is-readonly { @apply ts-bg-gray-100; & .ts-combobox-input { @apply ts-cursor-default; } }\n`;
    componentsCSS += `  & > .ts-combobox-prefix-block {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-justify-center ts-self-stretch ts-select-none ts-flex-shrink-0 ts-bg-gray-100 ${AFFIX_COLOR} ${AFFIX_TEXT_14} ts-radius-s-inherit;\n`;
    componentsCSS += `    padding-inline: var(--ts-field-px-md);\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-sm > .ts-combobox-prefix-block { padding-inline: var(--ts-field-px-sm); }\n`;
    componentsCSS += `  &.size-lg > .ts-combobox-prefix-block { @apply ${AFFIX_TEXT_16}; padding-inline: var(--ts-field-px-lg); }\n`;
    componentsCSS += `  &.size-sm .ts-combobox-input { padding-inline: var(--ts-field-px-sm); }\n`;
    componentsCSS += `  &.size-lg .ts-combobox-input { padding-inline: var(--ts-field-px-lg); }\n`;
    componentsCSS += `  & .ts-combobox-spinner {\n`;
    componentsCSS += `    @apply ts-inline-flex ts-items-center ts-justify-center ts-flex-shrink-0 ts-color-gray-500 ts-pe-quarter;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-combobox-input {\n`;
    componentsCSS += `  @apply ts-flex-1 ts-w-full ts-min-w-0 ts-h-full ts-border-none ts-outline-none ts-bg-transparent ts-font-sans ts-color-copy ts-text-14;\n`;
    componentsCSS += `  padding-inline: var(--ts-field-px-md);\n`;
    componentsCSS += `  &::placeholder { @apply ts-color-subtle; }\n`;
    componentsCSS += `  &:disabled { @apply ts-cursor-not-allowed; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-combobox-values {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-wrap ts-items-center ts-flex-1 ts-min-w-0 ts-self-stretch ts-box-border;\n`;
    componentsCSS += `  gap: var(--ts-sizing-4); padding-block: var(--ts-sizing-4);\n`;
    componentsCSS += `  & > .ts-tag { max-width: 100%; }\n`;
    componentsCSS += `  & > .ts-tag:first-child { margin-inline-start: var(--ts-sizing-4); }\n`;
    componentsCSS += `  & > .ts-combobox-input { width: auto; height: auto; min-height: var(--ts-sizing-24); flex: 1 1 var(--ts-sizing-64); }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-combobox-dropdown {\n`;
    componentsCSS += `  @apply ts-absolute ts-material-menu ts-p-quarter ts-overflow-y-auto ts-box-border; z-index: var(--ts-z-dropdown);\n`;
    componentsCSS += `  @apply ts-popover-reset;\n`;
    componentsCSS += `  max-height: calc(var(--ts-sizing-64) * 4);\n`;
    componentsCSS += `  @supports (anchor-scope: all) {\n`;
    componentsCSS += `    &.is-anchored {\n`;
    componentsCSS += `      position-anchor: --ts-anchor;\n`;
    componentsCSS += `      position: fixed; inset: auto; margin: var(--ts-space-quarter) 0;\n`;
    componentsCSS += `      width: anchor-size(width); position-try-fallbacks: flip-block;\n`;
    componentsCSS += `      &.placement-bottom { position-area: block-end span-inline-end; }\n`;
    componentsCSS += `      &.placement-top    { position-area: block-start span-inline-end; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  ${OVERLAY_PLACED_W}\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-combobox-option {\n`;
    componentsCSS += `  @apply ts-option-row ts-block ts-font-sans ts-text-14 ts-color-subtle ts-select-none ts-box-border ts-align-start ts-break-words ts-transition-option;\n`;
    componentsCSS += `  ${RADIO_INTERNO('xl', RELLENO_PANEL)}\n`;
    componentsCSS += `  &.is-focused { @apply ts-color-copy; @apply ts-bg-highlight; }\n`;
    componentsCSS += `  &.is-selected { @apply ts-weight-medium ts-color-copy; }\n`;
    componentsCSS += `  &:has(> [data-select-option-icon], > [data-select-option-text], > [data-select-option-label], > [data-select-option-meta]) { @apply ts-flex ts-items-center ts-gap-half; }\n`;
    componentsCSS += `  & [data-select-option-checkbox] { @apply ts-flex-shrink-0; }\n`;
    componentsCSS += `  & [data-select-option-icon] { @apply ts-flex ts-flex-shrink-0 ts-color-gray-600; }\n`;
    componentsCSS += `  & [data-select-option-text] { @apply ts-flex ts-flex-col ts-flex-1 ts-min-w-0 ts-align-start; }\n`;
    componentsCSS += `  & [data-select-option-label] { @apply ts-flex-1 ts-min-w-0 ts-align-start ts-break-words; }\n`;
    componentsCSS += `  & [data-select-option-description] { @apply ts-type-copy-12 ts-weight-normal ts-color-subtle ts-break-words; }\n`;
    // Dato al final de la fila (meta): las mismas reglas que en ts-select-option (cede primero la etiqueta, hasta el menor entre su
    // ancho y la mitad de la fila; después el dato). Con dato, la etiqueta va en una línea y se corta con «…», como en el Select:
    // si bajara de línea, su ancho mínimo sería el de la palabra más larga y no podría conservar la mitad. Sin dato, baja de
    // línea como siempre. El espacio con la etiqueta lo da el gap.
    componentsCSS += `  & [data-select-option-meta] { @apply ts-self-start ts-weight-normal ts-color-subtle ts-tabular-nums ts-truncate; flex: 0 1 max-content; min-width: 0; max-width: 50%; }\n`;
    componentsCSS += `  &:has(> [data-select-option-meta]) > :is([data-select-option-label], [data-select-option-text]) { flex: 1 1000 max-content; width: 50%; min-width: auto; }\n`;
    componentsCSS += `  &:has(> [data-select-option-meta]) [data-select-option-label] { @apply ts-truncate; overflow: clip; }\n`;
    componentsCSS += `  &:has(> [data-select-option-meta]) [data-select-option-description] { contain: inline-size; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-combobox-group-label {\n`;
    componentsCSS += `  @apply ts-px-half ts-pt-half ts-pb-quarter ts-text-12 ts-weight-semibold ts-uppercase ts-tracking-wide ts-color-subtle ts-select-none;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-combobox-loading {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-center ts-gap-half ts-px-half ts-py-half ts-text-14 ts-color-subtle ts-select-none;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-combobox-empty { @apply ts-px-half ts-py-half ts-align-center ts-text-14 ts-color-subtle ts-select-none; }\n\n`;
    componentsCSS += `@utility ts-badge {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-justify-center ts-radius-full ts-font-sans ts-weight-medium ts-whitespace-nowrap ts-leading-none;\n`;
    componentsCSS += `  /* Icon slots */\n`;
    componentsCSS += `  & .ts-badge-prefix { @apply ts-me-quarter ts-inline-flex; }\n`;
    componentsCSS += `  & .ts-badge-suffix { @apply ts-ms-quarter ts-inline-flex; }\n\n`;

    componentsCSS += `  /* Sizes */\n`;
    componentsCSS += `  &.size-sm { height: var(--ts-badge-h-sm); padding-inline: var(--ts-badge-px-sm); @apply ts-py-0 ts-text-10; }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} { height: var(--ts-badge-h-md); padding-inline: var(--ts-badge-px-md); @apply ts-py-0 ts-text-12; }\n`;
    componentsCSS += `  &.size-lg { height: var(--ts-badge-h-lg); padding-inline: var(--ts-badge-px-lg); @apply ts-py-0 ts-text-14; }\n\n`;
    componentsCSS += densityOverride(['badge-h', 'badge-px']);

    componentsCSS += `  /* Fill: subtle */\n`;
    componentsCSS += `  &.fill-subtle, &:not(.fill-solid) {\n`;
    componentsCSS += `    &.variant-default, &${SIN_VARIANTE} {\n`;
    componentsCSS += `      @apply ts-bg-gray-100 ts-color-gray-1000 ts-ring-gray-300;\n`;
    componentsCSS += `    }\n`;
    STATUS.forEach(v => {
        componentsCSS += `    &.variant-${v} {\n`;
        componentsCSS += `      background-color: var(--ts-color-${v}-bg);\n`;
        componentsCSS += `      color: var(--ts-color-${v}-text);\n`;
        componentsCSS += `      box-shadow: 0 0 0 var(--ts-border-width-1) var(--ts-color-${v}-border);\n`;
        componentsCSS += `    }\n`;
    });
    const badgeVariantKeys = [...Object.keys(userStates), ...Object.keys(userColors)].filter(name => !STATUS.includes(name));
    if (badgeVariantKeys.length > 0) {
        badgeVariantKeys.forEach(name => {
            componentsCSS += `    &.variant-${name} {\n`;
            componentsCSS += `      @apply ts-bg-${name}-100 ts-color-${name}-800 ts-ring-${name}-200;\n`;
            componentsCSS += `    }\n`;
        });
    }
    componentsCSS += `  }\n\n`;

    componentsCSS += `  /* Fill: solid */\n`;
    componentsCSS += `  &.fill-solid {\n`;
    componentsCSS += `    &.variant-default, &${SIN_VARIANTE} {\n`;
    componentsCSS += `      @apply ts-bg-gray-1000 ts-color-background-100;\n`;
    componentsCSS += `    }\n`;
    STATUS.forEach(v => {
        componentsCSS += `    &.variant-${v} {\n`;
        componentsCSS += `      @apply ts-bg-${v}-solid ts-color-${v}-solid-contrast;\n`;
        componentsCSS += `    }\n`;
    });
    if (badgeVariantKeys.length > 0) {
        badgeVariantKeys.forEach(name => {
            componentsCSS += `    &.variant-${name} {\n`;
            componentsCSS += `      @apply ts-bg-${name}-solid ts-color-${name}-solid-contrast;\n`;
            componentsCSS += `    }\n`;
        });
    }
    componentsCSS += `  }\n\n`;

    componentsCSS += `  /* Custom color (contrast-color + fallback OKLCH) */\n`;
    componentsCSS += `  &.variant-custom {\n`;
    componentsCSS += `    background-color: color-mix(in srgb, var(--ts-badge-custom-bg) 18%, var(--color-background-100));\n`;
    componentsCSS += `    color: var(--ts-color-heading, var(--color-gray-1000));\n`;
    componentsCSS += `    @supports (color: oklch(from red l c h)) {\n`;
    componentsCSS += `      background-color: var(--ts-badge-custom-bg);\n`;
    componentsCSS += `      color: oklch(from var(--ts-badge-custom-bg) calc(clamp(0, (var(--ts-contrast-threshold) - l) * 1000000, 1)) 0 0);\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    @supports (color: contrast-color(red)) {\n`;
    componentsCSS += `      color: contrast-color(var(--ts-badge-custom-bg));\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  /* contrast-low modifier */\n`;
    componentsCSS += `  &.fill-subtle.contrast-low, &:not(.fill-solid).contrast-low {\n`;
    componentsCSS += `    &.variant-default, &${SIN_VARIANTE} { @apply ts-bg-gray-100 ts-color-gray-700; box-shadow: none; }\n`;
    STATUS.forEach(v => {
        componentsCSS += `    &.variant-${v} { color: var(--ts-color-${v}-text); box-shadow: none; }\n`;
    });
    if (badgeVariantKeys.length > 0) {
        badgeVariantKeys.forEach(name => {
            componentsCSS += `    &.variant-${name} { @apply ts-color-${name}-400; box-shadow: none; }\n`;
        });
    }
    componentsCSS += `  }\n`;
    componentsCSS += `  &.fill-solid.contrast-low {\n`;
    componentsCSS += `    &.variant-default, &${SIN_VARIANTE} { @apply ts-bg-gray-200 ts-color-gray-700; }\n`;
    STATUS.forEach(v => {
        componentsCSS += `    &.variant-${v} { background-color: var(--ts-color-${v}-bg); color: var(--ts-color-${v}-text); box-shadow: none; }\n`;
    });
    if (badgeVariantKeys.length > 0) {
        badgeVariantKeys.forEach(name => {
            componentsCSS += `    &.variant-${name} { @apply ts-bg-${name}-100 ts-color-${name}-700; }\n`;
        });
    }
    componentsCSS += `  }\n\n`;

    componentsCSS += `  /* Status dot */\n`;
    componentsCSS += `  & [data-badge-dot] {\n`;
    componentsCSS += `    @apply ts-inline-flex ts-flex-shrink-0 ts-relative ts-size-6 ts-me-quarter ts-radius-full;\n`;
    componentsCSS += `    background: currentColor;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-pulse [data-badge-dot]::after {\n`;
    componentsCSS += `    content: '';\n`;
    componentsCSS += `    position: absolute;\n`;
    componentsCSS += `    inset: 0;\n`;
    componentsCSS += `    border-radius: 50%;\n`;
    componentsCSS += `    background: currentColor;\n`;
    componentsCSS += `    animation: ts-ping var(--ts-duration-loop-base) var(--ts-ease-out) var(--ts-iterations-loop);\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-dot-only {\n`;
    componentsCSS += `    @apply ts-p-0 ts-bg-transparent ts-h-auto;\n`;
    componentsCSS += `    box-shadow: none;\n`;
    componentsCSS += `    & [data-badge-dot] { @apply ts-me-0 ts-size-8; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  /* is-link — clickable badge rendered as <a> */\n`;
    componentsCSS += `  &.is-link {\n`;
    componentsCSS += `    @apply ts-no-underline ts-cursor-pointer ts-transition-opacity;\n`;
    componentsCSS += `    &:hover  { @apply ts-opacity-75; }\n`;
    componentsCSS += `    &:active { @apply ts-opacity-60; }\n`;
    componentsCSS += `  }\n`;

    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-grid-container {\n`;
    componentsCSS += `  @apply ts-grid ts-w-full;\n`;
    componentsCSS += `  &.density-compact { --ts-density: compact; --_card-pad-lg: var(--ts-sizing-20); --_card-pad-md: var(--ts-sizing-12); --_card-pad-sm: var(--ts-sizing-8); }\n`;
    componentsCSS += `  &.density-comfortable { --ts-density: comfortable; --_card-pad-lg: initial; --_card-pad-md: initial; --_card-pad-sm: initial; }\n`;
    componentsCSS += `  &.is-bordered {\n`;
    componentsCSS += `    @apply ts-bg-gray-200 ts-radius-lg ts-overflow-hidden;\n`;
    componentsCSS += `    padding: var(--ts-border-width-1);\n`;
    componentsCSS += `    row-gap: var(--ts-border-width-1);\n`;
    componentsCSS += `    column-gap: var(--ts-border-width-1);\n`;
    componentsCSS += `    &.hide-rows {\n`;
    componentsCSS += `      row-gap: 0;\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    &.hide-cols {\n`;
    componentsCSS += `      column-gap: 0;\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    & > * {\n`;
    componentsCSS += `      @apply ts-bg-background-100 ts-h-full ts-w-full;\n`;
    componentsCSS += `      &.is-transparent {\n`;
    componentsCSS += `        @apply ts-bg-transparent;\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    // Plantilla de columnas con nombre (`extend.gridCols`): quien arma el Grid escribe `data-ts-template[-sm|-md|-lg]="<nombre>"` y el motor, por cada
    // nombre declarado, la regla que pone `--ts-grid-template[-sm|-md|-lg]` = `var(--ts-grid-cols-<nombre>)`. Cada pantalla toma la suya y, si no la trae,
    // la de la pantalla de abajo. Con `is-container-query` las pantallas son los anchos del contenedor (`@sm`, `@md`, `@lg`) y no los de la ventana.
    // El reset corta la herencia: un Grid con plantilla dentro de otro no hereda las variables del de afuera. Los atributos las escriben después, y
    // salen en el HTML del servidor.
    componentsCSS += `  &.has-template { grid-template-columns: var(--ts-grid-template); --ts-grid-template: initial; --ts-grid-template-sm: initial; --ts-grid-template-md: initial; --ts-grid-template-lg: initial; }\n`;
    const sufijos = ['', '-sm', '-md', '-lg'];
    const nombresDeColumnas = Object.keys(scales.gridCols);
    for (const nombre of nombresDeColumnas) {
        for (const sufijo of sufijos) componentsCSS += `  &[data-ts-template${sufijo}="${nombre}"] { --ts-grid-template${sufijo}: var(--ts-grid-cols-${nombre}); }\n`;
    }
    // Una cantidad (1 a 12) en el mismo atributo: un `cols` que mezcla números y nombres (`{ base: 1, md: 'form-row' }`) va todo por acá, porque una
    // clase `grid-cols-N` (capa de utilidades) le ganaría a la plantilla (capa de componentes) aunque la pantalla no corresponda.
    if (nombresDeColumnas.length) {
        for (let n = 1; n <= 12; n++) {
            for (const sufijo of sufijos) componentsCSS += `  &[data-ts-template${sufijo}="${n}"] { --ts-grid-template${sufijo}: repeat(${n}, minmax(0, 1fr)); }\n`;
        }
    }
    const cadena = (hasta: number) => ['--ts-grid-template-lg', '--ts-grid-template-md', '--ts-grid-template-sm', '--ts-grid-template'].slice(3 - hasta).reduceRight((resto, v) => `var(${v}${resto ? `, ${resto}` : ''})`, '');
    componentsCSS += `  @media (width >= ${screens.sm}) { &.has-template:not(.is-container-query) { grid-template-columns: ${cadena(1)}; } }\n`;
    componentsCSS += `  @media (width >= ${screens.md}) { &.has-template:not(.is-container-query) { grid-template-columns: ${cadena(2)}; } }\n`;
    componentsCSS += `  @media (width >= ${screens.lg}) { &.has-template:not(.is-container-query) { grid-template-columns: ${cadena(3)}; } }\n`;
    componentsCSS += `  @container (width >= ${scales.containers.sm}) { &.has-template.is-container-query { grid-template-columns: ${cadena(1)}; } }\n`;
    componentsCSS += `  @container (width >= ${scales.containers.md}) { &.has-template.is-container-query { grid-template-columns: ${cadena(2)}; } }\n`;
    componentsCSS += `  @container (width >= ${scales.containers.lg}) { &.has-template.is-container-query { grid-template-columns: ${cadena(3)}; } }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-note {\n`;
    componentsCSS += `  @apply ts-flex ts-items-start ts-gap-half ts-p-base ts-radius-md ts-text-14 ts-leading-20 ts-bg-gray-100;\n`;
    componentsCSS += `  border-inline-start:var(--ts-border-width-3) solid;\n\n`;

    componentsCSS += `  & .ts-note-icon {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-flex-shrink-0;\n`;
    componentsCSS += `    /* Centrar el ícono en la PRIMERA línea de texto: caja de exactamente
       una línea (1lh; fallback = el token de leading que usa .ts-note). */\n`;
    componentsCSS += `    height: var(--ts-lh-20);\n`;
    componentsCSS += `    height: 1lh;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-note-body {\n`;
    componentsCSS += `    @apply ts-flex ts-flex-col ts-gap-quarter ts-flex-1 ts-min-w-0;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-note-title {\n`;
    componentsCSS += `    @apply ts-weight-medium ts-color-copy;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-note-content {\n`;
    componentsCSS += `    @apply ts-color-subtle;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-note-actions {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-flex-wrap ts-gap-half ts-mt-quarter;\n`;
    componentsCSS += `  }\n\n`;


    componentsCSS += `  /* Variants — fondo neutro compartido; sólo el borde izquierdo y el ícono\n`;
    componentsCSS += `     llevan el color de la variante (look sobrio, coherente entre notas). */\n`;
    componentsCSS += `  &.variant-default, &${SIN_VARIANTE} {\n`;
    componentsCSS += `    border-inline-start-color: var(--color-gray-700);\n`;
    componentsCSS += `    & .ts-note-icon { @apply ts-color-gray-700; }\n`;
    componentsCSS += `  }\n`;
    STATUS.forEach(v => {
        componentsCSS += `  &.variant-${v} {\n`;
        componentsCSS += `    border-inline-start-color: ${v === 'warning' ? ICONO_AVISO : `var(--ts-color-${v})`};\n`;
        componentsCSS += `    & .ts-note-icon { color: ${v === 'warning' ? ICONO_AVISO : `var(--ts-color-${v}-text)`}; }\n`;
        componentsCSS += `  }\n`;
    });
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-empty-state {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-items-center ts-align-center ts-gap-quarter ts-py-12 ts-px-base ts-color-subtle;\n\n`;

    componentsCSS += `  & .ts-empty-state-icon {\n`;
    componentsCSS += `    @apply ts-flex ts-color-subtle ts-mb-half;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-empty-state-title {\n`;
    componentsCSS += `    @apply ts-text-14 ts-weight-medium ts-color-copy;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-empty-state-description {\n`;
    componentsCSS += `    @apply ts-text-12 ts-color-subtle;\n`;
    componentsCSS += `    max-width: 40ch;\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  &.is-plain {\n`;
    componentsCSS += `    @apply ts-type-copy-14;\n`;
    componentsCSS += `    padding: var(--ts-sizing-48) var(--ts-sizing-24);\n`;
    componentsCSS += `    & .ts-empty-state-description { @apply ts-type-copy-14; max-width: none; }\n`;
    componentsCSS += `  }\n\n`;

    componentsCSS += `  & .ts-empty-state-actions {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-flex-wrap ts-justify-center ts-gap-half ts-mt-half;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;

    /* List: filas con medio, título, descripción y acciones. El medio y las acciones se centran en
       una franja (`--_list-band`) del alto del Avatar del mismo tamaño, sin bajar de la altura de un
       control; el título baja (franja − 1lh) / 2 para que su primera línea quede en el centro de la
       franja (como Toast). La franja no baja con `compact`: la alineación sobrevive a la densidad. */
    componentsCSS += `@utility ts-list {\n`;
    componentsCSS += `  @apply ts-list-none ts-m-none ts-p-none;\n`;
    componentsCSS += `  --_list-band: max(var(--ts-sizing-32), var(--ts-control-h-sm));\n`;
    componentsCSS += `  --_list-py: var(--ts-space-half);\n`;
    componentsCSS += `  --_list-px: 0px;\n`;
    componentsCSS += `  &.size-sm { --_list-band: max(var(--ts-sizing-24), var(--ts-control-h-xs)); --_list-py: var(--ts-space-quarter); }\n`;
    componentsCSS += `  &.size-lg { --_list-band: max(var(--ts-sizing-40), var(--ts-control-h-md)); }\n`;
    componentsCSS += `  &.size-sm .ts-list-description { @apply ts-type-copy-12 ts-color-subtle; }\n`;
    componentsCSS += `  &.size-lg .ts-list-title { @apply ts-type-label-16 ts-weight-medium ts-color-copy; }\n`;
    componentsCSS += `  /* Una lista con filas interactivas lleva aire lateral para el fondo del hover, en todas las filas para no desalinearlas. */\n`;
    componentsCSS += `  &:has(.ts-list-link) { --_list-px: var(--ts-space-half); }\n`;
    componentsCSS += `  &.is-plain { --_list-radius: var(--ts-radius-md); }\n`;
    componentsCSS += `  &:not(.is-plain) > .ts-list-item + .ts-list-item { border-block-start: var(--ts-border-width-1) solid var(--color-gray-200); }\n`;
    componentsCSS += `  /* Hija directa de una Card: las filas llegan a los bordes y el texto queda alineado con el relleno de la Card. */\n`;
    componentsCSS += `  .ts-card > & {\n`;
    componentsCSS += `    margin-inline: calc(-1 * var(--ts-card-padding));\n`;
    componentsCSS += `    --_list-px: max(var(--ts-card-padding), var(--ts-space-half));\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-list-item {\n`;
    componentsCSS += `  @apply ts-relative ts-flex ts-flex-wrap ts-items-start ts-gap-half ts-transition-colors;\n`;
    componentsCSS += `  padding-block: var(--_list-py, var(--ts-space-half));\n`;
    componentsCSS += `  padding-inline: var(--_list-px, 0px);\n`;
    componentsCSS += `  border-radius: var(--_list-radius, 0px); ${FORMA_ESQUINA}\n`;
    componentsCSS += `  &:has(.ts-list-link:not(:disabled, [aria-disabled="true"])):hover:not(:has(.ts-list-actions:hover)) { @apply ts-bg-highlight; }\n`;
    componentsCSS += `  &:has(.ts-list-link:not(:disabled, [aria-disabled="true"]):active):not(:has(.ts-list-actions:hover)) { @apply ts-bg-highlight-strong; }\n`;
    componentsCSS += `  &:has(.ts-list-link[aria-current]:not([aria-current="false"])) {\n`;
    componentsCSS += `    @apply ts-bg-highlight;\n`;
    componentsCSS += `    &::before {\n`;
    componentsCSS += `      content: "";\n`;
    componentsCSS += `      @apply ts-absolute ts-inset-y-0;\n`;
    componentsCSS += `      inset-inline-start: 0;\n`;
    componentsCSS += `      inline-size: var(--ts-border-width-2);\n`;
    componentsCSS += `      background-color: var(--color-gray-1000);\n`;
    componentsCSS += `      @media (forced-colors: active) { forced-color-adjust: none; background-color: Highlight; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &:has(.ts-list-link:is(:disabled, [aria-disabled="true"])) { @apply ts-disabled; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-list-media {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-center ts-flex-none ts-color-subtle;\n`;
    componentsCSS += `  min-block-size: var(--_list-band);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-list-content {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter ts-min-w-0;\n`;
    componentsCSS += `  /* 160 px de texto antes de que las acciones bajen; en una fila más angosta, lo que deja el medio (que no pasa de la franja): el texto no baja debajo del medio. */\n`;
    componentsCSS += `  flex: 1 1 min(var(--ts-sizing-160), 100% - var(--_list-band, var(--ts-sizing-32)) - var(--ts-space-half));\n`;
    componentsCSS += `  min-block-size: var(--_list-band);\n`;
    componentsCSS += `  overflow-wrap: anywhere;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-list-title {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-wrap ts-items-baseline ts-m-none ts-type-label-14 ts-weight-medium ts-color-copy;\n`;
    componentsCSS += `  column-gap: var(--ts-space-quarter);\n`;
    componentsCSS += `  padding-block-start: calc((var(--_list-band, var(--ts-sizing-32)) - 1lh) / 2);\n`;
    componentsCSS += `  /* El reset pone \`break-word\` en p y h1…h6, que no cuenta para el ancho mínimo: un título flex sin espacios no se achicaría y desbordaría la fila. */\n`;
    componentsCSS += `  overflow-wrap: anywhere;\n`;
    componentsCSS += `  /* El sufijo (un Badge o un Tag de 24 px) es 4 px más alto que la línea de 20: con 2 px menos arriba y abajo no la agranda ni corre el texto, y se centra en ella. */\n`;
    componentsCSS += `  & > :not(.ts-list-link) { align-self: center; margin-block: calc(-1 * var(--ts-sizing-2)); }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-list-description {\n`;
    componentsCSS += `  @apply ts-m-none ts-type-copy-14 ts-color-subtle;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-list-actions {\n`;
    componentsCSS += `  @apply ts-relative ts-flex ts-flex-wrap ts-items-center ts-gap-half ts-flex-none;\n`;
    componentsCSS += `  z-index: var(--ts-z-raised);\n`;
    componentsCSS += `  margin-inline-start: auto;\n`;
    componentsCSS += `  max-inline-size: 100%;\n`;
    componentsCSS += `  min-block-size: var(--_list-band);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-list-link {\n`;
    componentsCSS += `  /* El enlace o botón del título cubre la fila con su ::after: la fila entera se activa sin anidar nada interactivo. */\n`;
    componentsCSS += `  @apply ts-m-none ts-p-none ts-border-none ts-bg-transparent ts-font-inherit ts-no-underline ts-cursor-pointer ts-align-start;\n`;
    componentsCSS += `  color: inherit;\n`;
    componentsCSS += `  &::after { content: ""; @apply ts-absolute ts-inset-0; border-radius: var(--_list-radius, 0px); ${FORMA_ESQUINA} }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-outline-none; }\n`;
    componentsCSS += `  &:focus-visible::after { @apply ts-focus-ring-inset; @media (forced-colors: active) { outline-offset: calc(-1 * var(--ts-border-width-2)); } }\n`;
    componentsCSS += `  &:is(:disabled, [aria-disabled="true"]) { @apply ts-cursor-not-allowed; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-scroll-area {\n`;
    componentsCSS += `  @apply ts-min-h-0 ts-min-w-0;\n`;
    componentsCSS += `  &.orientation-vertical, &:not(.orientation-horizontal, .orientation-both) { @apply ts-overflow-y-auto ts-overflow-x-hidden; }\n`;
    componentsCSS += `  &.orientation-horizontal { @apply ts-overflow-x-auto ts-overflow-y-hidden; }\n`;
    componentsCSS += `  &.orientation-both { @apply ts-overflow-auto; }\n`;
    componentsCSS += `  max-height: var(--ts-scroll-area-max-h, var(--ts-scroll-area-max-h-reposo, none));\n`;
    componentsCSS += `  max-width: var(--ts-scroll-area-max-w, var(--ts-scroll-area-max-w-reposo, none));\n`;
    componentsCSS += `  ${ATTR_TIPADO} { --ts-scroll-area-max-h-reposo: attr(data-ts-max-height type(<length-percentage> | none), none); --ts-scroll-area-max-w-reposo: attr(data-ts-max-width type(<length-percentage> | none), none); }\n`;
    componentsCSS += `  scrollbar-width: thin;\n`;
    componentsCSS += `  scrollbar-color: transparent transparent;\n`;
    componentsCSS += `  &:hover, &:focus-within { scrollbar-color: var(--color-grayAlpha-300) transparent; }\n`;
    componentsCSS += `  &::-webkit-scrollbar { width: 8px; height: 8px; }\n`;
    componentsCSS += `  &::-webkit-scrollbar-track { background: transparent; }\n`;
    componentsCSS += `  &::-webkit-scrollbar-thumb { background-color: transparent; border-radius: var(--ts-radius-full); border: var(--ts-border-width-2) solid transparent; background-clip: content-box; transition: ${tr('background-color')}; }\n`;
    componentsCSS += `  &:hover::-webkit-scrollbar-thumb, &:focus-within::-webkit-scrollbar-thumb { background-color: var(--color-grayAlpha-300); }\n`;
    componentsCSS += `  &::-webkit-scrollbar-thumb:hover { background-color: var(--color-grayAlpha-400); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-aspect-ratio {\n`;
    componentsCSS += `  @apply ts-block ts-w-full ts-overflow-hidden;\n`;
    componentsCSS += `  aspect-ratio: var(--ts-aspect-ratio, var(--ts-aspect-ratio-reposo, 1));\n`;
    componentsCSS += `  ${ATTR_TIPADO} { --ts-aspect-ratio-reposo: attr(data-ts-ratio type(<number>), 1); }\n`;
    componentsCSS += `  & > * { @apply ts-w-full ts-h-full; }\n`;
    componentsCSS += `  & > img, & > video { @apply ts-object-cover; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-tabs {\n`;
    componentsCSS += `  &.variant-default, &${SIN_VARIANTE} {\n`;
    componentsCSS += `    @apply ts-flex ts-w-full ts-gap-base ts-border-b-gray-200 ts-overflow-x-auto ts-overflow-y-hidden ts-relative;\n`;
    componentsCSS += `    & .ts-tabs-tab {\n`;
    componentsCSS += `      @apply ts-inline-flex ts-items-center ts-gap-quarter ts-py-half ts-border-none ts-bg-transparent ts-cursor-pointer ts-font-sans ts-text-14 ts-weight-medium ts-outline-none ts-select-none ts-color-subtle ts-mb-neg-1 ts-relative ts-border-b-2-transparent ts-flex-shrink-0 ts-whitespace-nowrap;\n`;
    componentsCSS += `      transition: ${tr('color', 'base', 'out')};\n`;
    componentsCSS += `      & [data-tab-icon] { @apply ts-flex ts-items-center ts-flex-shrink-0; }\n`;
    componentsCSS += `      &.is-active {\n`;
    componentsCSS += `        @apply ts-color-copy;\n`;
    componentsCSS += `        &::after { content: ''; @apply ts-absolute; inset-inline: 0; inset-block-end: var(--ts-sizing-1); block-size: var(--ts-sizing-2); background-color: var(--color-gray-1000); }\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `      &:hover:not(:disabled):not(.is-active) {\n`;
    componentsCSS += `        @apply ts-color-gray-800;\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `      &:disabled, &[aria-disabled="true"] { @apply ts-disabled; }\n`;
    componentsCSS += `      &:focus-visible {\n`;
    componentsCSS += `        @apply ts-focus-ring;\n`;
    componentsCSS += `        outline-offset: calc(-1 * var(--ts-sizing-2));\n`;
    componentsCSS += `        border-radius: var(--ts-border-width-2);\n`;
    componentsCSS += `        ${FORMA_ESQUINA}\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    &.has-indicator {\n`;
    componentsCSS += `      & .ts-tabs-tab.is-active::after { @apply ts-hidden; }\n`;
    componentsCSS += `      &::after {\n`;
    componentsCSS += `        content: ''; @apply ts-absolute ts-pointer-events-none;\n`;
    componentsCSS += `        inset-inline-start: 0; inset-block-end: 0; inline-size: var(--ts-sizing-1); block-size: var(--ts-sizing-2);\n`;
    componentsCSS += `        background-color: var(--color-gray-1000);\n`;
    componentsCSS += `        transform-origin: 0 50%;\n`;
    componentsCSS += `        transform: translateX(var(--ts-tabs-x, 0px)) scaleX(var(--ts-tabs-w, 1));\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `      &:dir(rtl)::after { transform-origin: 100% 50%; }\n`;
    componentsCSS += `      &.is-moving::after { transition: ${tr('transform', 'base', 'out')}; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    @media (forced-colors: active) {\n`;
    componentsCSS += `      & .ts-tabs-tab:disabled { color: GrayText; }\n`;
    componentsCSS += `      & .ts-tabs-tab.is-active { color: Highlight; }\n`;
    componentsCSS += `      & .ts-tabs-tab.is-active::after, &.has-indicator::after { background-color: Highlight; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.variant-secondary {\n`;
    componentsCSS += `    @apply ts-inline-flex ts-gap-quarter ts-p-quarter ts-bg-highlight ts-max-w-full ts-overflow-x-auto ts-relative; ${RADIO_CONTROL('lg')}\n`;
    componentsCSS += `    & .ts-tabs-tab {\n`;
    componentsCSS += `      @apply ts-inline-flex ts-items-center ts-gap-quarter ts-px-half ts-py-quarter ts-border-none ts-cursor-pointer ts-font-sans ts-text-14 ts-weight-medium ts-outline-none ts-select-none ts-radius-md ts-color-subtle ts-bg-transparent ts-flex-shrink-0 ts-whitespace-nowrap ts-relative;\n`;
    componentsCSS += `      ${RADIO_INTERNO('lg', RELLENO_PANEL, true)}\n`;
    componentsCSS += `      transition: ${tr('background-color', 'base', 'out')}, ${tr('color', 'base', 'out')}, ${tr('box-shadow', 'base', 'out')};\n`;
    componentsCSS += `      & [data-tab-icon] { @apply ts-flex ts-items-center ts-flex-shrink-0; }\n`;
    componentsCSS += `      &.is-active {\n`;
    componentsCSS += `        @apply ts-material-small ts-color-copy;\n`;
    componentsCSS += `        ${RADIO_INTERNO('lg', RELLENO_PANEL, true)}\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `      &:hover:not(:disabled):not(.is-active) {\n`;
    componentsCSS += `        @apply ts-bg-highlight-strong;\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `      &:disabled, &[aria-disabled="true"] { @apply ts-disabled; }\n`;
    componentsCSS += `      &:focus-visible {\n`;
    componentsCSS += `        @apply ts-focus-ring;\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    &.has-indicator {\n`;
    componentsCSS += `      & .ts-tabs-tab.is-active { background-color: transparent; box-shadow: none; }\n`;
    componentsCSS += `      &::before {\n`;
    componentsCSS += `        content: ''; @apply ts-absolute ts-pointer-events-none ts-material-small;\n`;
    componentsCSS += `        ${RADIO_INTERNO('lg', RELLENO_PANEL, true)}\n`;
    componentsCSS += `        inset-inline-start: 0; inset-block: var(--ts-space-quarter);\n`;
    componentsCSS += `        inline-size: calc(var(--ts-tabs-w, 0) * 1px);\n`;
    componentsCSS += `        transform: translateX(var(--ts-tabs-x, 0px));\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `      &.is-moving::before { transition: ${tr('transform', 'base', 'out')}, ${tr('inline-size', 'base', 'out')}, ${tr('block-size', 'base', 'out')}; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    @media (forced-colors: active) {\n`;
    componentsCSS += `      & .ts-tabs-tab:disabled { color: GrayText; }\n`;
    componentsCSS += `      & .ts-tabs-tab.is-active { background-color: Highlight; color: HighlightText; }\n`;
    componentsCSS += `      &.has-indicator .ts-tabs-tab.is-active { background-color: transparent; }\n`;
    componentsCSS += `      &.has-indicator::before { background-color: Highlight; }\n`;
    componentsCSS += `      & .ts-tabs-tab:focus-visible { outline-color: ButtonText; outline-offset: var(--ts-sizing-2); }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;

    componentsCSS += `  &.orientation-vertical {\n`;
    componentsCSS += `    &.variant-default, &${SIN_VARIANTE} {\n`;
    componentsCSS += `      @apply ts-flex-col ts-w-fit ts-gap-quarter ts-border-b-0 ts-border-e-gray-200;\n`;
    componentsCSS += `      & .ts-tabs-tab {\n`;
    componentsCSS += `        @apply ts-justify-start ts-mb-0 ts-me-neg-1 ts-border-b-2-transparent ts-border-e-2-transparent ts-px-half;\n`;
    componentsCSS += `        &.is-active::after { inset-inline: auto; inset-inline-end: var(--ts-sizing-1); inset-block: 0; inline-size: var(--ts-sizing-2); block-size: auto; }\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `      &.has-indicator::after {\n`;
    componentsCSS += `        inset-inline-start: auto; inset-inline-end: 0; inset-block-start: 0; inset-block-end: auto;\n`;
    componentsCSS += `        inline-size: var(--ts-sizing-2); block-size: var(--ts-sizing-1);\n`;
    componentsCSS += `        transform-origin: 50% 0;\n`;
    componentsCSS += `        transform: translateY(var(--ts-tabs-y, 0px)) scaleY(var(--ts-tabs-h, 1));\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `    &.variant-secondary {\n`;
    componentsCSS += `      @apply ts-flex-col ts-gap-quarter;\n`;
    componentsCSS += `      & .ts-tabs-tab { @apply ts-justify-start; }\n`;
    componentsCSS += `      &.has-indicator::before {\n`;
    componentsCSS += `        inset-inline: var(--ts-space-quarter); inset-block: 0 auto; inline-size: auto;\n`;
    componentsCSS += `        block-size: calc(var(--ts-tabs-h, 0) * 1px);\n`;
    componentsCSS += `        transform: translateY(var(--ts-tabs-y, 0px));\n`;
    componentsCSS += `      }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-nav-bar-root {\n`;
    componentsCSS += `  @apply ts-relative ts-w-full ts-bg-background-100;\n`;
    componentsCSS += `  &.is-sticky { @apply ts-sticky ts-top-0; z-index: var(--ts-z-nav); }\n`;
    componentsCSS += `  &.is-bordered { @apply ts-border-b-gray-200; }\n`;
    componentsCSS += `}\n\n`;

    for (const nombre of ['sm', 'md', 'lg'] as const) {
        const px = scales.containers[nombre];
        componentsCSS += `@utility ts-nav-bar-bp-${nombre} {\n`;
        componentsCSS += `  container-type: inline-size;\n`;
        componentsCSS += `  @container (width < ${px}) {\n`;
        componentsCSS += `    & > .ts-nav-bar > .ts-nav-bar-items,\n`;
        componentsCSS += `    & > .ts-nav-bar > .ts-nav-bar-actions { @apply ts-hidden; }\n`;
        componentsCSS += `  }\n`;
        componentsCSS += `  @container (width >= ${px}) {\n`;
        componentsCSS += `    & > .ts-nav-bar > .ts-nav-bar-toggle,\n`;
        componentsCSS += `    & > .ts-nav-bar-menu { @apply ts-hidden; }\n`;
        componentsCSS += `  }\n`;
        componentsCSS += `}\n\n`;
    }

    componentsCSS += `@utility ts-nav-bar {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-half ts-w-full ts-px-base ts-py-half;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-nav-bar-brand {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-gap-quarter ts-color-heading ts-no-underline ts-flex-shrink-0;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-nav-bar-items {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-quarter;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-nav-bar-actions {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-half ts-ms-auto ts-flex-shrink-0;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-nav-bar-item {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-gap-quarter ts-px-half ts-py-quarter ts-font-sans ts-text-14 ts-weight-medium ts-color-subtle ts-no-underline ts-bg-transparent ts-border-none ts-cursor-pointer ts-outline-none ts-transition-colors ts-whitespace-nowrap; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  &:hover:not([aria-disabled="true"]), &:focus-visible:not([aria-disabled="true"]) { @apply ts-bg-highlight ts-color-copy; }\n`;
    componentsCSS += `  &.is-active { @apply ts-color-heading ts-bg-highlight; }\n`;
    componentsCSS += `  &[aria-disabled="true"] { @apply ts-disabled; }\n`;
    componentsCSS += `  &:disabled { @apply ts-disabled; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-nav-bar-toggle {\n`;
    componentsCSS += `  @apply ts-ms-auto ts-flex-shrink-0;\n`;
    componentsCSS += `  .ts-ms-auto ~ & { margin-inline-start: 0; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-nav-bar-search {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-gap-half ts-px-half ts-py-quarter ts-border-gray-200 ts-bg-highlight ts-color-subtle ts-cursor-pointer ts-outline-none ts-transition-colors ts-text-14 ts-min-w-160; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  &:hover { @apply ts-border-gray-300 ts-color-copy; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring; }\n`;
    componentsCSS += `  & .ts-nav-bar-search-label { @apply ts-ms-neg-quarter; }\n`;
    componentsCSS += `  & .ts-nav-bar-search-kbd { @apply ts-inline-flex ts-items-center ts-gap-quarter ts-ms-auto; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-nav-bar-menu {\n`;
    componentsCSS += `  @apply ts-absolute ts-flex ts-flex-col ts-gap-quarter ts-p-half ts-material-menu; z-index: var(--ts-z-nav-menu);\n`;
    componentsCSS += `  inset-block-start: 100%;\n`;
    componentsCSS += `  inset-inline: var(--ts-space-half);\n`;
    componentsCSS += `  & .ts-nav-bar-items { @apply ts-flex-col ts-items-stretch ts-gap-quarter; }\n`;
    componentsCSS += `  & .ts-nav-bar-item { @apply ts-justify-start ts-w-full ts-py-half; }\n`;
    componentsCSS += `  & .ts-nav-bar-search { @apply ts-w-full; & .ts-nav-bar-search-kbd { @apply ts-hidden; } }\n`;
    componentsCSS += `  & .ts-nav-bar-actions { @apply ts-flex-col ts-items-stretch ts-gap-half ts-ms-0 ts-mt-quarter; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-segmented-control {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-gap-quarter ts-p-quarter ts-bg-highlight ts-max-w-full ts-valign-middle; ${RADIO_CONTROL('lg')}\n`;
    componentsCSS += `  &.is-full-width { @apply ts-flex ts-w-full; }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-disabled; }\n`;
    componentsCSS += `  & > .ts-button { @apply ts-flex-1; ${RADIO_INTERNO('lg', RELLENO_PANEL, true)} }\n`;
    componentsCSS += `}\n\n`;

    // ToggleGroup: el lenguaje de ButtonGroup (botones pegados) que pasa a otra línea si no entra (WCAG 1.4.10). La opción
    // presionada toma los tokens del tema (`components['toggle-group']`): relleno, texto y hover (por defecto, la mezcla de los dos,
    // así sigue al tema; el par texto/hover se mide). Apila adentro con su propio contexto (`isolate`): no compite con lo pegajoso.
    const TG_RELLENO = 'var(--ts-toggle-group-pressed-fill, var(--color-primary-solid))';
    const TG_TEXTO = 'var(--ts-toggle-group-pressed-text, var(--color-primary-solid-contrast))';
    const TG_HOVER = `var(--ts-toggle-group-pressed-fill-hover, color-mix(in oklab, ${TG_RELLENO} 88%, ${TG_TEXTO}))`;
    const TG_BORDE = 'var(--ts-bw, var(--ts-border-width-1))';
    componentsCSS += `@utility ts-toggle-group {\n`;
    // El relleno de inicio del ancho de un borde: cada opción se monta 1 px sobre la anterior (`ms-neg-1`), también la primera de cada
    // línea, que así queda al ras del grupo en vez de sobresalir.
    componentsCSS += `  @apply ts-inline-flex ts-flex-wrap ts-items-center ts-max-w-full ts-valign-middle ts-isolate; row-gap: var(--ts-gap-quarter); padding-inline-start: ${TG_BORDE}; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  &.size-lg { ${RADIO_CONTROL('lg')} }\n`;
    componentsCSS += `  &.is-full-width { @apply ts-flex ts-w-full; & > .ts-button { @apply ts-flex-1; } }\n`;
    // Deshabilitado también sin JS: la raíz `is-disabled` apaga las opciones aunque el HTML no traiga `disabled` en cada una.
    componentsCSS += `  &.is-disabled { @apply ts-cursor-not-allowed; & > .ts-button { @apply ts-disabled ts-pointer-events-none; } }\n`;
    componentsCSS += `  & > .ts-button { @apply ts-radius-none ts-relative ts-flex-shrink-0 ts-shadow-none ts-border-grayAlpha-200 ts-ms-neg-1; }\n`;
    // Las puntas: `-of-type` (los `<input type="hidden">` del formulario van al final y no cuentan) y, si el grupo pasa a otra línea, la
    // primera y la última de cada línea (`is-row-start` / `is-row-end`, que pone el JS al medir las líneas).
    componentsCSS += `  & > .ts-button:is(:first-of-type, .is-row-start) { @apply ts-radius-s-inherit; }\n`;
    componentsCSS += `  & > .ts-button:is(:last-of-type, .is-row-end) { @apply ts-radius-e-inherit; }\n`;
    // 2.5.8 en xs: los botones se montan 1 px y la presionada va encima, así que la extensión lateral invisible de Button le robaría área
    // a la vecina. Adentro del grupo el ancho lo da `min-inline-size` (24 px que responden aunque los dos vecinos tapen 1 px) y la
    // extensión queda sólo arriba y abajo, agrandada en lo que mide el borde (el `::before` se mide desde la caja de relleno). Entre
    // líneas, el hueco alcanza para las dos extensiones: no se pisan.
    componentsCSS += `  &.size-xs { row-gap: max(var(--ts-gap-quarter), calc(var(--ts-sizing-24) - var(--ts-control-h-xs) + 2 * var(--ts-border-width-1))); }\n`;
    componentsCSS += `  &.size-xs > .ts-button.size-xs { min-inline-size: calc(var(--ts-sizing-24) + 2 * var(--ts-sizing-1)); --ts-hit: min(0px, calc((var(--ts-control-h-xs) - var(--ts-sizing-24)) / 2 - ${TG_BORDE})); --ts-hit-s: 0px; --ts-hit-e: 0px; }\n`;
    componentsCSS += `  & > .ts-button:hover, & > .ts-button.is-selected { z-index: var(--ts-z-raised); }\n`;
    componentsCSS += `  & > .ts-button:focus-visible { z-index: var(--ts-z-pinned); }\n`;
    componentsCSS += `  & > .ts-button.is-selected {\n`;
    componentsCSS += `    background-color: ${TG_RELLENO}; color: ${TG_TEXTO}; border-color: ${TG_RELLENO};\n`;
    componentsCSS += `    &:hover:not(:disabled), &:active:not(:disabled) { background-color: ${TG_HOVER}; color: ${TG_TEXTO}; }\n`;
    componentsCSS += `  }\n`;
    // Entre dos presionadas, un separador que sale de sus propios tokens (texto sobre relleno), no un gris fijo.
    componentsCSS += `  & > .ts-button.is-selected + .ts-button.is-selected { border-inline-start-color: color-mix(in oklab, ${TG_TEXTO} 40%, ${TG_RELLENO}); }\n`;
    // Colores forzados: el relleno y el separador los borra el sistema; la presionada se marca con el borde `Highlight` (como Button y
    // SegmentedControl), también entre dos presionadas seguidas.
    componentsCSS += `  @media (forced-colors: active) { & > .ts-button.is-selected, & > .ts-button.is-selected + .ts-button.is-selected { border-color: Highlight; } }\n`;
    componentsCSS += `  &.orientation-vertical {\n`;
    componentsCSS += `    @apply ts-flex-col ts-items-stretch; padding-inline-start: 0;\n`;
    componentsCSS += `    & > .ts-button { margin-inline-start: 0; }\n`;
    componentsCSS += `    & > .ts-button:not(:first-of-type) { @apply ts-mt-neg-1; }\n`;
    componentsCSS += `    & > .ts-button:first-of-type { border-radius: inherit; border-end-start-radius: 0; border-end-end-radius: 0; corner-shape: inherit; }\n`;
    componentsCSS += `    & > .ts-button:last-of-type { border-radius: inherit; border-start-start-radius: 0; border-start-end-radius: 0; corner-shape: inherit; }\n`;
    componentsCSS += `    & > .ts-button:only-of-type { border-radius: inherit; corner-shape: inherit; }\n`;
    componentsCSS += `    & > .ts-button.is-selected + .ts-button.is-selected { border-inline-start-color: ${TG_RELLENO}; border-block-start-color: color-mix(in oklab, ${TG_TEXTO} 40%, ${TG_RELLENO}); }\n`;
    // Vertical xs: los vecinos de arriba y abajo tapan la extensión, así que la altura misma llega a los 24 px que responden.
    componentsCSS += `    &.size-xs > .ts-button.size-xs { --ts-hit: 0px; min-block-size: calc(var(--ts-sizing-24) + 2 * var(--ts-sizing-1)); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-toggle {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-gap-half ts-select-none ts-cursor-pointer ts-weight-normal ts-color-copy ts-transition-opacity;\n\n`;
    componentsCSS += `  &.is-disabled {\n`;
    componentsCSS += `    @apply ts-disabled;\n`;
    componentsCSS += `    & .ts-toggle-track { @apply ts-cursor-not-allowed; }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  & .ts-toggle-input {\n`;
    componentsCSS += `    position: absolute;\n`;
    componentsCSS += `    opacity: 0;\n`;
    componentsCSS += `    width: 0;\n`;
    componentsCSS += `    height: 0;\n`;
    componentsCSS += `    pointer-events: none;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  & .ts-toggle-track {\n`;
    componentsCSS += `    @apply ts-relative ts-radius-full ts-transition-colors ts-bg-highlight-strong;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  & .ts-toggle-thumb {\n`;
    componentsCSS += `    @apply ts-absolute ts-radius-full ts-transition-transform ts-shadow-sm ts-start-2 ts-top-2;\n`;
    componentsCSS += `    background-color: var(--ts-color-toggle-thumb);\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Icon slots inside thumb */\n`;
    componentsCSS += `  & [data-toggle-icon-on],\n  & [data-toggle-icon-off] {\n`;
    componentsCSS += `    @apply ts-absolute ts-inset-0 ts-flex ts-items-center ts-justify-center ts-opacity-0 ts-transition-opacity;\n`;
    componentsCSS += `    color: var(--ts-color-toggle-icon);\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-checked     [data-toggle-icon-on]  { @apply ts-opacity-100; }\n`;
    componentsCSS += `  &:not(.is-checked) [data-toggle-icon-off] { @apply ts-opacity-100; }\n\n`;
    componentsCSS += `  /* Loading state */\n`;
    componentsCSS += `  & [data-toggle-spinner] {\n`;
    componentsCSS += `    @apply ts-absolute ts-inset-0 ts-flex ts-items-center ts-justify-center ts-opacity-0 ts-color-gray-500;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-toggle-spinner] .ts-spinner { width: 65%; height: 65%; }\n`;
    componentsCSS += `  &.is-loading {\n`;
    componentsCSS += `    @apply ts-cursor-wait;\n`;
    componentsCSS += `    & .ts-toggle-track { @apply ts-pointer-events-none; }\n`;
    componentsCSS += `    & [data-toggle-spinner] { @apply ts-opacity-100; }\n`;
    componentsCSS += `    & [data-toggle-icon-on], & [data-toggle-icon-off] { @apply ts-opacity-0; }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Sizes */\n`;
    componentsCSS += `  &.size-sm {\n`;
    componentsCSS += `    & .ts-toggle-track { @apply ts-w-28 ts-h-16; }\n`;
    componentsCSS += `    & .ts-toggle-thumb { @apply ts-size-12; }\n`;
    componentsCSS += `    &.is-checked .ts-toggle-thumb { @apply ts-translate-x-12; }\n`;
    componentsCSS += `    [dir="rtl"] &.is-checked .ts-toggle-thumb { transform: translateX(calc(var(--ts-sizing-12) * -1)); }\n`;
    componentsCSS += `    & .ts-toggle-label { @apply ts-type-label-12; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} {\n`;
    componentsCSS += `    & .ts-toggle-track { @apply ts-w-36 ts-h-20; }\n`;
    componentsCSS += `    & .ts-toggle-thumb { @apply ts-size-16; }\n`;
    componentsCSS += `    &.is-checked .ts-toggle-thumb { @apply ts-translate-x-16; }\n`;
    componentsCSS += `    [dir="rtl"] &.is-checked .ts-toggle-thumb { transform: translateX(calc(var(--ts-sizing-16) * -1)); }\n`;
    componentsCSS += `    & .ts-toggle-label { @apply ts-type-label-14; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-lg {\n`;
    componentsCSS += `    & .ts-toggle-track { @apply ts-w-44 ts-h-24; }\n`;
    componentsCSS += `    & .ts-toggle-thumb { @apply ts-size-20; }\n`;
    componentsCSS += `    &.is-checked .ts-toggle-thumb { @apply ts-translate-x-20; }\n`;
    componentsCSS += `    [dir="rtl"] &.is-checked .ts-toggle-thumb { transform: translateX(calc(var(--ts-sizing-20) * -1)); }\n`;
    componentsCSS += `    & .ts-toggle-label { @apply ts-type-label-16; }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Focus ring around the track: el aro de foco general, igual que Checkbox y Radio (todas las variantes, encendido y apagado) */\n`;
    componentsCSS += `  &:not(.is-checked) .ts-toggle-track {\n`;
    componentsCSS += `    ${ANILLO_RIEL}\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Hover state on track (only when container is hovered and not checked/disabled) */\n`;
    componentsCSS += `  &:hover:not(.is-checked):not(.is-disabled) .ts-toggle-track {\n`;
    componentsCSS += `    ${ANILLO_RIEL_HOVER}\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Checked states */\n`;
    componentsCSS += `  &.is-checked {\n`;
    componentsCSS += `    &.variant-primary, &${SIN_VARIANTE} {\n`;
    componentsCSS += `      & .ts-toggle-track { @apply ts-bg-primary-solid; }\n`;
    componentsCSS += `      & .ts-toggle-thumb { background-color: var(--color-primary-solid-contrast); }\n`;
    componentsCSS += `      & [data-toggle-icon-on] { color: var(--color-primary-solid); }\n`;
    componentsCSS += `    }\n`;
    const toggleVariantKeys = [...Object.keys(userStates), ...Object.keys(userColors)];
    if (toggleVariantKeys.length > 0) {
        toggleVariantKeys.forEach(name => {
            componentsCSS += `    &${deVariante(name)} {\n`;
            componentsCSS += `      & .ts-toggle-track {\n`;
            componentsCSS += `        @apply ts-bg-${name}-solid;\n`;
            componentsCSS += `        ${ANILLO_SOLIDO(name)}\n`;
            componentsCSS += `      }\n`;
            componentsCSS += `      & .ts-toggle-thumb { background-color: var(--color-${name}-solid-contrast); }\n`;
            componentsCSS += `      & [data-toggle-icon-on] { color: var(--color-${name}-solid); }\n`;
            componentsCSS += `    }\n\n`;
        });
    }
    componentsCSS += `  }\n`;
    componentsCSS += `  @media (forced-colors: active) {\n`;
    componentsCSS += `    & .ts-toggle-track { border: var(--ts-border-width-1) solid ButtonText; }\n`;
    componentsCSS += `    & .ts-toggle-thumb { background-color: ButtonText; }\n`;
    componentsCSS += `    &.is-checked .ts-toggle-track { background-color: Highlight; border-color: Highlight; }\n`;
    componentsCSS += `    &.is-checked .ts-toggle-thumb { background-color: HighlightText; }\n`;
    componentsCSS += `    &.is-disabled .ts-toggle-track { border-color: GrayText; }\n`;
    componentsCSS += `    &.is-disabled .ts-toggle-thumb { background-color: GrayText; }\n`;
    componentsCSS += `  }\n`;

    componentsCSS += `  & .ts-toggle-input:focus-visible ~ .ts-toggle-track {\n`;
    componentsCSS += `    @apply ts-focus-ring;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-breadcrumbs {\n`;
    componentsCSS += `  @apply ts-flex ts-w-full;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-breadcrumbs-list {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-flex-wrap ts-gap-quarter ts-p-none ts-m-none ts-list-none;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-breadcrumbs-item {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-quarter ts-type-label-14 ts-color-subtle;\n`;
    componentsCSS += `  &.is-active {\n`;
    componentsCSS += `    @apply ts-color-copy ts-weight-medium;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-disabled {\n`;
    componentsCSS += `    @apply ts-disabled;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-breadcrumbs-separator {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-center ts-color-subtle ts-opacity-60;\n`;
    componentsCSS += `  &:first-child { @apply ts-hidden; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-breadcrumbs-link {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-quarter ts-color-subtle ts-cursor-pointer ts-no-underline ts-transition-colors;\n`;
    componentsCSS += `  &:hover:not(.is-disabled), &:focus-visible:not(.is-disabled) {\n`;
    componentsCSS += `    @apply ts-color-copy;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-toc {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter;\n`;
    componentsCSS += `  &.has-rail .ts-toc-list { border-inline-start: var(--ts-border-width-1) solid var(--color-gray-200); }\n`;
    componentsCSS += `  &.has-rail .ts-toc-link { margin-inline-start: -1px; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-toc-title {\n`;
    componentsCSS += `  @apply ts-type-label-12 ts-weight-medium ts-color-heading ts-uppercase ts-tracking-wide ts-mb-quarter;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-toc-list {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter ts-p-none ts-m-none ts-list-none;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-toc-link {\n`;
    componentsCSS += `  @apply ts-block ts-no-underline ts-color-subtle ts-type-copy-14 ts-py-quarter ts-ps-half ts-transition-colors ts-truncate;\n`;
    componentsCSS += `  border-inline-start: var(--ts-border-width-2) solid transparent;\n`;
    componentsCSS += `  &.level-3 { @apply ts-ps-base; }\n`;
    componentsCSS += `  &:hover { @apply ts-color-copy; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-color-copy ts-focus-ring ts-radius-sm; }\n`;
    componentsCSS += `  &.is-active {\n`;
    componentsCSS += `    @apply ts-color-copy ts-weight-medium;\n`;
    componentsCSS += `    border-inline-start-color: var(--color-gray-1000);\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-pager {\n`;
    componentsCSS += `  @apply ts-flex ts-gap-base ts-mt-double ts-pt-base ts-border-t-gray-200;\n`;
    componentsCSS += `  [dir="rtl"] & .ts-pager-icon svg { transform: scaleX(-1); }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-pager-link {\n`;
    componentsCSS += `  @apply ts-flex-1 ts-flex ts-items-center ts-gap-half ts-p-base ts-radius-lg ts-no-underline ts-box-border ts-transition-colors ts-min-w-0;\n`;
    componentsCSS += `  border: var(--ts-border-width-1) solid var(--color-gray-200);\n`;
    componentsCSS += `  &:hover, &:focus-visible { @apply ts-bg-gray-100; border-color: var(--color-gray-300); }\n`;
    componentsCSS += `  &:hover .ts-pager-icon, &:hover .ts-pager-dir, &:focus-visible .ts-pager-icon, &:focus-visible .ts-pager-dir { @apply ts-color-heading; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-outline-none ts-focus-ring; }\n`;
    componentsCSS += `  &.is-next { justify-content: flex-end; }\n`;
    componentsCSS += `  &.is-next .ts-pager-text { text-align: end; }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-pager-spacer {\n`;
    componentsCSS += `  @apply ts-flex-1;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-pager-icon {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-flex-shrink-0 ts-color-subtle ts-transition-colors;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-pager-text {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter ts-min-w-0;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-pager-dir {\n`;
    componentsCSS += `  @apply ts-type-copy-12 ts-color-subtle ts-transition-colors ts-truncate;\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-pager-title {\n`;
    componentsCSS += `  @apply ts-type-heading-16 ts-color-heading ts-weight-medium ts-truncate;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-tooltip-root {\n`;
    componentsCSS += `  @apply ts-relative ts-inline-flex;\n`;
    componentsCSS += `  ${ANCHOR_ROOT}\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-tooltip {\n`;
    componentsCSS += `  @apply ts-absolute ts-material-tooltip ts-px-half ts-py-quarter ts-text-12 ts-leading-16 ts-weight-medium ts-color-copy ts-pointer-events-none ts-opacity-0 ts-transition-opacity ts-max-w-192; z-index: var(--ts-z-dropdown);\n`;
    componentsCSS += `  @apply ts-popover-reset;\n`;
    componentsCSS += `  width: max-content;\n`;
    componentsCSS += `  &.is-visible { @apply ts-opacity-100 ts-pointer-events-auto; }\n`;
    componentsCSS += `  @starting-style {\n`;
    componentsCSS += `    &.is-visible { opacity: 0; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.placement-top    { bottom: 100%; left: 50%; transform: translateX(-50%); @apply ts-mb-quarter; }\n`;
    componentsCSS += `  &.placement-bottom { top: 100%; left: 50%; transform: translateX(-50%); @apply ts-mt-quarter; }\n`;
    componentsCSS += `  &.placement-left   { right: 100%; top: 50%; transform: translateY(-50%); @apply ts-me-quarter; }\n`;
    componentsCSS += `  &.placement-right  { left: 100%; top: 50%; transform: translateY(-50%); @apply ts-ms-quarter; }\n`;
    componentsCSS += `  @supports (anchor-scope: all) {\n`;
    componentsCSS += `    &.is-anchored {\n`;
    componentsCSS += `      position-anchor: --ts-anchor;\n`;
    componentsCSS += `      position: fixed; inset: auto; transform: none;\n`;
    componentsCSS += `      &.placement-top    { position-area: top;    margin: var(--ts-space-quarter); position-try-fallbacks: flip-block; }\n`;
    componentsCSS += `      &.placement-bottom { position-area: bottom; margin: var(--ts-space-quarter); position-try-fallbacks: flip-block; }\n`;
    componentsCSS += `      &.placement-left   { position-area: left;   margin: var(--ts-space-quarter); position-try-fallbacks: flip-inline; }\n`;
    componentsCSS += `      &.placement-right  { position-area: right;  margin: var(--ts-space-quarter); position-try-fallbacks: flip-inline; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  ${OVERLAY_PLACED}\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-modal-dialog {\n`;
    componentsCSS += `  width: 100%; height: 100%; max-width: 100%; max-height: 100%;\n`;
    componentsCSS += `  margin: 0; border: 0; background: transparent;\n`;
    componentsCSS += `  padding: var(--ts-space-base); overflow-y: auto; box-sizing: border-box;\n`;
    componentsCSS += `  &[open] { @apply ts-flex ts-items-center ts-justify-center; }\n`;
    componentsCSS += `  &::backdrop { background-color: var(--color-overlay-100); -webkit-backdrop-filter: blur(var(--ts-blur-sm)); backdrop-filter: blur(var(--ts-blur-sm)); transition: ${tr('background-color', 'slow', 'out')}; }\n`;
    componentsCSS += `  & > .ts-modal { transition: ${tr('opacity', 'slow', 'out')}, ${tr('transform', 'slow', 'out')}; }\n`;
    componentsCSS += `  &[closedby="any"] { pointer-events: none; & > .ts-modal { pointer-events: auto; } }\n`;
    componentsCSS += `  :root:has(&:modal) { overflow: hidden; scrollbar-gutter: stable; }\n`;
    componentsCSS += `  @starting-style {\n`;
    componentsCSS += `    &[open]::backdrop { background-color: transparent; }\n`;
    componentsCSS += `    &[open] > .ts-modal { opacity: 0; transform: scale(0.96); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.responsive-sheet {\n`;
    componentsCSS += `    @media (width < ${screens.sm}) {\n`;
    componentsCSS += `      padding: 0;\n`;
    componentsCSS += `      &[open] { @apply ts-items-end; }\n`;
    componentsCSS += `      & > .ts-modal { max-width: 100%; margin-block: 0; max-height: calc(100dvh - var(--ts-space-double)); border-end-start-radius: 0; border-end-end-radius: 0; }\n`;
    componentsCSS += `      @starting-style { &[open] > .ts-modal { opacity: 1; transform: translateY(100%); } }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-modal {\n`;
    componentsCSS += `  @apply ts-material-modal ts-w-full ts-my-auto ts-flex ts-flex-col ts-relative ts-overflow-hidden;\n`;
    componentsCSS += `  max-height: calc(100dvh - (2 * var(--ts-space-base)));\n`;
    componentsCSS += `  &.size-sm { @apply ts-max-w-modal-sm; }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} { @apply ts-max-w-modal-md; }\n`;
    componentsCSS += `  &.size-lg { @apply ts-max-w-modal-lg; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-modal-header {\n`;
    componentsCSS += `  @apply ts-flex ts-items-start ts-justify-between ts-gap-base ts-p-base ts-border-separator;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-modal-title {\n`;
    componentsCSS += `  @apply ts-type-heading-18;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-modal-body {\n`;
    componentsCSS += `  @apply ts-p-base ts-color-copy ts-overflow-y-auto ts-flex-1 ts-min-h-0 ts-type-copy-14;\n`;
    // Contenedor de consultas: una utilidad @…: de adentro mide el ancho del cuerpo, sin la clase cq. Su ancho viene del panel que lo contiene
    // (Modal: w-full con max-w-modal-*; Drawer: ancho fijo por tamaño o el de la ventana), nunca del contenido, así que no cambia ningún tamaño.
    componentsCSS += `  container-type: inline-size;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-modal-footer {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-end ts-flex-wrap ts-gap-half ts-p-base ts-border-t-gray-200;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-drawer-dialog {\n`;
    componentsCSS += `  width: 100%; height: 100%; max-width: 100%; max-height: 100%;\n`;
    componentsCSS += `  margin: 0; border: 0; padding: 0; background: transparent;\n`;
    componentsCSS += `  overflow: hidden; box-sizing: border-box;\n`;
    componentsCSS += `  &[open] { @apply ts-flex; }\n`;
    componentsCSS += `  &.side-left   { @apply ts-justify-start ts-items-stretch; }\n`;
    componentsCSS += `  &.side-right, &:not(.side-left, .side-top, .side-bottom) { @apply ts-justify-end ts-items-stretch; }\n`;
    componentsCSS += `  &.side-top    { @apply ts-justify-center ts-items-start; }\n`;
    componentsCSS += `  &.side-bottom { @apply ts-justify-center ts-items-end; }\n`;
    componentsCSS += `  transition: overlay var(--ts-duration-base) allow-discrete, display var(--ts-duration-base) allow-discrete;\n`;
    componentsCSS += `  &[open] { transition: overlay var(--ts-duration-slow) allow-discrete, display var(--ts-duration-slow) allow-discrete; }\n`;
    componentsCSS += `  &::backdrop { background-color: transparent; -webkit-backdrop-filter: blur(var(--ts-blur-none)); backdrop-filter: blur(var(--ts-blur-none)); transition: ${tr('background-color', 'base', 'in')}, ${tr('backdrop-filter', 'base', 'in')}, ${tr('-webkit-backdrop-filter', 'base', 'in')}; }\n`;
    componentsCSS += `  &[open]::backdrop { background-color: var(--color-overlay-100); -webkit-backdrop-filter: blur(var(--ts-blur-sm)); backdrop-filter: blur(var(--ts-blur-sm)); transition: ${tr('background-color', 'slow', 'out')}, ${tr('backdrop-filter', 'slow', 'out')}, ${tr('-webkit-backdrop-filter', 'slow', 'out')}; }\n`;
    componentsCSS += `  & > .ts-drawer { transition: ${tr('transform', 'base', 'in')}; }\n`;
    componentsCSS += `  &[closedby="any"] { pointer-events: none; & > .ts-drawer { pointer-events: auto; } }\n`;
    componentsCSS += `  :root:has(&:modal) { overflow: hidden; scrollbar-gutter: stable; }\n`;
    componentsCSS += `  &.side-left   > .ts-drawer { transform: translateX(-100%); }\n`;
    componentsCSS += `  &.side-right > .ts-drawer, &:not(.side-left, .side-top, .side-bottom) > .ts-drawer { transform: translateX(100%); }\n`;
    componentsCSS += `  &.side-top    > .ts-drawer { transform: translateY(-100%); }\n`;
    componentsCSS += `  &.side-bottom > .ts-drawer { transform: translateY(100%); }\n`;
    componentsCSS += `  &[open] > .ts-drawer { transform: none; transition: ${tr('transform', 'slow', 'out')}; }\n`;
    componentsCSS += `  @starting-style {\n`;
    componentsCSS += `    &[open]::backdrop { background-color: transparent; -webkit-backdrop-filter: blur(var(--ts-blur-none)); backdrop-filter: blur(var(--ts-blur-none)); }\n`;
    componentsCSS += `    &[open].side-left   > .ts-drawer { transform: translateX(-100%); }\n`;
    componentsCSS += `    &[open].side-right > .ts-drawer, &[open]:not(.side-left, .side-top, .side-bottom) > .ts-drawer { transform: translateX(100%); }\n`;
    componentsCSS += `    &[open].side-top    > .ts-drawer { transform: translateY(-100%); }\n`;
    componentsCSS += `    &[open].side-bottom > .ts-drawer { transform: translateY(100%); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-drawer {\n`;
    componentsCSS += `  @apply ts-material-modal ts-radius-none ts-flex ts-flex-col ts-relative ts-overflow-hidden ts-box-border;\n`;
    componentsCSS += `  &:not(.side-top, .side-bottom) { @apply ts-h-full; max-width: 100%; }\n`;
    componentsCSS += `  &.side-top, &.side-bottom { @apply ts-w-full; max-height: 100%; }\n`;
    componentsCSS += `  &.side-left   { border-top-right-radius: var(--ts-radius-xl); border-bottom-right-radius: var(--ts-radius-xl); ${FORMA_ESQUINA} }\n`;
    componentsCSS += `  &.side-right, &:not(.side-left, .side-top, .side-bottom) { border-top-left-radius: var(--ts-radius-xl); border-bottom-left-radius: var(--ts-radius-xl); ${FORMA_ESQUINA} }\n`;
    componentsCSS += `  &.side-top    { border-bottom-left-radius: var(--ts-radius-xl); border-bottom-right-radius: var(--ts-radius-xl); ${FORMA_ESQUINA} }\n`;
    componentsCSS += `  &.side-bottom { border-top-left-radius: var(--ts-radius-xl); border-top-right-radius: var(--ts-radius-xl); ${FORMA_ESQUINA} }\n`;
    componentsCSS += `  &:not(.side-top, .side-bottom).size-sm { width: calc(var(--ts-sizing-160) * 2); }\n`;
    componentsCSS += `  &:not(.side-top, .side-bottom).size-md, &:not(.side-top, .side-bottom)${SIN_SM_LG} { width: calc(var(--ts-sizing-96) * 4); }\n`;
    componentsCSS += `  &:not(.side-top, .side-bottom).size-lg { width: calc(var(--ts-sizing-128) * 4); }\n`;
    componentsCSS += `  &.side-top.size-sm, &.side-bottom.size-sm { height: var(--ts-sizing-160); }\n`;
    componentsCSS += `  &.side-top.size-md, &.side-bottom.size-md, &.side-top${SIN_SM_LG}, &.side-bottom${SIN_SM_LG} { height: calc(var(--ts-sizing-64) * 4); }\n`;
    componentsCSS += `  &.side-top.size-lg, &.side-bottom.size-lg { height: calc(var(--ts-sizing-96) * 4); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-sidebar {\n`;
    componentsCSS += `  --ts-sidebar-w: var(--ts-sizing-256);\n`;
    componentsCSS += `  --ts-sidebar-w-icon: var(--ts-sizing-64);\n`;
    componentsCSS += `  @apply ts-relative ts-flex ts-flex-col ts-flex-shrink-0 ts-h-full ts-box-border ts-overflow-hidden ts-bg-background-100 ts-transition-width;\n`;
    componentsCSS += `  inline-size: var(--ts-sidebar-w);\n`;
    for (const nombre of ['sm', 'md', 'lg'] as const) {
        const px = screens[nombre];
        componentsCSS += `  &[data-ts-breakpoint="${nombre}"] { @media (width < ${px}) { @apply ts-hidden; } }\n`;
    }
    componentsCSS += `  &.side-left, &:not(.side-right) { border-inline-end: var(--ts-border-width-1) solid var(--color-gray-200); }\n`;
    componentsCSS += `  &.side-right { border-inline-start: var(--ts-border-width-1) solid var(--color-gray-200); }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon { inline-size: var(--ts-sidebar-w-icon); }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon [data-collapsed-hidden]:not([data-sidebar-label]) { display: none; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon .ts-sidebar-item > [data-sidebar-label][data-collapsed-hidden] { @apply ts-sr-only; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon .ts-sidebar-item { @apply ts-justify-center ts-px-quarter; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon .ts-menu .ts-sidebar-item { @apply ts-justify-start ts-px-half; }\n`;
    componentsCSS += `  &.side-left.is-collapsed.collapsible-icon .ts-sidebar-group > .ts-menu-root, &:not(.side-right).is-collapsed.collapsible-icon .ts-sidebar-group > .ts-menu-root { margin-inline-end: calc(-1 * var(--ts-space-half)); padding-inline-end: var(--ts-space-half); }\n`;
    componentsCSS += `  &.side-right.is-collapsed.collapsible-icon .ts-sidebar-group > .ts-menu-root { margin-inline-start: calc(-1 * var(--ts-space-half)); padding-inline-start: var(--ts-space-half); }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon .ts-sidebar-group { @apply ts-items-stretch; }\n`;
    componentsCSS += `  & .ts-sidebar-group > .ts-tooltip-root[data-ts-tooltip-root], & [data-ts-sidebar-group-items] > .ts-tooltip-root[data-ts-tooltip-root] { @apply ts-block ts-w-full; }\n`;
    componentsCSS += `  & .ts-sidebar-group > .ts-tooltip-root:not([data-ts-tooltip-root]), & [data-ts-sidebar-group-items] > .ts-tooltip-root:not([data-ts-tooltip-root]) { @apply ts-contents; }\n`;
    componentsCSS += `  & [data-ts-sidebar-flyout] { @apply ts-hidden; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon [data-ts-sidebar-flyout] { @apply ts-flex; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon [data-ts-sidebar-group-full] { @apply ts-hidden; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon .ts-sidebar-content { scrollbar-width: none; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon .ts-sidebar-content::-webkit-scrollbar { display: none; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon .ts-sidebar-header { @apply ts-justify-center ts-px-quarter; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-icon .ts-sidebar-footer { @apply ts-flex ts-justify-center ts-px-quarter; }\n`;
    componentsCSS += `  &.is-collapsed.collapsible-offcanvas { inline-size: 0; border-inline-start-width: 0; border-inline-end-width: 0; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-sidebar-header {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-half ts-p-base ts-flex-shrink-0 ts-box-border ts-overflow-hidden ts-border-b-gray-200;\n`;
    componentsCSS += `  min-height: var(--ts-sizing-56);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-sidebar-content {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-half ts-p-half ts-flex-1 ts-overflow-y-auto ts-overflow-x-hidden ts-box-border;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-sidebar-group {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-none;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-sidebar-group-label {\n`;
    componentsCSS += `  @apply ts-font-mono ts-px-half ts-py-quarter ts-text-12 ts-weight-normal ts-uppercase ts-tracking-wide ts-color-subtle ts-select-none ts-truncate;\n`;
    componentsCSS += `  &.is-current { @apply ts-color-copy; }\n`;
    componentsCSS += `  &.is-toggle {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-justify-between ts-gap-half ts-w-full ts-border-none ts-bg-transparent ts-cursor-pointer ts-align-start ts-radius-md ts-transition-colors ts-box-border;\n`;
    componentsCSS += `    &:hover { @apply ts-color-heading; }\n`;
    componentsCSS += `    &:focus-visible { @apply ts-color-heading ts-outline-none ts-focus-ring; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-sidebar-group-icon] { @apply ts-flex ts-flex-shrink-0 ts-transition-transform; transform: rotate(-90deg); }\n`;
    componentsCSS += `  &.is-open [data-sidebar-group-icon] { transform: rotate(0deg); }\n`;
    componentsCSS += `  & [data-sidebar-group-lead] { @apply ts-flex ts-items-center ts-gap-half ts-min-w-0; }\n`;
    componentsCSS += `  & [data-sidebar-group-lead-icon] { @apply ts-flex ts-flex-shrink-0 ts-items-center; }\n`;
    componentsCSS += `  &.is-with-icon { @apply ts-flex ts-items-center ts-gap-half; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-sidebar-item {\n`;
    componentsCSS += `  @apply ts-option-row ts-flex ts-items-center ts-gap-half ts-no-underline ts-align-start ts-box-border ts-transition-colors ts-color-subtle ts-font-sans ts-type-label-14;\n`;
    componentsCSS += `  min-height: var(--ts-sizing-36);\n`;
    componentsCSS += `  & [data-sidebar-icon] { @apply ts-flex ts-items-center ts-justify-center ts-flex-shrink-0; }\n`;
    componentsCSS += `  & [data-sidebar-label] { @apply ts-flex-1 ts-truncate; }\n`;
    componentsCSS += `  & [data-sidebar-badge] { @apply ts-flex-shrink-0 ts-ms-auto; }\n`;
    componentsCSS += `  &:hover, &:focus-visible { @apply ts-bg-gray-100 ts-color-heading; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-outline-none ts-focus-ring; }\n`;
    componentsCSS += `  &.is-active { @apply ts-bg-gray-200 ts-color-heading ts-weight-medium; }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-disabled; &:hover, &:focus-visible { @apply ts-bg-transparent ts-color-subtle; } }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-sidebar-footer {\n`;
    componentsCSS += `  @apply ts-p-half ts-flex-shrink-0 ts-box-border ts-overflow-hidden ts-border-t-gray-200;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-sidebar-rail {\n`;
    componentsCSS += `  @apply ts-absolute ts-inset-y-0 ts-border-none ts-bg-transparent ts-cursor-pointer; z-index: var(--ts-z-sticky);\n`;
    componentsCSS += `  inset-inline-end: 0; inline-size: var(--ts-sizing-24);\n`;
    componentsCSS += `  &::after { content: ''; @apply ts-absolute ts-inset-y-0; inset-inline-end: 0; inline-size: var(--ts-border-width-1); background: transparent; transition: ${tr('background')}; }\n`;
    componentsCSS += `  &:hover::after, &:focus-visible::after { background: var(--color-brand-500); }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-outline-none; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-spinner {\n`;
    componentsCSS += `  @apply ts-inline-block ts-flex-shrink-0;\n`;
    componentsCSS += `  @apply ts-animate-spin;\n`;
    componentsCSS += `  border: var(--ts-border-width-2) solid currentColor;\n`;
    componentsCSS += `  border-top-color: transparent;\n`;
    componentsCSS += `  border-radius: 50%;\n`;
    componentsCSS += `  &.size-sm { @apply ts-size-16; }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} { @apply ts-size-20; }\n`;
    componentsCSS += `  &.size-lg { @apply ts-size-24; border-width: var(--ts-border-width-3); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-menu-root {\n`;
    componentsCSS += `  @apply ts-relative ts-inline-flex;\n`;
    componentsCSS += `  ${ANCHOR_ROOT}\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-menu {\n`;
    componentsCSS += `  @apply ts-absolute ts-material-menu ts-p-quarter ts-min-w-160 ts-flex ts-flex-col ts-gap-none ts-box-border ts-color-copy; z-index: var(--ts-z-dropdown);\n`;
    componentsCSS += `  @apply ts-popover-reset;\n`;
    componentsCSS += `  &[popover=auto]:not(:popover-open) { display: none; }\n`;
    componentsCSS += `  transition: ${tr('opacity')}, ${tr('translate')};\n`;
    componentsCSS += `  @starting-style {\n`;
    componentsCSS += `    &:popover-open { opacity: 0; translate: 0 calc(-1 * var(--ts-space-quarter)); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.placement-bottom-start { top: 100%; inset-inline-start: 0; @apply ts-mt-quarter; }\n`;
    componentsCSS += `  &.placement-bottom-end   { top: 100%; inset-inline-end: 0; @apply ts-mt-quarter; }\n`;
    componentsCSS += `  &.placement-top-start    { bottom: 100%; inset-inline-start: 0; @apply ts-mb-quarter; }\n`;
    componentsCSS += `  &.placement-top-end      { bottom: 100%; inset-inline-end: 0; @apply ts-mb-quarter; }\n`;
    componentsCSS += `  &.placement-right-start  { top: 0; left: 100%; @apply ts-ms-quarter; }\n`;
    componentsCSS += `  &.placement-left-start   { top: 0; right: 100%; @apply ts-me-quarter; }\n`;
    componentsCSS += `  @supports (anchor-scope: all) {\n`;
    componentsCSS += `    &.is-anchored {\n`;
    componentsCSS += `      position-anchor: --ts-anchor;\n`;
    componentsCSS += `      position: fixed; inset: auto; margin: var(--ts-space-quarter) 0; position-try-fallbacks: flip-block;\n`;
    componentsCSS += `      &.placement-bottom-start { position-area: block-end span-inline-end; }\n`;
    componentsCSS += `      &.placement-bottom-end   { position-area: block-end span-inline-start; }\n`;
    componentsCSS += `      &.placement-top-start    { position-area: block-start span-inline-end; }\n`;
    componentsCSS += `      &.placement-top-end      { position-area: block-start span-inline-start; }\n`;
    componentsCSS += `      &.placement-right-start  { position-area: right span-bottom; margin: 0 var(--ts-space-quarter); position-try-fallbacks: flip-inline; }\n`;
    componentsCSS += `      &.placement-left-start   { position-area: left span-bottom; margin: 0 var(--ts-space-quarter); position-try-fallbacks: flip-inline; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  ${OVERLAY_PLACED}\n`;
    componentsCSS += `  &.is-placed { overflow-y: auto; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-menu-item {\n`;
    componentsCSS += `  @apply ts-option-row ts-flex ts-items-center ts-gap-half ts-font-sans ts-text-14 ts-weight-normal ts-color-copy ts-align-start ts-no-underline ts-box-border ts-transition-colors;\n`;
    componentsCSS += `  ${RADIO_INTERNO('xl', RELLENO_PANEL)}\n`;
    componentsCSS += `  & [data-menu-item-icon] { @apply ts-flex ts-items-center ts-flex-shrink-0 ts-color-subtle; }\n`;
    componentsCSS += `  & [data-menu-item-suffix] { @apply ts-flex ts-items-center ts-flex-shrink-0 ts-ms-auto ts-color-subtle; }\n`;
    componentsCSS += `  &:hover, &:focus-visible, &.is-focused { @apply ts-bg-highlight; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-outline-none; }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-disabled; &:hover { @apply ts-bg-transparent; } }\n`;
    componentsCSS += `  &.is-danger {\n`;
    componentsCSS += `    @apply ts-color-danger-700;\n`;
    componentsCSS += `    & [data-menu-item-icon] { @apply ts-color-danger-700; }\n`;
    componentsCSS += `    &:hover, &:focus-visible, &.is-focused { background-color: var(--ts-color-danger-bg); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-menu-separator {\n`;
    componentsCSS += `  @apply ts-my-quarter;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-menu-label {\n`;
    componentsCSS += `  @apply ts-px-half ts-py-quarter ts-text-12 ts-weight-semibold ts-uppercase ts-tracking-wide ts-color-subtle ts-select-none;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-avatar {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-relative ts-flex-shrink-0 ts-box-border;\n`;
    componentsCSS += `  &.shape-circle, &:not(.shape-square) { @apply ts-radius-full; }\n`;
    componentsCSS += `  &.shape-square { @apply ts-radius-lg; }\n`;
    componentsCSS += `  &.size-sm { @apply ts-size-24 ts-text-12; }\n`;
    componentsCSS += `  &.size-md, &:not(.size-sm, .size-lg, .size-xl) { @apply ts-size-32 ts-text-14; }\n`;
    componentsCSS += `  &.size-lg { @apply ts-size-40 ts-text-16; }\n`;
    componentsCSS += `  &.size-xl { @apply ts-size-48 ts-text-18; }\n`;
    componentsCSS += `  & [data-avatar-media] {\n`;
    componentsCSS += `    @apply ts-w-full ts-h-full ts-inline-flex ts-items-center ts-justify-center ts-overflow-hidden ts-bg-gray-200 ts-color-gray-700 ts-weight-medium ts-leading-none ts-uppercase ts-select-none;\n`;
    componentsCSS += `    border-radius: inherit;\n`;
    componentsCSS += `    corner-shape: inherit;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & img { @apply ts-w-full ts-h-full ts-object-cover; }\n`;
    AVATAR_TONES.forEach(tone => {
        componentsCSS += `  &.tone-${tone} [data-avatar-media] { @apply ts-bg-${tone}-solid ts-color-${tone}-solid-contrast; }\n`;
    });
    componentsCSS += `  & [data-avatar-status] {\n`;
    componentsCSS += `    @apply ts-absolute ts-radius-full;\n`;
    componentsCSS += `    bottom: 0; right: 0;\n`;
    componentsCSS += `    box-shadow: 0 0 0 var(--ts-border-width-2) var(--color-background-100);\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-sm [data-avatar-status] { @apply ts-size-6; }\n`;
    componentsCSS += `  &.size-md [data-avatar-status], &:not(.size-sm, .size-lg, .size-xl) [data-avatar-status] { @apply ts-size-8; }\n`;
    componentsCSS += `  &.size-lg [data-avatar-status] { @apply ts-size-10; }\n`;
    componentsCSS += `  &.size-xl [data-avatar-status] { @apply ts-size-12; }\n`;
    componentsCSS += `  &.status-online [data-avatar-status]  { @apply ts-bg-success-500; }\n`;
    componentsCSS += `  &.status-busy [data-avatar-status]    { @apply ts-bg-danger-500; }\n`;
    componentsCSS += `  &.status-away [data-avatar-status]    { @apply ts-bg-warning-500; }\n`;
    componentsCSS += `  &.status-offline [data-avatar-status] { @apply ts-bg-gray-400; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-avatar-group {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center;\n`;
    componentsCSS += `  & > * { box-shadow: 0 0 0 var(--ts-border-width-2) var(--color-background-100); }\n`;
    componentsCSS += `  & > *:not(:first-child) { @apply ts-ms-neg-2; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-accordion {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-w-full;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-accordion-item {\n`;
    componentsCSS += `  @apply ts-border-separator;\n`;
    componentsCSS += `  & > .ts-collapsible-trigger { @apply ts-py-base; }\n`;
    componentsCSS += `  & > .ts-collapsible-content { @apply ts-pb-base; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `\n`;

    componentsCSS += `@utility ts-progress {\n`;
    componentsCSS += `  @apply ts-relative ts-w-full ts-overflow-hidden ts-radius-full ts-bg-gray-200;\n`;
    componentsCSS += `  --ts-progress-color: var(--color-gray-1000);\n`;
    componentsCSS += `  &.size-sm { @apply ts-h-4; }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} { @apply ts-h-6; }\n`;
    componentsCSS += `  &.size-lg { @apply ts-h-8; }\n`;
    componentsCSS += `  & [data-progress-fill] { @apply ts-h-full ts-radius-full ts-transition-width; }\n`;
    componentsCSS += `  & [data-progress-fill], & :where([data-progress-step]).is-filled { background-color: var(--ts-progress-color); }\n`;
    STATUS.forEach(v => {
        componentsCSS += `  &.variant-${v}, & :where([data-progress-fill]).variant-${v} { --ts-progress-color: var(--color-${v}-solid); }\n`;
    });
    componentsCSS += `  &.variant-brand, & :where([data-progress-fill]).variant-brand { --ts-progress-color: var(--color-brand-solid); }\n`;
    componentsCSS += `  &:not(.is-indeterminate) [data-progress-fill] { width: clamp(0%, var(--ts-progress-value, var(--ts-progress-reposo, 0%)), 100%); }\n`;
    componentsCSS += `  ${ATTR_TIPADO} { &:not(.is-indeterminate) [data-progress-fill] { --ts-progress-reposo: calc(attr(data-ts-value type(<number>), 0) * 1%); } }\n`;
    componentsCSS += `  &.is-indeterminate [data-progress-fill] {\n`;
    componentsCSS += `    @apply ts-absolute;\n`;
    componentsCSS += `    width: 40%;\n`;
    componentsCSS += `    inset-inline-start: 30%;\n`;
    componentsCSS += `    animation: ts-progress-indeterminate var(--ts-duration-loop-fast) var(--ts-ease-in-out) var(--ts-iterations-loop);\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-steps { @apply ts-flex ts-gap-quarter ts-bg-transparent ts-overflow-visible; }\n`;
    componentsCSS += `  &.is-steps [data-progress-step] { @apply ts-radius-full ts-bg-gray-200; flex: 1; }\n`;
    componentsCSS += `  &.is-steps [data-progress-step].is-filled { background-color: var(--ts-progress-color); }\n`;
    componentsCSS += `  &.is-stacked { @apply ts-flex; }\n`;
    componentsCSS += `  &.is-stacked [data-progress-fill] { @apply ts-radius-none; }\n`;
    componentsCSS += `  &.shape-circle { @apply ts-inline-flex ts-items-center ts-justify-center ts-bg-transparent; }\n`;
    componentsCSS += `  &.shape-circle.size-sm { @apply ts-size-24; }\n`;
    componentsCSS += `  &.shape-circle.size-md, &.shape-circle${SIN_SM_LG} { @apply ts-size-48; }\n`;
    componentsCSS += `  &.shape-circle.size-lg { @apply ts-size-64; }\n`;
    componentsCSS += `  & svg { @apply ts-absolute ts-w-full ts-h-full; inset: 0; transform: rotate(-90deg); fill: none; }\n`;
    componentsCSS += `  & [data-progress-track] { stroke: var(--color-gray-200); }\n`;
    componentsCSS += `  & [data-progress-arc] { stroke: var(--ts-progress-color); transition: stroke-dasharray var(--ts-duration-slow) var(--ts-ease-standard); }\n`;
    componentsCSS += `  &.is-indeterminate svg { animation: ts-spin var(--ts-duration-loop-fast) linear infinite; }\n`;
    componentsCSS += `  & [data-progress-value] { @apply ts-relative ts-type-copy-12 ts-color-copy; }\n`;
    componentsCSS += `  &.shape-circle.size-lg [data-progress-value] { @apply ts-type-copy-14; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-skeleton {\n`;
    componentsCSS += `  @apply ts-block ts-w-full;\n`;
    componentsCSS += `  background-image: linear-gradient(90deg, var(--color-gray-200) 25%, var(--color-gray-100) 50%, var(--color-gray-200) 75%);\n`;
    componentsCSS += `  background-size: 200% 100%;\n`;
    componentsCSS += `  background-position: 50% 0;\n`;
    componentsCSS += `  animation: ts-skeleton-wave var(--ts-duration-loop-base) var(--ts-ease-in-out) var(--ts-iterations-loop);\n`;
    componentsCSS += `  &.variant-text, &${SIN_VARIANTE}   { @apply ts-radius-sm; height: 1em; }\n`;
    componentsCSS += `  &.variant-circle { @apply ts-radius-full; }\n`;
    componentsCSS += `  &.variant-rect   { @apply ts-radius-md; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-kbd {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-justify-center ts-min-w-20 ts-h-20 ts-px-quarter ts-font-mono ts-text-12 ts-leading-none ts-color-copy ts-bg-gray-100 ts-border-gray-300 ts-radius-sm ts-shadow-sm ts-select-none ts-box-border;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-pagination {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-flex-wrap ts-gap-quarter;\n`;
    componentsCSS += `  & > [data-ts-pagination-list] { display: contents; }\n`;
    componentsCSS += `  [dir="rtl"] & .ts-pagination-btn svg { transform: scaleX(-1); }\n`;
    componentsCSS += `  &.size-sm {\n`;
    componentsCSS += `    & .ts-pagination-ellipsis { height: var(--ts-control-h-xs); min-width: var(--ts-control-h-xs); font-size: var(--ts-fontsize-12); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} {\n`;
    componentsCSS += `    & .ts-pagination-ellipsis { height: var(--ts-control-h-sm); min-width: var(--ts-control-h-sm); font-size: var(--ts-fontsize-14); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-lg {\n`;
    componentsCSS += `    & .ts-pagination-ellipsis { height: var(--ts-control-h-md); min-width: var(--ts-control-h-md); font-size: var(--ts-fontsize-16); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-pagination-btn {\n`;
    componentsCSS += `  &.size-xs { min-width: var(--ts-control-h-xs); }\n`;
    componentsCSS += `  &.size-sm { min-width: var(--ts-control-h-sm); }\n`;
    componentsCSS += `  &.size-md { min-width: var(--ts-control-h-md); }\n`;
    componentsCSS += `  &.is-active { @apply ts-bg-primary-solid ts-color-primary-solid-contrast; box-shadow: none; &:hover:not(:disabled) { @apply ts-bg-primary-solid-hover ts-color-primary-solid-hover-contrast; } }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-pagination-ellipsis {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-justify-center ts-color-subtle ts-select-none ts-flex-shrink-0;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-pagination-info {\n`;
    componentsCSS += `  @apply ts-type-label-14 ts-color-subtle ts-whitespace-nowrap;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-pagination-page-size {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center;\n`;
    componentsCSS += `}\n\n`;

    // Carousel: barra de controles arriba (fuera del área de las diapositivas), riel con scroll-snap y puntos abajo. Sin JS, los
    // controles y los puntos vienen con `hidden` y el riel es una fila desplazable; la barra de scroll se oculta sólo cuando el JS
    // muestra los controles. Los íconos del botón de pausa los alterna la clase `is-paused` de la raíz, no el JS. Con `is-rotating`
    // (la rotación corre de verdad: no pausada por el puntero, la pestaña o la vista) el punto actual se llena en el intervalo
    // (`--ts-carousel-autoplay`, lo pone el JS). Con movimiento reducido el JS no pone `is-rotating`: no hay barra.
    const PUNTO = 'var(--ts-carousel-dot-size, var(--ts-sizing-8))';
    const ACTIVO = 'var(--ts-carousel-dot-color-active, var(--color-gray-1000))';
    const REPOSO = 'var(--ts-carousel-dot-color, var(--ts-color-field-border))';
    componentsCSS += `@utility ts-carousel {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-gap-quarter ts-w-full ts-min-w-0;\n`;
    componentsCSS += `  container-type: inline-size;\n`;
    componentsCSS += `  &:has(> .ts-carousel-controls:not([hidden])) > .ts-carousel-track { scrollbar-width: none; &::-webkit-scrollbar { display: none; } }\n`;
    componentsCSS += `  [dir="rtl"] & :is([data-ts-carousel-prev], [data-ts-carousel-next]) svg { transform: scaleX(-1); }\n`;
    componentsCSS += `  &.is-paused [data-ts-carousel-pause-icon], &:not(.is-paused) [data-ts-carousel-play-icon] { display: none; }\n`;
    // Sin JS (los controles ocultos) y con más de una diapositiva, asoma la siguiente: dice que la fila sigue.
    componentsCSS += `  &:has(> .ts-carousel-controls[hidden]):has(> .ts-carousel-track > .ts-carousel-slide + .ts-carousel-slide) > .ts-carousel-track { --_asomo: var(--ts-sizing-32); }\n`;
    componentsCSS += `  &.is-rotating .ts-carousel-dot[aria-selected="true"] {\n`;
    componentsCSS += `    &::before { background-color: ${REPOSO}; }\n`;
    componentsCSS += `    &::after { content: ''; @apply ts-absolute ts-radius-full; inset-inline-start: calc(50% - var(--_pill) / 2); inline-size: var(--_pill); block-size: ${PUNTO}; background-color: ${ACTIVO}; animation: ts-carousel-progreso var(--ts-carousel-autoplay) var(--ts-ease-linear) both; }\n`;
    componentsCSS += `    @media (forced-colors: active) { &::before { background-color: ButtonText; } &::after { background-color: Highlight; } }\n`;
    componentsCSS += `  }\n`;
    // Ambilight: la copia desenfocada de la diapositiva a la vista (la arma el JS de las dos puertas). La capa va antes del riel con alto 0
    // y el margen negativo del `gap`: no mueve nada del diseño, y su copia (`position: absolute`) nace en el borde superior del riel,
    // con el mismo relleno que él (la diapositiva queda donde está la real). Va detrás de todo (un `z-index` un escalón debajo de la base, dentro del contexto de
    // apilamiento que abre `isolation` en la raíz, para no quedar atrás del fondo de lo que la rodea) y sin `overflow`: el resplandor sangra fuera del carrusel. Sin escala ni pulso: la escala sumaría desborde
    // horizontal a la página. El fundido entre diapositivas usa el token de duración, que vale 0 con `prefers-reduced-motion`.
    componentsCSS += `  &[data-ts-carousel-ambilight] { @apply ts-isolate; }\n`;
    componentsCSS += `  /* Ambilight del carrusel — la copia de la diapositiva a la vista, detrás y desenfocada */\n`;
    componentsCSS += `  & [data-carousel-ambilight] {\n`;
    componentsCSS += `    @apply ts-relative ts-pointer-events-none ts-select-none;\n`;
    componentsCSS += `    z-index: calc(var(--ts-z-base) - 1);\n`;
    componentsCSS += `    block-size: 0;\n`;
    componentsCSS += `    margin-block-end: calc(-1 * var(--ts-gap-quarter));\n`;
    componentsCSS += `    @media (forced-colors: active) { display: none; }\n`;
    componentsCSS += `    & [data-carousel-ambilight-copy] {\n`;
    componentsCSS += `      @apply ts-absolute ts-flex ts-box-border ts-opacity-0;\n`;
    componentsCSS += `      inset-block-start: 0;\n`;
    componentsCSS += `      inset-inline: 0;\n`;
    componentsCSS += `      padding-block: var(--ts-sizing-4);\n`;
    componentsCSS += `      padding-inline: calc(var(--ts-carousel-peek, 0px) + var(--ts-sizing-4));\n`;
    componentsCSS += `      filter: blur(var(--ts-blur-xl)) saturate(6);\n`;
    componentsCSS += `      transition: ${tr('opacity', 'slower')};\n`;
    componentsCSS += `      will-change: opacity, filter;\n`;
    componentsCSS += `      &.is-active { opacity: var(--ts-opacity-60); }\n`;
    componentsCSS += `    }\n`;
    // El bloque de un elemento personalizado lleva el ancho del original (`--ts-carousel-ambilight-width`, lo escribe el JS): un ícono no se vuelve una franja del ancho de la diapositiva.
    componentsCSS += `    & [data-carousel-ambilight-color] { aspect-ratio: var(--ts-carousel-ambilight-ratio, 16 / 9); background-color: var(--ts-carousel-ambilight-color, var(--color-primary-solid)); min-inline-size: var(--ts-carousel-ambilight-width, auto); max-inline-size: var(--ts-carousel-ambilight-width, none); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    // Alineados con el borde del contenido: el relleno del riel (asomo + lugar del anillo) más el medio espacio de la diapositiva.
    componentsCSS += `@utility ts-carousel-controls {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-end ts-gap-quarter ts-box-border;\n`;
    componentsCSS += `  padding-inline: calc(var(--ts-carousel-peek, 0px) + var(--ts-sizing-4) + var(--ts-carousel-gap, var(--ts-space-half)) / 2);\n`;
    componentsCSS += `}\n`;
    // El relleno en bloque deja lugar al anillo de foco de lo que va adentro (el `overflow` lo recortaría); el espacio entre
    // diapositivas es relleno de cada una, así el anillo tampoco se corta a los costados. `--ts-carousel-peek` deja ver un trozo
    // de la vecina a cada lado; `scroll-padding-inline` lo respeta y suma el ancho del anillo, así lo enfocado queda entero (2.4.11).
    componentsCSS += `@utility ts-carousel-track {\n`;
    componentsCSS += `  @apply ts-flex ts-w-full ts-box-border;\n`;
    // Concéntrico con el medio de las diapositivas: su radio más el relleno de 4 px. El mismo margen va como relleno y como
    // `scroll-padding-inline`, así la diapositiva queda en el mismo lugar al cargar que después de navegar.
    componentsCSS += `  border-radius: calc(var(--ts-carousel-radius, var(--ts-radius-xl)) + var(--ts-sizing-4)); ${FORMA_ESQUINA}\n`;
    componentsCSS += `  --_margen: calc(max(var(--ts-carousel-peek, 0px), var(--_asomo, 0px)) + var(--ts-sizing-4));\n`;
    componentsCSS += `  padding-block: var(--ts-sizing-4);\n`;
    componentsCSS += `  padding-inline: var(--_margen);\n`;
    componentsCSS += `  scroll-padding-inline: var(--_margen);\n`;
    componentsCSS += `  overscroll-behavior-x: contain;\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring-inset; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-carousel-slide {\n`;
    componentsCSS += `  @apply ts-w-full ts-flex-shrink-0 ts-box-border;\n`;
    componentsCSS += `  padding-inline: calc(var(--ts-carousel-gap, var(--ts-space-half)) / 2);\n`;
    // El medio (imagen, video, AspectRatio) toma el radio de la ventana.
    componentsCSS += `  & :is(img, picture, video, .ts-aspect-ratio) { border-radius: var(--ts-carousel-radius, var(--ts-radius-xl)); ${FORMA_ESQUINA} }\n`;
    componentsCSS += `}\n`;
    // `dot-surface` no se pinta: es la superficie sobre la que quedan los puntos (por defecto, el fondo de la página), contra la
    // que el tema mide el 3:1 de los dos colores. Si el carrusel va sobre otra superficie, el tema la declara.
    componentsCSS += `@utility ts-carousel-dots {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-center;\n`;
    componentsCSS += `  --_superficie: var(--ts-carousel-dot-surface, var(--color-background-100));\n`;
    componentsCSS += `}\n`;
    // El punto es un área de 24×24 como mínimo (2.5.8); lo que se ve es el `::before`. El actual cambia de forma (2,5 veces más
    // ancho, siguiendo a `dot-size`), no sólo de color.
    componentsCSS += `@utility ts-carousel-dot {\n`;
    componentsCSS += `  @apply ts-relative ts-inline-flex ts-items-center ts-justify-center ts-h-24 ts-p-0 ts-border-none ts-bg-transparent ts-cursor-pointer ts-radius-full ts-flex-shrink-0 ts-outline-none;\n`;
    componentsCSS += `  --_pill: ${PUNTO};\n`;
    componentsCSS += `  inline-size: max(var(--ts-sizing-24), calc(var(--_pill) + var(--ts-sizing-4)));\n`;
    componentsCSS += `  &::before { content: ''; @apply ts-block ts-radius-full; inline-size: var(--_pill); block-size: ${PUNTO}; background-color: ${REPOSO}; transition: ${tr('inline-size', 'slow')}, ${tr('background-color', 'base')}; }\n`;
    componentsCSS += `  &:hover:not([aria-selected="true"])::before { background-color: var(--ts-color-field-border-hover); }\n`;
    componentsCSS += `  &[aria-selected="true"] { --_pill: calc(${PUNTO} * 2.5); &::before { background-color: ${ACTIVO}; } }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring; }\n`;
    componentsCSS += `  @media (forced-colors: active) { forced-color-adjust: none; &::before { background-color: ButtonText; } &[aria-selected="true"]::before { background-color: Highlight; } }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-carousel-counter {\n`;
    componentsCSS += `  @apply ts-type-label-14 ts-color-subtle ts-tabular-nums ts-text-center;\n`;
    componentsCSS += `}\n`;
    // Miniaturas (`indicator`): una pestaña por diapositiva en una tira que se desplaza en horizontal cuando no entran (nunca pasa
    // al contador). Centradas con margen automático en los extremos, que al desbordar deja ver la primera. El relleno de la tira
    // deja lugar al anillo y al foco (el `overflow` los recortaría). La elegida lleva un anillo separado (forma, no sólo color) y,
    // con colores forzados, un contorno. No tiene barra de rotación: esa es de `carousel-dot`.
    const MINIATURA = 'var(--ts-carousel-thumb-size, var(--ts-sizing-64))';
    componentsCSS += `@utility ts-carousel-thumbs {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-quarter ts-overflow-x-auto ts-box-border;\n`;
    componentsCSS += `  padding: var(--ts-sizing-4);\n`;
    componentsCSS += `  overscroll-behavior-x: contain;\n`;
    componentsCSS += `  scrollbar-width: thin;\n`;
    componentsCSS += `  & > :first-child { margin-inline-start: auto; }\n`;
    componentsCSS += `  & > :last-child { margin-inline-end: auto; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-carousel-thumb {\n`;
    componentsCSS += `  @apply ts-relative ts-flex ts-flex-shrink-0 ts-p-0 ts-border-none ts-bg-transparent ts-cursor-pointer ts-overflow-hidden ts-outline-none ts-box-border;\n`;
    componentsCSS += `  inline-size: ${MINIATURA};\n`;
    componentsCSS += `  block-size: ${MINIATURA};\n`;
    componentsCSS += `  border-radius: var(--ts-radius-md); ${FORMA_ESQUINA}\n`;
    componentsCSS += `  transition: ${tr('box-shadow')};\n`;
    componentsCSS += `  & > :is(img, picture, video, svg) { inline-size: 100%; block-size: 100%; object-fit: cover; }\n`;
    componentsCSS += `  &:hover:not([aria-selected="true"]) { box-shadow: 0 0 0 var(--ts-border-width-1) var(--ts-color-field-border-hover); }\n`;
    componentsCSS += `  &[aria-selected="true"] { box-shadow: ${ANILLO_SEPARADO(ACTIVO)}; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring; }\n`;
    componentsCSS += `  @media (forced-colors: active) { &[aria-selected="true"] { outline: var(--ts-border-width-2) solid Highlight; outline-offset: var(--ts-border-width-2); } }\n`;
    componentsCSS += `}\n\n`;

    // Stepper: lista ordenada de pasos. Cada paso es una grilla [marca][texto][conector]; el disparador (navegable) toma las dos
    // primeras columnas con `subgrid`, así la descripción (fuera del disparador, para `aria-describedby`) queda alineada con el rótulo.
    // Comprimido (`is-compressed`): la fila no entra; quedan las marcas y los conectores en una línea, todos los rótulos pasan a
    // `sr-only` y el resumen es el único texto visible. Mínimo (`is-minimal`): ni así entra; quedan el resumen y la barra por pasos.
    // Lo deciden las dos puertas midiendo (con `is-measured`); sin JS, el respaldo es una consulta de contenedor de 384 px.
    const STEPPER_MARCA = (clave: string, px: number) => `var(--ts-stepper-${clave}, var(--ts-sizing-${px}))`;
    const STEPPER_RELLENO = 'background-color: var(--ts-stepper-fill, var(--color-primary-solid)); color: var(--ts-stepper-fill-text, var(--color-primary-solid-contrast));';
    const STEPPER_ANILLO = ANILLO_SEPARADO('var(--ts-stepper-ring, var(--ts-stepper-fill, var(--color-primary-solid)))');
    const STEPPER_LLENOS = ':is(.is-active, .is-complete, .is-loading):not(.is-invalid)';
    const STEPPER_CORTE = parseFloat(scales.containers['2xs']);
    const STEPPER_COMPRIMIDO = (sangria: string) =>
        `${sangria}& .ts-stepper-step :is(.ts-stepper-label, .ts-stepper-description) { @apply ts-sr-only; }\n` +
        `${sangria}& .ts-stepper-step > [data-stepper-line] { min-inline-size: var(--ts-sizing-8); }\n` +
        `${sangria}& [data-stepper-summary] > [aria-hidden] { @apply ts-flex; }\n`;
    componentsCSS += `@utility ts-stepper {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-wrap ts-w-full ts-list-none ts-m-none ts-p-none ts-box-border;\n`;
    componentsCSS += `  container-type: inline-size;\n`;
    componentsCSS += `  &.is-sticky { @apply ts-sticky ts-bg-background-100; top: var(--ts-sticky-top, 0px); z-index: var(--ts-z-sticky); }\n`;
    // Vertical: sin contención de ancho (no hay consulta que la necesite) para que en una columna `auto` aporte su ancho.
    componentsCSS += `  &.orientation-vertical { @apply ts-flex-col ts-flex-nowrap; container-type: normal; }\n`;
    componentsCSS += `  & .ts-stepper-indicator { inline-size: ${STEPPER_MARCA('mark-size', 24)}; block-size: ${STEPPER_MARCA('mark-size', 24)}; }\n`;
    componentsCSS += `  &.size-sm .ts-stepper-indicator { inline-size: ${STEPPER_MARCA('mark-size-sm', 20)}; block-size: ${STEPPER_MARCA('mark-size-sm', 20)}; }\n`;
    // El talle cambia sólo el tamaño de la letra: el color sigue siendo el del estado.
    componentsCSS += `  &.size-lg .ts-stepper-indicator { inline-size: ${STEPPER_MARCA('mark-size-lg', 28)}; block-size: ${STEPPER_MARCA('mark-size-lg', 28)}; @apply ts-text-14 ts-leading-14; }\n`;
    componentsCSS += `  &.size-lg .ts-stepper-label { @apply ts-text-16 ts-leading-16; }\n`;
    componentsCSS += `  & > [data-stepper-summary] { flex-basis: 100%; }\n`;
    componentsCSS += `  & [data-stepper-summary] > [aria-hidden] { @apply ts-hidden ts-items-center ts-gap-half ts-type-label-14 ts-color-subtle ts-pt-half; }\n`;
    componentsCSS += `  & [data-stepper-summary] .ts-progress { @apply ts-hidden; }\n`;
    componentsCSS += `  &.is-compressed {\n${STEPPER_COMPRIMIDO('    ')}  }\n`;
    componentsCSS += `  &.is-minimal {\n`;
    componentsCSS += `    & > .ts-stepper-step:not(:focus-within) { @apply ts-sr-only; }\n`;
    componentsCSS += `    & [data-stepper-summary] > [aria-hidden] { @apply ts-flex-col ts-items-stretch; }\n`;
    componentsCSS += `    & [data-stepper-summary] .ts-progress { @apply ts-flex; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &:not(.orientation-vertical, .is-measured) {\n`;
    componentsCSS += `    @container (width < ${STEPPER_CORTE}px) {\n${STEPPER_COMPRIMIDO('      ')}    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  @media (forced-colors: active) {\n`;
    componentsCSS += `    & .ts-stepper-indicator { border: var(--ts-border-width-1) solid ButtonText; }\n`;
    componentsCSS += `    & .ts-stepper-step${STEPPER_LLENOS} .ts-stepper-indicator { forced-color-adjust: none; background-color: Highlight; color: HighlightText; border-color: Highlight; }\n`;
    componentsCSS += `    & .ts-stepper-step.is-invalid .ts-stepper-indicator { border: var(--ts-border-width-2) solid CanvasText; }\n`;
    componentsCSS += `    & .ts-stepper-step.is-active .ts-stepper-indicator { outline: var(--ts-border-width-2) solid Highlight; outline-offset: var(--ts-border-width-2); }\n`;
    componentsCSS += `    & [data-stepper-line] { forced-color-adjust: none; background-color: GrayText; }\n`;
    componentsCSS += `    & .ts-stepper-step.is-complete > [data-stepper-line] { background-color: Highlight; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-stepper-step {\n`;
    componentsCSS += `  @apply ts-grid ts-items-center ts-relative;\n`;
    componentsCSS += `  align-content: start;\n`;
    componentsCSS += `  grid-template-columns: [mark] auto [text] auto [line] 1fr;\n`;
    componentsCSS += `  grid-template-rows: minmax(var(--ts-control-h-sm), auto) auto;\n`;
    componentsCSS += `  flex: 1 1 0; min-inline-size: min-content;\n`;
    componentsCSS += `  &:not(:has(> [data-stepper-line])) { flex: 0 0 auto; }\n`;
    componentsCSS += `  & .ts-stepper-indicator { grid-column: mark; grid-row: 1; }\n`;
    componentsCSS += `  & .ts-stepper-label { grid-column: text; grid-row: 1; @apply ts-ps-half; }\n`;
    componentsCSS += `  & > .ts-stepper-description { grid-column: text / -1; grid-row: 2; @apply ts-ps-half ts-self-start; }\n`;
    componentsCSS += `  & > [data-stepper-line] {\n`;
    componentsCSS += `    grid-column: line; grid-row: 1;\n`;
    componentsCSS += `    @apply ts-min-w-24 ts-mx-quarter ts-radius-full;\n`;
    componentsCSS += `    block-size: var(--ts-stepper-connector-width, var(--ts-sizing-2));\n`;
    componentsCSS += `    background-color: var(--ts-stepper-connector-color, var(--color-gray-200));\n`;
    componentsCSS += `    transition: ${tr('background-color', 'slow', 'out')};\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-complete > [data-stepper-line] { background-color: var(--ts-stepper-connector-color-complete, var(--color-gray-1000)); }\n`;
    componentsCSS += `  .ts-stepper.orientation-vertical > & {\n`;
    componentsCSS += `    grid-template-columns: [mark] auto [text] minmax(0, 1fr) [line];\n`;
    // La segunda fila tiene un mínimo: sin descripción, el conector no se achica a casi nada.
    componentsCSS += `    grid-template-rows: minmax(var(--ts-control-h-sm), auto) minmax(var(--ts-space-half), 1fr);\n`;
    componentsCSS += `    flex: none;\n`;
    componentsCSS += `    &:has(> [data-stepper-line]) { @apply ts-pb-base; }\n`;
    componentsCSS += `    & > [data-stepper-line] {\n`;
    componentsCSS += `      grid-column: mark; grid-row: 2 / span 1; @apply ts-self-stretch ts-justify-self-center ts-min-w-0 ts-mx-none;\n`;
    componentsCSS += `      inline-size: var(--ts-stepper-connector-width, var(--ts-sizing-2)); block-size: auto;\n`;
    componentsCSS += `      margin-block: var(--ts-space-quarter) calc(var(--ts-space-quarter) - var(--ts-space-base));\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-disabled; }\n`;
    // La marca trae las cuatro (número o ícono propio, tilde, cruz y Spinner) y se ve la del estado: el JS sólo cambia la clase.
    componentsCSS += `  & [data-stepper-mark] { display: none; }\n`;
    componentsCSS += `  &:not(.is-loading, .is-invalid, .is-complete) [data-stepper-mark="pending"] { @apply ts-inline-flex ts-items-center ts-justify-center; }\n`;
    componentsCSS += `  &.is-complete:not(.is-loading, .is-invalid) [data-stepper-mark="complete"] { @apply ts-block; }\n`;
    componentsCSS += `  &.is-invalid:not(.is-loading) [data-stepper-mark="invalid"] { @apply ts-block; }\n`;
    componentsCSS += `  &.is-loading [data-stepper-mark="loading"] { @apply ts-inline-block; }\n`;
    componentsCSS += `  &${STEPPER_LLENOS} .ts-stepper-indicator { ${STEPPER_RELLENO} }\n`;
    // El actual lleva el aro con separación (el del foco con más contraste), sea hecho o no: se distingue entre muchos hechos.
    componentsCSS += `  &:is(.is-complete, .is-loading, .is-invalid) .ts-stepper-indicator { box-shadow: none; }\n`;
    componentsCSS += `  &.is-active .ts-stepper-indicator { box-shadow: ${STEPPER_ANILLO}; }\n`;
    componentsCSS += `  &:is(.is-active, .is-complete, .is-loading) .ts-stepper-label { @apply ts-color-copy; }\n`;
    componentsCSS += `  &.is-invalid .ts-stepper-indicator { @apply ts-bg-danger-solid ts-color-danger-solid-contrast; }\n`;
    componentsCSS += `  &.is-invalid :is(.ts-stepper-label, .ts-stepper-description) { @apply ts-color-danger-700; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-stepper-indicator {\n`;
    componentsCSS += `  @apply ts-material-small ts-inline-flex ts-items-center ts-justify-center ts-flex-shrink-0 ts-radius-full ts-box-border ts-type-label-12 ts-color-subtle;\n`;
    componentsCSS += `  transition: ${tr('background-color', 'base', 'out')}, ${tr('color', 'base', 'out')}, ${tr('box-shadow', 'base', 'out')};\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-stepper-label {\n`;
    componentsCSS += `  @apply ts-type-label-14 ts-weight-medium ts-color-subtle;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-stepper-optional {\n`;
    componentsCSS += `  @apply ts-block ts-type-copy-12 ts-color-subtle;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-stepper-description {\n`;
    componentsCSS += `  @apply ts-type-copy-12 ts-color-subtle;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-stepper-trigger {\n`;
    componentsCSS += `  @apply ts-grid ts-items-center ts-cursor-pointer ts-no-underline ts-radius-md ts-px-quarter ts-py-none ts-bg-transparent ts-align-start;\n`;
    componentsCSS += `  grid-column: mark / line; grid-row: 1; grid-template-columns: subgrid;\n`;
    componentsCSS += `  appearance: none; border: 0; font: inherit; color: inherit; min-block-size: var(--ts-control-h-sm);\n`;
    componentsCSS += `  /* El relleno es del fondo, no de la grilla: el margen negativo lo compensa y la marca queda alineada con los pasos sin disparador. */\n`;
    componentsCSS += `  margin-inline: calc(var(--ts-space-quarter) * -1);\n`;
    componentsCSS += `  transition: ${tr('background-color')};\n`;
    componentsCSS += `  &:hover:not([aria-disabled="true"]) { @apply ts-bg-grayAlpha-100; }\n`;
    componentsCSS += `  &:active:not([aria-disabled="true"]) { @apply ts-bg-grayAlpha-200; }\n`;
    // El del paso actual queda (el foco no se pierde) pero no se ve como interactivo.
    componentsCSS += `  &[aria-disabled="true"] { @apply ts-cursor-default; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring; }\n`;
    componentsCSS += `  @media (forced-colors: active) { &:hover:not([aria-disabled="true"]) { outline: var(--ts-border-width-1) solid Highlight; } }\n`;
    componentsCSS += `}\n\n`;
    componentsCSS += `@utility ts-textarea {\n`;
    componentsCSS += `  @apply ts-flex ts-w-full ts-radius-md ts-transition-input;\n`;
    componentsCSS += `  ${FIELD_BG}\n`;
    componentsCSS += `  height: auto;\n`;
    componentsCSS += `  @apply ts-field-box;\n`;
    componentsCSS += `  &.size-sm { @apply ts-radius-md; & .ts-textarea-field { @apply ts-type-copy-14; padding-inline: var(--ts-textarea-px-sm); padding-block: var(--ts-textarea-py-sm); } }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} { @apply ts-radius-md; & .ts-textarea-field { @apply ts-type-copy-14; padding-inline: var(--ts-textarea-px-md); padding-block: var(--ts-textarea-py-md); } }\n`;
    componentsCSS += `  &.size-lg { @apply ts-radius-lg; & .ts-textarea-field { @apply ts-type-copy-16; padding-inline: var(--ts-textarea-px-lg); padding-block: var(--ts-textarea-py-lg); } }\n`;
    componentsCSS += densityOverride(['textarea-px', 'textarea-py']);
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} { ${fieldTone(name)} }\n`;
    });
    componentsCSS += `  &:has(.ts-textarea-field:user-invalid) { ${fieldTone('danger')} }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-disabled ts-bg-gray-100; & .ts-textarea-field { @apply ts-cursor-not-allowed; } }\n`;
    componentsCSS += `  &.auto-resize .ts-textarea-field { resize: none; field-sizing: content; height: var(--ts-textarea-h, auto); }\n`;
    componentsCSS += `  &.is-readonly { @apply ts-bg-gray-100; & .ts-textarea-field { @apply ts-cursor-default; } }\n`;
    componentsCSS += `  --ts-textarea-action: var(--ts-sizing-24);\n`;
    componentsCSS += `  --ts-textarea-edge: var(--ts-gap-quarter);\n`;
    componentsCSS += `  &.has-clear, &.is-loading, &:has(.ts-textarea-clear:not([hidden])) { position: relative; padding-inline-end: calc(var(--ts-textarea-action) + 2 * var(--ts-textarea-edge)); }\n`;
    componentsCSS += `  &.is-loading:is(.has-clear, :has(.ts-textarea-clear:not([hidden]))) { padding-inline-end: calc(2 * var(--ts-textarea-action) + 3 * var(--ts-textarea-edge)); }\n`;
    componentsCSS += `  & .ts-textarea-actions {\n`;
    componentsCSS += `    position: absolute; inset-block-start: var(--ts-textarea-edge); inset-inline-end: var(--ts-textarea-edge);\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-gap-quarter;\n`;
    componentsCSS += `    &:not(:has(> :not([hidden]))) { display: none; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & .ts-textarea-spinner {\n`;
    componentsCSS += `    @apply ts-inline-flex ts-items-center ts-justify-center ts-flex-shrink-0 ts-color-gray-500;\n`;
    componentsCSS += `    width: var(--ts-textarea-action); height: var(--ts-textarea-action);\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.resize-none .ts-textarea-field { resize: none; }\n`;
    componentsCSS += `  &.resize-horizontal, &.resize-both { overflow: hidden; & .ts-textarea-field { resize: none; } }\n`;
    componentsCSS += `  &.resize-horizontal { resize: horizontal; }\n`;
    componentsCSS += `  &.resize-both { resize: both; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-textarea-field {\n`;
    componentsCSS += `  @apply ts-outline-none ts-border-none ts-bg-transparent ts-appearance-none ts-w-full ts-min-w-0 ts-color-gray-1000 ts-font-inherit ts-tap-highlight-none ts-box-border ts-block;\n`;
    componentsCSS += `  resize: vertical;\n`;
    componentsCSS += `  &::placeholder { @apply ts-color-subtle; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-tag {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center ts-gap-quarter ts-select-none ts-whitespace-nowrap ts-font-sans ts-transition-colors ts-box-border ts-flex-shrink-0; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  border: var(--ts-border-width-1) solid var(--color-gray-200);\n`;
    componentsCSS += `  background-color: var(--color-gray-100);\n`;
    componentsCSS += `  color: var(--color-gray-700);\n`;
    componentsCSS += `  &.size-sm { height: var(--ts-tag-h-sm); padding-inline: var(--ts-tag-px-sm); @apply ts-text-12 ts-leading-none; }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} { height: var(--ts-tag-h-md); padding-inline: var(--ts-tag-px-md); @apply ts-text-12 ts-leading-none; }\n`;
    componentsCSS += `  &.size-lg { height: var(--ts-tag-h-lg); padding-inline: var(--ts-tag-px-lg); @apply ts-text-14 ts-leading-none; }\n`;
    componentsCSS += densityOverride(['tag-h', 'tag-px']);
    componentsCSS += `  &.shape-pill { @apply ts-radius-full; }\n`;
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} { background-color: var(--ts-color-${name}-bg); color: var(--ts-color-${name}-text); border-color: var(--ts-color-${name}-border); }\n`;
    });
    const tagUserVariants = Object.keys(userColors);
    tagUserVariants.forEach(name => {
        componentsCSS += `  &.variant-${name} { @apply ts-bg-${name}-100 ts-color-${name}-700; border-color: var(--color-${name}-200); }\n`;
    });
    componentsCSS += `  &.is-clickable { @apply ts-cursor-pointer; &:hover:not([aria-disabled="true"]) { @apply ts-bg-gray-200; } &:focus-visible { @apply ts-focus-ring; } }\n`;
    componentsCSS += `  & [data-tag-prefix] { @apply ts-flex ts-items-center ts-flex-shrink-0; }\n`;
    componentsCSS += `  --ts-control-h-xs: var(--ts-sizing-14);\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-banner {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-w-full ts-px-base ts-py-half ts-gap-half ts-type-copy-14;\n`;
    componentsCSS += `  border-bottom: var(--ts-border-width-1) solid var(--color-gray-200);\n`;
    componentsCSS += `  &.variant-default, &${SIN_VARIANTE} { @apply ts-bg-background-200 ts-color-copy; }\n`;
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} { background-color: var(--ts-color-${name}-bg); color: var(--ts-color-${name}-text); border-bottom-color: var(--ts-color-${name}-border); }\n`;
    });
    componentsCSS += `  &.is-sticky { @apply ts-sticky ts-top-0; z-index: var(--ts-z-banner); }\n`;
    componentsCSS += `  & [data-banner-icon]    { @apply ts-flex ts-flex-shrink-0 ts-items-center; }\n`;
    componentsCSS += `  &.variant-warning [data-banner-icon] { color: ${ICONO_AVISO}; }\n`;
    componentsCSS += `  & [data-banner-content] { @apply ts-flex ts-flex-1 ts-items-center ts-gap-half; }\n`;
    componentsCSS += `  & [data-banner-actions] { @apply ts-flex ts-items-center ts-gap-half ts-ms-auto; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-popover-root {\n`;
    componentsCSS += `  @apply ts-relative ts-inline-flex;\n`;
    componentsCSS += `  ${ANCHOR_ROOT}\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-popover {\n`;
    componentsCSS += `  @apply ts-absolute ts-material-menu ts-overflow-hidden ts-box-border; z-index: var(--ts-z-dropdown);\n`;
    componentsCSS += `  @apply ts-popover-reset; padding: 0;\n`;
    componentsCSS += `  &:has(> :is(.ts-calendar, .ts-datepicker-panel)) { @apply ts-p-half; }\n`;
    componentsCSS += `  &.placement-bottom-start { top: 100%; inset-inline-start: 0; @apply ts-mt-quarter; }\n`;
    componentsCSS += `  &.placement-bottom-end   { top: 100%; inset-inline-end: 0; @apply ts-mt-quarter; }\n`;
    componentsCSS += `  &.placement-bottom       { top: 100%; left: 50%; transform: translateX(-50%); @apply ts-mt-quarter; }\n`;
    componentsCSS += `  &.placement-top-start    { bottom: 100%; inset-inline-start: 0; @apply ts-mb-quarter; }\n`;
    componentsCSS += `  &.placement-top-end      { bottom: 100%; inset-inline-end: 0; @apply ts-mb-quarter; }\n`;
    componentsCSS += `  &.placement-top          { bottom: 100%; left: 50%; transform: translateX(-50%); @apply ts-mb-quarter; }\n`;
    componentsCSS += `  @supports (anchor-scope: all) {\n`;
    componentsCSS += `    &.is-anchored {\n`;
    componentsCSS += `      position-anchor: --ts-anchor;\n`;
    componentsCSS += `      position: fixed; inset: auto; transform: none; margin: var(--ts-space-quarter) 0; position-try-fallbacks: flip-block;\n`;
    // El panel ancho no pega al borde del viewport: el margen del lado donde se estira es el mismo de `floating.ts` (8 px) y
    // el panel no pasa de lo que queda de la zona de anclaje menos ese margen (los navegadores resuelven distinto el desborde).
    componentsCSS += `      &.placement-bottom-start { position-area: block-end span-inline-end; margin-inline-end: var(--ts-sizing-8); max-inline-size: calc(100% - var(--ts-sizing-8)); }\n`;
    componentsCSS += `      &.placement-bottom-end   { position-area: block-end span-inline-start; margin-inline-start: var(--ts-sizing-8); max-inline-size: calc(100% - var(--ts-sizing-8)); }\n`;
    componentsCSS += `      &.placement-bottom       { position-area: block-end; margin-inline: var(--ts-sizing-8); max-inline-size: calc(100% - var(--ts-sizing-8) * 2); }\n`;
    componentsCSS += `      &.placement-top-start    { position-area: block-start span-inline-end; margin-inline-end: var(--ts-sizing-8); max-inline-size: calc(100% - var(--ts-sizing-8)); }\n`;
    componentsCSS += `      &.placement-top-end      { position-area: block-start span-inline-start; margin-inline-start: var(--ts-sizing-8); max-inline-size: calc(100% - var(--ts-sizing-8)); }\n`;
    componentsCSS += `      &.placement-top          { position-area: block-start; margin-inline: var(--ts-sizing-8); max-inline-size: calc(100% - var(--ts-sizing-8) * 2); }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  ${OVERLAY_PLACED}\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-number-input {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-stretch ts-transition-input ts-overflow-hidden; ${RADIO_CONTROL('md')}\n`;
    componentsCSS += `  ${FIELD_BG}\n`;
    componentsCSS += `  @apply ts-field-box;\n`;
    componentsCSS += `  &.size-sm { height: var(--ts-control-h-sm); ${RADIO_CONTROL('md')} & .ts-number-input-field { @apply ts-text-14; } }\n`;
    componentsCSS += `  &.size-md, &${SIN_SM_LG} { height: var(--ts-control-h-md); ${RADIO_CONTROL('md')} & .ts-number-input-field { @apply ts-text-14; } }\n`;
    componentsCSS += `  &.size-lg { height: var(--ts-control-h-lg); ${RADIO_CONTROL('lg')} & .ts-number-input-field { @apply ts-text-16; } }\n`;
    componentsCSS += densityOverride(['control-h']);
    STATUS.forEach(name => {
        componentsCSS += `  &.variant-${name} { ${fieldTone(name)} }\n`;
    });
    componentsCSS += `  &.is-disabled { @apply ts-disabled; & * { @apply ts-cursor-not-allowed; } }\n`;
    componentsCSS += `  &.is-readonly {\n`;
    componentsCSS += `    @apply ts-bg-gray-100;\n`;
    componentsCSS += `    & .ts-number-input-field { @apply ts-cursor-default; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & .ts-number-input-prefix, & .ts-number-input-suffix {\n`;
    componentsCSS += `    @apply ts-flex ts-items-center ts-justify-center ts-select-none ts-flex-shrink-0 ts-bg-gray-100 ${AFFIX_COLOR} ${AFFIX_TEXT_14};\n`;
    componentsCSS += `    padding-inline: var(--ts-field-px-md);\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &.size-sm .ts-number-input-prefix, &.size-sm .ts-number-input-suffix { padding-inline: var(--ts-field-px-sm); }\n`;
    componentsCSS += `  &.size-lg .ts-number-input-prefix, &.size-lg .ts-number-input-suffix { @apply ${AFFIX_TEXT_16}; padding-inline: var(--ts-field-px-lg); }\n`;
    componentsCSS += `  & .ts-number-input-spinner {\n`;
    componentsCSS += `    @apply ts-inline-flex ts-items-center ts-justify-center ts-flex-shrink-0 ts-color-gray-500 ts-pe-quarter;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & [data-number-btn], & [data-ts-clear] { @apply ts-mx-quarter ts-flex-shrink-0 ts-self-center; }\n`;
    componentsCSS += `  &:not(:has([data-ts-number-step])) .ts-number-input-field { padding-inline-start: var(--ts-field-px-md); }\n`;
    componentsCSS += `  &:not(:has([data-ts-number-step], [data-ts-clear])) .ts-number-input-field { padding-inline-end: var(--ts-field-px-md); }\n`;
    componentsCSS += `  &.size-sm:not(:has([data-ts-number-step])) .ts-number-input-field { padding-inline-start: var(--ts-field-px-sm); }\n`;
    componentsCSS += `  &.size-sm:not(:has([data-ts-number-step], [data-ts-clear])) .ts-number-input-field { padding-inline-end: var(--ts-field-px-sm); }\n`;
    componentsCSS += `  &.size-lg:not(:has([data-ts-number-step])) .ts-number-input-field { padding-inline-start: var(--ts-field-px-lg); }\n`;
    componentsCSS += `  &.size-lg:not(:has([data-ts-number-step], [data-ts-clear])) .ts-number-input-field { padding-inline-end: var(--ts-field-px-lg); }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-number-input-field {\n`;
    componentsCSS += `  @apply ts-flex-1 ts-align-center ts-outline-none ts-border-none ts-bg-transparent ts-color-gray-1000 ts-font-inherit ts-tabular-nums ts-min-w-0;\n`;
    componentsCSS += `  -moz-appearance: textfield;\n`;
    componentsCSS += `  &::-webkit-outer-spin-button, &::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-number-input-step {\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-separator {\n`;
    componentsCSS += `  @apply ts-block ts-w-full ts-flex-shrink-0;\n`;
    componentsCSS += `  height: var(--ts-border-width-1);\n`;
    componentsCSS += `  background-color: var(--color-gray-200);\n`;
    componentsCSS += `  border: none;\n`;
    componentsCSS += `  &.vertical { @apply ts-w-auto ts-self-stretch; width: var(--ts-border-width-1); height: auto; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-separator-wrapper {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-half ts-w-full;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-separator-line {\n`;
    componentsCSS += `  @apply ts-flex-1 ts-flex-shrink-0;\n`;
    componentsCSS += `  height: var(--ts-border-width-1);\n`;
    componentsCSS += `  background-color: var(--color-gray-200);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-separator-label {\n`;
    componentsCSS += `  @apply ts-type-label-12 ts-color-subtle ts-whitespace-nowrap ts-select-none;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-code-block {\n`;
    componentsCSS += `  @apply ts-relative ts-radius-xl ts-bg-gray-100 ts-overflow-hidden ts-border-gray-200;\n`;
    componentsCSS += `  &.is-compact { @apply ts-radius-md; }\n`;
    componentsCSS += `  &.is-embedded { @apply ts-radius-none ts-bg-transparent; border: none; border-top: var(--ts-border-width-1) solid var(--color-gray-200); }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-code-header {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-between ts-px-base ts-py-half ts-border-separator ts-text-12 ts-color-subtle ts-select-none;\n`;
    componentsCSS += `  &.has-tabs {\n`;
    componentsCSS += `    @apply ts-items-stretch;\n`;
    componentsCSS += `    padding-block: 0;\n`;
    componentsCSS += `    & > .ts-button { @apply ts-self-center; }\n`;
    componentsCSS += `    & .ts-tabs { @apply ts-w-auto ts-min-w-0 ts-border-none; margin-block-end: calc(-1 * var(--ts-border-width-1)); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-code-content {\n`;
    componentsCSS += `  @apply ts-overflow-x-auto ts-p-base ts-font-mono ts-text-14 ts-leading-20 ts-color-copy;\n`;
    componentsCSS += `  tab-size: 2;\n`;
    // El navegador le pone `monospace` a `pre` y `code`: sin esto el bloque no usa la fuente del tema.
    componentsCSS += `  & :where(pre, code) { font-family: inherit; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring-inset; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-inline-code {\n`;
    componentsCSS += `  @apply ts-inline ts-font-mono ts-radius-md ts-bg-gray-100 ts-color-copy ts-px-quarter ts-break-words;\n`;
    componentsCSS += `  font-size: 0.9em;\n`;
    componentsCSS += `  border: var(--ts-bw, var(--ts-border-width-1)) solid var(--ts-color-highlight-strong);\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-toaster {\n`;
    componentsCSS += `  @apply ts-fixed ts-pointer-events-none ts-flex ts-flex-col ts-gap-none; z-index: var(--ts-z-toast);\n`;
    componentsCSS += `  & > [data-ts-toast-region] { @apply ts-flex ts-flex-col ts-gap-quarter; align-items: inherit; }\n`;
    componentsCSS += `  & > [data-ts-toast-region]:has(> .ts-toast) ~ [data-ts-toast-region]:has(> .ts-toast) { @apply ts-mt-quarter; }\n`;
    componentsCSS += `  &[popover] { inset: auto; margin: 0; padding: 0; border: 0; overflow: visible; width: auto; height: auto; background: transparent; color: inherit; }\n`;
    componentsCSS += `  &.position-top-right    { top: calc(var(--ts-toaster-offset, 0px) + var(--ts-sizing-16) + env(safe-area-inset-top, 0px)); right: calc(var(--ts-sizing-16) + env(safe-area-inset-right, 0px)); align-items: flex-end; }\n`;
    componentsCSS += `  &.position-top-left     { top: calc(var(--ts-toaster-offset, 0px) + var(--ts-sizing-16) + env(safe-area-inset-top, 0px)); left: calc(var(--ts-sizing-16) + env(safe-area-inset-left, 0px)); align-items: flex-start; }\n`;
    componentsCSS += `  &.position-top-center   { top: calc(var(--ts-toaster-offset, 0px) + var(--ts-sizing-16) + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); align-items: center; }\n`;
    componentsCSS += `  &.position-bottom-right { bottom: calc(var(--ts-toaster-offset, 0px) + var(--ts-sizing-16) + env(safe-area-inset-bottom, 0px)); right: calc(var(--ts-sizing-16) + env(safe-area-inset-right, 0px)); align-items: flex-end; }\n`;
    componentsCSS += `  &.position-bottom-left  { bottom: calc(var(--ts-toaster-offset, 0px) + var(--ts-sizing-16) + env(safe-area-inset-bottom, 0px)); left: calc(var(--ts-sizing-16) + env(safe-area-inset-left, 0px)); align-items: flex-start; }\n`;
    componentsCSS += `  &.position-bottom-center { bottom: calc(var(--ts-toaster-offset, 0px) + var(--ts-sizing-16) + env(safe-area-inset-bottom, 0px)); left: 50%; transform: translateX(-50%); align-items: center; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-toast {\n`;
    componentsCSS += `  @apply ts-flex ts-items-start ts-gap-half ts-material-menu ts-px-base ts-py-half ts-pointer-events-auto ts-color-copy ts-box-border;\n`;
    componentsCSS += `  min-width: calc(var(--ts-sizing-64) * 4);\n`;
    componentsCSS += `  max-width: calc(var(--ts-sizing-96) * 4);\n`;
    componentsCSS += `  & > .ts-button { @apply ts-flex-shrink-0; }\n`;
    componentsCSS += `  & > .ts-button.size-xs { margin-block-start: calc((var(--ts-control-h-sm) - var(--ts-control-h-xs)) / 2); }\n`;
    componentsCSS += `  border-inline-start-width: var(--ts-border-width-3);\n`;
    componentsCSS += `  border-inline-start-color: transparent;\n`;
    componentsCSS += `  &.variant-success { border-inline-start-color: var(--ts-color-success); }\n`;
    componentsCSS += `  &.variant-warning { border-inline-start-color: var(--ts-color-warning); }\n`;
    componentsCSS += `  &.variant-info    { border-inline-start-color: var(--ts-color-info);    }\n`;
    componentsCSS += `  &.variant-danger  { border-inline-start-color: var(--ts-color-danger);  }\n`;
    componentsCSS += `  & [data-toast-icon]  { @apply ts-flex ts-flex-shrink-0 ts-items-center; min-block-size: var(--ts-control-h-sm); }\n`;
    componentsCSS += `  &.variant-warning [data-toast-icon] { color: ${ICONO_AVISO}; }\n`;
    componentsCSS += `  & [data-toast-body]  { @apply ts-flex ts-flex-1 ts-flex-col; min-block-size: var(--ts-control-h-sm); }\n`;
    componentsCSS += `  & [data-toast-title] { @apply ts-type-label-14-strong; padding-block-start: calc((var(--ts-control-h-sm) - 1lh) / 2); }\n`;
    componentsCSS += `  & [data-toast-desc]  { @apply ts-type-copy-12 ts-color-subtle ts-mt-2; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@keyframes ts-dot-bounce { 0%, 80%, 100% { transform: scale(0.55); opacity: 0.35; } 40% { transform: scale(1); opacity: 1; } }\n\n`;
    componentsCSS += `@utility ts-loading-dots {\n`;
    componentsCSS += `  @apply ts-inline-flex ts-items-center;\n`;
    componentsCSS += `  gap: var(--ts-sizing-4);\n`;
    componentsCSS += `  & span {\n`;
    componentsCSS += `    @apply ts-block ts-radius-full ts-flex-shrink-0;\n`;
    componentsCSS += `    background: currentColor;\n`;
    componentsCSS += `    animation: ts-dot-bounce var(--ts-duration-loop-fast) var(--ts-ease-in-out) infinite;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  & span:nth-child(1) { animation-delay: calc(var(--ts-duration-loop-fast) * -4 / 15); }\n`;
    componentsCSS += `  & span:nth-child(2) { animation-delay: calc(var(--ts-duration-loop-fast) * -2 / 15); }\n`;
    componentsCSS += `  &.size-sm span { @apply ts-size-4; }\n`;
    componentsCSS += `  &.size-md span, &${SIN_SM_LG} span { @apply ts-size-6; }\n`;
    componentsCSS += `  &.size-lg span { @apply ts-size-8; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-link {\n`;
    componentsCSS += `  color: var(--color-gray-1000);\n`;
    componentsCSS += `  text-decoration: underline;\n`;
    componentsCSS += `  text-decoration-color: var(--color-gray-400);\n`;
    componentsCSS += `  text-underline-offset: var(--ts-sizing-2);\n`;
    componentsCSS += `  @apply ts-transition-colors ts-cursor-pointer;\n`;
    componentsCSS += `  &:hover { text-decoration-color: var(--color-gray-1000); }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring ts-radius-sm; }\n`;
    componentsCSS += `  &.variant-subtle { @apply ts-color-subtle; text-decoration-color: var(--color-gray-400); text-decoration-thickness: var(--ts-sizing-1); }\n`;
    componentsCSS += `  &.variant-subtle:hover { text-decoration-color: currentColor; @apply ts-color-copy; }\n`;
    componentsCSS += `  &.variant-subtle:focus-visible { @apply ts-color-copy; }\n`;
    componentsCSS += `  &.variant-none { text-decoration: none; &:hover { text-decoration: underline; text-decoration-color: var(--color-gray-400); } }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-disabled ts-pointer-events-none; }\n`;
    componentsCSS += `  /* Sin href es un <button>: el mismo aspecto que el <a>, sin lo que el navegador le pone a un botón */\n`;
    componentsCSS += `  &:is(button) { @apply ts-appearance-none ts-bg-transparent ts-border-none ts-p-none ts-m-none ts-font-inherit ts-align-start; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-collapsible {\n`;
    componentsCSS += `  @apply ts-block ts-w-full;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-collapsible-trigger {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-between ts-gap-half ts-w-full ts-py-half ts-px-0 ts-border-none ts-bg-transparent ts-cursor-pointer ts-font-sans ts-text-16 ts-weight-medium ts-color-heading ts-align-start ts-transition-colors;\n`;
    componentsCSS += `  &:hover:not(:disabled) { @apply ts-color-copy; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring; }\n`;
    componentsCSS += `  &:disabled, &[aria-disabled="true"] { @apply ts-disabled; }\n`;
    componentsCSS += `  &:is(summary) { list-style: none; &::-webkit-details-marker { display: none; } @media (forced-colors: active) { &, &:hover:not(:disabled) { color: ButtonText; } & [data-collapsible-icon] { color: ButtonText; } } }\n`;
    componentsCSS += `  details[open] > &:is(summary) [data-collapsible-icon] { @apply ts-rotate-180; }\n`;
    componentsCSS += `  & [data-collapsible-icon] { @apply ts-flex ts-flex-shrink-0 ts-color-subtle ts-transition-transform; }\n`;
    componentsCSS += `  &.is-open [data-collapsible-icon] { @apply ts-rotate-180; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-collapsible-content {\n`;
    componentsCSS += `  @apply ts-pb-half ts-color-subtle ts-type-copy-14;\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-context-menu {\n`;
    componentsCSS += `  @apply ts-fixed ts-material-menu ts-p-quarter ts-min-w-160 ts-flex ts-flex-col ts-gap-none ts-box-border; z-index: var(--ts-z-dropdown);\n`;
    componentsCSS += `  @apply ts-popover-reset;\n`;
    componentsCSS += `  ${OVERLAY_PLACED}\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-slider {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-w-full;\n`;
    componentsCSS += `  gap: var(--ts-sizing-4);\n`;
    componentsCSS += `  --ts-slider-thumb: var(--ts-sizing-16); --ts-slider-rail: var(--ts-sizing-4); --ts-slider-hit: var(--ts-sizing-24);\n`;
    componentsCSS += `  &.size-sm { --ts-slider-thumb: var(--ts-sizing-12); --ts-slider-rail: var(--ts-sizing-2); }\n`;
    componentsCSS += `  &.size-lg { --ts-slider-thumb: var(--ts-sizing-20); --ts-slider-rail: var(--ts-sizing-6); }\n`;
    // El texto del valor lleva su propia dirección (la de su primer carácter fuerte): en RTL, «6 px, Suave» no se desarma. El rango no: su texto ya aísla cada extremo y el orden inicio – fin sigue la dirección del documento.
    componentsCSS += `  &:not(.is-range) .ts-slider-value { unicode-bidi: plaintext; }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-opacity-50; & .ts-slider-track, & .ts-slider-range { @apply ts-cursor-not-allowed ts-pointer-events-none; } }\n`;
    componentsCSS += `  &.is-readonly { & .ts-slider-track, & .ts-slider-range { @apply ts-cursor-default ts-pointer-events-none; } }\n`;
    componentsCSS += `  &.is-vertical {\n`;
    componentsCSS += `    @apply ts-grid ts-w-fit; height: var(--ts-slider-length, var(--ts-sizing-160));\n`;
    componentsCSS += `    grid-template-columns: max-content max-content; grid-template-rows: auto minmax(0, 1fr); column-gap: var(--ts-sizing-8); justify-content: start;\n`;
    componentsCSS += `    & .ts-slider-header { grid-column: 1 / -1; }\n`;
    componentsCSS += `    & .ts-slider-track, & .ts-slider-range { grid-row: 2; grid-column: 1; justify-self: center; height: 100%; min-height: 0; }\n`;
    componentsCSS += `    & .ts-slider-track { writing-mode: vertical-lr; direction: rtl; width: var(--ts-slider-hit); margin-block: 0; }\n`;
    componentsCSS += `    & .ts-slider-track::-webkit-slider-runnable-track { background: linear-gradient(to top, var(--color-gray-1000) ${SLIDER_RELLENO}, var(--color-gray-200) ${SLIDER_RELLENO}); }\n`;
    componentsCSS += `    & .ts-slider-range { width: auto; min-block-size: 0; min-inline-size: var(--ts-slider-hit); }\n`;
    componentsCSS += `    & .ts-slider-range > .ts-slider-track { grid-row: 1; }\n`;
    componentsCSS += `    & .ts-slider-range > .ts-slider-track::-webkit-slider-runnable-track { background: transparent; }\n`;
    componentsCSS += `    & .ts-slider-range::before { inline-size: var(--ts-slider-rail); block-size: 100%; align-self: stretch; justify-self: center; background: linear-gradient(to top, var(--color-gray-200) var(--ts-slider-from, 0%), var(--color-gray-1000) var(--ts-slider-from, 0%), var(--color-gray-1000) var(--ts-slider-to, 0%), var(--color-gray-200) var(--ts-slider-to, 0%)); }\n`;
    componentsCSS += `    & .ts-slider-marks { grid-row: 2; grid-column: 2; flex-direction: column-reverse; align-items: flex-start; }\n`;
    componentsCSS += `    & .ts-slider-ticks { flex-direction: column-reverse; justify-self: center; align-self: stretch; inline-size: var(--ts-slider-rail); block-size: auto; margin: 0; padding-inline: 0; padding-block: calc((var(--ts-slider-thumb) - var(--ts-slider-tick)) / 2); }\n`;
    componentsCSS += `    & .ts-slider-ticks span { inline-size: calc(var(--ts-slider-rail) * 3); block-size: var(--ts-slider-tick); }\n`;
    componentsCSS += `    & > .ts-slider-ticks { grid-row: 2; grid-column: 1; }\n`;
    componentsCSS += `    @media (forced-colors: active) {\n`;
    componentsCSS += `      & .ts-slider-track::-webkit-slider-runnable-track { background: linear-gradient(to top, Highlight ${SLIDER_RELLENO}, GrayText ${SLIDER_RELLENO}); }\n`;
    componentsCSS += `      & .ts-slider-range > .ts-slider-track::-webkit-slider-runnable-track { background: transparent; }\n`;
    componentsCSS += `      & .ts-slider-range::before { background: linear-gradient(to top, GrayText var(--ts-slider-from, 0%), Highlight var(--ts-slider-from, 0%), Highlight var(--ts-slider-to, 0%), GrayText var(--ts-slider-to, 0%)); }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-slider-header {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-between ts-gap-half;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-slider-label { @apply ts-type-label-14-strong ts-color-heading; }\n`;
    componentsCSS += `@utility ts-slider-value { @apply ts-type-label-14-mono ts-color-subtle; }\n`;

    componentsCSS += `@utility ts-slider-track {\n`;
    componentsCSS += `  -webkit-appearance: none; appearance: none;\n`;
    componentsCSS += `  @apply ts-w-full ts-block ts-bg-transparent ts-cursor-pointer;\n`;
    componentsCSS += `  block-size: var(--ts-slider-hit); margin-block: calc((var(--ts-slider-rail) - var(--ts-slider-hit)) / 2);\n`;
    componentsCSS += `  ${ATTR_TIPADO} { @media (scripting: enabled) { --ts-slider-fill-reposo: clamp(0%, calc((attr(value type(<number>), calc((attr(min type(<number>), 0) + attr(max type(<number>), 100)) / 2)) - attr(min type(<number>), 0)) / max(attr(max type(<number>), 100) - attr(min type(<number>), 0), 0.000001) * 100%), 100%);  }}\n`;
    componentsCSS += `  /* WebKit track */\n`;
    componentsCSS += `  &::-webkit-slider-runnable-track { @apply ts-radius-full; block-size: var(--ts-slider-rail); background: linear-gradient(to right, var(--color-gray-1000) ${SLIDER_RELLENO}, var(--color-gray-200) ${SLIDER_RELLENO}); }\n`;
    componentsCSS += `  [dir="rtl"] &::-webkit-slider-runnable-track { background: linear-gradient(to left, var(--color-gray-1000) ${SLIDER_RELLENO}, var(--color-gray-200) ${SLIDER_RELLENO}); }\n`;
    componentsCSS += `  /* Firefox track */\n`;
    componentsCSS += `  &::-moz-range-track { @apply ts-radius-full; block-size: var(--ts-slider-rail); background: var(--color-gray-200); }\n`;
    componentsCSS += `  &::-moz-range-progress { @apply ts-radius-full; block-size: var(--ts-slider-rail); background: var(--color-gray-1000); }\n`;
    componentsCSS += `  /* WebKit thumb */\n`;
    componentsCSS += `  &::-webkit-slider-thumb {\n`;
    componentsCSS += `    -webkit-appearance: none; @apply ts-radius-full ts-transition-shadow;\n`;
    componentsCSS += `    width: var(--ts-slider-thumb); height: var(--ts-slider-thumb);\n`;
    componentsCSS += `    margin-block-start: calc((var(--ts-slider-rail) - var(--ts-slider-thumb)) / 2);\n`;
    componentsCSS += `    background: var(--color-background-100);\n`;
    componentsCSS += `    border: var(--ts-border-width-2) solid var(--color-gray-1000);\n`;
    componentsCSS += `    cursor: pointer;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  /* Firefox thumb */\n`;
    componentsCSS += `  &::-moz-range-thumb {\n`;
    componentsCSS += `    @apply ts-radius-full ts-transition-shadow;\n`;
    componentsCSS += `    width: var(--ts-slider-thumb); height: var(--ts-slider-thumb);\n`;
    componentsCSS += `    background: var(--color-background-100);\n`;
    componentsCSS += `    border: var(--ts-border-width-2) solid var(--color-gray-1000);\n`;
    componentsCSS += `    cursor: pointer;\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  &:hover:not(:disabled):not(:focus-visible)::-webkit-slider-thumb { box-shadow: 0 0 0 var(--ts-sizing-6) color-mix(in oklab, var(--color-gray-1000) 8%, transparent); }\n`;
    componentsCSS += `  &:hover:not(:disabled):not(:focus-visible)::-moz-range-thumb   { box-shadow: 0 0 0 var(--ts-sizing-6) color-mix(in oklab, var(--color-gray-1000) 8%, transparent); }\n`;
    componentsCSS += `  &:focus-visible { outline: none; }\n`;
    componentsCSS += `  &:focus-visible::-webkit-slider-thumb { @apply ts-focus-ring-thumb; }\n`;
    componentsCSS += `  &:focus-visible::-moz-range-thumb   { @apply ts-focus-ring-thumb; }\n`;
    componentsCSS += `  @media (forced-colors: active) {\n`;
    componentsCSS += `    &::-webkit-slider-runnable-track { forced-color-adjust: none; background: linear-gradient(to right, Highlight ${SLIDER_RELLENO}, GrayText ${SLIDER_RELLENO}); }\n`;
    componentsCSS += `    [dir="rtl"] &::-webkit-slider-runnable-track { background: linear-gradient(to left, Highlight ${SLIDER_RELLENO}, GrayText ${SLIDER_RELLENO}); }\n`;
    componentsCSS += `    &::-webkit-slider-thumb { background: Canvas; border-color: CanvasText; }\n`;
    componentsCSS += `    &::-moz-range-thumb { background: Canvas; border-color: CanvasText; }\n`;
    componentsCSS += `    &::-moz-range-track { forced-color-adjust: none; background: GrayText; }\n`;
    componentsCSS += `    &::-moz-range-progress { forced-color-adjust: none; background: Highlight; }\n`;
    componentsCSS += `    &:focus-visible { outline: var(--ts-border-width-2) solid Highlight; outline-offset: calc(var(--ts-sizing-4) * -1); }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-slider-range {\n`;
    componentsCSS += `  @apply ts-relative ts-grid ts-w-full ts-isolate ts-cursor-pointer; min-block-size: var(--ts-slider-thumb); touch-action: none;\n`;
    componentsCSS += `  &::before {\n`;
    componentsCSS += `    content: ''; grid-area: 1 / 1; align-self: center; @apply ts-radius-full; block-size: var(--ts-slider-rail);\n`;
    componentsCSS += `    background: linear-gradient(to right, var(--color-gray-200) var(--ts-slider-from, 0%), var(--color-gray-1000) var(--ts-slider-from, 0%), var(--color-gray-1000) var(--ts-slider-to, 0%), var(--color-gray-200) var(--ts-slider-to, 0%));\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  [dir="rtl"] &::before { background: linear-gradient(to left, var(--color-gray-200) var(--ts-slider-from, 0%), var(--color-gray-1000) var(--ts-slider-from, 0%), var(--color-gray-1000) var(--ts-slider-to, 0%), var(--color-gray-200) var(--ts-slider-to, 0%)); }\n`;
    componentsCSS += `  & > .ts-slider-track { grid-area: 1 / 1; align-self: center; pointer-events: none; }\n`;
    componentsCSS += `  & > .ts-slider-track::-webkit-slider-runnable-track, [dir="rtl"] & > .ts-slider-track::-webkit-slider-runnable-track { background: transparent; }\n`;
    componentsCSS += `  & > .ts-slider-track::-webkit-slider-thumb { pointer-events: auto; }\n`;
    componentsCSS += `  & > .ts-slider-track::-moz-range-thumb { pointer-events: auto; }\n`;
    componentsCSS += `  & > .ts-slider-track::-moz-range-track, & > .ts-slider-track::-moz-range-progress { background: transparent; }\n`;
    componentsCSS += `  &.is-top-start > .ts-slider-track.is-start { order: 1; }\n`;
    componentsCSS += `  & > .ts-slider-track:focus-visible { order: 2; }\n`;
    componentsCSS += `  @media (forced-colors: active) {\n`;
    componentsCSS += `    &::before { forced-color-adjust: none; background: linear-gradient(to right, GrayText var(--ts-slider-from, 0%), Highlight var(--ts-slider-from, 0%), Highlight var(--ts-slider-to, 0%), GrayText var(--ts-slider-to, 0%)); }\n`;
    componentsCSS += `    [dir="rtl"] &::before { background: linear-gradient(to left, GrayText var(--ts-slider-from, 0%), Highlight var(--ts-slider-from, 0%), Highlight var(--ts-slider-to, 0%), GrayText var(--ts-slider-to, 0%)); }\n`;
    componentsCSS += `    & > .ts-slider-track::-webkit-slider-runnable-track, [dir="rtl"] & > .ts-slider-track::-webkit-slider-runnable-track { background: transparent; }\n`;
    componentsCSS += `    & > .ts-slider-track::-moz-range-track, & > .ts-slider-track::-moz-range-progress { background: transparent; }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    // Marcas por parada: una raya por parada, repartidas de centro a centro de manija (space-between + el medio ancho de la
    // manija de relleno), sobresalen del riel por arriba y por abajo. Van ANTES del input en el DOM: la manija y el riel nativo las tapan.
    componentsCSS += `@utility ts-slider-ticks {\n`;
    componentsCSS += `  @apply ts-flex ts-justify-between ts-items-center ts-pointer-events-none;\n`;
    componentsCSS += `  --ts-slider-tick: var(--ts-sizing-2);\n`;
    componentsCSS += `  block-size: var(--ts-slider-rail); margin-block-end: calc((var(--ts-slider-rail) + var(--ts-sizing-4)) * -1);\n`;
    componentsCSS += `  padding-inline: calc((var(--ts-slider-thumb) - var(--ts-slider-tick)) / 2);\n`;
    componentsCSS += `  & span { @apply ts-radius-full; flex: none; inline-size: var(--ts-slider-tick); block-size: calc(var(--ts-slider-rail) * 3); background: var(--color-gray-600); }\n`;
    componentsCSS += `  .ts-slider-range > & { grid-area: 1 / 1; align-self: center; margin-block: 0; order: -1; }\n`;
    componentsCSS += `  @media (forced-colors: active) { & span { forced-color-adjust: none; background: GrayText; } }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-slider-marks {\n`;
    componentsCSS += `  @apply ts-flex ts-justify-between;\n`;
    componentsCSS += `  & span { @apply ts-type-label-12-mono ts-color-subtle; unicode-bidi: plaintext; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-file-upload {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-w-full;\n`;
    componentsCSS += `  gap: var(--ts-sizing-6);\n`;
    componentsCSS += `  &.is-disabled { @apply ts-opacity-50 ts-pointer-events-none; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-file-upload-zone {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col ts-items-center ts-justify-center ts-align-center ts-radius-lg ts-cursor-pointer ts-transition-colors;\n`;
    componentsCSS += `  padding: var(--ts-sizing-48) var(--ts-sizing-24);\n`;
    componentsCSS += `  gap: var(--ts-sizing-8);\n`;
    componentsCSS += `  @apply ts-border-1 ts-border-gray-400 ts-border-dashed;\n`;
    componentsCSS += `  background-color: var(--color-background-200);\n`;
    componentsCSS += `  &:hover, &.is-dragging { border-color: var(--color-gray-1000); background-color: var(--color-gray-100); }\n`;
    componentsCSS += `  &.has-error { border-color: var(--color-danger-500); }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-file-upload-icon {\n`;
    componentsCSS += `  @apply ts-color-subtle;\n`;
    componentsCSS += `  margin-bottom: var(--ts-sizing-4);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-file-upload-title { @apply ts-type-label-14-strong ts-color-heading; }\n`;
    componentsCSS += `@utility ts-file-upload-hint  { @apply ts-type-copy-12 ts-color-subtle; }\n`;
    componentsCSS += `@utility ts-file-upload-list {\n`;
    componentsCSS += `  @apply ts-flex ts-flex-col;\n`;
    componentsCSS += `  gap: var(--ts-sizing-4);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-file-upload-item {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-gap-half ts-radius-md ts-material-medium;\n`;
    componentsCSS += `  padding: var(--ts-sizing-8) var(--ts-sizing-12);\n`;
    componentsCSS += `  & [data-file-info] { @apply ts-flex ts-flex-col ts-flex-1 ts-min-w-0; gap: var(--ts-sizing-1); }\n`;
    componentsCSS += `  & [data-file-name] { @apply ts-type-label-14-strong ts-color-heading ts-truncate; }\n`;
    componentsCSS += `  & [data-file-size] { @apply ts-type-copy-12 ts-color-subtle; }\n`;
    componentsCSS += `  & [data-file-error] { @apply ts-type-copy-12 ts-color-danger; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-table-wrapper {\n`;
    componentsCSS += `  @apply ts-w-full ts-overflow-x-auto ts-radius-lg;\n`;
    componentsCSS += `  border: var(--ts-border-width-1) solid var(--color-gray-200);\n`;
    componentsCSS += `  &.is-external-scroll { overflow: visible; }\n`;
    componentsCSS += `  &:focus-visible { @apply ts-focus-ring-inset; }\n`;
    componentsCSS += `  &.is-virtualized { max-height: var(--ts-table-max-h, none); overflow-y: auto; }\n`;
    componentsCSS += `  &.is-virtualized .ts-table-row { height: var(--ts-table-row-h); }\n`;
    componentsCSS += `  &.is-compact .ts-table-th, .ts-compact &:not(.is-comfortable) .ts-table-th, .ts-density-compact &:not(.is-comfortable) .ts-table-th { padding: var(--ts-sizing-6) var(--ts-sizing-12); }\n`;
    componentsCSS += `  &.is-compact .ts-table-td, .ts-compact &:not(.is-comfortable) .ts-table-td, .ts-density-compact &:not(.is-comfortable) .ts-table-td { padding: var(--ts-sizing-8) var(--ts-sizing-12); }\n`;
    componentsCSS += `  &.is-striped .ts-table-row:nth-child(even) { background-color: var(--color-background-200); }\n`;
    componentsCSS += `  &.is-sticky thead { @apply ts-sticky ts-top-0; background-color: var(--color-background-100); z-index: var(--ts-z-sticky); }\n`;
    componentsCSS += `  &.is-responsive { container-type: inline-size;\n`;
    componentsCSS += `    @container (width < ${scales.containers.sm}) {\n`;
    componentsCSS += `      & .ts-table, & thead, & tbody, & tr, & td { display: block; width: 100%; }\n`;
    componentsCSS += `      & thead { @apply ts-sr-only; }\n`;
    componentsCSS += `      & .ts-table-row { padding: var(--ts-sizing-12) var(--ts-sizing-16); border-bottom: var(--ts-border-width-1) solid var(--color-gray-200); }\n`;
    componentsCSS += `      & .ts-table-row:last-child { border-bottom: none; }\n`;
    componentsCSS += `      & .ts-table-td { display: flex; justify-content: space-between; align-items: baseline; gap: var(--ts-sizing-16); padding: var(--ts-sizing-4) 0; border-bottom: none; text-align: left; }\n`;
    componentsCSS += `      & .ts-table-td[data-label]::before { content: attr(data-label); @apply ts-type-label-12 ts-weight-semibold ts-color-subtle; margin-right: var(--ts-sizing-16); flex-shrink: 0; }\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-table {\n`;
    componentsCSS += `  @apply ts-w-full;\n`;
    componentsCSS += `  border-collapse: collapse;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-table-header { @apply ts-w-full; }\n`;
    componentsCSS += `@utility ts-table-th {\n`;
    componentsCSS += `  @apply ts-type-label-12 ts-weight-semibold ts-color-subtle ts-align-start;\n`;
    componentsCSS += `  white-space: nowrap;\n`;
    componentsCSS += `  padding: var(--ts-sizing-10) var(--ts-sizing-12);\n`;
    componentsCSS += `  border-bottom: var(--ts-border-width-1) solid var(--color-gray-200);\n`;
    componentsCSS += `  &.is-sortable { @apply ts-cursor-pointer ts-transition-colors; -webkit-user-select: none; user-select: none; &:hover { @apply ts-color-heading; } &:focus-visible { @apply ts-focus-ring-inset; } }\n`;
    componentsCSS += `  &.align-center { @apply ts-align-center; & .ts-table-th-content { justify-content: center; } }\n`;
    componentsCSS += `  &.align-right  { @apply ts-align-end;  & .ts-table-th-content { justify-content: flex-end; } }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-table-th-content {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center;\n`;
    componentsCSS += `  gap: var(--ts-sizing-4);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-table-body {\n`;
    componentsCSS += `  @apply ts-w-full;\n`;
    componentsCSS += `  &.is-padded { padding-block: var(--ts-table-pad-start, 0px) var(--ts-table-pad-end, 0px); }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-table-row {\n`;
    componentsCSS += `  @apply ts-transition-colors;\n`;
    componentsCSS += `  &.is-clickable { @apply ts-cursor-pointer; &:hover { background-color: var(--color-background-200); } }\n`;
    componentsCSS += `  &.is-selected  { background-color: color-mix(in oklab, var(--color-gray-1000) 5%, transparent); }\n`;
    componentsCSS += `  &:last-child .ts-table-td { border-bottom: none; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-table-td {\n`;
    componentsCSS += `  @apply ts-type-copy-14 ts-color-copy;\n`;
    componentsCSS += `  padding: var(--ts-sizing-12);\n`;
    componentsCSS += `  border-bottom: var(--ts-border-width-1) solid var(--color-gray-100);\n`;
    componentsCSS += `  vertical-align: middle;\n`;
    componentsCSS += `  &.align-center { @apply ts-align-center; }\n`;
    componentsCSS += `  &.align-right  { @apply ts-align-end; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-table-empty {\n`;
    componentsCSS += `  & > td { padding: 0; }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-table-spacer {\n`;
    componentsCSS += `  & > td { padding: 0; border: 0; }\n`;
    componentsCSS += `  &.is-start { height: var(--ts-table-pad-start, 0px); }\n`;
    componentsCSS += `  &.is-end { height: var(--ts-table-pad-end, 0px); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-command-overlay {\n`;
    componentsCSS += `  @apply ts-fixed ts-inset-0; z-index: var(--ts-z-overlay);\n`;
    componentsCSS += `  @apply ts-bg-overlay-200;\n`;
    componentsCSS += `  -webkit-backdrop-filter: blur(var(--ts-blur-sm)); backdrop-filter: blur(var(--ts-blur-sm));\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-command {\n`;
    componentsCSS += `  @apply ts-fixed ts-flex ts-flex-col ts-overflow-hidden ts-material-menu ts-radius-xl;\n`;
    componentsCSS += `  border: 0; padding: 0;\n`;
    componentsCSS += `  z-index: var(--ts-z-dialog);\n`;
    componentsCSS += `  left: 50%; top: 20%; transform: translateX(-50%);\n`;
    componentsCSS += `  right: auto; margin: 0; max-width: none;\n`;
    componentsCSS += `  width: min(calc(var(--ts-sizing-128) * 4), calc(100vw - var(--ts-sizing-32)));\n`;
    componentsCSS += `  max-height: calc(100vh - var(--ts-sizing-64));\n`;
    componentsCSS += `  &:is(dialog):not([open]) { display: none; }\n`;
    componentsCSS += `  &::backdrop { background-color: var(--color-overlay-100); -webkit-backdrop-filter: blur(var(--ts-blur-sm)); backdrop-filter: blur(var(--ts-blur-sm)); transition: ${tr('background-color', 'fast', 'out')}; }\n`;
    // La entrada (baja media unidad y aparece; el fondo se funde) va por CSS, sin JS.
    componentsCSS += `  transition: ${tr('opacity', 'base', 'out')}, ${tr('transform', 'base', 'out')};\n`;
    componentsCSS += `  @starting-style {\n`;
    componentsCSS += `    &[open] { opacity: 0; transform: translate(-50%, calc(var(--ts-space-half) * -1)); }\n`;
    componentsCSS += `    &[open]::backdrop { background-color: transparent; }\n`;
    componentsCSS += `  }\n`;
    // El mismo bloqueo de scroll que el Modal: es un `<dialog>` abierto con showModal().
    componentsCSS += `  :root:has(&:modal) { overflow: hidden; scrollbar-gutter: stable; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-command-input-wrapper {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-flex-shrink-0;\n`;
    componentsCSS += `  gap: var(--ts-sizing-8);\n`;
    componentsCSS += `  padding: var(--ts-sizing-12) var(--ts-sizing-16);\n`;
    componentsCSS += `  border-bottom: var(--ts-border-width-1) solid var(--color-gray-200);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-command-list {\n`;
    componentsCSS += `  @apply ts-overflow-y-auto ts-flex ts-flex-col;\n`;
    componentsCSS += `  padding: var(--ts-sizing-4) 0;\n`;
    componentsCSS += `  max-height: calc(var(--ts-sizing-64) * 5);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-command-group-label {\n`;
    componentsCSS += `  @apply ts-type-label-12-strong ts-color-subtle;\n`;
    componentsCSS += `  padding: var(--ts-sizing-8) var(--ts-sizing-16) var(--ts-sizing-4);\n`;
    componentsCSS += `  letter-spacing: 0.05em;\n`;
    componentsCSS += `  text-transform: uppercase;\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-command-item {\n`;
    componentsCSS += `  @apply ts-option-row ts-flex ts-items-center ts-align-start ts-transition-colors;\n`;
    componentsCSS += `  ${RADIO_INTERNO('xl', 'var(--ts-sizing-4)')}\n`;
    componentsCSS += `  gap: var(--ts-sizing-8);\n`;
    componentsCSS += `  margin-inline: var(--ts-sizing-4);\n`;
    componentsCSS += `  width: calc(100% - var(--ts-sizing-8));\n`;
    componentsCSS += `  @apply ts-color-copy;\n`;
    componentsCSS += `  &.is-focused { @apply ts-bg-highlight; }\n`;
    componentsCSS += `  &.is-disabled { @apply ts-disabled; }\n`;
    componentsCSS += `  & [data-cmd-icon] { @apply ts-color-subtle ts-flex-shrink-0; }\n`;
    componentsCSS += `  & [data-cmd-text] { @apply ts-flex-1 ts-min-w-0 ts-flex ts-flex-col; gap: var(--ts-sizing-2); }\n`;
    componentsCSS += `  & [data-cmd-label] { @apply ts-type-copy-14 ts-color-heading ts-align-start ts-truncate; }\n`;
    componentsCSS += `  & [data-cmd-desc]  { @apply ts-type-copy-12 ts-color-subtle ts-truncate; }\n`;
    componentsCSS += `  & [data-cmd-shortcut] { @apply ts-flex ts-items-center ts-flex-shrink-0; gap: var(--ts-sizing-2); }\n`;
    // Dato al final de la fila (meta), como en ts-select-option: no se encoge, una línea, como máximo la mitad del ancho, siempre en la
    // primera línea de la etiqueta (el bloque de texto sube con él); con atajo, el atajo va último.
    componentsCSS += `  & [data-cmd-meta] { @apply ts-flex-shrink-0 ts-self-start ts-type-copy-14 ts-weight-normal ts-color-subtle ts-tabular-nums ts-truncate; max-width: 50%; }\n`;
    componentsCSS += `  &:has(> [data-cmd-meta]) > [data-cmd-text] { @apply ts-self-start; }\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-command-mark {\n`;
    componentsCSS += `  background: transparent;\n`;
    componentsCSS += `  color: var(--color-gray-1000);\n`;
    componentsCSS += `  font-weight: 600;\n`;
    componentsCSS += `  text-decoration: underline;\n`;
    componentsCSS += `  text-decoration-color: var(--color-gray-400);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-command-empty {\n`;
    componentsCSS += `  @apply ts-type-copy-14 ts-color-subtle ts-align-center;\n`;
    componentsCSS += `  padding: var(--ts-sizing-32) var(--ts-sizing-24);\n`;
    componentsCSS += `}\n`;
    componentsCSS += `@utility ts-command-footer {\n`;
    componentsCSS += `  @apply ts-flex ts-items-center ts-justify-end ts-flex-shrink-0;\n`;
    componentsCSS += `  gap: var(--ts-sizing-16);\n`;
    componentsCSS += `  padding: var(--ts-sizing-8) var(--ts-sizing-16);\n`;
    componentsCSS += `  border-top: var(--ts-border-width-1) solid var(--color-gray-200);\n`;
    componentsCSS += `  @apply ts-type-copy-12 ts-color-subtle;\n`;
    componentsCSS += `  & span { @apply ts-flex ts-items-center; gap: var(--ts-sizing-4); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-card-radius {\n`;
    componentsCSS += `  --ts-card-radius: var(--ts-radius-xl);\n`;
    componentsCSS += `  border-radius: var(--ts-card-radius);\n`;
    componentsCSS += `  ${FORMA_ESQUINA}\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-card-inset-radius {\n`;
    componentsCSS += `  border-radius: max(0px, calc(var(--ts-card-radius) - var(--ts-card-padding, 0px) + var(--ts-border-width-1)));\n`;
    componentsCSS += `  ${FORMA_ESQUINA}\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-card {\n`;
    componentsCSS += `  @apply ts-relative ts-overflow-hidden;\n`;
    componentsCSS += `  --ts-card-radius: var(--ts-radius-xl);\n`;
    componentsCSS += `  --ts-card-padding: 0px;\n`;
    componentsCSS += `  border-radius: var(--ts-card-radius);\n`;
    componentsCSS += `  ${FORMA_ESQUINA}\n`;
    componentsCSS += `  isolation: isolate;\n`;
    componentsCSS += `  transform: translateZ(0);\n`;
    componentsCSS += `  backface-visibility: hidden;\n\n`;
    componentsCSS += `  /* Variants — ts-material-medium define ts-radius-xl = mismo token que --ts-card-radius */\n`;
    componentsCSS += `  &.variant-default, &${SIN_VARIANTE} { @apply ts-material-medium; }\n`;
    componentsCSS += `  &.variant-outline { @apply ts-bg-transparent ts-border-gray-200; }\n`;
    componentsCSS += `  &.variant-ghost   { @apply ts-bg-transparent; }\n\n`;
    componentsCSS += `  /* Padding — actualiza --ts-card-padding que ts-card-inset-radius hereda */\n`;
    componentsCSS += `  &.padding-none { padding: 0px;                  --ts-card-padding: 0px; }\n`;
    componentsCSS += `  &.padding-xs   { padding: var(--ts-sizing-8);   --ts-card-padding: var(--ts-sizing-8); }\n`;
    componentsCSS += `  &.padding-sm   { padding: var(--_card-pad-sm, var(--ts-sizing-12)); --ts-card-padding: var(--_card-pad-sm, var(--ts-sizing-12)); }\n`;
    componentsCSS += `  &.padding-md   { padding: var(--_card-pad-md, var(--ts-sizing-20)); --ts-card-padding: var(--_card-pad-md, var(--ts-sizing-20)); }\n`;
    componentsCSS += `  &.padding-lg   { padding: var(--_card-pad-lg, var(--ts-sizing-32)); --ts-card-padding: var(--_card-pad-lg, var(--ts-sizing-32)); }\n\n`;
    componentsCSS += `  /* Link mode */\n`;
    componentsCSS += `  &.is-link {\n`;
    componentsCSS += `    @apply ts-block ts-no-underline ts-cursor-pointer;\n`;
    componentsCSS += `    transition: ${tr('box-shadow', 'slower', 'out')};\n`;
    componentsCSS += `    &:hover { @apply ts-shadow-lg; }\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  /* Spotlight — sigue al mouse, funciona standalone y en CardGrid */\n`;
    componentsCSS += `  & [data-card-spotlight] {\n`;
    componentsCSS += `    @apply ts-absolute ts-inset-0 ts-pointer-events-none ts-opacity-0; z-index: var(--ts-z-glow);\n`;
    componentsCSS += `    transition: ${tr('opacity', 'slower')};\n`;
    componentsCSS += `    will-change: opacity;\n`;
    componentsCSS += `    background: radial-gradient(\n`;
    componentsCSS += `      800px circle at\n`;
    componentsCSS += `      calc(var(--ts-spotlight-grid-x, var(--ts-spotlight-x, 50%)) - var(--ts-spotlight-offset-x, 0px))\n`;
    componentsCSS += `      calc(var(--ts-spotlight-grid-y, var(--ts-spotlight-y, 50%)) - var(--ts-spotlight-offset-y, 0px)),\n`;
    componentsCSS += `      var(--ts-spotlight-color),\n`;
    componentsCSS += `      transparent 40%\n`;
    componentsCSS += `    );\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `  /* Standalone: solo la card hovered */\n`;
    componentsCSS += `  &.has-glow:hover [data-card-spotlight] { @apply ts-opacity-100; }\n`;
    componentsCSS += `  /* En grilla: todas las cards visibles cuando el mouse está en la grilla */\n`;
    componentsCSS += `  [data-card-grid]:hover &.has-glow [data-card-spotlight] { @apply ts-opacity-100; }\n\n`;
    componentsCSS += `  /* Stacking: media detrás del contenido para que mix-blend-mode no afecte el texto */\n`;
    componentsCSS += `  & > .ts-card-media { position: relative; z-index: var(--ts-z-base); }\n`;
    componentsCSS += `  & > *:not(.ts-card-media):not([data-card-spotlight]) { position: relative; z-index: var(--ts-z-raised); }\n\n`;
    componentsCSS += `  /* Ambilight y grayscale — el hover se dispara desde el card */\n`;
    componentsCSS += `  &:hover .ts-card-media.has-ambilight [data-card-ambilight] { opacity: 1; animation: ts-ambilight-pulse var(--ts-duration-loop-slow) var(--ts-ease-in-out) infinite; }\n`;
    componentsCSS += `  &:hover .ts-card-media.has-grayscale [data-card-image] { filter: grayscale(0); }\n`;
    componentsCSS += `}\n\n`;

    componentsCSS += `@utility ts-card-media {\n`;
    componentsCSS += `  @apply ts-relative;\n`;
    componentsCSS += `  border-radius: max(0px, calc(var(--ts-card-radius) - var(--ts-card-padding, 0px) + var(--ts-border-width-1)));\n`;
    componentsCSS += `  ${FORMA_ESQUINA}\n`;
    componentsCSS += `  /* Sin ts-overflow-hidden: el ambilight debe sangrar hacia el padding del card al escalar */\n\n`;
    componentsCSS += `  /* Aspect ratios */\n`;
    componentsCSS += `  &.aspect-16\\/9  { aspect-ratio: 16 / 9; }\n`;
    componentsCSS += `  &.aspect-4\\/3   { aspect-ratio: 4 / 3; }\n`;
    componentsCSS += `  &.aspect-1\\/1   { aspect-ratio: 1 / 1; }\n`;
    componentsCSS += `  &.aspect-16\\/10 { aspect-ratio: 16 / 10; }\n`;
    componentsCSS += `  /* Ratio numérico: llega por --ts-aspect-ratio (desde data-ts-ratio o por CSSOM) */\n`;
    componentsCSS += `  &[data-ts-ratio] { aspect-ratio: var(--ts-aspect-ratio, var(--ts-aspect-ratio-reposo, 16 / 9)); }\n`;
    componentsCSS += `  ${ATTR_TIPADO} { &[data-ts-ratio] { --ts-aspect-ratio-reposo: attr(data-ts-ratio type(<number>), 16 / 9); } }\n\n`;
    componentsCSS += `  /* Imagen principal — máscara propia para clip sin overflow en el contenedor */\n`;
    componentsCSS += `  & [data-card-image] {\n`;
    componentsCSS += `    @apply ts-absolute ts-inset-0 ts-w-full ts-h-full ts-object-cover;\n`;
    componentsCSS += `    border-radius: inherit;\n`;
    componentsCSS += `    corner-shape: inherit;\n`;
    componentsCSS += `    z-index: var(--ts-z-raised);\n`;
    componentsCSS += `    transform: translateZ(0);\n`;
    componentsCSS += `    -webkit-mask-image: -webkit-radial-gradient(white, black);\n`;
    componentsCSS += `    mask-image: radial-gradient(white, black);\n`;
    componentsCSS += `    transition: ${tr('filter', 'slower', 'out')};\n`;
    componentsCSS += `    will-change: filter;\n`;
    componentsCSS += `  }\n\n`;
    componentsCSS += `  &.has-grayscale [data-card-image] { filter: grayscale(1); }\n\n`;
    componentsCSS += `  /* Ambilight — sin máscara propia, sangra hacia el padding del card al hacer scale(1.1) */\n`;
    componentsCSS += `  & [data-card-ambilight] {\n`;
    componentsCSS += `    @apply ts-absolute ts-inset-0 ts-pointer-events-none; z-index: var(--ts-z-base);\n`;
    componentsCSS += `    mix-blend-mode: screen;\n`;
    componentsCSS += `    opacity: 0;\n`;
    componentsCSS += `    transform: scale(1);\n`;
    componentsCSS += `    transition: ${tr('transform', 'slower', 'out')}, ${tr('opacity', 'slower')};\n`;
    componentsCSS += `    will-change: transform, opacity;\n`;
    componentsCSS += `    & img {\n`;
    componentsCSS += `      @apply ts-w-full ts-h-full ts-object-cover;\n`;
    componentsCSS += `      filter: blur(var(--ts-blur-xl)) saturate(6);\n`;
    componentsCSS += `      will-change: filter;\n`;
    componentsCSS += `    }\n`;
    componentsCSS += `  }\n`;
    componentsCSS += `}\n\n`;

    return contrastMode === 'off' ? componentsCSS : componentesMasContraste(componentsCSS);
}
