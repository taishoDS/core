// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { MEDIA_MAS } from '../lib/theme/modo-contraste';

const mas = (cuerpo: string) => `@media ${MEDIA_MAS} { ${cuerpo} }`;

/** Un tramo del CSS de los componentes que debe aparecer una sola vez: si el original cambia y deja de coincidir, falla el build y no se pierde en silencio. */
function agregar(css: string, tramo: string, despues: string): string {
    if (css.split(tramo).length !== 2) throw new Error(`[TaishoDS] más contraste: no se encontró (o está repetido) el tramo ${JSON.stringify(tramo)} de los componentes.`);
    return css.replace(tramo, () => tramo + despues);
}

/**
 * Más contraste en los componentes (`prefers-contrast: more`): lo que cambia sin ser un token. Texto e íconos con un gris fijo que no
 * llega a 7:1 (`gray-500`, `gray-600`, `gray-700`) pasan a `gray-800`; el hover de las pestañas pasa a `copy`; el anillo del Badge
 * sutil, el de los botones secundarios y el de la pestaña activa de Tabs secondary sube a 3:1 (`gray-600`); los links se subrayan
 * con el color del texto, también la variante `subtle` en reposo.
 */
export function componentesMasContraste(css: string): string {
    const texto = mas('color: var(--ts-color-subtle);');
    // Un deshabilitado no cambia (WCAG lo exime): las líneas de `disabled` quedan como están.
    let salida = css.split('\n').map((linea) => (/disabled/.test(linea) ? linea : linea
        .replace(/(@apply [^;\n]*\bts-color-gray-(?:500|600|700)\b[^;\n]*;)/g, (m) => `${m} ${texto}`)
        .replace(/(?<![-\w])(color: var\(--color-gray-(?:500|600|700)\);)/g, (m) => `${m} ${texto}`))).join('\n');
    salida = agregar(salida, '        @apply ts-color-gray-800;\n', `        ${mas('color: var(--ts-color-copy);')}\n`);
    salida = agregar(salida, '      @apply ts-bg-gray-100 ts-color-gray-1000 ts-ring-gray-300;\n', `      ${mas('--ts-ring-c: var(--color-gray-600);')}\n`);
    salida = agregar(salida, '    @apply ts-material-small ts-color-gray-1000;\n', `    ${mas('--ts-material-border: var(--color-gray-600);')}\n`);
    salida = agregar(salida, '        @apply ts-material-small ts-color-copy;\n', `        ${mas('--ts-material-border: var(--color-gray-600);')}\n`);
    salida = agregar(salida, '  text-decoration-color: var(--color-gray-400);\n  text-underline-offset: var(--ts-sizing-2);\n', `  ${mas('text-decoration-color: currentColor;')}\n`);
    salida = agregar(salida, '  &.variant-subtle { @apply ts-color-subtle; text-decoration-color: var(--color-gray-400); text-decoration-thickness: var(--ts-sizing-1); }\n', `  &.variant-subtle { ${mas('text-decoration-color: currentColor;')} }\n`);
    // Placeholder: el primer gris que llega a 7:1 contra el fondo del campo (`--ts-color-placeholder`, lo elige el motor), no el del texto sutil.
    let cuantos = 0;
    salida = salida.replace(/(&(?:\.is-)?(?:::)?placeholder(?: \.ts-datepicker-value)? \{ @apply ts-color-subtle;) \}/g, (_m, antes) => { cuantos++; return `${antes} ${mas('color: var(--ts-color-placeholder, var(--ts-color-subtle));')} }`; });
    if (!cuantos) throw new Error('[TaishoDS] más contraste: no se encontró ningún placeholder en los componentes.');
    // Links: el hover engrosa el subrayado (con `currentColor` ya en reposo, el color no cambia nada que se vea).
    salida = agregar(salida, '  &:hover { text-decoration-color: var(--color-gray-1000); }\n', `  &:hover { ${mas('text-decoration-thickness: var(--ts-border-width-2);')} }\n`);
    salida = agregar(salida, '  &.variant-subtle:hover { text-decoration-color: currentColor; @apply ts-color-copy; }\n', `  &.variant-subtle:hover { ${mas('text-decoration-thickness: var(--ts-border-width-2);')} }\n`);
    // Insignias sutiles de los colores del tema: el anillo pasa al paso que el motor midió a 3:1 (`--ts-color-<color>-border`).
    salida = salida.replace(/( {6}@apply ts-bg-([\w-]+)-100 ts-color-\2-800 ts-ring-\2-200;\n)/g, (m, _a, nombre) => m + `      ${mas(`--ts-ring-c: var(--ts-color-${nombre}-border, var(--color-${nombre}-200));`)}\n`);
    return salida;
}
