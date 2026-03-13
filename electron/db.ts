import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';
import fs from 'fs';

const DIR = path.join(os.homedir(), '.config', 'claude-monitor');
let db: Database.Database | null = null;

function get(): Database.Database {
  if (db) return db;
  fs.mkdirSync(DIR, { recursive: true });
  db = new Database(path.join(DIR, 'history.db'));
  db.exec(`
    CREATE TABLE IF NOT EXISTS balance_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts TEXT NOT NULL, balance REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS daily_costs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL, model TEXT NOT NULL, cost REAL NOT NULL,
      UNIQUE(date, model)
    );
  `);
  return db;
}

export function saveBalance(balance: number) {
  get().prepare('INSERT INTO balance_history (ts, balance) VALUES (?, ?)').run(new Date().toISOString(), balance);
}

export function getBalanceHistory(days = 7) {
  const since = new Date(); since.setDate(since.getDate() - days);
  return get().prepare('SELECT ts, balance FROM balance_history WHERE ts > ? ORDER BY ts ASC').all(since.toISOString()) as { ts: string; balance: number }[];
}

export function upsertCost(date: string, model: string, cost: number) {
  get().prepare('INSERT INTO daily_costs (date, model, cost) VALUES (?,?,?) ON CONFLICT(date,model) DO UPDATE SET cost=excluded.cost').run(date, model, cost);
}

export function getDailyCosts(days = 30) {
  const since = new Date(); since.setDate(since.getDate() - days);
  return get().prepare('SELECT date, model, cost FROM daily_costs WHERE date >= ? ORDER BY date ASC').all(since.toISOString().split('T')[0]) as { date: string; model: string; cost: number }[];
}
