// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { derivarVocabulario, type ContentFile, type Vocabulario } from './compile';
import { avisosEstructuradosDeMarkup } from './avisos-clases';
import { warningLine } from '../generate-cli/mensajes-avisos';
import type { TaishoConfig } from './vocabulary';

const severidades = (file: string, content: string) => avisosEstructuradosDeMarkup([{ file, content }], vocabulario).map((a) => `${a.severity}:${a.params && 'class' in a.params ? a.params.class : ''}`);
const avisosDeMarkup = (archivos: ContentFile[], v: Vocabulario) => [...new Set(avisosEstructuradosDeMarkup(archivos, v).map((a) => warningLine(a, 'es')))];

const config: TaishoConfig = {
	themes: { principal: { colors: { brand: '#4F46E5' } } },
	fontFaces: [],
	defaultStates: { success: '#16A34A', warning: '#D97706', info: '#2563EB', danger: '#DC2626' },
	utilities: { 'card-hero': ['flex', 'gap-base'] },
};
const vocabulario = derivarVocabulario(config);
const avisos = (file: string, content: string) => avisosDeMarkup([{ file, content }], vocabulario);

describe('avisosDeMarkup — (A) clase con forma del DS que no existe', () => {
	it('un typo con sugerencia, con la línea', () => {
		expect(avisos('a.html', '<p>x</p>\n<div class="ts gird-cols-3"></div>')).toEqual(['a.html:2: "gird-cols-3" no existe en el DS y no se emite. ¿Se quiso decir "grid-cols-3"?']);
		expect(avisos('a.html', '<div class="ts gap-bse"></div>')).toEqual(['a.html:1: "gap-bse" no existe en el DS y no se emite. ¿Se quiso decir "gap-base"?']);
	});
	it('un valor numérico fuera de la escala, sin sugerencia que inventar', () => {
		const [a] = avisos('a.html', '<div class="ts m-17"></div>');
		expect(a).toMatch(/^a\.html:1: "m-17" no existe en el DS y no se emite\./);
		expect(avisos('a.html', '<div class="ts p-45"></div>')[0]).toContain('"p-45"');
	});
	it('con variante válida y base inexistente, la sugerencia conserva la variante', () => {
		expect(avisos('a.html', '<div class="ts md:gird-cols-3"></div>')).toEqual(['a.html:1: "md:gird-cols-3" no existe en el DS y no se emite. ¿Se quiso decir "md:grid-cols-3"?']);
	});
	it('no avisa por clases propias, BEM ni ganchos de JS', () => {
		expect(avisos('a.html', '<div class="ts card hero js-toggle card__title is-open site-header flex-item grid-item text-muted"></div>')).toEqual([]);
	});
	it('no avisa por nombres del DS, utilities propias, variantes válidas ni valores con barra', () => {
		expect(avisos('a.html', '<div class="ts flex gap-base p-4 md:grid-cols-3 w-1/4 card-hero variant-primary size-md bg-brand-500 hover:bg-brand-600"></div>')).toEqual([]);
	});
	it('un nombre viejo (se renombró) apunta al sucesor', () => {
		expect(avisos('a.html', '<div class="ts text-center ml-base"></div>')).toEqual([
			'a.html:1: "text-center" es un nombre viejo y no se emite. ¿Se quiso decir "align-center"?',
			'a.html:1: "ml-base" es un nombre viejo y no se emite. ¿Se quiso decir "ms-base"?',
		]);
	});
	it('un nombre de Tailwind con equivalente, un prefijo de un nombre del DS y un valor de modificador inexistente', () => {
		expect(avisos('a.html', '<div class="ts shrink-0"></div>')).toEqual(['a.html:1: "shrink-0" no existe en el DS y no se emite. ¿Se quiso decir "flex-shrink-0"?']);
		expect(avisos('a.html', '<div class="ts input-prefix"></div>')).toEqual(['a.html:1: "input-prefix" no existe en el DS y no se emite.']);
		expect(avisos('a.html', '<div class="ts variant-fancy"></div>')).toEqual(['a.html:1: "variant-fancy" no existe en el DS y no se emite.']);
		expect(avisos('a.html', '<div class="ts shape-default level-2"></div>')).toEqual([
			'a.html:1: "shape-default" no existe en el DS y no se emite.',
			'a.html:1: "level-2" no existe en el DS y no se emite.',
		]);
	});
	it('las clases del usuario con forma propia siguen sin avisar', () => {
		expect(avisos('a.html', '<div class="ts container hero-title page news-card lead is-active btn-primary tag-list"></div>')).toEqual([]);
	});
	it('un nombre dentro de una familia de escala del DS (col-span-, max-w-, gap-x-…) que no existe avisa sin sugerencia', () => {
		expect(avisos('a.html', '<div class="ts col-span-huge"></div>')).toEqual(['a.html:1: "col-span-huge" no existe en el DS y no se emite.']);
		expect(avisos('a.html', '<div class="ts md:max-w-huge gap-x-wide"></div>')).toEqual(['a.html:1: "md:max-w-huge" no existe en el DS y no se emite.', 'a.html:1: "gap-x-wide" no existe en el DS y no se emite.']);
		expect(severidades('a.html', '<div class="ts max-w-container col-span-hero gap-x-wide col-span-huge"></div>')).toEqual(['warning:max-w-container', 'warning:col-span-hero', 'warning:gap-x-wide', 'warning:col-span-huge']);
		expect(severidades('a.html', '<div class="ts m-17"></div>')).toEqual(['error:m-17']);
		expect(severidades('a.html', '<div class="ts max-w-screen max-w-modal"></div>')).toEqual(['error:max-w-screen', 'error:max-w-modal']);
	});
	it('`palabra-número` con una raíz que el DS no define (`step-2`, `col-6`) es un aviso sin sugerencia; con una raíz del DS (`p-99`) sigue siendo error', () => {
		expect(severidades('a.html', '<div class="ts step-2 col-6 p-99"></div>')).toEqual(['warning:step-2', 'warning:col-6', 'error:p-99']);
		expect(avisos('a.html', '<div class="ts step-2"></div>')).toEqual(['a.html:1: "step-2" no existe en el DS y no se emite.']);
		expect(severidades('a.html', '<div class="ts bg-otra-500 gird-cols-3"></div>')).toEqual(['error:bg-otra-500', 'error:gird-cols-3']);
	});
	it('un nombre del DS más un sufijo propio no avisa', () => {
		expect(avisos('a.html', '<div class="ts min-h-screen-propia col-span-full-mobile min-h-screen-mobile grid-cols-auto-fill"></div>')).toEqual([]);
	});
	it('`fontsize-N` (el nombre del token) apunta a `text-N`; `slide-3` y un `fontsize-N` sin `text-N` no avisan', () => {
		expect(avisos('a.html', '<div class="ts fontsize-12 md:fontsize-16"></div>')).toEqual(['a.html:1: "fontsize-12" no existe en el DS y no se emite. ¿Se quiso decir "text-12"?', 'a.html:1: "md:fontsize-16" no existe en el DS y no se emite. ¿Se quiso decir "md:text-16"?']);
		expect(severidades('a.html', '<div class="ts fontsize-12"></div>')).toEqual(['error:fontsize-12']);
		expect(avisos('a.html', '<div class="ts slide-3 fontsize-13"></div>')).toEqual([]);
	});
	it('un elemento sin `ts` y sin nada inequívoco del DS no avisa nada, ni el typo', () => {
		expect(avisos('a.html', '<div class="gird-cols-3 mt-3"></div>')).toEqual([]);
	});
});

