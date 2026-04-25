import { db } from './init';

export function getSetting(key: string): string | null {
  const row = db.getFirstSync('SELECT value FROM settings WHERE key = ?', [key]) as { value: string } | null;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  db.runSync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    [key, value]
  );
}

export function deleteSetting(key: string): void {
  db.runSync('DELETE FROM settings WHERE key = ?', [key]);
}
