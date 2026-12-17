// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
// Las vistas de mes y de año del calendario y la hora en un campo, con el HTML que emite el componente.
import { describe, it, expect, beforeEach } from 'vitest';
import { init } from './index';

const q = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const qq = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];

const VISTAS = (extra = '') => `
<div class="ts calendar has-views" role="group" data-ts-date-picker data-ts-locale="es-AR" data-ts-value="2026-07-14" data-ts-month="2026-07-01" data-ts-min="2025-03-10" data-ts-max="2027-02-20" ${extra}>
  <div class="ts calendar-header">
    <button type="button" data-ts-date-prev aria-label="Mes anterior">‹</button>
    <button type="button" data-ts-date-view-button aria-label="Elegir mes y año, Julio 2026"><span data-ts-content><span data-ts-date-view-label>Julio de 2026</span></span></button>
    <span class="ts calendar-heading" aria-live="polite" data-ts-date-title></span>
    <button type="button" data-ts-date-next aria-label="Mes siguiente">›</button>
  </div>
  <div class="ts calendar-grid" role="grid" aria-label="Julio de 2026"><div class="ts calendar-dow-row" role="row" data-ts-date-weekdays></div><div data-ts-date-grid></div></div>
  <div class="ts calendar-view-grid" role="grid" data-ts-date-view="month" tabindex="-1" hidden></div>
  <div class="ts calendar-view-grid" role="grid" data-ts-date-view="year" tabindex="-1" hidden></div>
</div>`;

