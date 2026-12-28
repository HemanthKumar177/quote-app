import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

// A fake pool stands in for PostgreSQL.
function fakePool(answer) {
  const calls = [];
  return {
    calls,
    query: async (sql, params) => {
      calls.push({ sql, params });
      return answer(sql, params);
    },
  };
}

// Start the app on a free port, run the checks, then close the server.
async function withApp(pool, run) {
  const server = createApp({ pool }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(base);
  } finally {
    server.close();
  }
}

const json = { 'Content-Type': 'application/json' };

test('GET /quotes returns the rows that the database returns', async () => {
  const rows = [{ id: 1, text: 'One', author: 'A' }];
  const pool = fakePool(() => ({ rows }));
  await withApp(pool, async (base) => {
    const response = await fetch(`${base}/quotes`);
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), rows);
  });
  assert.equal(pool.calls.length, 1);
});

test('a blank author is rejected before the database is called', async () => {
  const pool = fakePool(() => ({ rows: [] }));
  await withApp(pool, async (base) => {
    const response = await fetch(`${base}/quotes`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ text: 'A real quote', author: '   ' }),
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: 'text and author are required' });
  });
  assert.equal(pool.calls.length, 0);
});

test('a non-numeric id is rejected before the database is called', async () => {
  const pool = fakePool(() => ({ rows: [] }));
  await withApp(pool, async (base) => {
    const response = await fetch(`${base}/quotes/abc`);
    assert.equal(response.status, 400);
  });
  assert.equal(pool.calls.length, 0);
});

test('a quote that the database does not have returns 404', async () => {
  const pool = fakePool(() => ({ rows: [] }));
  await withApp(pool, async (base) => {
    const response = await fetch(`${base}/quotes/7`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: 'quote not found' });
  });
});

test('delete returns 404 when no row was removed', async () => {
  const pool = fakePool(() => ({ rows: [], rowCount: 0 }));
  await withApp(pool, async (base) => {
    const response = await fetch(`${base}/quotes/7`, { method: 'DELETE' });
    assert.equal(response.status, 404);
  });
});

test('a body that is not valid JSON returns 400 with a short message', async () => {
  const pool = fakePool(() => ({ rows: [] }));
  await withApp(pool, async (base) => {
    const response = await fetch(`${base}/quotes`, { method: 'POST', headers: json, body: '{not json' });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: 'request body is not valid JSON' });
  });
});

test('a database failure returns 500 and does not show the detail to the client', async () => {
  const pool = fakePool(() => {
    throw new Error('password authentication failed for user "quote"');
  });
  await withApp(pool, async (base) => {
    const response = await fetch(`${base}/quotes`);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'internal error' });
  });
});

test('health returns 503 when the database query fails', async () => {
  const pool = fakePool(() => {
    throw new Error('connection refused');
  });
  await withApp(pool, async (base) => {
    const response = await fetch(`${base}/health`);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { status: 'error', database: 'unreachable' });
  });
});