describe('avisosDeMarkup — (B) falta la llave `ts`', () => {
	it('clases compuestas del DS sin `ts`', () => {
		expect(avisos('a.html', '\n<div class="flex gap-base"></div>')).toEqual(['a.html:2: <div> usa clases del DS ("gap-base") pero no lleva la clase `ts`, y sin ella no recibe estilo.']);
	});
	it('un modificador de componente cuenta', () => {
		expect(avisos('a.html', '<button class="button variant-primary"></button>')[0]).toContain('("variant-primary")');
	});
	it('también en svelte, vue, astro, jsx y tsx; la variante se quita', () => {
		for (const f of ['a.svelte', 'a.vue', 'a.astro', 'a.jsx', 'a.tsx']) {
			expect(avisos(f, '<main>\n<div class="md:gap-base"></div></main>')).toHaveLength(1);
		}
		expect(avisos('a.jsx', '<div className="gap-base"></div>')).toHaveLength(1);
	});
	it('una palabra común sola no alcanza (button, table, card, flex, grid, hidden)', () => {
		expect(avisos('a.html', '<div class="button table card flex grid hidden link"></div>')).toEqual([]);
	});
	it('un componente (mayúscula, kebab o con punto) pone la llave él', () => {
		expect(avisos('a.svelte', '<Button class="gap-base"></Button><nav-bar class="gap-base"/><Foo.Bar class="gap-base" />')).toEqual([]);
	});
	it('un class dinámico o parcial, un string de JS y los formatos que no son markup no avisan', () => {
		expect(avisos('a.svelte', '<div class="gap-base {x}"></div><div class={y}></div><div class="a ${b}"></div>')).toEqual([]);
		expect(avisos('a.svelte', '<script>const h = \'<div class="gap-base">\';</script>\n<!-- <div class="gap-base"> -->')).toEqual([]);
		expect(avisos('a.js', 'el.innerHTML = \'<div class="gap-base">\'')).toEqual([]);
		expect(avisos('a.md', '<div class="gap-base"></div>')).toEqual([]);
	});
	it('un class con `ts-` es markup clásico: no avisa', () => {
		expect(avisos('a.html', '<div class="ts-flex gap-base"></div>')).toEqual([]);
	});
	it('si falta la llave, valida además los tokens del elemento', () => {
		expect(avisos('a.html', '<div class="gap-base gird-cols-3"></div>')).toHaveLength(2);
	});
	it('un elemento correcto no avisa', () => {
		expect(avisos('a.html', '<div class="ts flex gap-base"><span class="ts align-center"></span></div>')).toEqual([]);
	});
});

