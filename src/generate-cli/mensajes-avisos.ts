// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import type { EngineWarning, WarningData, MotivoTailwind, NotaTailwind, WarningParams, ParamsMotivoTailwind } from '../generate/avisos-tipos';
import { textoSemillaBlanca } from '../lib/theme/aviso-blanca';
import { textoSemillaBajoContraste, textoSemillaExacta, textoSemillaKeepBajo } from '../lib/theme/aviso-semilla';
import { textoParFijado } from '../lib/theme/aviso-pares';
import { textoBordeEnCero } from '../lib/theme/aviso-borde';
import { textoMasBajo, textoMasLiteral, textoMasMovida } from '../lib/theme/aviso-mas-contraste';
import { UMBRAL_AA } from '../lib/theme/palette';
import { REGLA_CADENA } from '../generate/propias';
import { ingles } from '../generate/tailwind-map-en';
import type { Lang } from './mensajes';

type Catalogo<P> = { [K in keyof P]: (p: P[K]) => string };

const lista = (xs: string[]) => xs.map((x) => `"${x}"`).join(', ');
const yLista = (xs: string[]) => new Intl.ListFormat('en', { type: 'conjunction' }).format(xs);
const sugerencia = (s?: string) => (s ? ` ¿Se quiso decir "${s}"?` : '');
const didYouMean = (s?: string) => (s ? ` Did you mean "${s}"?` : '');
const claveSeedFit = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`);
const ratioEn = (r: number) => `${r.toFixed(2)}:1${r < UMBRAL_AA ? ' (below 4.5:1)' : ''}`;
const REGLA_CADENA_EN = 'at most one context, one print, one group or peer, and one state, in that order, and 3 segments';

const avisosEs: Catalogo<WarningParams> = {
	'scope-option': () => "`scope: 'ts'` ya es el único modo: se quita la clave.",
	'variant-on-component': (p) =>
		`"${p.class}" no se emite: las variantes (${p.variants.join(' ')}) aplican sólo a utilidades, y "${p.component}" es de un componente. Sus estados son \`is-*\`, \`aria\` y los internos.`,
	'invalid-composition': (p) =>
		`"${p.class}" no se emite: "${p.utility}" lleva "${p.inner}" y con "${p.use}" queda "${p.result}", que no es una cadena válida: admite ${REGLA_CADENA}.`,
	'data-ts-variant': (p) =>
		`"${p.class}" se rechaza y no se emite: \`data-ts-*\` es el gancho de los componentes, no una variante. Los \`data-<nombre>:\` propios sí valen.`,
	'unknown-prefix': (p) => `el prefijo "${p.prefix}" no existe (en "${p.class}").${sugerencia(p.suggestion)}`,
	'out-of-order': (p) => `"${p.class}" está fuera de orden y no se emite.${sugerencia(p.suggestion)}`,
	'invalid-chain': (p) => `"${p.class}" no se emite: la cadena admite ${REGLA_CADENA}.`,
	'runtime-class': (p) => `"${p.fragment}" parece compuesta en runtime; se agrega a safelist.`,
	'seed-low-contrast': (p) => textoSemillaBajoContraste(p),
	'seed-exact': (p) => textoSemillaExacta(p),
	'seed-keep-low-contrast': (p) => textoSemillaKeepBajo(p),
	'contrast-pair-override': (p) => textoParFijado(p),
	'seed-white': (p) => textoSemillaBlanca(p.theme, p.color, p.seed),
	'more-contrast-low': (p) => textoMasBajo(p),
	'more-contrast-seed-moved': (p) => textoMasMovida(p),
	'more-contrast-override': (p) => textoMasLiteral(p),
	'brand-like-status': (p) =>
		`Tema "${p.theme}": el primario (${p.brand}) casi no se distingue del estado "${p.status}" (${p.seed}; distancia ${p.distance.toFixed(3)} en OKLab, menos de ${p.threshold}): ` +
		`un botón primario y uno de ${p.status} se verían casi iguales. Se define ese estado aparte en \`defaultStates\`.`,
	'border-width-zero': (p) => textoBordeEnCero(p.theme, p.name, p.value),
	'missing-ts': (p) => `<${p.element}> usa clases del DS (${lista(p.classes)}) pero no lleva la clase \`ts\`, y sin ella no recibe estilo.`,
	'ignored-attribute': (p) =>
		`el atributo \`${p.attribute}\` trae la clase \`ts\` y clases del DS (${lista(p.classes)}), pero no se lee como clases y no se emiten. Se leen los atributos \`class\`, \`className\` y los que terminan en \`class\`, \`Class\` o \`ClassName\` (\`bodyClass\`, \`body-class\`); si no es posible renombrarlo, las clases van al \`safelist\`.`,
	'unknown-class': (p) => `"${p.class}" no existe en el DS y no se emite.${sugerencia(p.suggestion)}`,
	'grid-cols-undeclared': (p) => `"${p.class}" no se emite: una plantilla de columnas propia se declara en \`extend.gridCols\` (\`{ '${p.name ?? '<nombre>'}': '${p.value}' }\`) y se usa como \`grid-cols-${p.name ?? '<nombre>'}\`.`,
	'class-without-equivalent': (p) => `"${p.class}" es un nombre de otro framework sin equivalente en el DS y no se emite: ${p.reason}.`,
	'important-class': (p) => `"${p.class}" no se emite: el modificador importante (\`!\`) no existe, la cascada de capas hace que la utilidad gane sin forzarla.${sugerencia(p.suggestion)}`,
	'physical-gradient-direction': (p) => `"${p.class}" no se emite: la dirección de un gradiente es lógica y se da vuelta en RTL; \`r\` y \`l\` (físicos) pasan a \`e\` y \`s\` (fin e inicio de la lectura).${sugerencia(p.suggestion)}`,
	'negative-rotate': (p) => `"${p.class}" no se emite: el giro negativo se escribe \`rotate-neg-N\` (y \`-rotate-180\` es \`rotate-180\`, el mismo giro). Un \`rotate-N\` positivo gira al revés.${sugerencia(p.suggestion)}`,
	'other-scale': (p) =>
		p.otherPx === undefined
			? `"${p.class}" existe en TaishoDS pero no vale lo mismo que en otro framework.${p.equivalent ? ` El equivalente es "${p.equivalent}".` : ''}`
			: `"${p.class}" vale ${p.px} px en TaishoDS; el mismo número vale ${p.otherPx} px en otro framework. ${p.equivalent ? `Para ${p.otherPx} px se escribe "${p.equivalent}".` : `No hay una clase de ${p.otherPx} px con ese prefijo.`}`,
	'renamed-class': (p) => `"${p.class}" es un nombre viejo y no se emite.${sugerencia(p.suggestion)}`,
	'modifier-with-variant': (p) =>
		`"${p.class}" no se emite: "${p.modifier}" es un modificador de ${lista(p.utilities)} y no lleva variante; se pone la variante en la propia (p. ej. "${p.suggestion}").`,
	'orphan-modifier': (p) =>
		`"${p.class}" es un modificador de ${lista(p.utilities)} y no hace nada sin ${p.utilities.length > 1 ? 'una de ellas' : 'ella'} en el mismo elemento.`,
	'legacy-prefix': (p) => `"${p.class}" lleva el prefijo viejo \`ts-\` y ya no pinta. Se escribe "${p.suggestion}" con la clase \`ts\` en el mismo elemento.`,
	'legacy-prefix-renamed': (p) => `"${p.class}" lleva el prefijo viejo \`ts-\` y es un nombre viejo. Se escribe "${p.suggestion}" con la clase \`ts\` en el mismo elemento.`,
	'legacy-prefix-removed': (p) => `"${p.class}" lleva el prefijo viejo \`ts-\` y está deprecada sin sucesor: se reemplaza a mano.`,
	'unknown-var': (p) => `"var(${p.variable})" no existe en el tema.${sugerencia(p.suggestion)}`,
	'missing-part': (p) =>
		p.attribute === 'data-ts-carousel-play'
			? `"${p.component}" tiene \`data-ts-carousel-autoplay\` y ningún \`<button data-ts-carousel-play>\`: la rotación no se puede detener (WCAG 2.2.2). Agregar el botón como primer control o quitar \`data-ts-carousel-autoplay\`.`
			: `"${p.component}" (${p.root}) no tiene ningún elemento con \`${p.attribute}\` adentro. ${p.element ? `Va en su <${p.element}>; sin él` : 'Sin él'}, el JS del Core no hace nada con el componente.`,
	'missing-part-attribute': (p) =>
		`"${p.component}" (${p.root}): el <${p.element}> con la clase "${p.class}" no tiene \`${p.attribute}\`; sin él, el botón no hace nada.` +
		(p.component === 'stepper' ? ` Agregar \`${p.attribute}\`, o usar \`<a href>\` si el paso navega.` : ''),
	'missing-root-attribute': (p) =>
		`<${p.element}> tiene la clase "${p.class}" pero no \`${p.attribute}\`: el JS del Core no lo encuentra y el componente se ve pero no responde.`,
	'dot-only-without-label': (p) => `<${p.element}> es una insignia de sólo un punto y no tiene \`aria-label\` ni \`aria-labelledby\`: el lector de pantalla no lee su estado. Conviene sumar \`aria-label\` (y el mismo texto en \`title\`, para el tooltip).`,
	'icon-only-without-label': (p) => p.title ? `<${p.element}> es un botón de sólo ícono que sólo tiene \`title\`: no todos los lectores de pantalla lo toman como nombre. Conviene \`aria-label\` con el mismo texto.` : `<${p.element}> es un botón de sólo ícono y no tiene \`aria-label\` ni \`aria-labelledby\`: no tiene nombre para el lector de pantalla. Conviene sumar \`aria-label\` con lo que hace (y el mismo texto en \`title\`); en un ToggleGroup el nombre no cambia con el estado, eso lo dice \`aria-pressed\`.`,
	'group-without-label': (p) => `<${p.element}> es un ToggleGroup (\`data-ts-toggle-group\`) sin \`aria-label\` ni \`aria-labelledby\`: el lector de pantalla anuncia un grupo sin decir de qué es. Conviene sumar \`aria-label\` con la pregunta que responde (por ejemplo «Estado del despliegue»).`,
	'carousel-without-label': (p) => `<${p.element}> es un Carousel (\`data-ts-carousel\`) sin \`aria-label\` ni \`aria-labelledby\`: el lector de pantalla anuncia un carrusel sin decir qué muestra. Conviene sumar \`aria-label\` («Novedades», «Proyectos del equipo»).`,
	'carousel-label-redundant': (p) => `<${p.element}> es un Carousel con \`aria-label="${p.label}"\`: el rol ya dice «carrusel» y se oye dos veces. El nombre dice qué muestra, sin la palabra («Novedades»).`,
	'invalid-without-message': (p) => `<${p.element}> está marcado como inválido (\`${p.attribute}\`) y no tiene un mensaje asociado: sólo el color lo distingue de un campo normal. Conviene asociar un mensaje de error con \`aria-describedby\`: el color solo no alcanza (WCAG 1.4.1).`,
	'scroll-clips-field': (p) => `<${p.element}> recorta lo que sobresale (\`overflow\`) y contiene campos, pero ${({ both: 'no tiene relleno en línea a ningún lado', start: 'no tiene relleno al inicio', end: 'no tiene relleno al final' })[p.side]}: el contorno y el anillo de foco de los campos se dibujan por fuera de su caja y el contenedor los corta de ese lado. Conviene sumar ${({ both: '`p-…` o `px-…` (o `ps-…` junto con `pe-…`)', start: '`ps-…` (o `p-…` / `px-…`)', end: '`pe-…` (o `p-…` / `px-…`)' })[p.side]}.`,
	'scroll-area-without-name': (p) => `<${p.element}> es un ScrollArea sin \`aria-label\` ni \`aria-labelledby\`: es una región enfocable y, sin nombre, el lector de pantalla no la anuncia. Conviene sumar \`aria-label\` con lo que contiene.`,
	'class-without-effect': (p) => ({
		gradient: `<${p.element}> tiene "${p.class}" pero no \`bg-linear-to-t|b|s|e\`: las paradas de un gradiente sólo se ven con su dirección. Conviene sumar \`bg-linear-to-b\` (o la que corresponda).`,
		border: `<${p.element}> tiene "${p.class}" pero ningún borde (\`border-N\`, \`border-<color>\`, \`border-b-<color>\`…): el estilo sólo cambia el trazo de un borde que ya existe, así que no dibuja nada. Conviene sumar el borde en el mismo elemento.`,
		divide: `<${p.element}> tiene "${p.class}" pero no \`divide-x\` ni \`divide-y\`: el estilo de los divisores sólo se ve con ellos.`,
		'divide-style': `<${p.element}> tiene \`divide-x|y\` y "${p.class}": los divisores no leen el estilo del borde. Conviene usar \`divide-dashed\` o \`divide-dotted\` en el contenedor.`,
	})[p.reason],
	'css-outside-content': (p) => `usa variables del tema (${lista(p.variables)}) que se podaron porque este .css no está en \`content\`: conviene sumarlo (por ejemplo \`**/*.css\`) y volver a correr.`,
};

