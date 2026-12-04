// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { esDesarrollo } from './aviso-blanca';
import type { ParamsParFijado } from './pares-fijados';

const ratioEs = (r: number) => `${r.toFixed(2).replace('.', ',')}:1`;
const modoEs = (modo: 'light' | 'dark') => (modo === 'light' ? 'claro' : 'oscuro');

/** Un valor fijado a mano en el tema que deja un par del contrato de contraste por debajo de su mínimo: el valor se respeta y el aviso cuenta para `--strict`. */
export const textoParFijado = (p: ParamsParFijado): string =>
    `Tema "${p.theme}": ${p.key} (${p.value}) deja un par fuera del contrato de contraste en el modo ${modoEs(p.mode)}: ${p.fg} sobre ${p.bg} da ${ratioEs(p.ratio)} y se promete ${ratioEs(p.target)}. ` +
    `El valor escrito se respeta; para que el par llegue a ${ratioEs(p.target)}, se escribe otro valor en ${p.key}.`;

const avisadas = new Set<string>();

/** En el navegador: `contrast-pair-override` por `console.warn`, sólo en desarrollo y una vez cada uno. */
export function avisarParesFijados(avisos: readonly ParamsParFijado[]): void {
    if (!esDesarrollo()) return;
    for (const a of avisos) {
        const texto = textoParFijado(a);
        if (avisadas.has(texto)) continue;
        avisadas.add(texto);
        console.warn(`[TaishoDS] ${texto}`);
    }
}
