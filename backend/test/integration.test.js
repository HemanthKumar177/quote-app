// Integration tests: they call a real PostgreSQL database. Set DATABASE_URL first (npm run test:integration reads .env).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';

const pool = createPool();
after(() => pool.end());

// Start the app on a free port, run the checks, then close the server.
async function withServer(run) {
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

test('health reports the database as ok', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok', database: 'ok' });
  });
});

test('a quote can be created, read, updated and deleted', async () => {
  await withServer(async (base) => {
    const created = await fetch(`${base}/quotes`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ text: 'Test create', author: 'Tester' }),
    });
    assert.equal(created.status, 201);
    const quote = await created.json();

    const read = await fetch(`${base}/quotes/${quote.id}`);
    assert.equal(read.status, 200);
    assert.equal((await read.json()).text, 'Test create');

    const updated = await fetch(`${base}/quotes/${quote.id}`, {
      method: 'PUT',
      headers: json,
      body: JSON.stringify({ text: 'Test updated', author: 'Tester' }),
    });
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).text, 'Test updated');

    const deleted = await fetch(`${base}/quotes/${quote.id}`, { method: 'DELETE' });
    assert.equal(deleted.status, 204);

    const gone = await fetch(`${base}/quotes/${quote.id}`);
    assert.equal(gone.status, 404);
  });
});

test('invalid input is rejected before it reaches the database', async () => {
  await withServer(async (base) => {
    const blank = await fetch(`${base}/quotes`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ text: '   ', author: 'Tester' }),
    });
    assert.equal(blank.status, 400);

    const badId = await fetch(`${base}/quotes/abc`);
    assert.equal(badId.status, 400);
  });
});
