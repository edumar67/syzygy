import type { Category, Garment, GarmentTags, OutfitSuggestion } from '../types';
import type { AIProvider, PhotoInput } from './provider';

/** Modo de prueba: funciona sin llave ni internet, para probar la app. */
export class MockProvider implements AIProvider {
  readonly name = 'Prueba (sin IA)';

  async tagGarment(_photos: PhotoInput[]): Promise<GarmentTags> {
    return {
      category: 'arriba',
      description: '',
      brand: null,
      cut: null,
      size: null,
      material: null,
      colors: [],
      volume: 3,
      length: 3,
      fitNote: null,
      productUrl: null,
    };
  }

  async suggestOutfits(protagonist: Garment, closet: Garment[], count: number): Promise<OutfitSuggestion[]> {
    const needed: Category[] = (['arriba', 'abajo', 'calzado'] as Category[]).filter(
      (c) => c !== protagonist.category,
    );
    const byCat = (c: Category) =>
      closet.filter((g) => g.category === c && g.id !== protagonist.id).sort((a, b) => a.timesWorn - b.timesWorn);

    const out: OutfitSuggestion[] = [];
    for (let i = 0; i < count; i++) {
      const ids = [protagonist.id];
      for (const c of needed) {
        const options = byCat(c);
        if (options.length > 0) ids.push(options[i % options.length].id);
      }
      out.push({ garmentIds: ids, why: 'Combinación de prueba: prioriza lo que menos has usado.' });
    }
    return out;
  }
}
