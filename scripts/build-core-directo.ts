// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, type Metafile, type Plugin } from 'esbuild';
import { minify as terser } from 'terser';
import { PESADOS } from '../src/lib/core/modulos';
import { PISO_JS } from '../src/generate-cli/piso';

const RAIZ = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const CORE = path.join(RAIZ, 'src/lib/core');
const VERSION: string = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version;

export interface ArchivoJs {
	ruta: string;
	texto: string;
}

export interface OpcionesCoreDirecto {
	prefijo?: string;
	minify?: boolean;
	banner?: string;
	metafiles?: Metafile[];
}

export const PESADOS_DIRECTO = fs.readdirSync(path.join(CORE, 'pesados')).filter((f) => f.endsWith('.ts')).map((f) => f.replace(/\.ts$/, '')).sort();

/**
 * Segundo paso de minificado, sólo en nuestro build (terser es devDependency: el CLI del consumidor no lo carga).
 * Mangle de nombres locales nada más (sin `mangle.properties`), sin `pure_getters` ni `unsafe_*`: no se borra ninguna lectura de propiedad.
 */
async function pasarPorTerser(texto: string, banner?: string): Promise<string> {
	const { code } = await terser(texto, {
		module: true,
		ecma: 2022,
		compress: { passes: 3 },
		mangle: true,
		format: { comments: false },
	});
	if (code === undefined) throw new Error('terser no devolvió código');
	return banner ? `${banner}\n${code}` : code;
}

