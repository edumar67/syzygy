import { describe, expect, it } from '@jest/globals';
import { closetToText, sanitizeSuggestions } from '../ai/provider';
import { garment } from '../test-utils/fixtures';

describe('closetToText', () => {
  it('incluye marca, corte, nota de fit y link para que la IA los considere', () => {
    const evisu = garment({
      id: 7,
      category: 'abajo',
      description: 'jeans baggy con gaviota',
      brand: 'Evisu',
      cut: 'baggy',
      length: 5,
      fitNote: 'me queda larga de abajo',
      productUrl: 'https://example.com/evisu',
    });

    const text = closetToText([evisu]);

    expect(text).toContain('#7');
    expect(text).toContain('marca: Evisu');
    expect(text).toContain('corte: baggy');
    expect(text).toContain('largo 5/5');
    expect(text).toContain('nota de fit: "me queda larga de abajo"');
    expect(text).toContain('link: https://example.com/evisu');
  });

  it('omite los campos vacíos', () => {
    const text = closetToText([garment({ id: 1 })]);
    expect(text).not.toContain('marca:');
    expect(text).not.toContain('null');
  });
});

describe('sanitizeSuggestions', () => {
  const protagonist = garment({ id: 1, category: 'abajo' });
  const top = garment({ id: 2, category: 'arriba' });
  const shoes = garment({ id: 3, category: 'calzado' });
  const closet = [protagonist, top, shoes];

  it('quita ids que no existen en el closet (la IA no puede inventar prendas)', () => {
    const [out] = sanitizeSuggestions([{ garmentIds: [2, 99, 3], why: 'x' }], protagonist, closet);
    expect(out.garmentIds).toEqual([1, 2, 3]);
  });

  it('siempre pone a la protagonista primero y sin repetirla', () => {
    const [out] = sanitizeSuggestions([{ garmentIds: [3, 1, 2], why: 'x' }], protagonist, closet);
    expect(out.garmentIds).toEqual([1, 3, 2]);
  });
});
