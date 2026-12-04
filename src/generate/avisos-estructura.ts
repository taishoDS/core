// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { posicionesDe, soloMarkup, type Aviso } from './avisos-clases';
import type { ContentFile } from './compile';

/** La estructura que el JS del Core necesita de un componente: su gancho raíz, la clase con que se escribe y las piezas obligatorias adentro. Sale de `core-datos/contrato.ts`. */
export interface EstructuraDeclarada {
	component: string;
	raiz: string;
	clase?: string;
	/** Si la raíz trae alguno (`atributo` o `atributo="valor"`), es de otro componente y esta estructura no se le aplica. */
	fuera?: string[];
	/** `o`: otros atributos que también cumplen la pieza. `si`: la pieza sólo es obligatoria si la raíz trae ese atributo. */
	piezas: { atributo: string; clase?: string; en?: string; o?: string[]; si?: string }[];
}

/** ¿El elemento cumple `atributo` o `atributo="valor"`? */
export function cumple(el: Pick<Elemento, 'atributos'>, selector: string): boolean {
	const m = /^([^=]+)="([^"]*)"$/.exec(selector);
	return m ? el.atributos.get(m[1]) === m[2] : el.atributos.has(selector);
}

export interface Elemento {
	nombre: string;
	desde: number;
	finApertura: number;
	/** Donde empieza su cierre; si no lo tiene propio, donde lo cierra el de un padre o el fin del texto. */
	finContenido: number;
	/** Tiene su propia etiqueta de cierre. */
	cerrado: boolean;
	padre: number;
	atributos: Map<string, string | null>;
}

const VACIOS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

/** Salta un `{…}` balanceado (con sus strings) desde la llave de apertura en `i`; devuelve el índice tras el cierre, o -1. */
function saltarLlaves(texto: string, i: number): number {
	let profundidad = 0;
	let comilla = '';
	for (let k = i; k < texto.length; k++) {
		const c = texto[k];
		if (comilla) {
			if (c === '\\') k++;
			else if (c === comilla) comilla = '';
		} else if (c === '"' || c === "'" || c === '`') comilla = c;
		else if (c === '{') profundidad++;
		else if (c === '}' && --profundidad === 0) return k + 1;
	}
	return -1;
}