describe('avisosDeMarkup — modificadores de utilidades propias', () => {
	const vm = derivarVocabulario({ ...config, utilities: { 'mi-button': ['flex'], 'mi-button.destructive': ['gap-base'], 'mi-button.destructive.outlined': ['gap-half'], 'mi-badge': ['flex'], 'mi-badge.destructive': ['gap-half'] } });
	const av = (content: string) => avisosDeMarkup([{ file: 'a.html', content }], vm);
	it('las claves con punto no son nombres de clase', () => {
		expect(vm.vocabulario).not.toContain('mi-button.destructive');
		expect(vm.esUtilidad('mi-button.destructive')).toBe(false);
	});
	it('un modificador junto a su propia es válido, también con prefijo en la propia', () => {
		expect(av('<button class="ts mi-button destructive outlined"></button>')).toEqual([]);
		expect(av('<button class="ts md:mi-button destructive"></button>')).toEqual([]);
	});
	it('un modificador sin su propia avisa', () => {
		expect(av('<button class="ts destructive"></button>')).toEqual(['a.html:1: "destructive" es un modificador de "mi-button", "mi-badge" y no hace nada sin una de ellas en el mismo elemento.']);
		expect(av('<button class="ts outlined flex"></button>')[0]).toContain('"outlined" es un modificador de "mi-button" y no hace nada sin ella');
	});
	it('md:destructive no existe y apunta a la propia', () => {
		expect(av('<button class="ts mi-button md:destructive"></button>')).toEqual(['a.html:1: "md:destructive" no se emite: "destructive" es un modificador de "mi-button", "mi-badge" y no lleva variante; se pone la variante en la propia (p. ej. "md:mi-button").']);
	});
	it('un modificador con el nombre de otro del DS no se trata como propio', () => {
		const v = derivarVocabulario({ ...config, utilities: { 'mi-link': ['flex'], 'mi-link.variant-primary': ['gap-half'] } });
		expect(avisosDeMarkup([{ file: 'a.html', content: '<a class="ts button variant-primary"></a>' }], v)).toEqual([]);
	});
});