const avisosEn: Catalogo<WarningParams> = {
	'scope-option': () => "`scope: 'ts'` is already the only mode. Remove the key.",
	'variant-on-component': (p) =>
		`"${p.class}" isn't emitted. Variants (${p.variants.join(' ')}) apply only to utilities, and "${p.component}" belongs to a component. Its states are \`is-*\`, \`aria\`, and its internal ones.`,
	'invalid-composition': (p) =>
		`"${p.class}" isn't emitted. "${p.utility}" includes "${p.inner}", and with "${p.use}" it becomes "${p.result}", which isn't a valid chain. A chain allows ${REGLA_CADENA_EN}.`,
	'data-ts-variant': (p) =>
		`"${p.class}" is rejected and isn't emitted. \`data-ts-*\` is the hook for components, not a variant. Your own \`data-<name>:\` variants are fine.`,
	'unknown-prefix': (p) => `The prefix "${p.prefix}" doesn't exist (in "${p.class}").${didYouMean(p.suggestion)}`,
	'out-of-order': (p) => `"${p.class}" is out of order and isn't emitted.${didYouMean(p.suggestion)}`,
	'invalid-chain': (p) => `"${p.class}" isn't emitted. A chain allows ${REGLA_CADENA_EN}.`,
	'runtime-class': (p) => `"${p.fragment}" looks like it's built at runtime. Add it to safelist.`,
	'seed-low-contrast': (p) => {
		const opcion = (v: string) => `\`seedFit: { ${claveSeedFit(p.color)}: '${v}' }\``;
		return `Theme "${p.theme}": the "${p.color}" color (${p.seed}) doesn't reach AA in ${p.mode} mode: text on it ${ratioEn(p.text)}, against the background ${ratioEn(p.bg)}. ` +
			`It was moved to the edge of step ${p.step}: text on it ${ratioEn(p.textShifted)}, against the background ${ratioEn(p.bgShifted)}. ` +
			`To keep it this way without a warning, write ${opcion('shift')}; to keep the exact color, ${opcion('keep')}.`;
	},
	'seed-exact': (p) => {
		const opcion = (v: string) => `\`seedFit: { ${claveSeedFit(p.color)}: '${v}' }\``;
		return `Theme "${p.theme}": the "${p.color}" color (${p.seed}) stays exact in ${p.mode} mode, between two steps of the scale: text on it ${ratioEn(p.text)}, against the background ${ratioEn(p.bg)}, both meeting AA (4.5:1). ` +
			`To hide this note, write ${opcion('keep')}; to move it to the edge of step ${p.step} (text on it ${ratioEn(p.textShifted)}, against the background ${ratioEn(p.bgShifted)}), ${opcion('shift')}.`;
	},
	'more-contrast-low': (p) =>
		`Theme "${p.theme}": in ${p.mode} mode with increased contrast, ${p.total} ${p.total === 1 ? 'pair falls' : 'pairs fall'} below 7:1 (the best value reachable): ` +
		`${p.pairs.map((x) => `${x.token} ${x.ratio.toFixed(2)}:1 (normal ${x.normal.toFixed(2)}:1)`).join(', ')}${p.total > p.pairs.length ? ', …' : ''}. ` +
		(p.adjust === 'aliases' ? "With `moreContrast: { adjust: 'scales' }` it can reach more." : 'That is the maximum for this seed.'),
	'more-contrast-seed-moved': (p) => {
		const opcion = (v: string) => `\`moreContrast: { seedFit: { ${claveSeedFit(p.color)}: '${v}' } }\``;
		return `Theme "${p.theme}": the "${p.color}" color (${p.seed}) has \`seedFit: 'keep'\` and in ${p.mode} mode with increased contrast it moved to ${p.moved}: the text on it went from ${p.text.toFixed(2)}:1 to ${p.textMore.toFixed(2)}:1. ` +
			`To keep the exact color in this mode too, write ${opcion('keep')}; to hide this note, ${opcion('shift')}.`;
	},
	'more-contrast-override': (p) =>
		`Theme "${p.theme}": ${p.key} (${p.value}) reaches ${p.ratio.toFixed(2)}:1 in ${p.mode} mode with increased contrast, below ${p.target}:1 (${p.target === 7 ? 'text' : 'non-text'}). ${p.used} was used instead. ` +
		`To resolve it, write a different value for ${p.key} that reaches ${p.target}:1.`,
	'seed-keep-low-contrast': (p) => {
		const opcion = (v: string) => `\`seedFit: { ${claveSeedFit(p.color)}: '${v}' }\``;
		return `Theme "${p.theme}": the "${p.color}" color (${p.seed}) has ${opcion('keep')} and in ${p.mode} mode it falls outside the contrast contract: text on it ${p.text.toFixed(2)}:1 and against the page backgrounds ${p.bg.toFixed(2)}:1. ` +
			`4.5:1 with the text is promised and, from step 600 up, 3:1 against the page. The exact color is respected; to have it adapted so it reaches them, write ${opcion('shift')}.`;
	},
	'contrast-pair-override': (p) =>
		`Theme "${p.theme}": ${p.key} (${p.value}) leaves a pair outside the contrast contract in ${p.mode} mode: ${p.fg} on ${p.bg} gives ${p.ratio.toFixed(2)}:1, and ${p.target}:1 is promised. ` +
		`The value you wrote is respected; for the pair to reach ${p.target}:1, write a different value for ${p.key}.`,
	'seed-white': (p) =>
		`Theme "${p.theme}": the "${p.color}" seed (${p.seed}) is almost white. It doesn't show on the light background, and the solid fill (buttons, checkboxes, toggles) can't be white, so it comes out gray. ` +
		`For a white button use an outlined variant; for the brand, pick a darker seed.`,
	'brand-like-status': (p) =>
		`Theme "${p.theme}": the primary color (${p.brand}) is almost indistinguishable from the "${p.status}" status color (${p.seed}; OKLab distance ${p.distance.toFixed(3)}, under ${p.threshold}). ` +
		`A primary button and a ${p.status} button would look nearly the same. Set that status color separately in \`defaultStates\`.`,
	'border-width-zero': (p) =>
		`Theme "${p.theme}": borderWidths.${p.name} is ${p.value}, and that width draws the focus (${p.name === '1' ? 'its line' : 'its halo'}), so that stroke disappears and the focus shows less or not at all. ` +
		`Use a width above 0, or keep the built-in one.`,
	'missing-ts': (p) => `<${p.element}> uses DS classes (${lista(p.classes)}) but doesn't have the \`ts\` scope class, so it gets no styles.`,
	'ignored-attribute': (p) =>
		`The \`${p.attribute}\` attribute holds the \`ts\` class and DS classes (${lista(p.classes)}), but it isn't read as classes, so they aren't emitted. The attributes read are \`class\`, \`className\`, and any ending in \`class\`, \`Class\`, or \`ClassName\` (\`bodyClass\`, \`body-class\`); if it can't be renamed, add the classes to the \`safelist\`.`,
	'unknown-class': (p) => `"${p.class}" isn't a DS class, so it isn't emitted.${didYouMean(p.suggestion)}`,
	'grid-cols-undeclared': (p) => `"${p.class}" isn't emitted: a custom column template is declared in \`extend.gridCols\` (\`{ '${p.name ?? '<name>'}': '${p.value}' }\`) and used as \`grid-cols-${p.name ?? '<name>'}\`.`,
	'class-without-equivalent': (p) => `"${p.class}" is a name from another framework with no DS equivalent, so it isn't emitted: ${deLaTabla(p.reason)}.`,
	'important-class': (p) => `"${p.class}" isn't emitted: the important modifier (\`!\`) doesn't exist, cascade layers make the utility win without forcing it.${didYouMean(p.suggestion)}`,
	'physical-gradient-direction': (p) => `"${p.class}" isn't emitted: a gradient's direction is logical and flips in RTL; \`r\` and \`l\` (physical) become \`e\` and \`s\` (end and start of reading).${didYouMean(p.suggestion)}`,
	'negative-rotate': (p) => `"${p.class}" isn't emitted: a negative rotation is written \`rotate-neg-N\` (and \`-rotate-180\` is \`rotate-180\`, the same turn). A positive \`rotate-N\` turns the other way.${didYouMean(p.suggestion)}`,
	'other-scale': (p) =>
		p.otherPx === undefined
			? `"${p.class}" exists in TaishoDS but doesn't mean the same as in another framework.${p.equivalent ? ` The equivalent is "${p.equivalent}".` : ''}`
			: `"${p.class}" is ${p.px} px in TaishoDS; the same number is ${p.otherPx} px in another framework. ${p.equivalent ? `For ${p.otherPx} px, write "${p.equivalent}".` : `There is no ${p.otherPx} px class with that prefix.`}`,
	'renamed-class': (p) => `"${p.class}" is an old name and isn't emitted.${didYouMean(p.suggestion)}`,
	'modifier-with-variant': (p) =>
		`"${p.class}" isn't emitted. "${p.modifier}" is a modifier of ${yLista(p.utilities.map((u) => `"${u}"`))}, and a modifier can't take a variant. Put the variant on the utility itself (e.g., "${p.suggestion}").`,
	'orphan-modifier': (p) =>
		`"${p.class}" is a modifier of ${yLista(p.utilities.map((u) => `"${u}"`))}. It does nothing without ${p.utilities.length > 1 ? 'one of them' : 'that utility'} on the same element.`,
	'legacy-prefix': (p) => `"${p.class}" has the old \`ts-\` prefix and no longer applies any style. Write "${p.suggestion}" with the \`ts\` class on the same element.`,
	'legacy-prefix-renamed': (p) => `"${p.class}" has the old \`ts-\` prefix and an old name. Write "${p.suggestion}" with the \`ts\` class on the same element.`,
	'legacy-prefix-removed': (p) => `"${p.class}" has the old \`ts-\` prefix and is deprecated with no replacement. Replace it by hand.`,
	'unknown-var': (p) => `"var(${p.variable})" isn't defined in the theme.${didYouMean(p.suggestion)}`,
	'missing-part': (p) =>
		p.attribute === 'data-ts-carousel-play'
			? `"${p.component}" has \`data-ts-carousel-autoplay\` and no \`<button data-ts-carousel-play>\`: rotation can't be stopped (WCAG 2.2.2). Add the button as the first control or remove \`data-ts-carousel-autoplay\`.`
			: `"${p.component}" (${p.root}) has no element with \`${p.attribute}\` inside it. ${p.element ? `It goes on its <${p.element}>; without it` : 'Without it'}, the Core's JS does nothing with the component.`,
	'missing-part-attribute': (p) =>
		`"${p.component}" (${p.root}): the <${p.element}> with the "${p.class}" class has no \`${p.attribute}\`; without it, the button does nothing.` +
		(p.component === 'stepper' ? ` Add \`${p.attribute}\`, or use \`<a href>\` if the step navigates.` : ''),
	'missing-root-attribute': (p) =>
		`<${p.element}> has the "${p.class}" class but not \`${p.attribute}\`, so the Core's JS never finds it: the component renders but doesn't respond.`,
	'dot-only-without-label': (p) => `<${p.element}> is a dot-only badge with no \`aria-label\` or \`aria-labelledby\`, so a screen reader doesn't read its status. Add \`aria-label\` (and the same text in \`title\` for the tooltip).`,
	'icon-only-without-label': (p) => p.title ? `<${p.element}> is an icon-only button with only a \`title\`: not every screen reader takes it as its name. Use an \`aria-label\` with the same text.` : `<${p.element}> is an icon-only button with no \`aria-label\` or \`aria-labelledby\`, so it has no name for a screen reader. Add an \`aria-label\` that says what it does (and the same text in \`title\`); in a ToggleGroup the name doesn't change with the state, \`aria-pressed\` conveys that.`,
	'group-without-label': (p) => `<${p.element}> is a ToggleGroup (\`data-ts-toggle-group\`) with no \`aria-label\` or \`aria-labelledby\`, so a screen reader announces a group without saying what it's for. Add an \`aria-label\` with the question it answers (for example "Deployment status").`,
	'carousel-without-label': (p) => `<${p.element}> is a Carousel (\`data-ts-carousel\`) with no \`aria-label\` or \`aria-labelledby\`, so a screen reader announces a carousel without saying what it shows. Add an \`aria-label\` (“News”, “Team projects”).`,
	'carousel-label-redundant': (p) => `<${p.element}> is a Carousel with \`aria-label="${p.label}"\`: the role already says “carousel”, so it's heard twice. The name says what it shows, without the word (“News”).`,
	'invalid-without-message': (p) => `<${p.element}> is marked invalid (\`${p.attribute}\`) and has no associated message: only color tells it apart from a normal field. Associate an error message with \`aria-describedby\`: color alone is not enough (WCAG 1.4.1).`,
	'scroll-clips-field': (p) => `<${p.element}> clips what overflows (\`overflow\`) and contains fields, but ${({ both: 'has no inline padding on either side', start: 'has no padding on the start side', end: 'has no padding on the end side' })[p.side]}: the fields' outline and focus ring are drawn outside their box and the container cuts them off on that side. Add ${({ both: '`p-…` or `px-…` (or `ps-…` together with `pe-…`)', start: '`ps-…` (or `p-…` / `px-…`)', end: '`pe-…` (or `p-…` / `px-…`)' })[p.side]}.`,
	'scroll-area-without-name': (p) => `<${p.element}> is a ScrollArea with no \`aria-label\` or \`aria-labelledby\`: it is a focusable region and, without a name, a screen reader doesn't announce it. Add \`aria-label\` saying what it contains.`,
	'class-without-effect': (p) => ({
		gradient: `<${p.element}> has "${p.class}" but no \`bg-linear-to-t|b|s|e\`: gradient stops only show with a direction. Add \`bg-linear-to-b\` (or the one you need).`,
		border: `<${p.element}> has "${p.class}" but no border (\`border-N\`, \`border-<color>\`, \`border-b-<color>\`…): the style only changes the stroke of a border that already exists, so it draws nothing. Add the border on the same element.`,
		divide: `<${p.element}> has "${p.class}" but no \`divide-x\` or \`divide-y\`: the divider style only shows with them.`,
		'divide-style': `<${p.element}> has \`divide-x|y\` and "${p.class}": dividers don't read the border style. Use \`divide-dashed\` or \`divide-dotted\` on the container.`,
	})[p.reason],
	'css-outside-content': (p) => `It uses theme variables (${lista(p.variables)}) that were pruned because this .css isn't in \`content\`. Add it (for example \`**/*.css\`) and run again.`,
};

