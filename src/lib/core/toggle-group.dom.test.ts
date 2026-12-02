// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { axe } from 'vitest-axe';
import { init } from './index';
import { modulosDeArchivo, modulosDeGancho } from './modulos';

const CATALOGO = readFileSync(path.resolve(__dirname, '../../core-datos/html/toggle-group.html'), 'utf8');
const esperar = (ms = 0) => new Promise((r) => setTimeout(r, ms));

const opcion = (valor: string, texto: string, { presionada = false, deshabilitada = false } = {}) =>
    `<button type="button" class="ts button size-md variant-secondary${presionada ? ' is-selected' : ''}" data-ts-toggle-group-item data-ts-value="${valor}" aria-pressed="${presionada}"${deshabilitada ? ' disabled' : ''}>${texto}</button>`;

/** Producción · Staging · Desarrollo, con lo que se pida presionado o deshabilitado. */
function grupo({ multiple = false, presionadas = [] as string[], deshabilitadas = [] as string[], clases = '', atributos = '' } = {}): string {
    const items = [
        ['produccion', 'Producción'],
        ['staging', 'Staging'],
        ['desarrollo', 'Desarrollo'],
    ].map(([v, t]) => opcion(v, t, { presionada: presionadas.includes(v), deshabilitada: deshabilitadas.includes(v) }));
    return `<div role="group" aria-label="Entorno" class="ts toggle-group size-md ${clases}" data-ts-toggle-group${multiple ? ' data-ts-multiple' : ''} ${atributos}>${items.join('')}</div>`;
}

function montar(html: string): HTMLElement {
    document.body.innerHTML = html;
    init(document);
    return document.querySelector<HTMLElement>('[data-ts-toggle-group]')!;
}
const items = (raiz: HTMLElement) => [...raiz.querySelectorAll<HTMLButtonElement>('[data-ts-toggle-group-item]')];
const presionados = (raiz: HTMLElement) => items(raiz).map((i) => i.getAttribute('aria-pressed') === 'true');
const paradas = (raiz: HTMLElement) => items(raiz).map((i) => i.tabIndex);
const tecla = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const eventos = () => {
    const lista: CustomEvent[] = [];
    document.addEventListener('ts:change', (e) => lista.push(e as CustomEvent));
    return lista;
};

beforeEach(() => {
    document.body.innerHTML = '';
});

describe('ToggleGroup (Core): el módulo y su gancho', () => {
    it('el gancho más largo gana: data-ts-toggle-group carga toggleGroup, no toggle', () => {
        expect(modulosDeGancho('data-ts-toggle-group')).toEqual(['toggleGroup']);
        expect(modulosDeGancho('data-ts-toggle-group-item')).toEqual(['toggleGroup']);
        expect(modulosDeGancho('data-ts-toggle')).toEqual(['toggle']);
        expect(modulosDeGancho('data-ts-toggle-target')).toEqual(['toggle']);
    });

    it('el HTML del catálogo pide sólo el módulo toggleGroup', () => {
        const tokens = [...CATALOGO.matchAll(/(data-ts-[a-z-]+)/g)].map((m) => m[1]);
        const modulos = modulosDeArchivo(tokens, [], CATALOGO);
        expect(modulos).toContain('toggleGroup');
        expect(modulos).not.toContain('toggle');
    });
});

describe('ToggleGroup (Core): modo único', () => {
    it('presionar una suelta a las demás, y volver a presionarla deja el grupo vacío', () => {
        const raiz = montar(grupo({ presionadas: ['produccion'] }));
        items(raiz)[1].click();
        expect(presionados(raiz)).toEqual([false, true, false]);
        expect(items(raiz).map((i) => i.classList.contains('is-selected'))).toEqual([false, true, false]);
        items(raiz)[1].click();
        expect(presionados(raiz)).toEqual([false, false, false]);
    });

    it('ts:change sale de la raíz antes del cambio, con el valor alternado y la selección nueva', () => {
        const raiz = montar(grupo({ presionadas: ['produccion'] }));
        const lista = eventos();
        let antes: boolean[] = [];
        raiz.addEventListener('ts:change', () => (antes = presionados(raiz)));
        items(raiz)[2].click();
        expect(lista).toHaveLength(1);
        expect(lista[0].target).toBe(raiz);
        expect(lista[0].cancelable).toBe(true);
        expect(lista[0].detail).toEqual({ component: 'toggle-group', value: 'desarrollo', selection: ['desarrollo'] });
        expect(antes).toEqual([true, false, false]);
        items(raiz)[2].click();
        expect(lista[1].detail).toEqual({ component: 'toggle-group', value: 'desarrollo', selection: [] });
    });

    it('frenado con preventDefault, el DOM queda igual', () => {
        const raiz = montar(grupo({ presionadas: ['produccion'] }));
        raiz.addEventListener('ts:change', (e) => e.preventDefault());
        const html = raiz.outerHTML;
        items(raiz)[1].click();
        expect(raiz.outerHTML).toBe(html);
    });
});

