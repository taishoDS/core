// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Metafile } from 'esbuild';
import { construirCoreDirecto, PESADOS_DIRECTO, type ArchivoJs } from './build-core-directo';
import { MODULOS, archivoDe, PESADOS, type NombreModulo } from '../src/lib/core/modulos';

const CORE = path.resolve(__dirname, '../src/lib/core');
const nombres = Object.keys(MODULOS) as NombreModulo[];
const pesados = nombres.filter((n) => MODULOS[n].pesado);
const livianos = nombres.filter((n) => !MODULOS[n].pesado);

let archivos: ArchivoJs[];
const metafiles: Metafile[] = [];

beforeAll(async () => {
	archivos = await construirCoreDirecto({ minify: true, metafiles });
}, 120_000);

const de = (ruta: string) => archivos.find((a) => a.ruta === ruta)!.texto;

describe('Core del Modo directo', () => {
	it('la base no contiene el código de ningún módulo pesado', () => {
		const [base] = metafiles;
		const entrada = Object.values(base.outputs)[0];
		const dentro = Object.keys(entrada.inputs);
		const prohibidos = [...pesados.map(archivoDe), 'grid-logic'].flatMap((f) => [`src/lib/core/${f}.ts`, `src/lib/core/logica/${f}.ts`]);
		expect(dentro.filter((i) => prohibidos.includes(i))).toEqual([]);
		for (const n of livianos) expect(dentro, n).toContain(`src/lib/core/${archivoDe(n)}.ts`);
	});

	it('la base se basta sola: ningún import estático, y los pesados son sólo import() a archivos hermanos', () => {
		const base = de('taisho.core.js');
		expect(base).not.toMatch(/^import[ {]/m);
		expect(base).not.toMatch(/\bfrom\s*["']\.\//);
		const pedidos = [...new Set([...base.matchAll(/import\("\.\/(taisho\.core\.[\w-]+\.js)"\)/g)].map((x) => x[1]))].sort();
		expect(pedidos).toEqual(PESADOS_DIRECTO.map((n) => `taisho.core.${n}.js`).sort());
		for (const p of pedidos) expect(archivos.map((a) => a.ruta), p).toContain(p);
	});

	it('los archivos a pedido de la tabla existen y cada pesado con gancho tiene el suyo', () => {
		for (const { modulo } of PESADOS) {
			const archivo = archivoDe(modulo);
			expect(fs.existsSync(path.join(CORE, 'pesados', `${archivo}.ts`)), archivo).toBe(true);
		}
		const dueños = new Set(pesados.map(archivoDe));
		// `key-warning` (el aviso de la llave) es a pedido pero no es un componente: sólo se pide en desarrollo local.
		for (const n of PESADOS_DIRECTO.filter((x) => x !== 'key-warning')) expect(dueños.has(n), n).toBe(true);
	});

	it('base.ts registra los livianos de la tabla, y sólo ésos', () => {
		const fuente = fs.readFileSync(path.join(CORE, 'base.ts'), 'utf8');
		const importados = [...fuente.matchAll(/import \{ ficha as \w+ \} from '\.\/([\w-]+)';/g)].map((x) => x[1]).sort();
		const esperados = livianos.filter((n) => n !== 'listbox').map(archivoDe).sort();
		expect(importados).toEqual(esperados);
	});

	it('los pesados se reparten lo compartido en chunks: el listbox no se duplica entre Select y la paleta', () => {
		const conListbox = archivos.filter((a) => a.ruta.startsWith('taisho.core.') && a.texto.includes('listbox-tag-template') && a.ruta !== 'taisho.core.js');
		expect(conListbox.length).toBeLessThanOrEqual(1);
	});

	it('la base se inicializa sola: el arranque de auto.ts sigue en taisho.core.js', () => {
		expect(de('taisho.core.js')).toMatch(/DOMContentLoaded/);
	});

	it('ningún archivo de src/lib/core viaja en dos salidas: lo compartido entre la base y los pesados se empaqueta una vez', () => {
		// `anclado.ts` y `dom.ts` guardan estado de módulo: dos copias serían dos registros de paneles abiertos, dos vigías de scroll/resize.
		const salidas = new Map<string, string[]>();
		for (const m of metafiles)
			for (const [salida, o] of Object.entries(m.outputs))
				for (const i of Object.keys(o.inputs)) if (i.startsWith('src/lib/core/')) salidas.set(i, [...(salidas.get(i) ?? []), path.basename(salida)]);
		const repetidos = [...salidas].filter(([, s]) => s.length > 1).map(([i, s]) => `${i}: ${s.join(', ')}`);
		expect(repetidos).toEqual([]);
	});

	it('los pesados piden lo compartido a taisho.core.js, que lo exporta (contra el metafile, no sólo contra el texto)', () => {
		const [, { outputs }] = metafiles;
		const exportadosPorLaBase = new Set(Object.values(metafiles[0].outputs)[0].exports);
		let importan = 0;
		for (const [salida, o] of Object.entries(outputs)) {
			const importaDeLaBase = o.imports.some((i) => i.external && i.path === './taisho.core.js');
			const texto = de(path.basename(salida));
			const pedidos = [...texto.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']\.\/taisho\.core\.js["']/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]));
			// El metafile dice que importa de la base: el texto tiene que traer los nombres, y la base tiene que exportarlos todos.
			expect(pedidos.length > 0, salida).toBe(importaDeLaBase);
			for (const p of pedidos) expect(exportadosPorLaBase.has(p), `${salida}: ${p}`).toBe(true);
			if (importaDeLaBase) importan++;
		}
		expect(importan).toBeGreaterThan(0);
	});

	it('los nombres compartidos son estables (un hash de archivo, export y versión), no la posición en una lista', () => {
		const nombres = Object.values(metafiles[0].outputs)[0].exports.filter((n) => n.startsWith('$'));
		expect(nombres.length).toBeGreaterThan(0);
		for (const n of nombres) expect(n).toMatch(/^\$[0-9a-f]{6}$/);
	});

	it('un pesado de otra versión que pide un nombre que la base no tiene falla al enlazar, con un error claro', async () => {
		const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'taisho-enlace-'));
		try {
			fs.writeFileSync(path.join(carpeta, 'package.json'), '{"type":"module"}');
			const ajeno = de('taisho.core.select.js').replace(/(import\s*\{[^}]*?)\$[0-9a-f]{6}/, '$1$ffffff');
			expect(ajeno).not.toBe(de('taisho.core.select.js'));
			for (const a of archivos) fs.writeFileSync(path.join(carpeta, a.ruta), a.ruta === 'taisho.core.select.js' ? ajeno : a.texto);
			const pedir = (archivo: string) =>
				spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(pathToFileURL(path.join(carpeta, archivo)).href)})`], { encoding: 'utf8' });
			fs.writeFileSync(path.join(carpeta, 'taisho.core.select-intacto.js'), de('taisho.core.select.js'));
			expect(pedir('taisho.core.select-intacto.js').stderr, 'el mismo pedido sin tocar sí enlaza').not.toMatch(/does not provide/);
			expect(pedir('taisho.core.select.js').stderr).toMatch(/does not provide an export named '\$ffffff'/);
		} finally {
			fs.rmSync(carpeta, { recursive: true, force: true });
		}
	});

	it('una base sola pesa lo que se prometió: menos de 17.600 B gzip', async () => {
		const { gzipSync } = await import('node:zlib');
		// Tope 17.600 B gzip: la base mide 17.061 B y el tope deja ~3 % de margen, para que el próximo arreglo no ponga rojo el test sin que nadie haya decidido nada.
		// 2026-11-30: la base exporta lo compartido con los pesados (con nombres estables), +531 B gzip sobre los 16.530 B de antes, para que éstos no lo
		// empaqueten otra vez; quien baja un módulo a pedido descarga menos en total (Select −1.700 B gzip, la paleta −1.310 B).
		// Antes, tope 16.600 B gzip (era 15.600 B el 2026-11-14, cuando la base medía 15.164 B). El 2026-11-30 medía 16.497 B:
		// +1.333 B gzip por el respaldo de posición por JS (anclado.ts), el pegajoso acumulado (sticky.ts), el flyout del
		// rail del Sidebar y los arreglos de Toast, foco y diálogos de la 0.18. Quién sumó cuánto está por módulo, en bytes
		// minificados (no gzip), en `presupuesto-core-base.json` y lo vigila el caso de abajo. Stepper y ToggleGroup son
		// pesados: no entran en la base. El peso se mide y se informa; sólo bloquea el desperdicio.
		expect(gzipSync(de('taisho.core.js'), { level: 9 }).length).toBeLessThan(17_600);
	});

	// 2026-12-16: base.ts pasa de 3.099 B a 3.150 B (+51 B) por `setCommandPaletteLoading`, que la base expone y carga a pedido con la paleta.
	// 2026-12-16: base.ts pasa de 3.150 B a 3.512 B (+362 B): el atajo de la paleta que llega mientras su módulo se descarga se guarda y la abre al llegar.
	it('cada módulo de la base se queda dentro de su presupuesto (bytes minificados, scripts/presupuesto-core-base.json)', () => {
		const presupuesto: Record<string, number> = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'presupuesto-core-base.json'), 'utf8'));
		const [base] = metafiles;
		const medido = Object.fromEntries(Object.entries(Object.values(base.outputs)[0].inputs).map(([k, v]) => [k, v.bytesInOutput]));
		// Un módulo nuevo en la base, o uno que crece más de 5 % (y 60 B), obliga a decidir: subir su línea en el JSON, a propósito, o sacarlo de la base.
		const pasados = Object.entries(medido)
			.filter(([k, b]) => b > (presupuesto[k] ?? 0) * 1.05 + 60)
			.map(([k, b]) => `${k}: ${b} B (presupuesto ${presupuesto[k] ?? 'ninguno'})`);
		expect(pasados).toEqual([]);
	});
});