export async function construirCoreDirecto({ prefijo = 'taisho.core', minify = false, banner, metafiles }: OpcionesCoreDirecto = {}): Promise<ArchivoJs[]> {
	const outdir = path.join(RAIZ, '.core-directo');
	const comun = {
		bundle: true,
		format: 'esm' as const,
		target: PISO_JS,
		minify,
		write: false,
		outdir,
		logLevel: 'warning' as const,
		metafile: metafiles !== undefined,
		define: { __TAISHO_CORE_VERSION__: JSON.stringify(VERSION) },
		...(banner ? { banner: { js: banner } } : {}),
	};
	const pesadosExternos: Plugin = {
		name: 'pesados-externos',
		setup(b) {
			b.onResolve({ filter: /^\.\/pesados\/[\w-]+$/ }, (a) => ({ path: `./${prefijo}.${a.path.slice('./pesados/'.length)}.js`, external: true }));
		},
	};
	const tablaRecortada: Plugin = {
		name: 'tabla-recortada',
		setup(b) {
			b.onLoad({ filter: /src[\\/]lib[\\/]core[\\/]modulos\.ts$/ }, () => ({
				contents: `export const PESADOS = ${JSON.stringify(PESADOS)};\nexport const archivoDe = (n) => n.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());`,
				loader: 'js',
			}));
		},
	};
	const entradaPesados = Object.fromEntries(PESADOS_DIRECTO.map((n) => [`${prefijo}.${n}`, path.join(CORE, 'pesados', `${n}.ts`)]));
	const escapado = prefijo.replace(/\W/g, '\\$&');
	const chunkNames = `${prefijo}.chunk-[hash]`;
	// Lo que la base y los pesados traerían los dos (con su estado de módulo: `anclado.ts` guarda los paneles abiertos) se empaqueta
	// una sola vez, en la base, y los pesados lo piden a `taisho.core.js`. Un primer paso sin minificar saca qué archivos son ésos.
	const entradas = (r: { metafile?: Metafile }) => Object.values(r.metafile?.outputs ?? {}).flatMap((o) => Object.keys(o.inputs));
	const [base0, pesados0] = await Promise.all([
		build({ ...comun, minify: false, metafile: true, entryPoints: { [prefijo]: path.join(CORE, 'auto.ts') }, plugins: [pesadosExternos, tablaRecortada] }),
		build({ ...comun, minify: false, metafile: true, splitting: true, entryPoints: entradaPesados, chunkNames }),
	]);
	const enBase = new Set(entradas(base0));
	const compartidos = [...new Set(entradas(pesados0))].filter((i) => enBase.has(i) && i.startsWith('src/lib/core/') && !i.startsWith('src/lib/core/pesados/')).sort();
	// Nombres estables, no por posición: un hash corto de archivo, export y versión. Base y módulo a pedido de versiones distintas dan un error de enlace
	// («does not provide an export named…»), nunca otra función; con el nombre largo cada módulo a pedido repetiría la lista y se comería el ahorro.
	const alias = (i: string, n: string) => '$' + createHash('sha1').update(`${i}\0${n}\0${VERSION}`).digest('hex').slice(0, 6);
	const nombres = new Map(
		await Promise.all(
			compartidos.map(async (i) => {
				const r = await build({ ...comun, minify: false, metafile: true, entryPoints: [path.join(RAIZ, i)] });
				return [path.join(RAIZ, i), Object.values(r.metafile!.outputs)[0].exports] as const;
			}),
		),
	);
	const comunesDeLaBase: Plugin = {
		name: 'comunes-de-la-base',
		setup(b) {
			b.onResolve({ filter: new RegExp(`^\\./${escapado}\\.js$`) }, (a) => ({ path: a.path, external: true }));
			b.onResolve({ filter: /^\./ }, async (a) => {
				if (a.pluginData === 'comun') return;
				const r = await b.resolve(a.path, { kind: a.kind, resolveDir: a.resolveDir, pluginData: 'comun' });
				return !r.errors.length && nombres.has(r.path) ? { path: `${r.path}|${a.importer}`, namespace: 'comun' } : r;
			});
			// Una copia del reenvío por cada importador: si no, lo comparten dos módulos a pedido y esbuild lo saca a un trozo de 60 B.
			b.onLoad({ filter: /.*/, namespace: 'comun' }, ({ path: archivo }) => {
				const a = { path: archivo.split('|')[0] };
				const i = path.relative(RAIZ, a.path).split(path.sep).join('/');
				return { contents: `export { ${nombres.get(a.path)!.map((n) => `${alias(i, n)} as ${n}`).join(', ')} } from ${JSON.stringify(`./${prefijo}.js`)};`, loader: 'js' };
			});
		},
	};
	const pesados = await build({ ...comun, metafile: true, splitting: true, entryPoints: entradaPesados, chunkNames, plugins: [comunesDeLaBase] });
	// La base exporta, de lo compartido, sólo lo que los pesados piden de verdad (el resto se sacude como siempre).
	const importaDeLaBase = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*"\\./${escapado}\\.js"`, 'g');
	const pedidos = new Set<string>();
	for (const f of pesados.outputFiles ?? []) {
		const nombrados = [...f.text.matchAll(importaDeLaBase)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]));
		// Lo que esbuild dice que se importa de la base y lo que se leyó del texto tienen que coincidir: si cambia el formato del import, el build se frena.
		const salida = Object.entries(pesados.metafile!.outputs).find(([k]) => path.basename(k) === path.basename(f.path))?.[1];
		const importaDeVerdad = (salida?.imports ?? []).some((x) => x.external && x.path === `./${prefijo}.js`);
		if (importaDeVerdad !== nombrados.length > 0) throw new Error(`${path.basename(f.path)}: no se pudieron leer los nombres que pide a ${prefijo}.js`);
		for (const n of nombrados) pedidos.add(n);
	}
	const exportadosPorLaBase = compartidos.flatMap((i) => nombres.get(path.join(RAIZ, i))!.map((n) => [alias(i, n), i, n] as const)).filter(([a]) => pedidos.has(a));
	const faltan = [...pedidos].filter((n) => !exportadosPorLaBase.some(([a]) => a === n));
	if (faltan.length) throw new Error(`Los módulos a pedido piden a ${prefijo}.js lo que la base no exporta: ${faltan.join(', ')}`);
	const entradaDeLaBase: Plugin = {
		name: 'entrada-de-la-base',
		setup(b) {
			b.onLoad({ filter: /src[\\/]lib[\\/]core[\\/]auto\.ts$/ }, (a) => ({
				contents: [fs.readFileSync(a.path, 'utf8'), ...exportadosPorLaBase.map(([x, i, n]) => `export { ${n} as ${x} } from ${JSON.stringify(path.join(RAIZ, i))};`)].join('\n'),
				loader: 'ts',
			}));
		},
	};
	const base = await build({ ...comun, entryPoints: { [prefijo]: path.join(CORE, 'auto.ts') }, plugins: [entradaDeLaBase, pesadosExternos, tablaRecortada] });
	for (const r of [base, pesados]) if (metafiles && r.metafile) metafiles.push(r.metafile);
	const archivos = [...(base.outputFiles ?? []), ...(pesados.outputFiles ?? [])];
	return Promise.all(archivos.map(async (f) => ({ ruta: path.relative(outdir, f.path).split(path.sep).join('/'), texto: minify ? await pasarPorTerser(f.text, banner) : f.text })));
}