function deLaTabla(es: string): string {
	try {
		return ingles(es).replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
	} catch {
		return es;
	}
}

const motivosEs: Catalogo<ParamsMotivoTailwind> = {
	important: () => '`!` (important) no existe: la cascada de capas hace que la utilidad gane sin forzarla',
	'arbitrary-variant': (p) => `\`${p.variant}:\` lleva un valor arbitrario: el vocabulario de variantes es cerrado`,
	'dark-variant': () => '`dark:` no existe: el oscuro sale del tema (`light-dark()`, `createTheme`), no de una clase por elemento',
	'has-variant': () => '`has-*` no existe: el vocabulario de variantes es cerrado',
	'not-variant': () => '`not-*` no existe: el vocabulario de variantes es cerrado',
	'structural-variant': () => 'las variantes estructurales (`first:`, `odd:`…) no existen: el vocabulario de variantes es cerrado',
	'focus-within-variant': () => '`focus-within:` no existe: el vocabulario de variantes es cerrado',
	'motion-variant': () => '`motion-*` no existe: el movimiento lo resuelven los tokens de motion (`prefers-reduced-motion`)',
	'supports-variant': () => '`supports-*` no existe: el vocabulario de variantes es cerrado',
	'data-ts-variant': () => '`data-ts-*` es el gancho de los componentes, no una variante',
	'breakpoint-missing': (p) => `el corte \`${p.variant}:\` no está en las pantallas del Core; se agrega con extend.screens`,
	'container-missing': (p) => `el contenedor \`${p.variant}:\` de Tailwind (${p.px}px) no vale lo mismo en ningún corte de contenedor del Core; se usa el paso vecino más cercano de la escala (@3xs, @2xs, @xs, @sm, @md, @lg o @xl)`,
	'unknown-variant': (p) =>
		`\`${p.variant}:\` no está en el vocabulario de variantes (hover, focus, focus-visible, active, disabled, checked, invalid, aria-*, data-<nombre>, group-*, peer-*, print, pantallas y @contenedores)`,
	'component-variant': (p) => `\`${p.class}\` es un componente de TaishoDS: las variantes aplican sólo a utilidades (sus estados son \`is-*\`, \`aria\` y los internos)`,
	'marker-with-variants': (p) => `\`${p.class}\` es un marcador y no lleva variantes`,
	'invalid-chain': (p) => `la cadena \`${p.chain}\` no entra en la forma canónica: un contexto (pantalla o @contenedor), \`print:\`, un group/peer y un estado, 3 como máximo`,
	'opacity-modifier': (p) => `\`${p.class}\` lleva un modificador de opacidad (\`${p.opacity}\`) que no existe: el vocabulario es cerrado; hay escalas con alfa (\`bg-grayAlpha-200\`)`,
	'color-family-missing': (p) => `la familia \`${p.family}\` no está en tu tema: se suma una semilla \`${p.family}\` en \`colors\` y se vuelve a correr`,
	'color-step-missing': (p) => `el escalón ${p.step} no existe en TaishoDS (los de la familia \`${p.family}\` son ${p.steps.join(', ')})`,
	'grid-cols-template': (p) => `\`${p.class}\` es una plantilla de columnas propia, y no viene de fábrica: se declara en \`extend.gridCols\` (\`{ '${p.name ?? '<nombre>'}': '${p.value}' }\`) y se usa como \`grid-cols-${p.name ?? '<nombre>'}\``,
	'arbitrary-value': (p) => `\`${p.class}\` lleva un valor arbitrario: el vocabulario es cerrado; la escotilla es un token del config o una utilidad propia en \`utilities\``,
	'no-equivalent': (p) => `\`${p.class}\`: ${p.reason}`,
	'not-in-map': (p) => `\`${p.class}\` no tiene equivalente en TaishoDS: se resuelve a mano`,
	'runtime-class': () => 'la clase se arma en runtime (`${…}`): no se puede traducir; se escribe entera o se arma con un mapa de clases completas',
	'theme-breakpoints': () => 'tu `@theme` redefine `--breakpoint-*`: el corte ya no vale lo que dice la tabla; se pasa a `extend.screens` en `taisho.config.ts` y se escribe a mano',
	'theme-spacing': (p) => `tu \`@theme\` redefine \`--spacing\`: \`${p.class}\` ya no mide ${p.px}px; se revisa a mano (en TaishoDS el número es el valor en px)`,
	'theme-radius': (p) => `tu \`@theme\` redefine \`--radius-*\`: \`${p.class}\` ya no vale lo que dice la tabla; se revisa a mano (radios propios, en \`extend.radius\`)`,
	'theme-text': (p) => `tu \`@theme\` redefine \`--text-*\`: \`${p.class}\` ya no vale lo que dice la tabla; se revisa a mano`,
	'component-conflict': (p) =>
		`\`${p.class}\` de Tailwind no es lo que \`${p.class}\` es en TaishoDS (un componente): el elemento no se tocó; se renombra la clase propia o se escribe ese CSS en una hoja propia`,
	'name-conflict': (p) => `\`${p.class}\` es también un nombre de TaishoDS: el elemento no se tocó; se renombra la clase propia`,
	classlist: (p) =>
		`\`classList\` no se convierte: ${p.converted !== undefined ? `la clase en TaishoDS es \`${p.converted}\` y ` : ''}el elemento necesita la llave \`ts\` en su \`class\`; se hace a mano`,
	'already-scoped': (p) => `este string ya tiene la llave \`ts\` y no se reconvierte; \`${p.class}\` es de Tailwind (en TaishoDS: \`${p.converted}\`)`,
	untouched: (p) =>
		`el elemento no se tocó porque ${p.conflicts.map((t) => `\`${t}\``).join(', ')} choca con un nombre de TaishoDS; después de resolverlo, se convierte \`${p.class}\` a mano (en TaishoDS: \`${p.converted}\`)`,
	'possible-class': () => 'parece una clase de Tailwind pero está en un string que no es claramente una lista de clases: no se tocó; si lo es, se convierte a mano',
	'directive-without-ts': (p) =>
		`la directiva no puede llevar la llave: el elemento necesita un \`class\` con \`ts\` (hoy no lo tiene)${p.component ? '; es un componente tuyo: Tailwind no le pone la llave' : ''}`,
	'tailwind-merge': () => 'TaishoDS no trae un `twMerge`: la cascada de capas hace que tu CSS gane sobre la utilidad sin resolver conflictos de clases; se revisan las llamadas a mano',
	apply: (p) =>
		`\`@apply\` no se reescribe. Traducción: \`${p.translation}\`` +
		(p.untranslated.length ? `; sin traducir: ${p.untranslated.map((s) => `${s.class} (${s.reason ? textoMotivo(s.reason, 'es') : 'no es de Tailwind'})`).join('; ')}` : ''),
	'tailwind-import': () => 'el import de Tailwind no tiene equivalente: el CSS de TaishoDS sale de `taisho generate`; se saca cuando no quede ninguna clase de Tailwind',
	'theme-block': (p) => {
		const pistas = [
			p.families.length ? `colores (${p.families.join(', ')}): semillas en \`colors\` del config` : '',
			p.breakpoints ? 'cortes: `extend.screens`' : '',
			p.radius ? 'radios: `extend.radius`' : '',
			p.spacing ? 'espaciado: `extend.spacing`' : '',
			p.text ? 'tamaños de texto: los de TaishoDS son una escala propia' : '',
		].filter(Boolean);
		return `el \`@theme\` no se migra solo${pistas.length ? ` (${pistas.join('; ')})` : ''}${p.spacing || p.radius || p.text || p.breakpoints ? '; las clases de esas familias quedan sin convertir (tipo `tema`)' : ''}`;
	},
	'tailwind-directive': (p) => `\`@${p.directive}\` es de Tailwind y no tiene equivalente en TaishoDS: se declara en \`taisho.config.ts\` (\`content\`, \`extend\`, \`utilities\`)`,
};