describe('ToggleGroup (Core): modo múltiple', () => {
    it('cada opción se presiona y se suelta sola; la selección sigue el orden del grupo', () => {
        const raiz = montar(grupo({ multiple: true, presionadas: ['desarrollo'] }));
        const lista = eventos();
        items(raiz)[0].click();
        expect(presionados(raiz)).toEqual([true, false, true]);
        expect(lista[0].detail).toEqual({ component: 'toggle-group', value: 'produccion', selection: ['produccion', 'desarrollo'] });
        items(raiz)[2].click();
        expect(presionados(raiz)).toEqual([true, false, false]);
    });
});

describe('ToggleGroup (Core): teclado y foco', () => {
    it('una parada de Tab: la primera presionada; sin ninguna, la primera habilitada', () => {
        expect(paradas(montar(grupo({ multiple: true, presionadas: ['staging', 'desarrollo'] })))).toEqual([-1, 0, -1]);
        expect(paradas(montar(grupo({ deshabilitadas: ['produccion'] })))).toEqual([-1, 0, -1]);
    });

    it('las flechas mueven el foco sin cambiar aria-pressed; Inicio y Fin; las deshabilitadas se saltan', () => {
        const raiz = montar(grupo({ presionadas: ['produccion'], deshabilitadas: ['staging'] }));
        const [prod, , des] = items(raiz);
        prod.focus();
        tecla(prod, 'ArrowRight');
        expect(document.activeElement).toBe(des);
        expect(presionados(raiz)).toEqual([true, false, false]);
        tecla(des, 'Home');
        expect(document.activeElement).toBe(prod);
        tecla(prod, 'End');
        expect(document.activeElement).toBe(des);
        tecla(des, 'ArrowDown');
        expect(document.activeElement).toBe(des);
    });

    it('RTL: ← avanza y → retrocede', () => {
        const raiz = montar(grupo({ atributos: 'style="direction: rtl"' }));
        const [prod, staging] = items(raiz);
        prod.focus();
        tecla(prod, 'ArrowLeft');
        expect(document.activeElement).toBe(staging);
        tecla(staging, 'ArrowRight');
        expect(document.activeElement).toBe(prod);
    });

    it('vertical: sólo ↑ ↓ mueven', () => {
        const raiz = montar(grupo({ clases: 'orientation-vertical' }));
        const [prod, staging] = items(raiz);
        prod.focus();
        tecla(prod, 'ArrowRight');
        expect(document.activeElement).toBe(prod);
        tecla(prod, 'ArrowDown');
        expect(document.activeElement).toBe(staging);
    });

    it('adentro, la parada sigue al foco; al salir vuelve a la primera presionada', () => {
        document.body.innerHTML = `${grupo({ presionadas: ['staging'] })}<button id="afuera">Afuera</button>`;
        init(document);
        const raiz = document.querySelector<HTMLElement>('[data-ts-toggle-group]')!;
        const [prod, staging] = items(raiz);
        staging.focus();
        tecla(staging, 'ArrowLeft');
        expect(paradas(raiz)).toEqual([0, -1, -1]);
        document.querySelector<HTMLElement>('#afuera')!.focus();
        expect(document.activeElement).not.toBe(prod);
        expect(paradas(raiz)).toEqual([-1, 0, -1]);
    });
});

