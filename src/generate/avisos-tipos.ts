// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import type { ParamsMasBajo, ParamsMasLiteral, ParamsMasMovida } from '../lib/theme/mas-contraste';
import type { ParamsParFijado } from '../lib/theme/pares-fijados';

/** Los `params` de cada aviso de `generate`, `watch`, el plugin `taisho()` y `check`. */
export interface WarningParams {
	/** La config trae `scope` (ya no decide nada). */
	'scope-option': Record<string, never>;
	/** Una variante sobre un componente (`md:button`). */
	'variant-on-component': { class: string; variants: string[]; component: string };
	/** Una utilidad propia con variantes adentro que, con la del uso, deja una cadena inválida (`lg:` + `md:p-base`). */
	'invalid-composition': { class: string; utility: string; inner: string; use: string; result: string };
	/** `data-ts-*:` usado como variante. */
	'data-ts-variant': { class: string };
	/** Un prefijo de variante que no existe; `suggestion`, el vecino más cercano. */
	'unknown-prefix': { prefix: string; class: string; suggestion?: string };
	/** Una cadena de variantes fuera de orden; `suggestion`, la canónica. */
	'out-of-order': { class: string; suggestion: string };
	/** Una cadena de variantes que no entra en la forma canónica. */
	'invalid-chain': { class: string };
	/** Un fragmento de clase armado en runtime (`grid-cols-${n}`). */
	'runtime-class': { fragment: string };
	/** Un color entre dos pasos de la escala que no llega a AA (4,5:1) con texto encima o contra el fondo y se adaptó al borde del paso `step`. `deltaL` con signo: + más claro. `text`/`bg`: contraste del color exacto; `textShifted`/`bgShifted`: el del color adaptado. */
	'seed-low-contrast': { theme: string; color: string; seed: string; mode: 'light' | 'dark'; step: string; deltaL: number; text: number; bg: number; textShifted: number; bgShifted: number };
	/** Un color entre dos pasos de la escala que llega a AA con las dos medidas y queda exacto (informativo: no cuenta para `--strict`). `step`: el borde al que se adaptaría. */
	'seed-exact': { theme: string; color: string; seed: string; mode: 'light' | 'dark'; step: string; text: number; bg: number; textShifted: number; bgShifted: number };
	/** Un color con `seedFit: 'keep'` pedido por el tema cuyo color exacto no llega al par 1 (4,5:1 con su texto) o, de 600 en adelante, a 3:1 contra la página (cuenta para `--strict`). */
	'seed-keep-low-contrast': { theme: string; color: string; seed: string; mode: 'light' | 'dark'; text: number; bg: number };
	/** Un valor fijado a mano en el tema (`semantic.*`, `neutral.light`/`dark`, `material.*`, `focusRing`) deja un par del contrato de contraste bajo su mínimo (cuenta para `--strict`). */
	'contrast-pair-override': ParamsParFijado;
	/** Una semilla (casi) blanca: el relleno sólido de la familia no puede serlo y sale gris. */
	'seed-white': { theme: string; color: string; seed: string };
	/** La marca y un estado casi no se distinguen (distancia en OKLab menor que `threshold`). */
	'brand-like-status': { theme: string; brand: string; status: string; seed: string; distance: number; threshold: number };
	/** Un ancho de trazo que dibuja el foco (`borderWidths.1`, su línea, o `.4`, su halo) quedó en 0: el foco se ve menos o nada. */
	'border-width-zero': { theme: string; name: string; value: string };
	/** Algún par de texto no llega a 7:1 en el modo de más contraste: queda en el mejor valor alcanzable (informativo: no cuenta para `--strict`). */
	'more-contrast-low': ParamsMasBajo;
	/** Una familia con `seedFit: 'keep'` y sin entrada en `moreContrast.seedFit` se movió en más contraste: ganó el contraste (informativo: no cuenta para `--strict`). */
	'more-contrast-seed-moved': ParamsMasMovida;
	/** Un literal del tema (`focusRing`, `semantic.*`) no llega a su piso en más contraste y se usó el del motor. */
	'more-contrast-override': ParamsMasLiteral;
	/** Un elemento con clases del DS (las primeras tres en `classes`) sin la llave `ts`. */
	'missing-ts': { element: string; classes: string[] };
	/** Un atributo que no se lee como clases (`variant="ts p-4"`) con la llave `ts` y clases del DS en el valor: no se emiten. */
	'ignored-attribute': { attribute: string; classes: string[] };
	/** Una clase con forma del DS que no existe. */
	'unknown-class': { class: string; suggestion?: string };
	/** Un nombre de otro framework sin equivalente en el DS; `reason`, el motivo de la tabla de equivalencias. */
	'class-without-equivalent': { class: string; reason: string };
	/** Una clase de columnas que no es un conteo ni un nombre declarado (`grid-cols-[a_b]`, `grid-cols-subgrid`, `grid-cols-none`): se declara en `extend.gridCols`. */
	'grid-cols-undeclared': { class: string; value: string; name?: string };
	/** `!clase` o `clase!` (el importante de Tailwind): no existe; `suggestion`, la clase sin el `!`. */
	'important-class': { class: string; suggestion: string };
	/** `bg-linear-to-r|l` (o `bg-gradient-to-r|l`): la dirección del DS es lógica (`e`/`s`), no física. */
	'physical-gradient-direction': { class: string; suggestion: string };
	/** `-rotate-N` de Tailwind: el DS lo escribe `rotate-neg-N` (y `-rotate-180` es `rotate-180`). */
	'negative-rotate': { class: string; suggestion: string };
	/** Regla opcional: una clase válida del DS cuyo nombre es de otro framework con OTRO valor. `px`: lo que vale en TaishoDS (sólo en medidas); `otherPx`: lo que vale en el otro framework; `equivalent`: la clase del DS con ese valor, si existe. */
	'other-scale': { class: string; px?: number; otherPx?: number; equivalent?: string };
	/** Un nombre viejo; `suggestion`, el vigente. */
	'renamed-class': { class: string; suggestion: string };
	/** Un modificador de una utilidad propia con variante (`md:destructive`); `suggestion`, la variante sobre la propia. */
	'modifier-with-variant': { class: string; modifier: string; utilities: string[]; suggestion: string };
	/** Un modificador de una utilidad propia sin ella en el mismo elemento. */
	'orphan-modifier': { class: string; utilities: string[] };
	/** Una clase con el prefijo viejo `ts-` que es un nombre vigente; `suggestion`, sin el prefijo. */
	'legacy-prefix': { class: string; suggestion: string };
	/** Una clase con el prefijo viejo `ts-` y un nombre viejo; `suggestion`, el vigente sin el prefijo. */
	'legacy-prefix-renamed': { class: string; suggestion: string };
	/** Una clase con el prefijo viejo `ts-`, deprecada sin sucesor. */
	'legacy-prefix-removed': { class: string };
	/** Un componente del Core con su raíz (`root`, un `data-ts-*`) y sin una pieza que su JS necesita adentro (`attribute`); `element`, la etiqueta donde va. */
	'missing-part': { component: string; root: string; attribute: string; element?: string };
	/** Un elemento con la clase de una pieza de un componente del Core (`class`, de `element`) dentro de su raíz (`root`) y sin el atributo de la pieza (`attribute`): el JS del Core no lo encuentra. */
	'missing-part-attribute': { component: string; root: string; attribute: string; class: string; element: string };
	/** Un elemento con `ts` y la clase de un componente del Core (`class`) pero sin su gancho raíz (`attribute`): el JS del Core no lo encuentra. `element`, su etiqueta. */
	'missing-root-attribute': { component: string; class: string; attribute: string; element: string };
	/** Una insignia de sólo un punto (`is-dot-only`) sin `aria-label` ni `aria-labelledby`: el punto solo no dice su estado al lector de pantalla. `element`, su etiqueta. */
	'dot-only-without-label': { element: string };
	/** Un botón de sólo ícono (`ts button` con `is-icon-only`) sin `aria-label` ni `aria-labelledby`: no tiene nombre (`title`: sólo trae `title`). `element`, su etiqueta. */
	'icon-only-without-label': { element: string; title?: boolean };
	/** La raíz de un ToggleGroup (`data-ts-toggle-group`) sin `aria-label` ni `aria-labelledby`: el grupo no dice de qué es. `element`, su etiqueta. */
	'group-without-label': { element: string };
	/** La raíz de un Carousel (`data-ts-carousel`) sin `aria-label` ni `aria-labelledby`: la región no dice qué muestra. `element`, su etiqueta. */
	'carousel-without-label': { element: string };
	/** La raíz de un Carousel cuyo `aria-label` (`label`) dice «carrusel»: el rol ya lo anuncia y se oye dos veces. `element`, su etiqueta. */
	'carousel-label-redundant': { element: string; label: string };
	/** Un campo inválido (`aria-invalid="true"`, o `variant-danger` en un `input`/`textarea`/`select`: `attribute`) sin un `aria-describedby` que apunte a un elemento con texto: el error se ve sólo por el color. `element`, su etiqueta. */
	'invalid-without-message': { element: string; attribute: 'aria-invalid' | 'variant-danger' };
	/** Un `ts scroll-area` sin `aria-label` ni `aria-labelledby`: es una región enfocable (`role="region"`, `tabindex="0"`) y sin nombre no se anuncia. `element`, su etiqueta. */
	'scroll-area-without-name': { element: string };
	/** Un elemento que recorta (`overflow-auto|scroll|hidden|clip`) con un campo adentro y sin relleno en línea a los dos lados: el contorno y el foco del campo, que se dibujan por fuera, quedan cortados. `side`: el lado sin relleno (`start`, `end` o `both`). `element`, su etiqueta. */
	'scroll-clips-field': { element: string; side: 'start' | 'end' | 'both' };
	/** Una clase que sola no dibuja nada: `reason` dice qué le falta (`gradient`: `bg-linear-to-*`; `border`: un borde `border-N` o `border-<color>`; `divide`: `divide-x|y`; `divide-style`: `border-dashed` sobre un `divide-*`, que no responde). `element`, su etiqueta. */
	'class-without-effect': { class: string; reason: 'gradient' | 'border' | 'divide' | 'divide-style'; element: string };
	/** Un `var(--ts-*)` / `var(--color-*)` que no existe en el tema. */
	'unknown-var': { variable: string; suggestion?: string };
	/** Un `.css` del proyecto fuera de `content` usa variables del tema que la poda quitó (las primeras tres en `variables`). El aviso lleva el `file` del CSS. */
	'css-outside-content': { variables: string[] };
}