function montar(html: string): HTMLElement {
    document.body.innerHTML = html;
    init(document);
    return document.body.firstElementChild as HTMLElement;
}
const tecla = (el: Element | null, key: string) => (el ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const titulo = () => q('[data-ts-date-view-button]');
const celdas = () => qq('[data-ts-date-cell]');
const celda = (valor: string) => celdas().find((c) => c.getAttribute('data-ts-value') === valor)!;
const grillaVisible = () => qq('[role="grid"]').find((g) => !g.hidden && g.getClientRects !== undefined && !g.closest('[hidden]'))?.getAttribute('aria-label');
const foco = () => document.activeElement?.getAttribute('data-ts-value');

beforeEach(() => {
    document.documentElement.lang = 'es';
    document.body.innerHTML = '';
});

describe('DatePicker emitido — vistas de mes y de año', () => {
    it('el botón del título dice el mes y qué hace, y el rótulo sigue para el lector', () => {
        montar(VISTAS());
        expect(titulo().getAttribute('aria-label')).toBe('Elegir mes y año, Julio 2026');
        expect(q('[data-ts-date-view-label]').textContent).toBe('Julio 2026');
        expect(q('[data-ts-date-title]').textContent).toBe('Julio de 2026');
    });

    it('tocar el título oculta los días y muestra los meses; el nombre y las flechas cambian a año', () => {
        const raiz = montar(VISTAS());
        titulo().click();
        expect(raiz.getAttribute('data-ts-view')).toBe('month');
        expect(q('.calendar-grid').hidden).toBe(true);
        expect(q('[data-ts-date-view="month"]').hidden).toBe(false);
        expect(q('[data-ts-date-view="year"]').hidden).toBe(true);
        expect(grillaVisible()).toBe('Meses de 2026');
        expect(celdas()).toHaveLength(12);
        expect(celda('2026-07').getAttribute('aria-label')).toBe('jul, julio de 2026');
        expect(celda('2026-07').getAttribute('aria-selected')).toBe('true');
        expect(celda('2026-07').getAttribute('tabindex')).toBe('0');
        expect(celdas().filter((c) => c.tabIndex === 0)).toHaveLength(1);
        expect(titulo().getAttribute('aria-label')).toBe('Elegir año, 2026');
        expect(q('[data-ts-date-view-label]').textContent).toBe('2026');
        expect(q('[data-ts-date-prev]').getAttribute('aria-label')).toBe('Año anterior');
        expect(q('[data-ts-date-next]').getAttribute('aria-label')).toBe('Año siguiente');
        expect(document.activeElement).toBe(celda('2026-07'));
    });

    it('las flechas van de a un año en la vista de meses y el rótulo vivo anuncia el año', () => {
        montar(VISTAS());
        titulo().click();
        q('[data-ts-date-next]').click();
        expect(grillaVisible()).toBe('Meses de 2027');
        expect(q('[data-ts-date-title]').textContent).toBe('2027');
        expect(document.activeElement?.closest('[data-ts-date-cell]')).toBeNull();
        q('[data-ts-date-prev]').click();
        expect(grillaVisible()).toBe('Meses de 2026');
    });

    it('elegir un mes baja a los días con el nombre y las flechas de siempre, y el foco va al día tabulable', () => {
        const raiz = montar(VISTAS());
        titulo().click();
        celda('2026-10').click();
        expect(raiz.hasAttribute('data-ts-view')).toBe(false);
        expect(raiz.getAttribute('data-ts-month')).toBe('2026-10-01');
        expect(q('.calendar-grid').hidden).toBe(false);
        expect(q('[data-ts-date-title]').textContent).toBe('Octubre de 2026');
        expect(titulo().getAttribute('aria-label')).toBe('Elegir mes y año, Octubre 2026');
        expect(q('[data-ts-date-prev]').getAttribute('aria-label')).toBe('Mes anterior');
        expect(q('[data-ts-date-next]').getAttribute('aria-label')).toBe('Mes siguiente');
        expect(document.activeElement).toBe(q('[data-ts-date-day][tabindex="0"]'));
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14');
    });

    it('la vista de años lista de min a max, deja el título deshabilitado y las flechas en los bordes', () => {
        montar(VISTAS());
        titulo().click();
        titulo().click();
        expect(grillaVisible()).toBe('Años, de 2025 a 2027');
        expect(celdas().map((c) => c.textContent)).toEqual(['2025', '2026', '2027']);
        expect(celda('2026').getAttribute('aria-selected')).toBe('true');
        expect((titulo() as HTMLButtonElement).disabled).toBe(true);
        expect(q('[data-ts-date-view-label]').textContent).toBe('2025–2027');
        expect(q('[data-ts-date-prev]').getAttribute('aria-label')).toBe('Años anteriores');
        q('[data-ts-date-prev]').click();
        expect(celda('2025').tabIndex).toBe(0);
        expect((q('[data-ts-date-prev]') as HTMLButtonElement).disabled).toBe(true);
    });

    it('elegir un año baja a sus meses; los meses fuera de rango quedan aria-disabled y no se eligen', () => {
        const raiz = montar(VISTAS());
        titulo().click();
        titulo().click();
        celda('2025').click();
        expect(grillaVisible()).toBe('Meses de 2025');
        expect(celda('2025-02').getAttribute('aria-disabled')).toBe('true');
        expect(celda('2025-03').hasAttribute('aria-disabled')).toBe(false);
        celda('2025-02').click();
        expect(grillaVisible()).toBe('Meses de 2025');
        expect(raiz.getAttribute('data-ts-view')).toBe('month');
        expect((q('[data-ts-date-prev]') as HTMLButtonElement).disabled).toBe(true);
    });

    it('un año donde el mes queda fuera lleva al mes elegible más cercano', () => {
        const raiz = montar(VISTAS());
        titulo().click();
        titulo().click();
        celda('2027').click();
        celda('2027-02').click();
        expect(raiz.getAttribute('data-ts-month')).toBe('2027-02-01');
    });

    it('teclado en los meses: flechas, Inicio y Fin, y RePág y AvPág cambian de año', () => {
        montar(VISTAS());
        titulo().click();
        tecla(document.activeElement, 'ArrowRight');
        expect(foco()).toBe('2026-08');
        tecla(document.activeElement, 'ArrowDown');
        expect(foco()).toBe('2026-11');
        tecla(document.activeElement, 'Home');
        expect(foco()).toBe('2026-10');
        tecla(document.activeElement, 'End');
        expect(foco()).toBe('2026-12');
        tecla(document.activeElement, 'PageDown');
        expect(grillaVisible()).toBe('Meses de 2027');
        tecla(document.activeElement, 'PageUp');
        tecla(document.activeElement, 'PageUp');
        expect(grillaVisible()).toBe('Meses de 2025');
    });

    it('Enter y Espacio eligen el mes con foco y bajan a los días', () => {
        const raiz = montar(VISTAS());
        titulo().click();
        tecla(document.activeElement, 'ArrowRight');
        tecla(document.activeElement, 'Enter');
        expect(raiz.getAttribute('data-ts-month')).toBe('2026-08-01');
        titulo().click();
        tecla(document.activeElement, 'ArrowLeft');
        tecla(document.activeElement, ' ');
        expect(raiz.getAttribute('data-ts-month')).toBe('2026-07-01');
    });

    it('Escape sube un nivel y se traga el evento; sin vista abierta no lo toca', () => {
        const raiz = montar(VISTAS());
        titulo().click();
        titulo().click();
        const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        document.activeElement!.dispatchEvent(e);
        expect(e.defaultPrevented).toBe(true);
        expect(raiz.getAttribute('data-ts-view')).toBe('month');
        tecla(document.activeElement, 'Escape');
        expect(raiz.hasAttribute('data-ts-view')).toBe(false);
        const libre = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        document.activeElement!.dispatchEvent(libre);
        expect(libre.defaultPrevented).toBe(false);
    });

    it('en la vista de años los dígitos saltan al año escrito', () => {
        montar(VISTAS('data-ts-min="" data-ts-max=""'));
        for (const a of ['data-ts-min', 'data-ts-max']) document.querySelector('[data-ts-date-picker]')!.removeAttribute(a);
        document.querySelector('[data-ts-date-picker]')!.dispatchEvent(new Event('x'));
        titulo().click();
        titulo().click();
        tecla(document.activeElement, '1');
        tecla(document.activeElement, '9');
        expect(foco()).toBe('1926');
        tecla(document.activeElement, '8');
        tecla(document.activeElement, '5');
        expect(foco()).toBe('1985');
        tecla(document.activeElement, 'Enter');
        expect(grillaVisible()).toBe('Meses de 1985');
    });

    it('el idioma del calendario cambia los textos que escribe el Core', () => {
        document.documentElement.lang = 'en';
        montar(VISTAS());
        titulo().click();
        expect(titulo().getAttribute('aria-label')).toBe('Choose year, 2026');
        expect(q('[data-ts-date-prev]').getAttribute('aria-label')).toBe('Previous year');
        expect(grillaVisible()).toBe('Months of 2026');
    });

    it('reabrir el panel vuelve a los días', () => {
        document.body.innerHTML = `<div id="pop" popover>${VISTAS()}</div>`;
        init(document);
        const panel = q('#pop');
        const raiz = q('[data-ts-date-picker]');
        const alternar = (nuevo: string) => panel.dispatchEvent(Object.assign(new Event('toggle', { bubbles: true }), { newState: nuevo }));
        alternar('open');
        titulo().click();
        expect(raiz.getAttribute('data-ts-view')).toBe('month');
        alternar('closed');
        alternar('open');
        expect(raiz.hasAttribute('data-ts-view')).toBe(false);
        expect(q('.calendar-grid').hidden).toBe(false);
    });
});

describe('DatePicker emitido — hora en un campo', () => {
    const HORA = (ciclo: 12 | 24) => `
<div class="ts calendar has-time" role="group" data-ts-date-picker data-ts-locale="en-US" data-ts-value="2026-07-14T15:05" data-ts-month="2026-07-01" data-ts-granularity="minute" data-ts-hour-cycle="${ciclo}">
  <div class="ts calendar-grid" role="grid"><div class="ts calendar-dow-row" role="row" data-ts-date-weekdays></div><div data-ts-date-grid></div></div>
  <div class="ts calendar-time" role="group" aria-label="Hora">
    <div class="ts calendar-time-field">
      <input type="text" role="spinbutton" class="ts calendar-time-segment" data-ts-date-time="hour" aria-label="Horas" aria-valuemin="1" aria-valuemax="12" value="03">
      <input type="text" role="spinbutton" class="ts calendar-time-segment" data-ts-date-time="minute" aria-label="Minutos" aria-valuemin="0" aria-valuemax="59" value="05">
    </div>
    <div class="ts segmented-control size-sm" role="radiogroup" data-ts-segmented data-ts-date-time="period" aria-label="Período del día">
      <button type="button" role="radio" class="ts button size-sm variant-tertiary" data-ts-segmented-option data-ts-value="am" aria-checked="false" tabindex="-1">AM</button>
      <button type="button" role="radio" class="ts button size-sm variant-secondary is-selected" data-ts-segmented-option data-ts-value="pm" aria-checked="true" tabindex="0">PM</button>
    </div>
  </div>
</div>`;
    const campo = (parte: string) => q<HTMLInputElement>(`input[data-ts-date-time="${parte}"]`);
    const escribir = (el: HTMLInputElement, dato: string) => el.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: dato, bubbles: true, cancelable: true }));

    it('pinta el valor, el rango y el texto leído de cada parte', () => {
        montar(HORA(12));
        expect(campo('hour').value).toBe('03');
        expect(campo('hour').getAttribute('aria-valuenow')).toBe('3');
        expect(campo('hour').getAttribute('aria-valuetext')).toBe('3 PM');
        expect(campo('minute').getAttribute('aria-valuetext')).toBe('05');
        expect(campo('minute').getAttribute('aria-valuemax')).toBe('59');
    });

    it('Arriba y Abajo cambian de a uno y confirman con la fecha completa', () => {
        const raiz = montar(HORA(12));
        campo('hour').focus();
        tecla(campo('hour'), 'ArrowUp');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T16:05');
        tecla(campo('minute'), 'ArrowDown');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T16:04');
    });

    it('las horas y los minutos dan la vuelta; Retroceso vacía la parte y salir del campo la restituye', () => {
        const raiz = montar(HORA(12));
        campo('hour').focus();
        for (let i = 0; i < 10; i++) tecla(campo('hour'), 'ArrowUp');
        expect(campo('hour').getAttribute('aria-valuenow')).toBe('1');
        tecla(campo('hour'), 'ArrowDown');
        expect(campo('hour').getAttribute('aria-valuenow')).toBe('12');
        campo('minute').focus();
        tecla(campo('minute'), 'End');
        tecla(campo('minute'), 'ArrowUp');
        expect(campo('minute').getAttribute('aria-valuenow')).toBe('0');
        tecla(campo('minute'), 'ArrowDown');
        expect(campo('minute').getAttribute('aria-valuenow')).toBe('59');
        const antes = raiz.getAttribute('data-ts-value');
        tecla(campo('minute'), 'Backspace');
        expect(campo('minute').value).toBe('');
        expect(campo('minute').hasAttribute('aria-valuenow')).toBe(false);
        campo('minute').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        expect(campo('minute').value).toBe('59');
        expect(raiz.getAttribute('data-ts-value')).toBe(antes);
    });

    it('RePág y AvPág mueven una hora o diez minutos, con vuelta', () => {
        const raiz = montar(HORA(24));
        campo('hour').focus();
        tecla(campo('hour'), 'PageUp');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T16:05');
        tecla(campo('minute'), 'PageUp');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T16:15');
        tecla(campo('minute'), 'PageDown');
        tecla(campo('minute'), 'PageDown');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T16:55');
        tecla(campo('hour'), 'End');
        tecla(campo('hour'), 'PageUp');
        expect(campo('hour').getAttribute('aria-valuenow')).toBe('0');
        tecla(campo('hour'), 'PageDown');
        expect(campo('hour').getAttribute('aria-valuenow')).toBe('23');
    });

    it('una hora entera pegada en una parte se reparte entre horas, minutos y período', () => {
        const raiz = montar(HORA(12));
        campo('hour').focus();
        const pegar = (texto: string) => {
            const e = new InputEvent('beforeinput', { inputType: 'insertFromPaste', data: texto, bubbles: true, cancelable: true });
            campo('hour').dispatchEvent(e);
            return e;
        };
        expect(pegar('9:45 AM').defaultPrevented).toBe(true);
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T09:45');
        pegar('no es una hora');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T09:45');
    });

    it('un teclado con composición (Android) escribe el último dígito y el campo se reescribe', () => {
        const raiz = montar(HORA(24));
        campo('hour').focus();
        const componer = (valor: string, dato: string) => {
            campo('hour').value = valor;
            campo('hour').dispatchEvent(new InputEvent('input', { inputType: 'insertCompositionText', data: dato, bubbles: true }));
        };
        componer('151', '1');
        expect(campo('hour').value).toBe('01');
        componer('014', '4');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T14:05');
        expect(campo('hour').value).toBe('14');
    });

    it('en 24 horas el texto leído de la hora dice «horas»', () => {
        montar(HORA(24));
        expect(campo('hour').getAttribute('aria-valuetext')).toMatch(/horas|hours/);
    });

    it('Izquierda y Derecha pasan de una parte a la otra', () => {
        montar(HORA(12));
        campo('hour').focus();
        tecla(campo('hour'), 'ArrowRight');
        expect(document.activeElement).toBe(campo('minute'));
        tecla(campo('minute'), 'ArrowLeft');
        expect(document.activeElement).toBe(campo('hour'));
    });

    it('los dígitos avanzan solos: dos dígitos, o uno que no admite otro', () => {
        const raiz = montar(HORA(24));
        campo('hour').focus();
        escribir(campo('hour'), '1');
        expect(campo('hour').value).toBe('01');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T15:05');
        escribir(campo('hour'), '4');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T14:05');
        expect(document.activeElement).toBe(campo('minute'));
        escribir(campo('minute'), '7');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T14:07');
    });

    it('un dígito pendiente se confirma al salir; lo que no es dígito no entra', () => {
        const raiz = montar(HORA(24));
        campo('hour').focus();
        const e = new InputEvent('beforeinput', { inputType: 'insertText', data: 'x', bubbles: true, cancelable: true });
        campo('hour').dispatchEvent(e);
        expect(e.defaultPrevented).toBe(true);
        escribir(campo('hour'), '1');
        campo('hour').blur();
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T01:05');
    });

    it('AM/PM: un clic en el control lo cambia, y «a» y «p» también', () => {
        const raiz = montar(HORA(12));
        q('[data-ts-segmented-option][data-ts-value="am"]').click();
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T03:05');
        expect(q('[data-ts-segmented-option][data-ts-value="am"]').getAttribute('aria-checked')).toBe('true');
        expect(campo('hour').getAttribute('aria-valuetext')).toBe('3 AM');
        campo('hour').focus();
        escribir(campo('hour'), 'p');
        expect(raiz.getAttribute('data-ts-value')).toBe('2026-07-14T15:05');
        expect(q('[data-ts-segmented-option][data-ts-value="pm"]').getAttribute('aria-checked')).toBe('true');
    });
});