describe('ToggleGroup (Core): cambios desde el código y estado deshabilitado', () => {
    it('sigue un aria-pressed puesto por código sin emitir; en modo único suelta a las demás', async () => {
        const raiz = montar(grupo({ presionadas: ['produccion'] }));
        const lista = eventos();
        items(raiz)[2].setAttribute('aria-pressed', 'true');
        await esperar();
        expect(presionados(raiz)).toEqual([false, false, true]);
        expect(items(raiz).map((i) => i.classList.contains('is-selected'))).toEqual([false, false, true]);
        expect(paradas(raiz)).toEqual([-1, -1, 0]);
        expect(lista).toHaveLength(0);
    });

    it('con is-disabled en la raíz, el clic no cambia nada y no queda parada de Tab', () => {
        const raiz = montar(grupo({ presionadas: ['produccion'], clases: 'is-disabled' }));
        items(raiz)[1].click();
        expect(presionados(raiz)).toEqual([true, false, false]);
        expect(paradas(raiz)).toEqual([-1, -1, -1]);
    });

    it('is-disabled en la raíz deshabilita el grupo: disabled en cada opción y aria-disabled en la raíz', () => {
        const raiz = montar(grupo({ presionadas: ['produccion'], deshabilitadas: ['desarrollo'], clases: 'is-disabled' }));
        expect(items(raiz).map((i) => i.disabled)).toEqual([true, true, true]);
        expect(raiz.getAttribute('aria-disabled')).toBe('true');
    });

    it('si el código saca is-disabled, vuelven sólo las opciones que deshabilitó el grupo', async () => {
        const raiz = montar(grupo({ deshabilitadas: ['desarrollo'], clases: 'is-disabled' }));
        raiz.classList.remove('is-disabled');
        await esperar();
        expect(items(raiz).map((i) => i.disabled)).toEqual([false, false, true]);
        expect(raiz.hasAttribute('aria-disabled')).toBe(false);
        expect(paradas(raiz)).toEqual([0, -1, -1]);
        raiz.classList.add('is-disabled');
        await esperar();
        expect(items(raiz).map((i) => i.disabled)).toEqual([true, true, true]);
    });

    it('si el código deshabilita la parada, pasa a la siguiente habilitada', async () => {
        const raiz = montar(grupo());
        items(raiz)[0].disabled = true;
        await esperar();
        expect(paradas(raiz)).toEqual([-1, 0, -1]);
    });
});

describe('ToggleGroup (Core): lo que el HTML a mano olvida', () => {
    it('completa role="group" en la raíz y aria-pressed="false" en las opciones que no lo traen', () => {
        document.body.innerHTML = '<div aria-label="Entorno" data-ts-toggle-group><button type="button" data-ts-toggle-group-item data-ts-value="a">A</button><button type="button" data-ts-toggle-group-item data-ts-value="b" aria-pressed="true">B</button></div>';
        init(document);
        const raiz = document.querySelector<HTMLElement>('[data-ts-toggle-group]')!;
        expect(raiz.getAttribute('role')).toBe('group');
        expect(presionados(raiz)).toEqual([false, true]);
        expect(items(raiz)[0].getAttribute('aria-pressed')).toBe('false');
    });
});

describe('ToggleGroup (Core): formulario', () => {
    const conForm = () => {
        document.body.innerHTML = `<form>${grupo({ multiple: true, presionadas: ['staging'], atributos: 'data-ts-name="entornos"' })}</form>`;
        init(document);
        return { form: document.querySelector('form')!, raiz: document.querySelector<HTMLElement>('[data-ts-toggle-group]')! };
    };

    it('un input hidden por valor presionado', () => {
        const { form, raiz } = conForm();
        expect(new FormData(form).getAll('entornos')).toEqual(['staging']);
        items(raiz)[0].click();
        expect(new FormData(form).getAll('entornos')).toEqual(['produccion', 'staging']);
        items(raiz)[0].click();
        items(raiz)[1].click();
        expect(new FormData(form).getAll('entornos')).toEqual([]);
    });

    it('form.reset() vuelve a la selección inicial sin emitir ts:change', async () => {
        const { form, raiz } = conForm();
        items(raiz)[2].click();
        const lista = eventos();
        form.reset();
        await esperar(10);
        expect(presionados(raiz)).toEqual([false, true, false]);
        expect(new FormData(form).getAll('entornos')).toEqual(['staging']);
        expect(lista).toHaveLength(0);
    });
});

describe('ToggleGroup (Core): el catálogo', () => {
    it('sin violaciones de axe, con el JS cargado', async () => {
        document.body.innerHTML = CATALOGO;
        init(document);
        expect(await axe(document.body.firstElementChild as HTMLElement)).toHaveNoViolations();
    });

    it('el ejemplo del formulario manda sus valores y respeta la opción deshabilitada', () => {
        document.body.innerHTML = CATALOGO;
        init(document);
        const form = document.querySelector('form')!;
        expect(new FormData(form).getAll('entornos')).toEqual(['staging']);
        expect(form.querySelector('[type="reset"]')).not.toBeNull();
        const deshabilitada = document.querySelector<HTMLButtonElement>('[data-ts-name="entornos"] [data-ts-value="produccion"]')!;
        expect(deshabilitada.disabled).toBe(true);
    });
});
