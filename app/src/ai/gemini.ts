import type { Garment, GarmentTags, OutfitSuggestion } from '../types';
import type { AIProvider, PhotoInput } from './provider';

/**
 * Lugar para conectar Gemini. Implementa los mismos dos métodos que
 * ClaudeProvider (mismo prompt de `provider.ts`, mismas formas de respuesta)
 * y la app lo usa sin cambiar nada más.
 */
export class GeminiProvider implements AIProvider {
  readonly name = 'Gemini';

  constructor(
    private apiKey: string,
    private model: string,
  ) {}

  async tagGarment(_photos: PhotoInput[]): Promise<GarmentTags> {
    throw new Error('Gemini todavía no está conectado. Usa Claude o el modo de prueba.');
  }

  async suggestOutfits(_p: Garment, _c: Garment[], _n: number): Promise<OutfitSuggestion[]> {
    throw new Error('Gemini todavía no está conectado. Usa Claude o el modo de prueba.');
  }
}
