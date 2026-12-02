// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { axe } from 'vitest-axe';
import { init, setTexts } from './index';

const HTML = readFileSync(path.resolve(__dirname, '../../core-datos/html/stepper.html'), 'utf8');

const raices = () => [...document.querySelectorAll<HTMLElement>('[data-ts-stepper]')];
const pasos = (r: HTMLElement) => [...r.querySelectorAll<HTMLElement>('[data-ts-stepper-step]')];
const resumen = (r: HTMLElement) => r.querySelector('[data-stepper-summary-text]')!.textContent;
const vivo = (r: HTMLElement) => r.querySelector('[data-stepper-live]')!.textContent;
const foto = (r: HTMLElement) => pasos(r).map((p) => `${p.className}|${p.getAttribute('aria-current') ?? ''}`).join(' ');
const esperar = () => new Promise((r) => setTimeout(r, 0));

beforeEach(async () => {
    document.documentElement.lang = 'es';
    document.body.innerHTML = HTML;
    await init(document);
});
afterEach(() => document.documentElement.removeAttribute('lang'));

describe('Stepper (Core) — indicador', () => {
    it('cada ejemplo tiene exactamente un aria-current="step", el del paso is-active', () => {
        for (const r of raices()) {
            const actuales = r.querySelectorAll('[aria-current="step"]');
            expect(actuales).toHaveLength(1);
            expect(actuales[0].closest('[data-ts-stepper-step]')).toHaveClass('is-active');
        }
    });

    it('el indicador no tiene paradas de Tab (funciona sin JS)', () => {
        expect(raices()[0].querySelectorAll('a, button, [tabindex]')).toHaveLength(0);
    });

    it('el resumen dice el paso actual en el idioma de la página, y setTexts lo cambia', async () => {
        expect(resumen(raices()[0])).toBe('Paso 2 de 4 · Plan');
        document.documentElement.lang = 'en';
        document.body.innerHTML = HTML;
        await init(document);
        expect(resumen(raices()[0])).toBe('Step 2 of 4 · Plan');
        setTexts('en', { stepSummary: (n, total, label) => `${label} (${n}/${total})` });
        document.body.innerHTML = HTML;
        await init(document);
        expect(resumen(raices()[0])).toBe('Plan (2/4)');
        setTexts('en', { stepSummary: (n, total, label) => `Step ${n} of ${total} · ${label}` });
    });

    it('sin violaciones axe', async () => {
        expect(await axe(document.body.firstElementChild as HTMLElement)).toHaveNoViolations();
    });
});

