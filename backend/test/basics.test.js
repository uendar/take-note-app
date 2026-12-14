import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { call, stop } from '../test-utils/api.js';
import { pool } from '../src/db.js';

after(() => {
  stop();
  pool.end();
});

test('/api/users answers in the success envelope and needs no header', async () => {
  const res = await call('/api/users');

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.users.length, 5);
  assert.deepEqual(Object.keys(res.body.users[0]).sort(), ['email', 'id', 'name']);
});

test('/api/health answers in the success envelope and keeps ok and notes', async () => {
  const res = await call('/api/health');

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.ok, true);
  assert.ok(res.body.notes > 0);
});
