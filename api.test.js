import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DB_FILE = join(mkdtempSync(join(tmpdir(), 'tf-')), 'test.db');
const base = 'http://localhost:3999/api';
async function start() {
  const p = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: '3999', DB_FILE } });
  await new Promise((ok, no) => { p.stdout.once('data', ok); p.once('exit', no); });
  return p;
}
const stop = p => new Promise(ok => { p.once('exit', ok); p.kill(); });
async function call(path, method = 'GET', body, token) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
  return { status: r.status, data: r.status === 204 ? null : await r.json() };
}

test('auth, CRUD, isolation, validation and persistence', async () => {
  let server = await start();
  try {
    const user = email => call('/auth/register', 'POST', { name: 'Test', email, password: 'password123' });
    const a = (await user('a@test.com')).data.token;
    const b = (await user('b@test.com')).data.token;
    assert.equal((await user('a@test.com')).status, 409);
    assert.equal((await call('/auth/login', 'POST', { email: 'a@test.com', password: 'nope' })).status, 401);
    assert.equal((await call('/auth/login', 'POST', { email: 'a@test.com', password: 'password123' })).status, 200);
    assert.equal((await call('/tasks')).status, 401);
    const task = { title: 'Report', description: '', status: 'PENDING', priority: 'HIGH', dueDate: '2027-01-10' };
    assert.equal((await call('/tasks', 'POST', { ...task, dueDate: '2027-02-30' }, a)).status, 400);
    const { id } = (await call('/tasks', 'POST', task, a)).data;
    assert.deepEqual((await call('/tasks', 'GET', null, b)).data, []);
    assert.equal((await call(`/tasks/${id}`, 'PUT', task, b)).status, 404);
    assert.equal((await call(`/tasks/${id}`, 'DELETE', null, b)).status, 404);
    assert.equal((await call(`/tasks/${id}`, 'PUT', { ...task, status: 'COMPLETED' }, a)).data.status, 'COMPLETED');
    await stop(server);
    server = await start();
    assert.equal((await call('/tasks', 'GET', null, a)).data[0].status, 'COMPLETED');
    assert.equal((await call(`/tasks/${id}`, 'DELETE', null, a)).status, 204);
  } finally { server.kill(); }
});
