// Tipos compartidos de syzygy (v1).

export const CATEGORIES = ['arriba', 'abajo', 'calzado', 'capa', 'accesorio'] as const;
export const PHOTO_KINDS = ['frente', 'atras', 'etiqueta'] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number];

export type Category = (typeof CATEGORIES)[number];

/** Lo que la IA propone al ver la foto; tú lo corriges antes de guardar. */
export interface GarmentTags {
  category: Category;
  description: string; // ej. "jeans baggy azul deslavado con gaviota pintada"
  brand: string | null; // ej. "Evisu"
  cut: string | null; // ej. "baggy", "boxy", "slim"
  size: string | null; // talla, de preferencia leída de la etiqueta
  material: string | null; // ej. "100% algodón, denim 14 oz"
  colors: string[];
  volume: number; // 1 = muy ajustado, 5 = muy holgado
  length: number; // 1 = muy corto, 5 = muy largo
  fitNote: string | null; // ej. "me queda larga de abajo"
  productUrl: string | null; // link opcional a la prenda en la tienda (ej. la página de Evisu)
}

export interface GarmentPhoto {
  kind: PhotoKind;
  uri: string;
}

export interface Garment extends GarmentTags {
  id: number;
  photoUri: string; // la foto de frente, se usa como portada
  photos: GarmentPhoto[]; // todas, incluida la de frente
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