const motivosEn: Catalogo<ParamsMotivoTailwind> = {
	important: () => "`!` (important) doesn't exist. Cascade layers make the utility win without forcing it",
	'arbitrary-variant': (p) => `\`${p.variant}:\` has an arbitrary value, and the variant vocabulary is closed`,
	'dark-variant': () => "`dark:` doesn't exist. Dark mode comes from the theme (`light-dark()`, `createTheme`), not from a class on each element",
	'has-variant': () => "`has-*` doesn't exist. The variant vocabulary is closed",
	'not-variant': () => "`not-*` doesn't exist. The variant vocabulary is closed",
	'structural-variant': () => "structural variants (`first:`, `odd:`…) don't exist. The variant vocabulary is closed",
	'focus-within-variant': () => "`focus-within:` doesn't exist. The variant vocabulary is closed",
	'motion-variant': () => "`motion-*` doesn't exist. The motion tokens handle it (`prefers-reduced-motion`)",
	'supports-variant': () => "`supports-*` doesn't exist. The variant vocabulary is closed",
	'data-ts-variant': () => '`data-ts-*` is the hook for components, not a variant',
	'breakpoint-missing': (p) => `the \`${p.variant}:\` breakpoint isn't one of Core's screens; add it with extend.screens`,
	'container-missing': (p) => `Tailwind's \`${p.variant}:\` container (${p.px}px) doesn't match any Core container breakpoint; use the nearest step of the scale (@3xs, @2xs, @xs, @sm, @md, @lg or @xl)`,
	'unknown-variant': (p) =>
		`\`${p.variant}:\` isn't in the variant vocabulary (hover, focus, focus-visible, active, disabled, checked, invalid, aria-*, data-<name>, group-*, peer-*, print, screens, and @containers)`,
	'component-variant': (p) => `\`${p.class}\` is a TaishoDS component. Variants apply only to utilities (its states are \`is-*\`, \`aria\`, and its internal ones)`,
	'marker-with-variants': (p) => `\`${p.class}\` is a marker and can't take variants`,
	'invalid-chain': (p) => `the \`${p.chain}\` chain doesn't fit the canonical form: one context (screen or @container), \`print:\`, one group/peer, and one state, 3 at most`,
	'opacity-modifier': (p) => `\`${p.class}\` has an opacity modifier (\`${p.opacity}\`) that doesn't exist, and the vocabulary is closed. There are alpha scales (\`bg-grayAlpha-200\`)`,
	'color-family-missing': (p) => `the \`${p.family}\` family isn't in your theme. Add a \`${p.family}\` seed to \`colors\` and run again`,
	'color-step-missing': (p) => `step ${p.step} doesn't exist in TaishoDS (the \`${p.family}\` family has ${p.steps.join(', ')})`,
	'grid-cols-template': (p) => `\`${p.class}\` is a custom column template, and it doesn't ship: declare it in \`extend.gridCols\` (\`{ '${p.name ?? '<name>'}': '${p.value}' }\`) and use it as \`grid-cols-${p.name ?? '<name>'}\``,
	'arbitrary-value': (p) => `\`${p.class}\` has an arbitrary value, and the vocabulary is closed. The way out is a token in your config or your own utility in \`utilities\``,
	'no-equivalent': (p) => `\`${p.class}\`: ${deLaTabla(p.reason)}`,
	'not-in-map': (p) => `\`${p.class}\` has no TaishoDS equivalent: resolve it by hand`,
	'runtime-class': () => "the class is built at runtime (`${…}`), so it can't be translated. Write it in full or build it from a map of complete classes",
	'theme-breakpoints': () =>
		'your `@theme` redefines `--breakpoint-*`, so the breakpoint no longer matches the table. Move it to `extend.screens` in `taisho.config.ts` and write it by hand',
	'theme-spacing': (p) => `your \`@theme\` redefines \`--spacing\`, so \`${p.class}\` no longer measures ${p.px}px. Check it by hand (in TaishoDS the number is the value in px)`,
	'theme-radius': (p) => `your \`@theme\` redefines \`--radius-*\`, so \`${p.class}\` no longer matches the table. Check it by hand (custom radii go in \`extend.radius\`)`,
	'theme-text': (p) => `your \`@theme\` redefines \`--text-*\`, so \`${p.class}\` no longer matches the table. Check it by hand`,
	'component-conflict': (p) =>
		`Tailwind's \`${p.class}\` isn't what \`${p.class}\` is in TaishoDS (a component). The element was left untouched. Rename your class or write that CSS in your stylesheet`,
	'name-conflict': (p) => `\`${p.class}\` is also a TaishoDS name. The element was left untouched. Rename your class`,
	classlist: (p) =>
		`\`classList\` isn't converted. ${p.converted !== undefined ? `The TaishoDS class is \`${p.converted}\`, and the` : 'The'} element needs the \`ts\` scope class in its \`class\`. Do it by hand`,
	'already-scoped': (p) => `this string already has the \`ts\` scope class and isn't converted again. \`${p.class}\` is from Tailwind (in TaishoDS, \`${p.converted}\`)`,
	untouched: (p) =>
		`the element was left untouched because ${yLista(p.conflicts.map((t) => `\`${t}\``))} ${p.conflicts.length > 1 ? 'conflict' : 'conflicts'} with a TaishoDS name. ` +
		`After you resolve it, convert \`${p.class}\` by hand (in TaishoDS, \`${p.converted}\`)`,
	'possible-class': () => "looks like a Tailwind class, but it's in a string that isn't clearly a class list, so it was left untouched. If it is one, convert it by hand",
	'directive-without-ts': (p) =>
		`a directive can't carry the \`ts\` scope class, so the element needs a \`class\` with \`ts\` (it doesn't have one yet)${p.component ? ". It's your own component, and Tailwind doesn't add the class to it" : ''}`,
	'tailwind-merge': () => "TaishoDS doesn't ship a `twMerge`. Cascade layers make your CSS win over the utility without resolving class conflicts. Check the calls by hand",
	apply: (p) =>
		`\`@apply\` isn't rewritten. Translation: \`${p.translation}\`` +
		(p.untranslated.length ? `; not translated: ${p.untranslated.map((s) => `${s.class} (${s.reason ? textoMotivo(s.reason, 'en') : 'not from Tailwind'})`).join('; ')}` : ''),
	'tailwind-import': () => 'the Tailwind import has no equivalent. TaishoDS CSS comes from `taisho generate`. Remove it once no Tailwind classes remain',
	'theme-block': (p) => {
		const pistas = [
			p.families.length ? `colors (${p.families.join(', ')}) become seeds in \`colors\` in the config` : '',
			p.breakpoints ? 'breakpoints go in `extend.screens`' : '',
			p.radius ? 'radii go in `extend.radius`' : '',
			p.spacing ? 'spacing goes in `extend.spacing`' : '',
			p.text ? 'TaishoDS text sizes are their own scale' : '',
		].filter(Boolean);
		return `\`@theme\` isn't migrated for you${pistas.length ? ` (${pistas.join('; ')})` : ''}${p.spacing || p.radius || p.text || p.breakpoints ? '. Classes in those families stay unconverted (type `tema`)' : ''}`;
	},
	'tailwind-directive': (p) => `\`@${p.directive}\` belongs to Tailwind and has no TaishoDS equivalent. Declare it in \`taisho.config.ts\` (\`content\`, \`extend\`, \`utilities\`)`,
};

