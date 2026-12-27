import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

// Start the app on a free port, run the checks, then close the server.
async function withServer(run) {
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(base);
  } finally {
    server.close();
  }
}

test('health reports ok', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  });
});

test('a quote is rejected when a field is empty, then saved and listed', async () => {
  await withServer(async (base) => {
    const json = { 'Content-Type': 'application/json' };
    const rejected = await fetch(`${base}/quotes`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ text: '', author: 'Tester' }),
    });
    assert.equal(rejected.status, 400);

    const saved = await fetch(`${base}/quotes`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ text: 'Test quote', author: 'Tester' }),
    });
    assert.equal(saved.status, 201);

    const list = await (await fetch(`${base}/quotes`)).json();
    assert.ok(list.some((quote) => quote.text === 'Test quote' && quote.author === 'Tester'));
  });
});
