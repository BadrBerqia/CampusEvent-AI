import { db } from './init';
import { Registration } from '../types';
import { decrementRegisteredCount, incrementRegisteredCount } from './events';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function getUserRegistrations(userId: string): Registration[] {
  return db.getAllSync(
    'SELECT * FROM registrations WHERE userId = ? AND status = ? ORDER BY createdAt DESC',
    [userId, 'confirmed']
  ) as Registration[];
}

export function isRegistered(eventId: string, userId: string): boolean {
  const row = db.getFirstSync(
    'SELECT id FROM registrations WHERE eventId = ? AND userId = ? AND status = ?',
    [eventId, userId, 'confirmed']
  );
  return !!row;
}

export function registerForEvent(eventId: string, userId: string): void {
  if (isRegistered(eventId, userId)) return;

  const id = generateId();
  const createdAt = new Date().toISOString();

  db.runSync(
    'INSERT INTO registrations (id, eventId, userId, createdAt, status) VALUES (?, ?, ?, ?, ?)',
    [id, eventId, userId, createdAt, 'confirmed']
  );
  incrementRegisteredCount(eventId);
}

export function cancelRegistration(eventId: string, userId: string): void {
  db.runSync(
    'UPDATE registrations SET status = ? WHERE eventId = ? AND userId = ? AND status = ?',
    ['cancelled', eventId, userId, 'confirmed']
  );
  decrementRegisteredCount(eventId);
}
