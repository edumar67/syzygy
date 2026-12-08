import type { Garment, GarmentTags, OutfitSuggestion, PhotoKind } from '../types';

export interface PhotoInput {
  kind: PhotoKind;
  base64: string;
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
}

/**
 * Lo único que la app le pide a una IA. Claude, Gemini o el modo de prueba
 * implementan esta interfaz, así que cambiar de proveedor no toca las pantallas.
 */
export interface AIProvider {
  readonly name: string;
  /** Mira las fotos de una prenda (frente, y si hay, atrás y etiqueta) y propone sus etiquetas. */
  tagGarment(photos: PhotoInput[]): Promise<GarmentTags>;
  /** Arma `count` outfits con la protagonista y prendas del closet. */
  suggestOutfits(protagonist: Garment, closet: Garment[], count: number): Promise<OutfitSuggestion[]>;
}

export const STYLIST_SYSTEM_PROMPT = `Eres el estilista de syzygy. Armas outfits solo con prendas que existen en el closet del usuario.
Toma en cuenta la marca y su estética (por ejemplo, Hysteric Glamour y Evisu no se usan igual), el corte, el volumen (1 ajustado a 5 holgado), el largo (1 corto a 5 largo) y las notas de fit que escribió el usuario.
Prefiere prendas con menos usos para que se use todo el closet. Responde en español mexicano, breve.`;

/** Describe el closet como texto compacto para mandarlo al modelo. */
export function closetToText(closet: Garment[]): string {
  return closet
    .map((g) =>
      [
        `#${g.id}`,
        g.category,
        g.description,
        g.brand && `marca: ${g.brand}`,
        g.cut && `corte: ${g.cut}`,
        g.size && `talla: ${g.size}`,
        g.material && `material: ${g.material}`,
        g.colors.length > 0 && `colores: ${g.colors.join(', ')}`,
        `volumen ${g.volume}/5`,
        `largo ${g.length}/5`,
        g.fitNote && `nota de fit: "${g.fitNote}"`,
        g.productUrl && `link: ${g.productUrl}`,
        `usada ${g.timesWorn} veces`,
      ]
        .filter(Boolean)
        .join(' | '),
    )
    .join('\n');
}

/** Quita ids inventados y se asegura de que la protagonista esté en cada outfit. */
export function sanitizeSuggestions(
  raw: OutfitSuggestion[],
  protagonist: Garment,
  closet: Garment[],
): OutfitSuggestion[] {
  const valid = new Set(closet.map((g) => g.id));
  return raw.map((s) => ({
    why: s.why,
    garmentIds: [protagonist.id, ...s.garmentIds.filter((id) => valid.has(id) && id !== protagonist.id)],
  }));
}