describe('avisosDeMarkup: atributo que no se lee como clases (red de seguridad)', () => {
	it.each([
		['svelte', 'Card.svelte', '<Card variant="ts p-4" />'],
		['vue', 'Card.vue', '<template><Card ui="ts p-4"></Card></template>'],
		['tsx', 'Card.tsx', 'export const A = () => <Card ui="ts p-4" />;'],
		['astro', 'Card.astro', '---\n---\n<Card ui="ts p-4" />'],
		['html', 'a.html', '<div data-ui="ts p-4"></div>'],
	])('avisa en %s con el atributo y las clases', (_n, file, content) => {
		const [a] = avisosEstructuradosDeMarkup([{ file, content }], vocabulario);
		expect(a).toMatchObject({ code: 'ignored-attribute', rule: 'ignored-attribute', severity: 'warning', file, line: expect.any(Number) });
		expect(a.params).toMatchObject({ classes: ['p-4'] });
	});

	it('el mensaje nombra el atributo y las clases, en español y en inglés', () => {
		const [a] = avisosEstructuradosDeMarkup([{ file: 'a.html', content: '<div ui="ts p-4 flex"></div>' }], vocabulario);
		expect(warningLine(a, 'es')).toContain('el atributo `ui` trae la clase `ts` y clases del DS ("p-4", "flex")');
		expect(warningLine(a, 'en')).toContain('The `ui` attribute holds the `ts` class and DS classes ("p-4", "flex")');
	});

	it('no avisa si el atributo se lee como clases, si falta `ts` o si no hay clases del DS', () => {
		for (const [file, content] of [
			['a.html', '<div wrapperClass="ts p-4"></div>'],
			['a.html', '<div data-active-class="ts p-4"></div>'],
			['a.html', '<div class="ts p-4"></div>'],
			['a.html', '<div title="p-4 flex"></div>'],
			['a.html', '<div title="ts"></div>'],
			['a.html', '<div title="ts mi-clase-propia"></div>'],
			['a.html', '<!-- <div ui="ts p-4"></div> -->'],
		] as const) {
			expect(avisos(file, content), content).toEqual([]);
		}
	});
});

describe('avisosDeMarkup: nombres de Tailwind sin equivalente y el importante', () => {
	const aviso = (content: string) => avisosEstructuradosDeMarkup([{ file: 'a.html', content }], vocabulario);

	it.each(['rotate-12', 'border-double', 'outline-hidden', 'grayscale', 'bg-gradient-to-tr'])('%s avisa con el motivo de la tabla y no se emite', (clase) => {
		const [a] = aviso(`<div class="ts ${clase}"></div>`);
		expect(a).toMatchObject({ code: 'class-without-equivalent', rule: 'unknown-class', severity: 'warning', params: { class: clase } });
		expect(warningLine(a, 'es')).toContain(`"${clase}" es un nombre de otro framework sin equivalente en el DS y no se emite: `);
		expect(warningLine(a, 'en')).toContain(`"${clase}" is a name from another framework with no DS equivalent, so it isn't emitted: `);
	});

	it.each(['rotate-45', '-rotate-90', 'border-dashed', 'border-dotted', 'bg-gradient-to-r', 'bg-linear-to-b', 'from-gray-500', 'via-brand-400', 'to-transparent'])('%s ya tiene equivalente y no avisa', (clase) => {
		const as = aviso(`<div class="ts ${clase}"></div>`);
		expect(as.filter((a) => a.code === 'class-without-equivalent')).toEqual([]);
	});

	it('-rotate-N propone rotate-neg-N (nunca el giro al revés) y -rotate-180 propone rotate-180', () => {
		const sug = (clase: string) => aviso(`<div class="ts ${clase}"></div>`).map((a) => ('suggestion' in a ? a.suggestion : undefined));
		expect(sug('-rotate-90')).toEqual(['rotate-neg-90']);
		expect(sug('-rotate-45')).toEqual(['rotate-neg-45']);
		expect(sug('md:-rotate-90')).toEqual(['md:rotate-neg-90']);
		expect(sug('-rotate-180')).toEqual(['rotate-180']);
	});

	it('las clases de giro del DS que no existen explican el paso o la forma correcta', () => {
		expect(avisos('a.html', '<div class="ts rotate-neg-180"></div>')[0]).toContain('"rotate-180"');
		expect(avisos('a.html', '<div class="ts rotate-30"></div>')[0]).toContain('el giro tiene pasos fijos');
		expect(avisos('a.html', '<div class="ts -rotate-30"></div>')[0]).toContain('el giro tiene pasos fijos');
		expect(avisos('a.html', '<div class="ts rotate-neg-30"></div>')[0]).toContain('el giro tiene pasos fijos');
	});

	it('bg-linear-to-r|l y bg-gradient-to-r|l explican que la dirección es lógica y proponen e|s', () => {
		const [a] = aviso('<div class="ts bg-linear-to-r from-brand-500"></div>');
		expect(a).toMatchObject({ code: 'physical-gradient-direction', suggestion: 'bg-linear-to-e' });
		expect(warningLine(a, 'es')).toContain('lógica');
		expect(warningLine(a, 'en')).toContain('logical');
		expect(aviso('<div class="ts md:bg-gradient-to-l"></div>')[0]).toMatchObject({ suggestion: 'md:bg-linear-to-s' });
	});

	it('el motivo sale en el idioma pedido', () => {
		const [a] = aviso('<div class="ts outline-hidden"></div>');
		expect(warningLine(a, 'es')).toContain('no hay `outline-hidden`');
		expect(warningLine(a, 'en')).toContain("there's no `outline-hidden`");
	});

	it('conserva la variante en el nombre y avisa una vez por clase', () => {
		const as = aviso('<div class="ts md:rotate-12 grayscale"></div>');
		expect(as.map((a) => a.params)).toMatchObject([{ class: 'md:rotate-12' }, { class: 'grayscale' }]);
	});

	it.each([
		['!p-4', 'p-4'],
		['p-4!', 'p-4'],
		['hover:!p-4', 'hover:p-4'],
		['md:flex!', 'md:flex'],
	])('%s (importante de Tailwind) avisa y propone la clase sin el !', (clase, sugerida) => {
		const [a] = aviso(`<div class="ts ${clase}"></div>`);
		expect(a).toMatchObject({ code: 'important-class', rule: 'unknown-class', severity: 'warning', suggestion: sugerida, params: { class: clase, suggestion: sugerida } });
		expect(warningLine(a, 'es')).toContain(`"${clase}" no se emite: el modificador importante`);
		expect(warningLine(a, 'es')).toContain(`¿Se quiso decir "${sugerida}"?`);
		expect(warningLine(a, 'en')).toContain(`Did you mean "${sugerida}"?`);
	});

	it('lo que ya avisaba sigue igual (la sugerencia del mapa gana al motivo)', () => {
		expect(avisos('a.html', '<div class="ts shrink-0"></div>')).toEqual(['a.html:1: "shrink-0" no existe en el DS y no se emite. ¿Se quiso decir "flex-shrink-0"?']);
	});

	it('las clases propias parecidas a las de Tailwind no avisan, ni sin la llave `ts`', () => {
		expect(avisos('a.html', '<div class="ts text-muted flex-item grid-item rotate-hero"></div>')).toEqual([]);
		expect(avisos('a.html', '<div class="rotate-12 grayscale !p-4"></div>')).toEqual([]);
	});

	it('una utilidad propia con el nombre de una de Tailwind cuenta como válida', () => {
		const v = derivarVocabulario({ ...config, utilities: { grayscale: ['flex'], 'border-double': ['flex'] } });
		expect(avisosDeMarkup([{ file: 'a.html', content: '<div class="ts grayscale border-double"></div>' }], v)).toEqual([]);
	});
});

