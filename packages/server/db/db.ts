import sqlite3 from 'sqlite3';

export const db = new sqlite3.Database('./auth.db');

db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    twofa_enabled INTEGER DEFAULT 0,
    twofa_secret TEXT
  )
`);
