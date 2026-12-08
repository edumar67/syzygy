// Tipos compartidos de syzygy (v1).

export const CATEGORIES = ['arriba', 'abajo', 'calzado', 'capa', 'accesorio'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Lo que la IA propone al ver la foto; tú lo corriges antes de guardar. */
export interface GarmentTags {
  category: Category;
  description: string; // ej. "jeans baggy azul deslavado con gaviota pintada"
  brand: string | null; // ej. "Evisu"
  cut: string | null; // ej. "baggy", "boxy", "slim"
  colors: string[];
  volume: number; // 1 = muy ajustado, 5 = muy holgado
  length: number; // 1 = muy corto, 5 = muy largo
  fitNote: string | null; // ej. "me queda larga de abajo"
  productUrl: string | null; // link opcional a la prenda en la tienda (ej. la página de Evisu)
}

export interface Garment extends GarmentTags {
  id: number;
  photoUri: string;
  createdAt: string;
  timesWorn: number;
  lastWornAt: string | null;
}

/** Un outfit sugerido: la protagonista más las prendas que la acompañan. */
export interface OutfitSuggestion {
  garmentIds: number[]; // incluye a la protagonista
  why: string; // una línea de por qué funciona
}

export type Feedback = 'up' | 'down';
