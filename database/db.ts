import * as SQLite from 'expo-sqlite';

const DB_NAME = 'pikpik.db';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  
  db = await SQLite.openDatabaseAsync(DB_NAME);
  await initializeDatabase(db);
  return db;
}

async function initializeDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    
    CREATE TABLE IF NOT EXISTS seen_photos (
      id TEXT PRIMARY KEY,
      album_id TEXT,
      action TEXT NOT NULL,
      seen_at INTEGER NOT NULL,
      creation_time INTEGER
    );
    
    CREATE INDEX IF NOT EXISTS idx_seen_album ON seen_photos(album_id);
    CREATE INDEX IF NOT EXISTS idx_seen_date ON seen_photos(seen_at);
    CREATE INDEX IF NOT EXISTS idx_creation_time ON seen_photos(creation_time);
  `);
}

// Mark a photo as seen
export async function markPhotoSeen(
  id: string, 
  action: 'delete' | 'keep' | 'fave',
  albumId: string | null = null,
  creationTime?: number
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT OR REPLACE INTO seen_photos (id, album_id, action, seen_at, creation_time) 
     VALUES (?, ?, ?, ?, ?)`,
    [id, albumId, action, Date.now(), creationTime ?? null]
  );
}

// Mark multiple photos as seen (batch)
export async function markPhotosBatchSeen(
  photos: Array<{
    id: string;
    action: 'delete' | 'keep' | 'fave';
    albumId?: string | null;
    creationTime?: number;
  }>
): Promise<void> {
  if (photos.length === 0) return;
  
  const database = await getDatabase();
  const now = Date.now();
  
  await database.withTransactionAsync(async () => {
    for (const photo of photos) {
      await database.runAsync(
        `INSERT OR REPLACE INTO seen_photos (id, album_id, action, seen_at, creation_time) 
         VALUES (?, ?, ?, ?, ?)`,
        [photo.id, photo.albumId ?? null, photo.action, now, photo.creationTime ?? null]
      );
    }
  });
}

// Get all seen photo IDs (for filtering)
export async function getSeenPhotoIds(albumId?: string | null): Promise<Set<string>> {
  const database = await getDatabase();
  
  let result;
  if (albumId) {
    result = await database.getAllAsync<{ id: string }>(
      'SELECT id FROM seen_photos WHERE album_id = ? OR album_id IS NULL',
      [albumId]
    );
  } else {
    result = await database.getAllAsync<{ id: string }>(
      'SELECT id FROM seen_photos'
    );
  }
  
  return new Set(result.map(row => row.id));
}

// Get seen photo IDs within a date range (for year/month filters)
export async function getSeenPhotoIdsInRange(
  startTime: number,
  endTime: number,
  albumId?: string | null
): Promise<Set<string>> {
  const database = await getDatabase();
  
  let result;
  if (albumId) {
    result = await database.getAllAsync<{ id: string }>(
      `SELECT id FROM seen_photos 
       WHERE creation_time >= ? AND creation_time <= ?
       AND (album_id = ? OR album_id IS NULL)`,
      [startTime, endTime, albumId]
    );
  } else {
    result = await database.getAllAsync<{ id: string }>(
      `SELECT id FROM seen_photos 
       WHERE creation_time >= ? AND creation_time <= ?`,
      [startTime, endTime]
    );
  }
  
  return new Set(result.map(row => row.id));
}

// Check if a photo has been seen
export async function isPhotoSeen(id: string): Promise<boolean> {
  const database = await getDatabase();
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM seen_photos WHERE id = ?',
    [id]
  );
  return (result?.count ?? 0) > 0;
}

// Get total count of seen photos
export async function getSeenCount(): Promise<number> {
  const database = await getDatabase();
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM seen_photos'
  );
  return result?.count ?? 0;
}

// Get stats breakdown
export async function getSeenStats(): Promise<{
  total: number;
  deleted: number;
  kept: number;
  faved: number;
}> {
  const database = await getDatabase();
  const result = await database.getFirstAsync<{
    total: number;
    deleted: number;
    kept: number;
    faved: number;
  }>(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN action = 'delete' THEN 1 ELSE 0 END) as deleted,
      SUM(CASE WHEN action = 'keep' THEN 1 ELSE 0 END) as kept,
      SUM(CASE WHEN action = 'fave' THEN 1 ELSE 0 END) as faved
    FROM seen_photos
  `);
  
  return {
    total: result?.total ?? 0,
    deleted: result?.deleted ?? 0,
    kept: result?.kept ?? 0,
    faved: result?.faved ?? 0,
  };
}

// Get years that have photos
export async function getYearsWithPhotos(): Promise<number[]> {
  const database = await getDatabase();
  const result = await database.getAllAsync<{ year: number }>(`
    SELECT DISTINCT strftime('%Y', creation_time / 1000, 'unixepoch') as year
    FROM seen_photos
    WHERE creation_time IS NOT NULL
    ORDER BY year DESC
  `);
  return result.map(row => parseInt(String(row.year), 10)).filter(y => !isNaN(y));
}

// Reset all seen history
export async function resetSeenHistory(): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM seen_photos');
}

// Wipe every table — used by Settings → Erase All Data
export async function eraseAllData(): Promise<void> {
  const database = await getDatabase();
  await database.execAsync('DELETE FROM seen_photos;');
}

// Reset seen history for a specific album
export async function resetAlbumSeenHistory(albumId: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM seen_photos WHERE album_id = ?', [albumId]);
}

// Remove a photo from seen (for undo)
export async function removeFromSeen(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM seen_photos WHERE id = ?', [id]);
}

// Get the action for a photo (for undo feature)
export async function getPhotoAction(id: string): Promise<'delete' | 'keep' | 'fave' | null> {
  const database = await getDatabase();
  const result = await database.getFirstAsync<{ action: string }>(
    'SELECT action FROM seen_photos WHERE id = ?',
    [id]
  );
  return result?.action as 'delete' | 'keep' | 'fave' | null;
}