describe('regla opcional other-scale: medidas con el nombre de otro framework y otro valor', () => {
	const conRegla = (content: string) => avisosEstructuradosDeMarkup([{ file: 'a.html', content }], vocabulario, { otherScale: true });

	it('apagada por defecto: p-4 es una clase válida y no avisa', () => {
		expect(avisos('a.html', '<div class="ts p-4 w-64 gap-4"></div>')).toEqual([]);
		expect(avisosEstructuradosDeMarkup([{ file: 'a.html', content: '<div class="ts p-4"></div>' }], vocabulario, {})).toEqual([]);
	});

	it.each([
		['p-4', 4, 16, 'p-16'],
		['w-64', 64, 256, 'w-256'],
		['gap-4', 4, 16, 'gap-16'],
		['p-6', 6, 24, 'p-24'],
		['mt-8', 8, 32, 'mt-32'],
		['max-w-24', 24, 96, 'max-w-96'],
	])('%s avisa el valor real, el del otro framework y el equivalente del mapa', (clase, px, otherPx, equivalent) => {
		const [a, ...resto] = conRegla(`<div class="ts ${clase}"></div>`);
		expect(resto).toEqual([]);
		expect(a).toMatchObject({ code: 'other-scale', rule: 'other-scale', severity: 'warning', params: { class: clase, px, otherPx, equivalent } });
		expect(a.suggestion).toBeUndefined();
		expect(warningLine(a, 'es')).toBe(`a.html:1: "${clase}" vale ${px} px en TaishoDS; el mismo número vale ${otherPx} px en otro framework. Para ${otherPx} px se escribe "${equivalent}".`);
		expect(warningLine(a, 'en')).toBe(`a.html:1: "${clase}" is ${px} px in TaishoDS; the same number is ${otherPx} px in another framework. For ${otherPx} px, write "${equivalent}".`);
	});

	it('un paso sin equivalente en la escala (w-96 son 384 px) avisa igual, sin proponer nada', () => {
		const [a] = conRegla('<div class="ts w-96"></div>');
		expect(a).toMatchObject({ code: 'other-scale', params: { class: 'w-96', px: 96, otherPx: 384 } });
		expect(a.params).not.toHaveProperty('equivalent');
		expect(warningLine(a, 'es')).toContain('No hay una clase de 384 px con ese prefijo.');
		expect(warningLine(a, 'en')).toContain('There is no 384 px class with that prefix.');
	});

	it('conserva la variante y cuenta una vez por clase', () => {
		const as = conRegla('<div class="ts md:p-4 hover:w-64 p-2"></div>');
		expect(as.map((a) => a.params)).toMatchObject([{ class: 'md:p-4' }, { class: 'hover:w-64' }, { class: 'p-2' }]);
	});

	it('los nombres que no son medidas pero cambian de valor (blur-sm, leading-10) avisan sin px', () => {
		const [a] = conRegla('<div class="ts blur-sm"></div>');
		expect(a).toMatchObject({ code: 'other-scale', params: { class: 'blur-sm', equivalent: 'blur-md' } });
		expect(a.params).not.toHaveProperty('px');
		expect(warningLine(a, 'es')).toBe('a.html:1: "blur-sm" existe en TaishoDS pero no vale lo mismo que en otro framework. El equivalente es "blur-md".');
		expect(warningLine(a, 'en')).toContain('The equivalent is "blur-md".');
	});

	it('no avisa lo que vale igual en los dos (p-0), las palabras de ritmo ni lo que no es una medida', () => {
		expect(conRegla('<div class="ts p-0 p-base gap-half flex w-full w-1/2 md:grid-cols-3 radius-lg"></div>')).toEqual([]);
	});

	it('sólo los elementos con la llave `ts`: sin ella la clase la pinta el otro framework', () => {
		expect(conRegla('<div class="p-4 w-64"></div>').filter((a) => a.code === 'other-scale')).toEqual([]);
	});

	it('no pisa los avisos de siempre: una clase inexistente sigue siendo unknown-class', () => {
		expect(conRegla('<div class="ts p-45"></div>').map((a) => a.code)).toEqual(['unknown-class']);
	});
});

