import { db } from './init';
import { Favorite } from '../types';

export function getUserFavorites(userId: string): Favorite[] {
  return db.getAllSync(
    'SELECT * FROM favorites WHERE userId = ? ORDER BY createdAt DESC',
    [userId]
  ) as Favorite[];
}

export function isFavorite(eventId: string, userId: string): boolean {
  const row = db.getFirstSync(
    'SELECT eventId FROM favorites WHERE eventId = ? AND userId = ?',
    [eventId, userId]
  );
  return !!row;
}

export function addFavorite(eventId: string, userId: string): void {
  if (isFavorite(eventId, userId)) return;
  const createdAt = new Date().toISOString();
  db.runSync(
    'INSERT INTO favorites (eventId, userId, createdAt) VALUES (?, ?, ?)',
    [eventId, userId, createdAt]
  );
}

export function removeFavorite(eventId: string, userId: string): void {
  db.runSync('DELETE FROM favorites WHERE eventId = ? AND userId = ?', [eventId, userId]);
}
