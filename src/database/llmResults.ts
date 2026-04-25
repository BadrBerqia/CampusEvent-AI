import { db } from './init';
import { LLMResult, LLMResultType } from '../types';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function saveLLMResult(result: Omit<LLMResult, 'id' | 'createdAt'>): LLMResult {
  const id = generateId();
  const createdAt = new Date().toISOString();
  const full: LLMResult = { ...result, id, createdAt };

  db.runSync(
    'INSERT INTO llm_results (id, eventId, userId, type, inputText, outputText, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [full.id, full.eventId ?? null, full.userId, full.type, full.inputText, full.outputText, full.createdAt]
  );
  return full;
}

export function getCachedResult(userId: string, type: LLMResultType, inputText: string): LLMResult | null {
  const row = db.getFirstSync(
    'SELECT * FROM llm_results WHERE userId = ? AND type = ? AND inputText = ? ORDER BY createdAt DESC LIMIT 1',
    [userId, type, inputText]
  );
  return row as LLMResult | null;
}

export function getUserLLMHistory(userId: string): LLMResult[] {
  return db.getAllSync(
    'SELECT * FROM llm_results WHERE userId = ? ORDER BY createdAt DESC',
    [userId]
  ) as LLMResult[];
}

export function clearUserLLMCache(userId: string, type?: LLMResultType): void {
  if (type) {
    db.runSync('DELETE FROM llm_results WHERE userId = ? AND type = ?', [userId, type]);
  } else {
    db.runSync('DELETE FROM llm_results WHERE userId = ?', [userId]);
  }
}
