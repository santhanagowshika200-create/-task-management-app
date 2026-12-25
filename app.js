import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';

const dbFile = resolve(process.env.DB_FILE || 'data/tasks.db');
mkdirSync(dirname(dbFile), { recursive: true });
const db = new DatabaseSync(dbFile);
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));

const secretFile = join(dirname(dbFile), '.jwt-secret');
if (!process.env.JWT_SECRET && !existsSync(secretFile)) writeFileSync(secretFile, randomBytes(32).toString('hex'), { mode: 0o600 });
const SECRET = process.env.JWT_SECRET || readFileSync(secretFile, 'utf8');

class Invalid extends Error { status = 400; }
const text = (v, name, min, max) => {
  if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max)
    throw new Invalid(`${name} must be ${min}-${max} characters`);
  return v.trim();
};
const oneOf = (v, list, name) => { if (!list.includes(v)) throw new Invalid(`Invalid ${name}`); return v; };
const date = v => {
  if (!v) return null;
  const d = new Date(`${v}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== v) throw new Invalid('Invalid due date');
  return v;
};
const taskFields = (b = {}) => [
  text(b.title, 'Title', 1, 120),
  text(b.description ?? '', 'Description', 0, 2000),
  oneOf(b.status, ['PENDING', 'IN_PROGRESS', 'COMPLETED'], 'status'),
  oneOf(b.priority, ['LOW', 'MEDIUM', 'HIGH'], 'priority'),
  date(b.dueDate)
];
const COLS = 'id, title, description, status, priority, due_date AS dueDate';
const session = u => ({ token: jwt.sign({ id: u.id }, SECRET, { expiresIn: '7d' }), user: { id: u.id, name: u.name, email: u.email } });

export const app = express();
app.use(express.json({ limit: '20kb' }));

app.post('/api/auth/register', async (req, res) => {
  const b = req.body ?? {};
  const name = text(b.name, 'Name', 2, 60);
  const email = text(b.email, 'Email', 5, 120).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Invalid('Enter a valid email');
  const password = b.password;
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) throw new Invalid('Password must be 8-72 characters');
  const hash = await bcrypt.hash(password, 12);
  try {
    const r = db.prepare('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)').run(name, email, hash);
    res.status(201).json(session({ id: Number(r.lastInsertRowid), name, email }));
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'That email is already registered' });
    throw e;
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email ?? '').trim().toLowerCase());
  if (!u || !(await bcrypt.compare(String(password ?? ''), u.password_hash))) return res.status(401).json({ error: 'Wrong email or password' });
  res.json(session(u));
});

app.use('/api', (req, res, next) => {
  try {
    const { id } = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
    req.user = db.prepare('SELECT id,name,email FROM users WHERE id = ?').get(id);
  } catch {}
  if (!req.user) return res.status(401).json({ error: 'Please log in again' });
  next();
});
app.get('/api/me', (req, res) => res.json(req.user));
app.get('/api/tasks', (req, res) =>
  res.json(db.prepare(`SELECT ${COLS} FROM tasks WHERE user_id = ? ORDER BY due_date IS NULL, due_date, id DESC`).all(req.user.id)));
app.post('/api/tasks', (req, res) => {
  const row = db.prepare(`INSERT INTO tasks (title,description,status,priority,due_date,user_id) VALUES (?,?,?,?,?,?) RETURNING ${COLS}`).get(...taskFields(req.body), req.user.id);
  res.status(201).json(row);
});
app.put('/api/tasks/:id', (req, res) => {
  const row = db.prepare(`UPDATE tasks SET title=?,description=?,status=?,priority=?,due_date=? WHERE id=? AND user_id=? RETURNING ${COLS}`).get(...taskFields(req.body), Number(req.params.id), req.user.id);
  if (!row) return res.status(404).json({ error: 'Task not found' });
  res.json(row);
});
app.delete('/api/tasks/:id', (req, res) => {
  const r = db.prepare('DELETE FROM tasks WHERE id=? AND user_id=?').run(Number(req.params.id), req.user.id);
  if (!r.changes) return res.status(404).json({ error: 'Task not found' });
  res.status(204).end();
});
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use(express.static('dist'));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
});
