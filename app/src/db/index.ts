import type { SQLiteDatabase } from 'expo-sqlite';
import type { Feedback, Garment, GarmentPhoto, GarmentTags, OutfitSuggestion } from '../types';

export const DB_NAME = 'syzygy.db';

const SCHEMA_VERSION = 1;

/** Crea o actualiza las tablas. Se llama una vez al abrir la base. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= SCHEMA_VERSION) return;

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS garments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      photo_uri TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      brand TEXT,
      cut TEXT,
      size TEXT,
      material TEXT,
      colors TEXT NOT NULL DEFAULT '[]',
      volume INTEGER NOT NULL DEFAULT 3 CHECK (volume BETWEEN 1 AND 5),
      length INTEGER NOT NULL DEFAULT 3 CHECK (length BETWEEN 1 AND 5),
      fit_note TEXT,
      product_url TEXT,
      times_worn INTEGER NOT NULL DEFAULT 0,
      last_worn_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS garment_photos (
      garment_id INTEGER NOT NULL REFERENCES garments(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('frente', 'atras', 'etiqueta')),
      uri TEXT NOT NULL,
      PRIMARY KEY (garment_id, kind)
    );
    CREATE TABLE IF NOT EXISTS outfits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      protagonist_id INTEGER NOT NULL REFERENCES garments(id) ON DELETE CASCADE,
      why TEXT NOT NULL DEFAULT '',
      feedback TEXT CHECK (feedback IN ('up', 'down')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS outfit_items (
      outfit_id INTEGER NOT NULL REFERENCES outfits(id) ON DELETE CASCADE,
      garment_id INTEGER NOT NULL REFERENCES garments(id) ON DELETE CASCADE,
      PRIMARY KEY (outfit_id, garment_id)
    );
    PRAGMA user_version = ${SCHEMA_VERSION};
  `);
}

interface GarmentRow {
  id: number;
  photo_uri: string;
  category: Garment['category'];
  description: string;
  brand: string | null;
  cut: string | null;
  size: string | null;
  material: string | null;
  colors: string;
  volume: number;
  length: number;
  fit_note: string | null;
  product_url: string | null;
  times_worn: number;
  last_worn_at: string | null;
  created_at: string;
}

function toGarment(r: GarmentRow, photos: GarmentPhoto[]): Garment {
  return {
    id: r.id,
    photoUri: r.photo_uri,
    photos,
    category: r.category,
    description: r.description,
    brand: r.brand,
    cut: r.cut,
    size: r.size,
    material: r.material,
    colors: JSON.parse(r.colors) as string[],
    volume: r.volume,
    length: r.length,
    fitNote: r.fit_note,
    productUrl: r.product_url,
    timesWorn: r.times_worn,
    lastWornAt: r.last_worn_at,
    createdAt: r.created_at,
  };
}

export async function listGarments(db: SQLiteDatabase): Promise<Garment[]> {
  const rows = await db.getAllAsync<GarmentRow>('SELECT * FROM garments ORDER BY created_at DESC');
  const photos = await db.getAllAsync<GarmentPhoto & { garment_id: number }>(
    'SELECT garment_id, kind, uri FROM garment_photos',
  );
  const byGarment = new Map<number, GarmentPhoto[]>();
  for (const p of photos) {
    const list = byGarment.get(p.garment_id) ?? [];
    list.push({ kind: p.kind, uri: p.uri });
    byGarment.set(p.garment_id, list);
  }
  return rows.map((r) => toGarment(r, byGarment.get(r.id) ?? []));
}

export async function getGarment(db: SQLiteDatabase, id: number): Promise<Garment | null> {
  const row = await db.getFirstAsync<GarmentRow>('SELECT * FROM garments WHERE id = ?', id);
  if (!row) return null;
  const photos = await db.getAllAsync<GarmentPhoto>(
    'SELECT kind, uri FROM garment_photos WHERE garment_id = ?',
    id,
  );
  return toGarment(row, photos);
}

export async function insertGarment(
  db: SQLiteDatabase,
  photos: GarmentPhoto[],
  t: GarmentTags,
): Promise<number> {
  const front = photos.find((p) => p.kind === 'frente');
  if (!front) throw new Error('Falta la foto de frente.');
  let garmentId = 0;
  await db.withTransactionAsync(async () => {
  const res = await db.runAsync(
    `INSERT INTO garments (photo_uri, category, description, brand, cut, size, material, colors, volume, length, fit_note, product_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    front.uri,
    t.category,
    t.description,
    t.brand,
    t.cut,
    t.size,
    t.material,
    JSON.stringify(t.colors),
    t.volume,
    t.length,
    t.fitNote,
    t.productUrl,
  );
  garmentId = res.lastInsertRowId;
  for (const p of photos) {
    await db.runAsync('INSERT INTO garment_photos (garment_id, kind, uri) VALUES (?, ?, ?)', garmentId, p.kind, p.uri);
  }
  });
  return garmentId;
}

/** Guarda un outfit sugerido y devuelve su id, para luego darle 👍/👎. */
export async function saveOutfit(
  db: SQLiteDatabase,
  protagonistId: number,
  s: OutfitSuggestion,
): Promise<number> {
  let outfitId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      'INSERT INTO outfits (protagonist_id, why) VALUES (?, ?)',
      protagonistId,
      s.why,
    );
    outfitId = res.lastInsertRowId;
    for (const gid of new Set(s.garmentIds)) {
      await db.runAsync('INSERT INTO outfit_items (outfit_id, garment_id) VALUES (?, ?)', outfitId, gid);
    }
  });
  return outfitId;
}

export async function setOutfitFeedback(
  db: SQLiteDatabase,
  outfitId: number,
  feedback: Feedback,
): Promise<void> {
  await db.runAsync('UPDATE outfits SET feedback = ? WHERE id = ?', feedback, outfitId);
}
