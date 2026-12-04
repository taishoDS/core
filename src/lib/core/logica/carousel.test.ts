// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { acotar, actualDeVisibles, destinoPaso, entranPuntos, inicioDePagina, llenarPlantilla, paginaDe, paginas, plantillaDe, porVista, ultimoInicio } from './carousel';

describe('Carousel: páginas con varias diapositivas por vista', () => {
    it('una por vista: una página por diapositiva', () => {
        expect(paginas(5, 1)).toBe(5);
        expect([0, 1, 4].map((p) => inicioDePagina(p, 5, 1))).toEqual([0, 1, 4]);
    });
    it('dos por vista con impar: la última página llega justo al final', () => {
        expect(paginas(5, 2)).toBe(3);
        expect([0, 1, 2].map((p) => inicioDePagina(p, 5, 2))).toEqual([0, 2, 3]);
        expect(ultimoInicio(5, 2)).toBe(3);
        expect([0, 1, 2, 3, 4].map((i) => paginaDe(i, 5, 2))).toEqual([0, 0, 1, 2, 2]);
    });
    it('más por vista que diapositivas: una sola página', () => {
        expect(paginas(2, 3)).toBe(1);
        expect(ultimoInicio(2, 3)).toBe(0);
    });
    it('cero diapositivas: cero páginas', () => expect(paginas(0, 1)).toBe(0));
    it('cuántas entran: el ancho del riel sobre el de una diapositiva', () => {
        expect(porVista(800, 400)).toBe(2);
        expect(porVista(799.5, 400)).toBe(2);
        expect(porVista(800, 0)).toBe(1);
        expect(porVista(0, 0)).toBe(1);
    });
});

describe('Carousel: anterior y siguiente', () => {
    it('sin bucle, los extremos no tienen destino', () => {
        expect(destinoPaso(0, -1, 5, 1, false)).toBeNull();
        expect(destinoPaso(4, 1, 5, 1, false)).toBeNull();
        expect(destinoPaso(2, 1, 5, 1, false)).toBe(3);
    });
    it('con bucle, dan la vuelta', () => {
        expect(destinoPaso(0, -1, 5, 1, true)).toBe(4);
        expect(destinoPaso(4, 1, 5, 1, true)).toBe(0);
    });
    it('con varias por vista avanza una página y no pasa del último inicio', () => {
        expect(destinoPaso(0, 1, 5, 2, false)).toBe(2);
        expect(destinoPaso(2, 1, 5, 2, false)).toBe(3);
        expect(destinoPaso(3, -1, 5, 2, false)).toBe(1);
    });
    it('una sola diapositiva: sin destino', () => expect(destinoPaso(0, 1, 1, 1, true)).toBeNull());
    it('acotar', () => {
        expect(acotar(9, 5, 1)).toBe(4);
        expect(acotar(-2, 5, 1)).toBe(0);
        expect(acotar(Number.NaN, 5, 1)).toBe(0);
        expect(acotar(4, 5, 2)).toBe(3);
    });
});

describe('Carousel: puntos o contador', () => {
    it('a 320 px entran 12 puntos; desde 13, contador (proyecto de prueba #31)', () => {
        expect(entranPuntos(12, 320)).toBe(true);
        expect(entranPuntos(13, 320)).toBe(false);
    });
    it('sin ancho medido (sin layout) se muestran los puntos', () => expect(entranPuntos(40, 0)).toBe(true));
});

describe('Carousel: la actual según la visibilidad', () => {
    it('la primera visible en más de la mitad', () => {
        expect(actualDeVisibles([0, 0.6, 1, 0])).toBe(1);
        expect(actualDeVisibles([0.4, 1, 0])).toBe(1);
        expect(actualDeVisibles([0, 0])).toBeNull();
    });
});

describe('Carousel: plantilla del nombre del punto', () => {
    it('el primer número es el del punto y el último, el total', () => {
        expect(plantillaDe('Diapositiva 1 de 3', 1, 3)).toBe('Diapositiva {n} de {total}');
        expect(plantillaDe('Slide 1 of 1', 1, 1)).toBe('Slide {n} of {total}');
        expect(llenarPlantilla('Slide {n} of {total}', 4, 12)).toBe('Slide 4 of 12');
    });
    it('sin números queda tal cual', () => expect(plantillaDe('Ir', 1, 3)).toBe('Ir'));
});