/** El `code` de un aviso. */
export type WarningCode = keyof WarningParams;

/** Un aviso sin ubicación: `code` y sus `params`, discriminados por `code`. */
export type WarningData = { [K in WarningCode]: { code: K; params: WarningParams[K] } }[WarningCode];

/** Un aviso de `generate`/`watch`/`taisho()`: con el archivo (y la línea) si sale del `content`. */
export type EngineWarning = WarningData & { file?: string; line?: number };

export interface ParamsMotivoTailwind {
	important: Record<string, never>;
	'arbitrary-variant': { variant: string };
	'dark-variant': Record<string, never>;
	'has-variant': Record<string, never>;
	'not-variant': Record<string, never>;
	'structural-variant': Record<string, never>;
	'focus-within-variant': Record<string, never>;
	'motion-variant': Record<string, never>;
	'supports-variant': Record<string, never>;
	'data-ts-variant': Record<string, never>;
	'breakpoint-missing': { variant: string };
	/** Un corte de contenedor de Tailwind (`@md:`, 448 px) que no vale lo mismo en ningún corte del Core. */
	'container-missing': { variant: string; px: number };
	'unknown-variant': { variant: string };
	'component-variant': { class: string };
	'marker-with-variants': { class: string };
	'invalid-chain': { chain: string };
	'opacity-modifier': { class: string; opacity: string };
	'color-family-missing': { family: string };
	'color-step-missing': { step: string; family: string; steps: string[] };
	'arbitrary-value': { class: string };
	/** Una plantilla de columnas de Tailwind (`grid-cols-[a_b]`, `grid-cols-subgrid`, `grid-cols-none`): se declara en `extend.gridCols`. `name`: la clase queda con ese nombre. */
	'grid-cols-template': { class: string; value: string; name?: string };
	'no-equivalent': { class: string; reason: string };
	'not-in-map': { class: string };
	'runtime-class': Record<string, never>;
	'theme-breakpoints': Record<string, never>;
	'theme-spacing': { class: string; px: number };
	'theme-radius': { class: string };
	'theme-text': { class: string };
	'component-conflict': { class: string };
	'name-conflict': { class: string };
	classlist: { converted?: string };
	'already-scoped': { class: string; converted: string };
	untouched: { class: string; converted: string; conflicts: string[] };
	'possible-class': Record<string, never>;
	'directive-without-ts': { component: boolean };
	'tailwind-merge': Record<string, never>;
	apply: { translation: string; untranslated: Array<{ class: string; reason: MotivoTailwind | null }> };
	'tailwind-import': Record<string, never>;
	'theme-block': { families: string[]; breakpoints: boolean; radius: boolean; spacing: boolean; text: boolean };
	'tailwind-directive': { directive: 'source' | 'plugin' | 'config' };
}

export type CodigoMotivoTailwind = keyof ParamsMotivoTailwind;

export type MotivoTailwind = { [K in CodigoMotivoTailwind]: { code: K; params: ParamsMotivoTailwind[K] } }[CodigoMotivoTailwind];

export type NotaTailwind = { code: 'map-note'; params: { note: string } } | { code: 'disabled-wider'; params: Record<string, never> };