/** Los atributos de una etiqueta (`texto[desde, hasta)`, sin el nombre ni el `>`), en orden. Una expansión (`{...x}`) se anota como `{...`. */
function atributosDe(texto: string, desde: number, hasta: number): Map<string, string | null> | null {
	const atributos = new Map<string, string | null>();
	let i = desde;
	while (i < hasta) {
		const c = texto[i];
		if (/\s|\//.test(c)) i++;
		else if (c === '{') {
			const fin = saltarLlaves(texto, i);
			if (fin < 0 || fin > hasta) return null;
			if (texto.startsWith('{...', i)) atributos.set('{...', null);
			i = fin;
		} else {
			const nombre = /^[^\s=/>{}"']+/.exec(texto.slice(i, hasta))?.[0];
			if (!nombre) return null;
			i += nombre.length;
			let valor: string | null = null;
			const igual = /^\s*=\s*/.exec(texto.slice(i, hasta));
			if (igual) {
				i += igual[0].length;
				if (texto[i] === '"' || texto[i] === "'") {
					const fin = texto.indexOf(texto[i], i + 1);
					if (fin < 0 || fin >= hasta) return null;
					valor = texto.slice(i + 1, fin);
					i = fin + 1;
				} else if (texto[i] === '{') {
					const fin = saltarLlaves(texto, i);
					if (fin < 0 || fin > hasta) return null;
					valor = texto.slice(i, fin);
					i = fin;
				} else {
					const crudo = /^[^\s>]*/.exec(texto.slice(i, hasta))![0];
					valor = crudo;
					i += crudo.length;
				}
			}
			atributos.set(nombre, valor);
		}
	}
	return atributos;
}

/** Fin de una etiqueta de apertura (el índice del `>`), mirando comillas y llaves; -1 si no cierra. */
function finDeApertura(texto: string, desde: number): number {
	let comilla = '';
	let profundidad = 0;
	for (let k = desde; k < texto.length; k++) {
		const c = texto[k];
		if (comilla) {
			if (c === '\\' && profundidad > 0) k++;
			else if (c === comilla) comilla = '';
		} else if (c === '"' || c === "'" || (c === '`' && profundidad > 0)) comilla = c;
		else if (c === '{') profundidad++;
		else if (c === '}') profundidad--;
		else if (c === '>' && profundidad <= 0) return k;
	}
	return -1;
}

/**
 * Los elementos del marcado, en orden de aparición, con su padre y dónde cierran. Empareja aperturas y cierres a mano: las
 * etiquetas vacías (`<input>`) y las que se cierran solas (`<x />`) no abren nada; un cierre que corresponde a un ancestro
 * cierra de paso a los que quedaron abiertos (`<li>`, `<p>`) sin darles cierre propio. En `jsx`/`tsx` un `<` pegado a una
 * palabra (`useState<string>`) es un tipo, no una etiqueta.
 */
export function elementosDe(texto: string, jsx = false): Elemento[] {
	const elementos: Elemento[] = [];
	const pila: number[] = [];
	for (let i = texto.indexOf('<'); i >= 0; i = texto.indexOf('<', i + 1)) {
		if (jsx && /[A-Za-z0-9_$)\]]/.test(texto[i - 1] ?? '')) continue;
		const resto = texto.slice(i, i + 120);
		if (resto[1] === '/') {
			const cierre = /^<\/([A-Za-z][\w.:-]*)\s*>/.exec(resto);
			if (!cierre) continue;
			let hallado = pila.length - 1;
			while (hallado >= 0 && elementos[pila[hallado]].nombre.toLowerCase() !== cierre[1].toLowerCase()) hallado--;
			if (hallado < 0) continue;
			const [propio, ...abiertos] = pila.splice(hallado);
			elementos[propio].cerrado = true;
			for (const k of [propio, ...abiertos]) elementos[k].finContenido = i;
			continue;
		}
		const nombre = /^<([A-Za-z][\w.:-]*)/.exec(resto);
		if (!nombre) continue;
		const fin = finDeApertura(texto, i + nombre[0].length);
		if (fin < 0) continue;
		const atributos = atributosDe(texto, i + nombre[0].length, fin);
		if (!atributos) continue;
		const propio = texto[fin - 1] === '/' || VACIOS.has(nombre[1]);
		elementos.push({ nombre: nombre[1], desde: i, finApertura: fin + 1, finContenido: fin + 1, cerrado: false, padre: pila.at(-1) ?? -1, atributos });
		if (!propio) pila.push(elementos.length - 1);
		i = fin;
	}
	for (const k of pila) elementos[k].finContenido = texto.length;
	return elementos;
}