describe('un prefijo de contenedor que se quitó (@2xl: a @7xl:): check avisa igual que generate, con el mismo reemplazo', () => {
	const aviso = (clase: string, v: Vocabulario = vocabulario) => avisosEstructuradosDeMarkup([{ file: 'a.html', content: `<div class="ts cq"><p class="ts ${clase}"></p></div>` }], v).filter((a) => a.code === 'unknown-prefix');
	it('@3xl: → @md:, @5xl: → @lg: y @7xl: → @xl:, con la clase entera como sugerencia', () => {
		expect(aviso('@3xl:grid-cols-3')).toMatchObject([{ severity: 'error', params: { prefix: '@3xl:', class: '@3xl:grid-cols-3', suggestion: '@md:' }, suggestion: '@md:grid-cols-3' }]);
		expect(aviso('@5xl:flex')[0].params).toMatchObject({ suggestion: '@lg:' });
		expect(aviso('@7xl:grid')[0].params).toMatchObject({ suggestion: '@xl:' });
	});
	it('el texto sale en los dos idiomas', () => {
		const [a] = aviso('@3xl:grid-cols-3');
		expect(warningLine(a, 'es')).toContain('el prefijo "@3xl:" no existe (en "@3xl:grid-cols-3")');
		expect(warningLine(a, 'es')).toContain('@md:');
		expect(warningLine(a, 'en')).toContain('The prefix "@3xl:" doesn\'t exist (in "@3xl:grid-cols-3")');
		expect(warningLine(a, 'en')).toContain('@md:');
	});
	it('@2xl:, @4xl: y @6xl: avisan sin proponer un vecino de otro ancho', () => {
		for (const c of ['@2xl:flex', '@4xl:flex', '@6xl:flex']) expect(aviso(c)[0].params, c).not.toHaveProperty('suggestion');
	});
	it('con otra variante delante se detecta, y los cortes vigentes no avisan', () => {
		expect(aviso('hover:@3xl:flex')).toHaveLength(1);
		expect(aviso('@md:flex @lg:flex @xl:flex @3xs:flex')).toEqual([]);
	});
	it('con extend.containers un @2xl: propio existe y no avisa', () => {
		const v = derivarVocabulario({ ...config, extend: { containers: { '2xl': '1536px' } } });
		expect(aviso('@2xl:flex', v)).toEqual([]);
	});
});