const notasEs = {
	'map-note': (p: { note: string }) => p.note,
	'disabled-wider': () => '`disabled:` también corre con `aria-disabled="true"`: es más amplio que el de Tailwind, a propósito',
};
const notasEn: typeof notasEs = {
	'map-note': (p) => deLaTabla(p.note),
	'disabled-wider': () => "`disabled:` also applies with `aria-disabled=\"true\"`. It's broader than Tailwind's on purpose",
};

const AVISOS = { es: avisosEs, en: avisosEn };
const MOTIVOS = { es: motivosEs, en: motivosEn };
const NOTAS = { es: notasEs, en: notasEn };

/** El texto de un aviso, sin ubicación. */
export function warningText(warning: WarningData, lang: Lang): string {
	return (AVISOS[lang][warning.code] as (p: WarningData['params']) => string)(warning.params);
}

/** Códigos que informan y no piden acción: se imprimen con `ℹ` y no cuentan para `--strict`. */
const CODIGOS_INFORMATIVOS: ReadonlySet<string> = new Set(['seed-exact', 'more-contrast-low', 'more-contrast-seed-moved']);
export const esAvisoInformativo = (warning: WarningData): boolean => CODIGOS_INFORMATIVOS.has(warning.code);
/** La marca con la que se imprime un aviso. */
export const marcaDeAviso = (warning: WarningData): string => (esAvisoInformativo(warning) ? 'ℹ' : '⚠');

/** El aviso como lo imprimen `generate`, `watch` y el plugin: `archivo:línea: texto`, `archivo: texto` o el texto solo. */
export function warningLine(warning: EngineWarning, lang: Lang): string {
	const donde = warning.file === undefined ? '' : warning.line === undefined ? `${warning.file}: ` : `${warning.file}:${warning.line}: `;
	return donde + warningText(warning, lang);
}

export function textoMotivo(m: MotivoTailwind, idioma: Lang): string {
	return (MOTIVOS[idioma][m.code] as (p: MotivoTailwind['params']) => string)(m.params);
}

export function textoNotas(notas: readonly NotaTailwind[], idioma: Lang): string {
	return notas.map((n) => (NOTAS[idioma][n.code] as (p: NotaTailwind['params']) => string)(n.params)).join('. ');
}
