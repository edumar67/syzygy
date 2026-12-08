import type { Garment } from '../types';

let nextId = 1;

/** Crea una prenda de prueba; como una fixture de pytest. */
export function garment(over: Partial<Garment> = {}): Garment {
  const id = over.id ?? nextId++;
  return {
    id,
    photoUri: `file:///fotos/${id}.jpg`,
    photos: [],
    createdAt: '2026-12-08',
    timesWorn: 0,
    lastWornAt: null,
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
    ...over,
  };
}