const EXPANSIONES_O_HIJOS = /\{\.\.\.|\{@render\b|\{@html\b|\{children\b|\{props\.children\b|<slot\b|\bv-bind\s*=|\bv-html\b|\bdangerouslySetInnerHTML\b/;

/** Una etiqueta que es un componente (no un elemento del DOM): su marcado no está en este archivo. */
const esComponente = (nombre: string, ext: string): boolean => /^[A-Z]/.test(nombre) || nombre.includes('.') || nombre.startsWith('svelte:') || (ext === 'vue' && nombre.includes('-'));

function agruparPorRaiz(estructuras: readonly EstructuraDeclarada[]): Map<string, EstructuraDeclarada[]> {
	const porRaiz = new Map<string, EstructuraDeclarada[]>();
	for (const e of estructuras) porRaiz.set(e.raiz, [...(porRaiz.get(e.raiz) ?? []), e]);
	return porRaiz;
}

/** El índice de la raíz más cercana (la de `atributoRaiz`) de `elementos[k]`, sin contarlo a él; -1 si no tiene. */
function raizMasCercana(elementos: readonly Elemento[], k: number, atributoRaiz: string): number {
	let ancestro = elementos[k].padre;
	while (ancestro >= 0 && !elementos[ancestro].atributos.has(atributoRaiz)) ancestro = elementos[ancestro].padre;
	return ancestro;
}

/** Los elementos de adentro de `elementos[raiz]` cuya raíz más cercana (la de `atributoRaiz`) es él. */
function propiosDe(elementos: readonly Elemento[], raiz: number, atributoRaiz: string): Elemento[] {
	const { finApertura, finContenido } = elementos[raiz];
	const propios: Elemento[] = [];
	for (let k = raiz + 1; k < elementos.length && elementos[k].desde < finContenido; k++) {
		if (elementos[k].desde >= finApertura && raizMasCercana(elementos, k, atributoRaiz) === raiz) propios.push(elementos[k]);
	}
	return propios;
}

/** ¿Tiene `elementos[raiz]` adentro un elemento con `pieza` cuya raíz más cercana (la de `atributoRaiz`) es él? */
export function tienePieza(elementos: readonly Elemento[], raiz: number, atributoRaiz: string, pieza: string): boolean {
	return propiosDe(elementos, raiz, atributoRaiz).some((e) => e.atributos.has(pieza));
}

/**
 * Revisa la estructura de los componentes del Core. `missing-part`: una raíz sin una pieza obligatoria adentro (cuenta la raíz
 * más cercana: el date-picker anida campos numéricos). `missing-root-attribute`: un elemento con `ts` y la clase raíz sin el gancho.
 *
 * En `.html`/`.htm` valen las dos. En `.svelte`/`.vue`/`.jsx`/`.tsx`/`.astro` sólo `missing-part`, y se calla si no se puede
 * saber qué hay adentro: la raíz sin cierre en el archivo, un componente, un `<slot>`/hijos o una expansión de atributos.
 */
export function avisosDeEstructura(archivos: Iterable<ContentFile>, estructuras: readonly EstructuraDeclarada[]): Aviso[] {
	const avisos: Aviso[] = [];
	const porRaiz = agruparPorRaiz(estructuras);
	for (const f of archivos) {
		const ext = /\.([A-Za-z0-9]+)$/.exec(f.file)?.[1].toLowerCase() ?? '';
		const esHtml = ext === 'html' || ext === 'htm';
		if (!esHtml && !['svelte', 'vue', 'jsx', 'tsx', 'astro'].includes(ext)) continue;
		const texto = soloMarkup(f.file, f.content);
		if (![...porRaiz.keys()].some((raiz) => texto.includes(raiz)) && !(esHtml && estructuras.some((e) => e.clase && texto.includes(e.clase)))) continue;
		const elementos = elementosDe(texto, ext === 'jsx' || ext === 'tsx');
		const posicion = posicionesDe(texto);
		elementos.forEach((el, indice) => {
			const clases = (el.atributos.get('class') ?? '').split(/\s+/);
			if (esHtml && clases.includes('ts')) {
				for (const e of estructuras) {
					if (!e.clase || !clases.includes(e.clase) || el.atributos.has(e.raiz) || e.piezas.some((p) => el.atributos.has(p.atributo))) continue;
					avisos.push({ file: f.file, ...posicion(el.desde), rule: 'missing-root-attribute', severity: 'error', code: 'missing-root-attribute', params: { component: e.component, class: e.clase, attribute: e.raiz, element: el.nombre } });
				}
			}
			for (const [raiz, declaradas] of porRaiz) {
				if (!el.atributos.has(raiz)) continue;
				if (!esHtml) {
					const dentro = texto.slice(el.finApertura, el.finContenido);
					const hijos = elementos.slice(indice + 1).filter((h) => h.desde < el.finContenido);
					if (!el.cerrado || esComponente(el.nombre, ext) || EXPANSIONES_O_HIJOS.test(dentro) || hijos.some((h) => esComponente(h.nombre, ext))) continue;
				}
				const aplicables = declaradas.filter((d) => !d.fuera?.some((x) => cumple(el, x)));
				const e = aplicables.find((d) => d.clase && clases.includes(d.clase)) ?? aplicables[0];
				if (!e) continue;
				const propios = propiosDe(elementos, indice, raiz);
				for (const pieza of e.piezas) {
					for (const h of pieza.clase ? propios : []) {
						if (!(h.atributos.get('class') ?? '').split(/\s+/).includes(pieza.clase!) || h.atributos.has(pieza.atributo)) continue;
						if (pieza.en && h.nombre !== pieza.en) continue; // la pieza va en esa etiqueta: un `<a class="stepper-trigger">` navega solo
						avisos.push({ file: f.file, ...posicion(h.desde), rule: 'missing-part', severity: 'error', code: 'missing-part-attribute', params: { component: e.component, root: raiz, attribute: pieza.atributo, class: pieza.clase!, element: h.nombre } });
					}
					if (pieza.clase || (pieza.si && !el.atributos.has(pieza.si))) continue;
					if (propios.some((h) => [pieza.atributo, ...(pieza.o ?? [])].some((a) => h.atributos.has(a)))) continue;
					avisos.push({ file: f.file, ...posicion(el.desde), rule: 'missing-part', severity: 'error', code: 'missing-part', params: { component: e.component, root: raiz, attribute: pieza.atributo, ...(pieza.en && { element: pieza.en }) } });
				}
			}
		});
	}
	return avisos;
}

/**
 * `dot-only-without-label`: una insignia de sólo un punto (`ts badge is-dot-only`) sin `aria-label` ni `aria-labelledby`. El punto va
 * `aria-hidden`: sin nombre, el lector de pantalla no lee el estado. Se calla con una expansión de atributos (`{...x}`), que puede traerlo.
 */
export function avisosDePuntoSolo(archivos: Iterable<ContentFile>): Aviso[] {
	const avisos: Aviso[] = [];
	for (const f of archivos) {
		const ext = /\.([A-Za-z0-9]+)$/.exec(f.file)?.[1].toLowerCase() ?? '';
		if (!['html', 'htm', 'svelte', 'vue', 'jsx', 'tsx', 'astro'].includes(ext)) continue;
		const texto = soloMarkup(f.file, f.content);
		if (!texto.includes('is-dot-only')) continue;
		const posicion = posicionesDe(texto);
		for (const el of elementosDe(texto, ext === 'jsx' || ext === 'tsx')) {
			const clases = (el.atributos.get('class') ?? el.atributos.get('className') ?? '').split(/\s+/);
			if (!clases.includes('badge') || !clases.includes('is-dot-only')) continue;
			if (el.atributos.has('aria-label') || el.atributos.has('aria-labelledby') || el.atributos.has('{...')) continue;
			avisos.push({ file: f.file, ...posicion(el.desde), rule: 'dot-only-without-label', severity: 'warning', code: 'dot-only-without-label', params: { element: el.nombre } });
		}
	}
	return avisos;
}

const COLOR_PARADA = /^(?:transparent|white|black|[A-Za-z]+-\d+)$/;
const ES_BORDE = /^border(?:-[tbse])?-(?:\d+|transparent|separator|[A-Za-z]+-\d+)(?:-[A-Za-z]+-\d+)?$/;

/**
 * `class-without-effect`: clases que, solas, no dibujan nada. Las paradas `from-*`, `via-*` y `to-*` sin `bg-linear-to-*`; `border-solid|dashed|dotted`
 * sin un borde en el mismo elemento; `divide-dashed|dotted` sin `divide-x|y`; y `border-dashed` sobre un `divide-*`, que no lo lee. Sólo mira
 * clases escritas a mano (con la llave `ts`); el `hr` ya trae su borde del reset, así que `border-dashed` sobre él no avisa; si el valor trae una expresión (`{…}`, `${…}`) o el elemento una expansión de atributos, calla.
 */
export function avisosDeClasesSinEfecto(archivos: Iterable<ContentFile>): Aviso[] {
	const avisos: Aviso[] = [];
	for (const f of archivos) {
		const ext = /\.([A-Za-z0-9]+)$/.exec(f.file)?.[1].toLowerCase() ?? '';
		if (!['html', 'htm', 'svelte', 'vue', 'jsx', 'tsx', 'astro'].includes(ext)) continue;
		const texto = soloMarkup(f.file, f.content);
		if (!/(?:^|[\s"'`:])(?:from|via|to|border|divide)-/.test(texto)) continue;
		const posicion = posicionesDe(texto);
		for (const el of elementosDe(texto, ext === 'jsx' || ext === 'tsx')) {
			const valor = el.atributos.get('class') ?? el.atributos.get('className') ?? '';
			if (/[{$]/.test(valor) || el.atributos.has('{...')) continue;
			const clases = valor.split(/\s+/).filter(Boolean);
			if (!clases.includes('ts')) continue;
			const bases = clases.map((c) => c.slice(c.lastIndexOf(':') + 1));
			const hay = (re: RegExp) => bases.some((b) => re.test(b));
			const avisar = (clase: string, reason: 'gradient' | 'border' | 'divide' | 'divide-style') =>
				avisos.push({ file: f.file, ...posicion(el.desde), rule: 'class-without-effect', severity: 'warning', code: 'class-without-effect', params: { class: clase, reason, element: el.nombre } });
			// una dirección mal escrita (`bg-linear-to-r`, `bg-gradient-to-r`) ya la avisa `unknown-class`: no se repite acá
			if (!hay(/^bg-(?:linear|gradient)-to-[a-z]+$/)) {
				const parada = clases.find((c) => /^(?:from|via|to)-/.test(c.slice(c.lastIndexOf(':') + 1)) && COLOR_PARADA.test(c.slice(c.lastIndexOf(':') + 1).replace(/^(?:from|via|to)-/, '')));
				if (parada) avisar(parada, 'gradient');
			}
			const estilo = clases.find((c) => /^border-(?:solid|dashed|dotted)$/.test(c.slice(c.lastIndexOf(':') + 1)));
			if (estilo) {
				if (hay(/^divide-[xy]$/)) avisar(estilo, 'divide-style');
				else if (!hay(ES_BORDE) && el.nombre !== 'hr') avisar(estilo, 'border');
			}
			const divisor = clases.find((c) => /^divide-(?:dashed|dotted)$/.test(c.slice(c.lastIndexOf(':') + 1)));
			if (divisor && !hay(/^divide-[xy]$/)) avisar(divisor, 'divide');
		}
	}
	return avisos;
}

/**
 * `scroll-area-without-name`: un `ts scroll-area` sin `aria-label` ni `aria-labelledby`. Lleva `role="region"` y `tabindex="0"` (para llegar al
 * scroll con el teclado) y una región sin nombre no se anuncia. Se calla con una expansión de atributos (`{...x}`), que puede traerlo.
 */
export function avisosDeScrollAreaSinNombre(archivos: Iterable<ContentFile>): Aviso[] {
	const avisos: Aviso[] = [];
	for (const f of archivos) {
		const ext = /\.([A-Za-z0-9]+)$/.exec(f.file)?.[1].toLowerCase() ?? '';
		if (!['html', 'htm', 'svelte', 'vue', 'jsx', 'tsx', 'astro'].includes(ext)) continue;
		const texto = soloMarkup(f.file, f.content);
		if (!texto.includes('scroll-area')) continue;
		const posicion = posicionesDe(texto);
		for (const el of elementosDe(texto, ext === 'jsx' || ext === 'tsx')) {
			const clases = (el.atributos.get('class') ?? el.atributos.get('className') ?? '').split(/\s+/);
			if (!clases.includes('ts') || !clases.includes('scroll-area')) continue;
			if (el.atributos.has('aria-label') || el.atributos.has('aria-labelledby') || el.atributos.has('{...')) continue;
			avisos.push({ file: f.file, ...posicion(el.desde), rule: 'scroll-area-without-name', severity: 'warning', code: 'scroll-area-without-name', params: { element: el.nombre } });
		}
	}
	return avisos;
}

/**
 * Dos avisos de nombre accesible (⚠, no cuentan como error). Se callan con una expansión de atributos (`{...x}`), que puede traerlo.
 * - `icon-only-without-label`: un botón de sólo ícono (`ts button` con `is-icon-only`, también una opción de ToggleGroup) sin
 *   `aria-label` ni `aria-labelledby`. El ícono no da nombre: el botón queda mudo. Si sólo trae `title`, el aviso lo dice (`title: true`).
 * - `group-without-label`: la raíz de un ToggleGroup (`data-ts-toggle-group`) sin `aria-label` ni `aria-labelledby`: el lector de
 *   pantalla anuncia un grupo sin decir de qué es.
 * - `carousel-without-label`: la raíz de un Carousel (`data-ts-carousel`) sin nombre; `carousel-label-redundant`: un nombre que dice
 *   «carrusel» o «carousel», que el rol (`aria-roledescription`) ya anuncia.
 */
export function avisosDeSoloIcono(archivos: Iterable<ContentFile>): Aviso[] {
	const avisos: Aviso[] = [];
	for (const f of archivos) {
		const ext = /\.([A-Za-z0-9]+)$/.exec(f.file)?.[1].toLowerCase() ?? '';
		if (!['html', 'htm', 'svelte', 'vue', 'jsx', 'tsx', 'astro'].includes(ext)) continue;
		const texto = soloMarkup(f.file, f.content);
		if (!texto.includes('is-icon-only') && !texto.includes('data-ts-toggle-group') && !texto.includes('data-ts-carousel')) continue;
		const posicion = posicionesDe(texto);
		for (const el of elementosDe(texto, ext === 'jsx' || ext === 'tsx')) {
			const nombre = el.atributos.get('aria-label');
			if (el.atributos.has('data-ts-carousel') && nombre && /carrusel|carousel/i.test(nombre)) {
				avisos.push({ file: f.file, ...posicion(el.desde), rule: 'carousel-label-redundant', severity: 'warning', code: 'carousel-label-redundant', params: { element: el.nombre, label: nombre } });
			}
			if (el.atributos.has('aria-label') || el.atributos.has('aria-labelledby') || el.atributos.has('{...')) continue;
			const clases = (el.atributos.get('class') ?? el.atributos.get('className') ?? '').split(/\s+/);
			const regla = clases.includes('button') && clases.includes('is-icon-only') ? 'icon-only-without-label' : el.atributos.has('data-ts-toggle-group') ? 'group-without-label' : el.atributos.has('data-ts-carousel') ? 'carousel-without-label' : null;
			if (regla) avisos.push({ file: f.file, ...posicion(el.desde), rule: regla, severity: 'warning', code: regla, params: { element: el.nombre, ...(regla === 'icon-only-without-label' && el.atributos.has('title') && { title: true }) } } as Aviso);
		}
	}
	return avisos;
}

const CONTROLES_DE_CAMPO = new Set(['input', 'textarea', 'select']);
/** El gancho del disparador de Select, Combobox y DatePicker (lo declara `core-datos/contrato.ts`; una prueba lo fija): también es un campo. */
const DISPARADOR_DE_CAMPO = 'data-ts-listbox-trigger';
const ES_GRUPO = (el: Elemento): boolean => el.nombre === 'fieldset' || ['group', 'radiogroup'].includes(el.atributos.get('role') ?? '');

/**
 * `invalid-without-message`: un campo marcado como inválido (`aria-invalid="true"`, o un `input`/`textarea`/`select` o un disparador del Core con `variant-danger`)
 * sin un mensaje asociado: ni él ni el grupo que lo contiene (`fieldset`, `role="group"` o `"radiogroup"`) tienen un `aria-describedby` o un
 * `aria-errormessage` que apunte a un elemento con texto y sin `hidden`. Un `aria-describedby` vacío no cuenta, ni el de cualquier otro ancestro (un `<form>`).
 * Sin el mensaje, el error se distingue sólo por el color (WCAG 1.4.1). Se calla con una expansión de atributos (`{...x}`), con un valor dinámico o que apunta a
 * un `id` que no está en el archivo, y con un mensaje que trae una expresión (`{error}`).
 */
export function avisosDeInvalidoSinMensaje(archivos: Iterable<ContentFile>): Aviso[] {
	const avisos: Aviso[] = [];
	for (const f of archivos) {
		const ext = /\.([A-Za-z0-9]+)$/.exec(f.file)?.[1].toLowerCase() ?? '';
		if (!['html', 'htm', 'svelte', 'vue', 'jsx', 'tsx', 'astro'].includes(ext)) continue;
		const texto = soloMarkup(f.file, f.content);
		if (!texto.includes('aria-invalid') && !texto.includes('variant-danger')) continue;
		const posicion = posicionesDe(texto);
		const elementos = elementosDe(texto, ext === 'jsx' || ext === 'tsx');
		const porId = new Map<string, Elemento>();
		for (const el of elementos) {
			const id = el.atributos.get('id');
			if (id) porId.set(id, el);
		}
		const conTexto = (el: Elemento) => {
			const dentro = texto.slice(el.finApertura, el.finContenido);
			return /\S/.test(dentro.replace(/<[^>]*>/g, '')) || /[{$]/.test(dentro);
		};
		// true: apunta a un mensaje con texto (o no se puede saber); false: no apunta a ninguno
		const mensaje = (el: Elemento): boolean =>
			['aria-describedby', 'aria-errormessage'].some((atributo) => {
				const v = el.atributos.get(atributo);
				if (!v) return false;
				if (/[{$]/.test(v)) return true;
				return v.split(/\s+/).some((id) => { const m = id ? porId.get(id) : undefined; return id !== '' && (!m || (!m.atributos.has('hidden') && conTexto(m))); });
			});
		const asociado = (el: Elemento): boolean => {
			if (mensaje(el)) return true;
			for (let k = el.padre; k >= 0; k = elementos[k].padre) if (ES_GRUPO(elementos[k]) && mensaje(elementos[k])) return true;
			return false;
		};
		for (const el of elementos) {
			if (el.atributos.has('{...')) continue;
			const clases = (el.atributos.get('class') ?? el.atributos.get('className') ?? '').split(/\s+/);
			const esCampo = CONTROLES_DE_CAMPO.has(el.nombre) || el.atributos.has(DISPARADOR_DE_CAMPO);
			const atributo = el.atributos.get('aria-invalid') === 'true' ? 'aria-invalid' : esCampo && clases.includes('ts') && clases.includes('variant-danger') ? 'variant-danger' : null;
			if (!atributo || asociado(el)) continue;
			avisos.push({ file: f.file, ...posicion(el.desde), rule: 'invalid-without-message', severity: 'warning', code: 'invalid-without-message', params: { element: el.nombre, attribute: atributo } });
		}
	}
	return avisos;
}

const ES_RECORTE = /^overflow(?:-[xy])?-(?:auto|scroll|hidden|clip)$/;
const CAMPO_SIN_CONTORNO_PROPIO = new Set(['hidden', 'checkbox', 'radio']);
/** Los componentes de Svelte (o JSX) del DS que dibujan el contorno de campo (`ts-field-box`): `Input`, `Select`, `Combobox`, `DatePicker`, `NumberInput` y `Textarea`. */
const COMPONENTES_DE_CAMPO = new Set(['Input', 'Select', 'Combobox', 'DatePicker', 'NumberInput', 'Textarea']);
/** Un valor cero del vocabulario (`p-0`, `px-none`, `ps-[0px]`): no deja relleno. */
const ES_VALOR_CERO = /-(?:0|none|\[0(?:px|r?em)?\])$/;

/**
 * `scroll-clips-field`: un elemento que recorta (`overflow-auto|scroll|hidden|clip`, en cualquier eje: uno solo ya recorta los dos, y un `ts scroll-area` también) y contiene un campo
 * (`input`, `textarea`, `select`, el disparador de Select, Combobox y DatePicker, o los componentes `Input`, `Select`, `Combobox`, `DatePicker`, `NumberInput` y `Textarea`)
 * sin relleno en línea a los dos lados (`p-*`, `px-*`, o `ps-*` junto con `pe-*`; un valor cero como `p-none` no cuenta).
 * El contorno y el anillo de foco de los campos se dibujan por fuera de su caja y el recorte los corta del lado que no tiene relleno; un
 * `ts scroll-area` también recorta, así que avisa igual. Se calla con una expansión de atributos (`{...x}`) o con una expresión en `class`, que puede traer el relleno,
 * y con un campo que tiene, entre él y el contenedor, un elemento con el relleno del lado que falta.
 * `side`: `both` (ningún lado), `start` o `end` (el que falta).
 */
export function avisosDeScrollQueRecortaCampo(archivos: Iterable<ContentFile>): Aviso[] {
	const avisos: Aviso[] = [];
	for (const f of archivos) {
		const ext = /\.([A-Za-z0-9]+)$/.exec(f.file)?.[1].toLowerCase() ?? '';
		if (!['html', 'htm', 'svelte', 'vue', 'jsx', 'tsx', 'astro'].includes(ext)) continue;
		const texto = soloMarkup(f.file, f.content);
		if (!texto.includes('overflow') && !texto.includes('scroll-area')) continue;
		const posicion = posicionesDe(texto);
		const elementos = elementosDe(texto, ext === 'jsx' || ext === 'tsx');
		const esCampo = (el: Elemento) =>
			el.atributos.has(DISPARADOR_DE_CAMPO) ||
			((CONTROLES_DE_CAMPO.has(el.nombre) || COMPONENTES_DE_CAMPO.has(el.nombre)) && !CAMPO_SIN_CONTORNO_PROPIO.has(el.atributos.get('type') ?? ''));
		/** Las clases de `el` sin variante; `null` si no se pueden saber (expansión o expresión en `class`). */
		const clasesDe = (el: Elemento): string[] | null => {
			if (el.atributos.has('{...')) return null;
			const valor = el.atributos.get('class') ?? el.atributos.get('className') ?? '';
			if (/[{$]/.test(valor)) return null;
			return valor.split(/\s+/).map((c) => c.slice(c.lastIndexOf(':') + 1));
		};
		const rellenoDe = (clases: string[]) => {
			const relleno = (re: RegExp) => clases.some((c) => re.test(c) && !ES_VALOR_CERO.test(c));
			const todo = relleno(/^p(?:x)?-/);
			return { inicio: todo || relleno(/^p[sl]-/), fin: todo || relleno(/^p[er]-/) };
		};
		for (const [k, el] of elementos.entries()) {
			const clases = clasesDe(el);
			if (!clases || !(clases.some((c) => ES_RECORTE.test(c)) || (clases.includes('ts') && clases.includes('scroll-area')))) continue;
			const propio = rellenoDe(clases);
			if (propio.inicio && propio.fin) continue;
			let inicio = false;
			let fin = false;
			for (const o of elementos) {
				if (o.desde <= el.desde || o.desde >= el.finContenido || !esCampo(o)) continue;
				// Los ancestros del campo dentro del contenedor: si uno trae el relleno que falta, ese lado queda cubierto.
				let cubiertoInicio = propio.inicio;
				let cubiertoFin = propio.fin;
				for (let a = o.padre; a > k && !(cubiertoInicio && cubiertoFin); a = elementos[a].padre) {
					const c = clasesDe(elementos[a]);
					if (!c) { cubiertoInicio = cubiertoFin = true; break; }
					const r = rellenoDe(c);
					cubiertoInicio ||= r.inicio;
					cubiertoFin ||= r.fin;
				}
				inicio ||= !cubiertoInicio;
				fin ||= !cubiertoFin;
			}
			if (!inicio && !fin) continue;
			const side = inicio && fin ? 'both' : inicio ? 'start' : 'end';
			avisos.push({ file: f.file, ...posicion(el.desde), rule: 'scroll-clips-field', severity: 'warning', code: 'scroll-clips-field', params: { element: el.nombre, side } });
		}
	}
	return avisos;
}
