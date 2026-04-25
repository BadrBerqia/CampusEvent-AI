import { db } from './init';
import { Event } from '../types';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function rowToEvent(row: any): Event {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    startDateTime: row.startDateTime,
    endDateTime: row.endDateTime ?? undefined,
    locationName: row.locationName,
    locationAddress: row.locationAddress ?? undefined,
    organizerName: row.organizerName ?? '',
    capacity: row.capacity ?? undefined,
    registeredCount: row.registeredCount ?? 0,
    imageUrl: row.imageUrl ?? undefined,
    tags: row.tags ? JSON.parse(row.tags) : undefined,
    createdAt: row.createdAt,
  };
}

export function getAllEvents(): Event[] {
  const rows = db.getAllSync('SELECT * FROM events ORDER BY startDateTime ASC') as any[];
  return rows.map(rowToEvent);
}

export function getUpcomingEvents(): Event[] {
  const now = new Date().toISOString();
  const rows = db.getAllSync(
    'SELECT * FROM events WHERE startDateTime >= ? ORDER BY startDateTime ASC',
    [now]
  ) as any[];
  return rows.map(rowToEvent);
}

export function getWeekEvents(): Event[] {
  const now = new Date();
  const weekEnd = new Date(now);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const rows = db.getAllSync(
    'SELECT * FROM events WHERE startDateTime >= ? AND startDateTime <= ? ORDER BY startDateTime ASC',
    [now.toISOString(), weekEnd.toISOString()]
  ) as any[];
  return rows.map(rowToEvent);
}

export function getEventById(id: string): Event | null {
  const row = db.getFirstSync('SELECT * FROM events WHERE id = ?', [id]) as any | null;
  return row ? rowToEvent(row) : null;
}

export function createEvent(event: Omit<Event, 'id' | 'createdAt' | 'registeredCount'>): Event {
  const id = generateId();
  const createdAt = new Date().toISOString();
  const newEvent: Event = { ...event, id, createdAt, registeredCount: 0 };

  db.runSync(
    `INSERT INTO events (id, title, description, category, startDateTime, endDateTime, locationName, locationAddress, organizerName, capacity, registeredCount, imageUrl, tags, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newEvent.id,
      newEvent.title,
      newEvent.description,
      newEvent.category,
      newEvent.startDateTime,
      newEvent.endDateTime ?? null,
      newEvent.locationName,
      newEvent.locationAddress ?? null,
      newEvent.organizerName,
      newEvent.capacity ?? null,
      newEvent.registeredCount,
      newEvent.imageUrl ?? null,
      newEvent.tags ? JSON.stringify(newEvent.tags) : null,
      newEvent.createdAt,
    ]
  );
  return newEvent;
}

export function updateEvent(id: string, updates: Partial<Omit<Event, 'id' | 'createdAt'>>): void {
  const existing = getEventById(id);
  if (!existing) return;

  const updated = { ...existing, ...updates };

  db.runSync(
    `UPDATE events SET title=?, description=?, category=?, startDateTime=?, endDateTime=?, locationName=?, locationAddress=?, organizerName=?, capacity=?, imageUrl=?, tags=? WHERE id=?`,
    [
      updated.title,
      updated.description,
      updated.category,
      updated.startDateTime,
      updated.endDateTime ?? null,
      updated.locationName,
      updated.locationAddress ?? null,
      updated.organizerName,
      updated.capacity ?? null,
      updated.imageUrl ?? null,
      updated.tags ? JSON.stringify(updated.tags) : null,
      id,
    ]
  );
}

export function deleteEvent(id: string): void {
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM registrations WHERE eventId = ?', [id]);
    db.runSync('DELETE FROM favorites WHERE eventId = ?', [id]);
    db.runSync('DELETE FROM events WHERE id = ?', [id]);
  });
}

export function incrementRegisteredCount(eventId: string): void {
  db.runSync('UPDATE events SET registeredCount = registeredCount + 1 WHERE id = ?', [eventId]);
}

export function decrementRegisteredCount(eventId: string): void {
  const row = db.getFirstSync('SELECT registeredCount FROM events WHERE id = ?', [eventId]) as { registeredCount: number } | null;
  if (row && row.registeredCount > 0) {
    db.runSync('UPDATE events SET registeredCount = ? WHERE id = ?', [row.registeredCount - 1, eventId]);
  }
}

export function getEventsCount(): number {
  const row = db.getFirstSync('SELECT COUNT(*) as count FROM events') as { count: number } | null;
  return row?.count ?? 0;
}
