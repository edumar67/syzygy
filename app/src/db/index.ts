import type { SQLiteDatabase } from 'expo-sqlite';
import type { Feedback, Garment, GarmentTags, OutfitSuggestion } from '../types';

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
      colors TEXT NOT NULL DEFAULT '[]',
      volume INTEGER NOT NULL DEFAULT 3 CHECK (volume BETWEEN 1 AND 5),
      length INTEGER NOT NULL DEFAULT 3 CHECK (length BETWEEN 1 AND 5),
      fit_note TEXT,
      product_url TEXT,
      times_worn INTEGER NOT NULL DEFAULT 0,
      last_worn_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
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
  colors: string;
  volume: number;
  length: number;
  fit_note: string | null;
  product_url: string | null;
  times_worn: number;
  last_worn_at: string | null;
  created_at: string;
}

function toGarment(r: GarmentRow): Garment {
  return {
    id: r.id,
    photoUri: r.photo_uri,
    category: r.category,
    description: r.description,
    brand: r.brand,
    cut: r.cut,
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
  return rows.map(toGarment);
}

export async function getGarment(db: SQLiteDatabase, id: number): Promise<Garment | null> {
  const row = await db.getFirstAsync<GarmentRow>('SELECT * FROM garments WHERE id = ?', id);
  return row ? toGarment(row) : null;
}

export async function insertGarment(
  db: SQLiteDatabase,
  photoUri: string,
  t: GarmentTags,
): Promise<number> {
  const res = await db.runAsync(
    `INSERT INTO garments (photo_uri, category, description, brand, cut, colors, volume, length, fit_note, product_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    photoUri,
    t.category,
    t.description,
    t.brand,
    t.cut,
    JSON.stringify(t.colors),
    t.volume,
    t.length,
    t.fitNote,
    t.productUrl,
  );
  return res.lastInsertRowId;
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
