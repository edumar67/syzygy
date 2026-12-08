import { describe, expect, it } from '@jest/globals';
import { MockProvider } from '../ai/mock';
import { garment } from '../test-utils/fixtures';

describe('MockProvider.suggestOutfits', () => {
  const protagonist = garment({ id: 1, category: 'abajo', brand: 'Evisu' });
  const muchoUso = garment({ id: 2, category: 'arriba', timesWorn: 10 });
  const pocoUso = garment({ id: 3, category: 'arriba', timesWorn: 0 });
  const tenis = garment({ id: 4, category: 'calzado' });
  const otroPantalon = garment({ id: 5, category: 'abajo' });
  const closet = [protagonist, muchoUso, pocoUso, tenis, otroPantalon];

  it('regresa el número de outfits pedido, todos con la protagonista', async () => {
    const outfits = await new MockProvider().suggestOutfits(protagonist, closet, 3);
    expect(outfits).toHaveLength(3);
    for (const o of outfits) expect(o.garmentIds[0]).toBe(1);
  });

  it('no agrega otra prenda de la misma parte que la protagonista', async () => {
    const outfits = await new MockProvider().suggestOutfits(protagonist, closet, 3);
    for (const o of outfits) expect(o.garmentIds).not.toContain(5);
  });

  it('prefiere lo que menos has usado', async () => {
    const [first] = await new MockProvider().suggestOutfits(protagonist, closet, 1);
    expect(first.garmentIds).toContain(3);
    expect(first.garmentIds).not.toContain(2);
  });
});
