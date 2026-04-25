/**
 * Web-specific database initialization.
 * Metro automatically picks this file over init.ts for web builds.
 * Uses the WebDatabase adapter instead of expo-sqlite.
 */
import { webDb } from './webDB';

// Export the same `db` object as init.ts but backed by our web adapter
export const db = webDb;

export function initDatabase() {
  // Tables are pre-created in WebDatabase constructor
  // No-op on web
}
