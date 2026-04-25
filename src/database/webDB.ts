/**
 * Web-specific SQLite-compatible database implementation.
 * Uses localStorage for persistence and an in-memory JS store for queries.
 * Provides the same sync API as expo-sqlite's openDatabaseSync.
 */

const STORAGE_KEY = 'campusevents_db';

class WebDatabase {
  private tables: Record<string, Record<string, any>[]> = {
    events: [],
    registrations: [],
    favorites: [],
    llm_results: [],
    settings: [],
  };

  constructor() {
    this._load();
  }

  private _load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        this.tables = { ...this.tables, ...parsed };
      }
    } catch {}
  }

  private _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tables));
    } catch {}
  }

  private _table(name: string): Record<string, any>[] {
    if (!this.tables[name]) this.tables[name] = [];
    return this.tables[name];
  }

  // ─── Public API (mirrors expo-sqlite sync API) ─────────────────────────────

  execSync(sql: string): void {
    // CREATE TABLE IF NOT EXISTS — already handled in constructor
    // BEGIN / COMMIT — no-op for in-memory
  }

  runSync(sql: string, params: any[] = []): void {
    const s = sql.trim();
    if (/^INSERT\s+OR\s+REPLACE/i.test(s)) {
      this._insertOrReplace(s, params);
    } else if (/^INSERT/i.test(s)) {
      this._insert(s, params);
    } else if (/^UPDATE/i.test(s)) {
      this._update(s, params);
    } else if (/^DELETE/i.test(s)) {
      this._delete(s, params);
    }
    this._save();
  }

  getAllSync(sql: string, params: any[] = []): any[] {
    return this._select(sql.trim(), params);
  }

  getFirstSync(sql: string, params: any[] = []): any | null {
    const rows = this._select(sql.trim(), params);
    return rows.length > 0 ? rows[0] : null;
  }

  withTransactionSync(fn: () => void): void {
    fn();
    this._save();
  }

  // ─── Internals ─────────────────────────────────────────────────────────────

  private _tableName(sql: string): string {
    const m = sql.match(/(?:INTO|FROM|UPDATE|TABLE)\s+(\w+)/i);
    return m ? m[1] : '';
  }

  private _insert(sql: string, params: any[]) {
    const table = this._tableName(sql);
    const colsMatch = sql.match(/\(([^)]+)\)\s*VALUES/i);
    if (!colsMatch) return;
    const cols = colsMatch[1].split(',').map(c => c.trim());
    const row: Record<string, any> = {};
    cols.forEach((c, i) => { row[c] = params[i] ?? null; });
    this._table(table).push(row);
  }

  private _insertOrReplace(sql: string, params: any[]) {
    const table = this._tableName(sql);
    const colsMatch = sql.match(/\(([^)]+)\)\s*VALUES/i);
    if (!colsMatch) return;
    const cols = colsMatch[1].split(',').map(c => c.trim());
    const row: Record<string, any> = {};
    cols.forEach((c, i) => { row[c] = params[i] ?? null; });

    const pkMap: Record<string, string> = {
      events: 'id', registrations: 'id',
      llm_results: 'id', settings: 'key',
    };
    const pk = pkMap[table];
    if (pk) {
      const idx = this._table(table).findIndex(r => r[pk] === row[pk]);
      if (idx >= 0) { this._table(table)[idx] = row; return; }
    }
    this._table(table).push(row);
  }

  private _update(sql: string, params: any[]) {
    const tableMatch = sql.match(/UPDATE\s+(\w+)\s+SET\s+(.+?)\s+WHERE\s+(.+)/i);
    if (!tableMatch) return;
    const [, table, setClause, whereClause] = tableMatch;

    // parse SET: extract parts and count ?
    const setParts = this._splitCommas(setClause);
    let pIdx = 0;
    const assignments: Array<{ col: string; val: any; isExpr?: boolean }> = [];
    for (const part of setParts) {
      const [col, valExpr] = part.split('=').map(s => s.trim());
      if (valExpr === '?') {
        assignments.push({ col, val: params[pIdx++] });
      } else {
        // Expression like "registeredCount + 1" or "registeredCount - 1"
        assignments.push({ col, val: valExpr, isExpr: true });
      }
    }

    const conditions = this._parseWhere(whereClause, params.slice(pIdx));
    const rows = this._table(table);
    for (let i = 0; i < rows.length; i++) {
      if (this._matches(rows[i], conditions)) {
        const updated = { ...rows[i] };
        for (const { col, val, isExpr } of assignments) {
          if (isExpr) {
            const addMatch = (val as string).match(/(\w+)\s*\+\s*(\d+)/);
            const subMatch = (val as string).match(/(\w+)\s*-\s*(\d+)/);
            if (addMatch) updated[col] = (updated[addMatch[1]] || 0) + parseInt(addMatch[2]);
            else if (subMatch) updated[col] = Math.max(0, (updated[subMatch[1]] || 0) - parseInt(subMatch[2]));
          } else {
            updated[col] = val;
          }
        }
        rows[i] = updated;
      }
    }
  }

  private _delete(sql: string, params: any[]) {
    const match = sql.match(/DELETE\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+))?/i);
    if (!match) return;
    const [, table, whereClause] = match;
    if (!whereClause) { this.tables[table] = []; return; }
    const conditions = this._parseWhere(whereClause, params);
    this.tables[table] = this._table(table).filter(r => !this._matches(r, conditions));
  }

  private _select(sql: string, params: any[]): any[] {
    const fromMatch = sql.match(/FROM\s+(\w+)/i);
    if (!fromMatch) return [];
    const table = fromMatch[1];

    // COUNT(*)
    const countMatch = sql.match(/SELECT\s+COUNT\(\*\)\s+as\s+(\w+)/i);
    if (countMatch) {
      return [{ [countMatch[1]]: this._table(table).length }];
    }

    let rows = [...this._table(table)];

    // WHERE
    const whereMatch = sql.match(/WHERE\s+(.+?)(?:\s+ORDER\s+BY|\s+LIMIT\s+\d+|$)/i);
    if (whereMatch) {
      const conditions = this._parseWhere(whereMatch[1], params);
      rows = rows.filter(r => this._matches(r, conditions));
    }

    // ORDER BY
    const orderMatch = sql.match(/ORDER\s+BY\s+(\w+)(?:\s+(ASC|DESC))?/i);
    if (orderMatch) {
      const col = orderMatch[1];
      const dir = (orderMatch[2] || 'ASC').toUpperCase();
      rows.sort((a, b) => {
        const av = a[col] ?? '';
        const bv = b[col] ?? '';
        if (av < bv) return dir === 'ASC' ? -1 : 1;
        if (av > bv) return dir === 'ASC' ? 1 : -1;
        return 0;
      });
    }

    // LIMIT
    const limitMatch = sql.match(/LIMIT\s+(\d+)/i);
    if (limitMatch) rows = rows.slice(0, parseInt(limitMatch[1]));

    return rows;
  }

  private _splitCommas(s: string): string[] {
    // Split by comma but not inside parentheses
    const parts: string[] = [];
    let depth = 0, start = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') depth--;
      else if (s[i] === ',' && depth === 0) {
        parts.push(s.slice(start, i).trim());
        start = i + 1;
      }
    }
    parts.push(s.slice(start).trim());
    return parts;
  }

  private _parseWhere(where: string, params: any[]): Array<{ col: string; op: string; val: any }> {
    const conditions: Array<{ col: string; op: string; val: any }> = [];
    let pIdx = 0;
    const parts = where.split(/\s+AND\s+/i);
    for (const part of parts) {
      const m = part.trim().match(/^(\w+)\s*(>=|<=|!=|=|>|<)\s*(\?|.+)$/i);
      if (m) {
        const val = m[3] === '?' ? params[pIdx++] : m[3].replace(/^'|'$/g, '');
        conditions.push({ col: m[1], op: m[2], val });
      }
    }
    return conditions;
  }

  private _matches(row: Record<string, any>, conditions: Array<{ col: string; op: string; val: any }>): boolean {
    for (const { col, op, val } of conditions) {
      const rv = row[col];
      const isNum = typeof rv === 'number' || (typeof rv === 'string' && !isNaN(Number(rv)) && typeof val !== 'string');
      const a = isNum ? Number(rv) : rv;
      const b = isNum ? Number(val) : val;
      if (op === '=' && a != b) return false;
      if (op === '!=' && a == b) return false;
      if (op === '>' && !(a > b)) return false;
      if (op === '>=' && !(a >= b)) return false;
      if (op === '<' && !(a < b)) return false;
      if (op === '<=' && !(a <= b)) return false;
    }
    return true;
  }
}

export const webDb = new WebDatabase();