describe('Stepper (Core) — navegable', () => {
    const navegable = () => raices()[1];

    it('los pasos alcanzados son enfocables; el del actual no se activa (aria-disabled) y lo que no se alcanzó es texto', () => {
        const enfocables = pasos(navegable()).map((p) => (p.querySelector('button') ? (p.querySelector('button')!.getAttribute('aria-disabled') ?? 'sí') : 'no'));
        expect(enfocables).toEqual(['sí', 'sí', 'true', 'no']);
    });

    it('un clic en un paso hecho emite ts:change con value e index antes de aplicar, y después mueve is-active y aria-current', () => {
        const r = navegable();
        let visto = '';
        r.addEventListener('ts:change', (e) => {
            const d = (e as CustomEvent).detail;
            visto = `${d.component}|${d.value}|${d.index}|${(e as CustomEvent).cancelable}|${r.querySelector('[aria-current]')?.closest('[data-ts-stepper-step]')?.getAttribute('data-ts-value')}`;
        });
        const boton = pasos(r)[0].querySelector('button')!;
        boton.focus();
        boton.click();
        expect(visto).toBe('stepper|proyecto|0|true|equipo');
        expect(pasos(r)[0]).toHaveClass('is-active');
        // Con disparador, aria-current va en él y no en el <li>.
        expect(boton).toHaveAttribute('aria-current', 'step');
        expect(pasos(r)[0]).not.toHaveAttribute('aria-current');
        expect(r.querySelectorAll('[aria-current="step"]')).toHaveLength(1);
        expect(resumen(r)).toBe('Paso 1 de 4 · Proyecto');
        // No toca lo que es de la app ni mueve el foco; el disparador del actual deja de activarse y el del anterior vuelve a hacerlo.
        expect(pasos(r)[0]).toHaveClass('is-complete');
        expect(document.activeElement).toBe(boton);
        expect(boton).toHaveAttribute('aria-disabled', 'true');
        expect(pasos(r)[2].querySelector('button')).not.toHaveAttribute('aria-disabled');
    });

    it('ts:change frenado deja el DOM igual', () => {
        const r = navegable();
        const antes = foto(r) + resumen(r);
        r.addEventListener('ts:change', (e) => e.preventDefault());
        pasos(r)[1].querySelector('button')!.click();
        expect(foto(r) + resumen(r)).toBe(antes);
    });

    it('un clic en el disparador del paso actual no emite', () => {
        const r = navegable();
        pasos(r)[0].querySelector('button')!.click();
        let avisos = 0;
        r.addEventListener('ts:change', () => avisos++);
        pasos(r)[0].querySelector('button')!.click();
        expect(avisos).toBe(0);
    });

    it('un paso con is-disabled no cambia', () => {
        const r = navegable();
        pasos(r)[0].classList.add('is-disabled');
        const antes = foto(r);
        pasos(r)[0].querySelector('button')!.click();
        expect(foto(r)).toBe(antes);
    });

    it('el enlace navega solo: no lleva data-ts-stepper-trigger y el Core no lo intercepta', () => {
        const r = raices()[2];
        const a = pasos(r)[0].querySelector('a')!;
        expect(a).not.toHaveAttribute('data-ts-stepper-trigger');
        const antes = foto(r);
        a.addEventListener('click', (e) => e.preventDefault());
        a.click();
        expect(foto(r)).toBe(antes);
    });

    it('el error asocia su mensaje con aria-describedby en el disparador; el que valida lleva aria-busy', () => {
        const r = raices()[3];
        const [, conError, validando] = pasos(r);
        const boton = conError.querySelector('button')!;
        expect(document.getElementById(boton.getAttribute('aria-describedby')!)?.textContent).toBe('No pudimos procesar el pago.');
        expect(validando).toHaveAttribute('aria-busy', 'true');
        expect(validando.querySelector('.sr-only')?.textContent).toBe('Validando');
    });

    it('si la app mueve is-active por código, el resumen la sigue sin emitir ts:change', async () => {
        const r = raices()[0];
        let avisos = 0;
        r.addEventListener('ts:change', () => avisos++);
        pasos(r)[1].classList.remove('is-active');
        pasos(r)[2].classList.add('is-active');
        await esperar();
        expect(resumen(r)).toBe('Paso 3 de 4 · Equipo');
        expect(avisos).toBe(0);
        // aria-current sigue a is-active: nunca cero ni dos (sin disparador, en el <li>).
        expect(r.querySelectorAll('[aria-current="step"]')).toHaveLength(1);
        expect(pasos(r)[2]).toHaveAttribute('aria-current', 'step');
    });

    it('cada transición por código sincroniza el texto oculto, aria-busy y aria-describedby (y la marca sigue a la clase)', async () => {
        const r = raices()[3];
        const plan = pasos(r)[1];
        const boton = plan.querySelector('button')!;
        const estado = () => [plan.querySelector('[data-stepper-state]')!.textContent, plan.getAttribute('aria-busy') ?? '-', boton.getAttribute('aria-describedby') ? 'describe' : '-'].join('|');
        expect(estado()).toBe('Con error|-|describe');
        plan.classList.replace('is-invalid', 'is-loading');
        await esperar();
        expect(estado()).toBe('Validando|true|-');
        plan.classList.replace('is-loading', 'is-complete');
        await esperar();
        expect(estado()).toBe('Completado|-|-');
        plan.classList.remove('is-complete');
        plan.classList.add('is-invalid');
        await esperar();
        expect(estado()).toBe('Con error|-|describe');
        expect(document.getElementById(boton.getAttribute('aria-describedby')!)?.textContent).toBe('No pudimos procesar el pago.');
        plan.classList.add('is-disabled');
        await esperar();
        expect(plan.querySelector('[data-stepper-state]')!.textContent).toBe('Con error, no disponible');
        // Sin disparador, aria-describedby va en el <li>.
        const indicador = raices()[0];
        const segundo = pasos(indicador)[1];
        segundo.insertAdjacentHTML('beforeend', '<span class="ts stepper-description">Falta el método de pago.</span>');
        segundo.classList.add('is-invalid');
        await esperar();
        expect(document.getElementById(segundo.getAttribute('aria-describedby')!)?.textContent).toBe('Falta el método de pago.');
    });

    it('con el foco en un disparador, el resumen dice a qué paso lleva', () => {
        const r = navegable();
        pasos(r)[0].querySelector('button')!.focus();
        expect(resumen(r)).toBe('Ir a: Proyecto');
        pasos(r)[0].querySelector('button')!.blur();
        expect(resumen(r)).toBe('Paso 3 de 4 · Equipo');
    });

    it('el enlace del paso actual no navega', () => {
        const r = raices()[2];
        pasos(r)[0].querySelector('a')!.setAttribute('aria-disabled', 'true');
        const clic = new MouseEvent('click', { bubbles: true, cancelable: true });
        pasos(r)[0].querySelector('a')!.dispatchEvent(clic);
        expect(clic.defaultPrevented).toBe(true);
    });

    it('la región viva anuncia el cambio de estado que hace la app («Plan: con error. …»), no el estado inicial', async () => {
        const r = raices()[3];
        expect(vivo(r)).toBe('');
        const plan = pasos(r)[1];
        plan.classList.remove('is-invalid');
        plan.classList.add('is-loading');
        await esperar();
        expect(vivo(r)).toBe('Plan: validando.');
        plan.classList.remove('is-loading');
        plan.classList.add('is-invalid');
        await esperar();
        expect(vivo(r)).toBe('Plan: con error. No pudimos procesar el pago.');
        plan.classList.remove('is-invalid');
        plan.classList.add('is-complete');
        await esperar();
        expect(vivo(r)).toBe('Plan: completado.');
    });
});
