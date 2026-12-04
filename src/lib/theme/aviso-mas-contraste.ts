// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { esDesarrollo } from './aviso-blanca';
import type { AvisoMas, ParamsMasBajo, ParamsMasLiteral, ParamsMasMovida } from './mas-contraste';

const claveSeedFit = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`);
const ratioEs = (r: number) => `${r.toFixed(2).replace('.', ',')}:1`;
const modoEs = (modo: 'light' | 'dark') => (modo === 'light' ? 'claro' : 'oscuro');
const opcion = (color: string, v: 'shift' | 'keep') => `\`moreContrast: { seedFit: { ${claveSeedFit(color)}: '${v}' } }\``;

export const textoMasBajo = (p: ParamsMasBajo): string =>
    `Tema "${p.theme}": en modo ${modoEs(p.mode)} con más contraste, ${p.total} ${p.total === 1 ? 'par queda' : 'pares quedan'} bajo 7:1 (el mejor valor alcanzable): ` +
    `${p.pairs.map((x) => `${x.token} ${ratioEs(x.ratio)} (normal ${ratioEs(x.normal)})`).join(', ')}${p.total > p.pairs.length ? ', …' : ''}. ` +
    (p.adjust === 'aliases' ? "Con `moreContrast: { adjust: 'scales' }` puede llegar a más." : 'Es el máximo con esa semilla.');

export const textoMasMovida = (p: ParamsMasMovida): string =>
    `Tema "${p.theme}": el color "${p.color}" (${p.seed}) tiene \`seedFit: 'keep'\` y en el modo ${modoEs(p.mode)} con más contraste se movió a ${p.moved}: el texto encima pasó de ${ratioEs(p.text)} a ${ratioEs(p.textMore)}. ` +
    `Para conservar el color exacto también en este modo se escribe ${opcion(p.color, 'keep')}; para no ver esta nota, ${opcion(p.color, 'shift')}.`;

export const textoMasLiteral = (p: ParamsMasLiteral): string =>
    `Tema "${p.theme}": ${p.key} (${p.value}) llega a ${ratioEs(p.ratio)} en el modo ${modoEs(p.mode)} con más contraste, por debajo de ${p.target}:1 (${p.target === 7 ? 'texto' : 'no textual'}); se usó ${p.used}. ` +
    `Para resolverlo se escribe otro valor en ${p.key} que llegue a ${p.target}:1.`;

const TEXTOS: { [K in AvisoMas['code']]: (p: Extract<AvisoMas, { code: K }>['params']) => string } = {
    'more-contrast-low': textoMasBajo,
    'more-contrast-seed-moved': textoMasMovida,
    'more-contrast-override': textoMasLiteral,
};

const avisadas = new Set<string>();

/** En el navegador: `more-contrast-override` por `console.warn`, los otros por `console.info`, sólo en desarrollo y una vez cada uno. */
export function avisarMasContraste(avisos: readonly AvisoMas[]): void {
    if (!esDesarrollo()) return;
    for (const a of avisos) {
        const texto = (TEXTOS[a.code] as (p: AvisoMas['params']) => string)(a.params);
        if (avisadas.has(texto)) continue;
        avisadas.add(texto);
        console[a.code === 'more-contrast-override' ? 'warn' : 'info'](`[TaishoDS] ${texto}`);
    }
}
