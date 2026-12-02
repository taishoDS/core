// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import type { ExtensionComponent } from './extension';

/**
 * Los tokens de componente del Core, con la misma forma que los de un componente de una extensión: por slug (el de /docs),
 * sus `roots` (la primera da el nombre: `--ts-<roots[0]>-<clave>`) y sus `tokens`. El tema los cambia con `themes.<t>.components['<slug>']`.
 *
 * - `tokens[clave]` es el valor de fábrica: un texto, o `{ comfortable, compact }` si cambia con la densidad.
 * - `tipos[clave]` (`color` | `length` | `duration`) es obligatorio en el Core: rechaza un valor de otro tipo y dice qué control mostrar.
 * - `pares` declara los pares de color (`fg` sobre `bg`, claves de `tokens`, `target` 3 o 4.5); si el tema cambia una de las dos
 *   claves, el par se mide en claro y en oscuro (`contrast-pair-override`). Un relleno siempre se declara con su texto.
 *
 * El CSS del componente lleva el valor de fábrica de cada token de texto como respaldo (`var(--ts-<raíz>-<clave>, <fábrica>)`) y el
 * tema emite sólo los que cambia; un token con `{ comfortable, compact }` se emite siempre, porque el compacto lo pone el tema.
 */
export const COMPONENTES_DEL_CORE: Readonly<Record<string, Pick<ExtensionComponent, 'roots' | 'tokens' | 'tipos' | 'pares'>>> = {
    // Los dos colores de los puntos se miden contra su superficie (`dot-surface`, por defecto el fondo de la página), 3:1 de componente (1.4.11).
    carousel: {
        roots: ['carousel'],
        tokens: {
            radius: 'var(--ts-radius-xl)',
            gap: 'var(--ts-space-half)',
            'dot-size': 'var(--ts-sizing-8)',
            'dot-color': 'var(--ts-color-field-border)',
            'dot-color-active': 'var(--color-gray-1000)',
            'dot-surface': 'var(--color-background-100)',
            peek: '0px',
        },
        tipos: { radius: 'length', gap: 'length', 'dot-size': 'length', 'dot-color': 'color', 'dot-color-active': 'color', 'dot-surface': 'color', peek: 'length' },
        pares: [
            { fg: 'dot-color', bg: 'dot-surface', target: 3 },
            { fg: 'dot-color-active', bg: 'dot-surface', target: 3 },
        ],
    },
    stepper: {
        roots: ['stepper'],
        tokens: {
            'mark-size-sm': { comfortable: 'var(--ts-sizing-20)', compact: 'var(--ts-sizing-18)' },
            'mark-size': { comfortable: 'var(--ts-sizing-24)', compact: 'var(--ts-sizing-20)' },
            'mark-size-lg': { comfortable: 'var(--ts-sizing-28)', compact: 'var(--ts-sizing-24)' },
            'connector-width': 'var(--ts-sizing-2)',
            'connector-color': 'var(--color-gray-200)',
            'connector-color-complete': 'var(--color-gray-1000)',
            fill: 'var(--color-primary-solid)',
            'fill-text': 'var(--color-primary-solid-contrast)',
            ring: 'var(--ts-stepper-fill, var(--color-primary-solid))',
        },
        tipos: {
            'mark-size-sm': 'length',
            'mark-size': 'length',
            'mark-size-lg': 'length',
            'connector-width': 'length',
            'connector-color': 'color',
            'connector-color-complete': 'color',
            fill: 'color',
            'fill-text': 'color',
            ring: 'color',
        },
        pares: [{ fg: 'fill-text', bg: 'fill', target: 4.5 }],
    },
    // El relleno, el texto y el hover de la opción presionada. El hover es por defecto la mezcla de los dos (sigue al tema) y su par se
    // mide igual: el medidor resuelve la mezcla, y cambiar sólo el relleno ya mide el hover.
    'toggle-group': {
        roots: ['toggle-group'],
        tokens: {
            'pressed-fill': 'var(--color-primary-solid)',
            'pressed-text': 'var(--color-primary-solid-contrast)',
            'pressed-fill-hover': 'color-mix(in oklab, var(--ts-toggle-group-pressed-fill, var(--color-primary-solid)) 88%, var(--ts-toggle-group-pressed-text, var(--color-primary-solid-contrast)))',
        },
        tipos: { 'pressed-fill': 'color', 'pressed-text': 'color', 'pressed-fill-hover': 'color' },
        pares: [
            { fg: 'pressed-text', bg: 'pressed-fill', target: 4.5 },
            { fg: 'pressed-text', bg: 'pressed-fill-hover', target: 4.5 },
        ],
    },
};
