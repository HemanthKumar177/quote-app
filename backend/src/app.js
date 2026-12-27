import express from 'express';

// The server sets ready to false when it starts shutting down.
export const state = { ready: true };

// Only a positive whole number is a valid quote id.
function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Validate the quote and author.
function readQuoteFields(body) {
  const { text, author } = body ?? {};
  if (typeof text !== 'string' || typeof author !== 'string' || text.trim() === '' || author.trim() === '') {
    return null;
  }
  return { text: text.trim(), author: author.trim() };
}

export function createApp({ pool }) {
  const app = express();
  app.use(express.json());

  // Health check.
  app.get('/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'ok' });
    } catch (error) {
      console.error('database check failed:', error.message);
      res.status(503).json({ status: 'error', database: 'unreachable' });
    }
  });

  // Readiness check.
  app.get('/ready', (req, res) => {
    if (!state.ready) {
      res.status(503).json({ ready: false });
      return;
    }
    res.json({ ready: true });
  });

  // Read all quotes.
  app.get('/quotes', async (req, res) => {
    const result = await pool.query('SELECT id, text, author FROM quote_app.quotes ORDER BY id');
    res.json(result.rows);
  });

  // Read one quote.
  app.get('/quotes/:id', async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'id must be a positive whole number' });
      return;
    }
    const result = await pool.query('SELECT id, text, author FROM quote_app.quotes WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'quote not found' });
      return;
    }
    res.json(result.rows[0]);
  });

  // Create a quote.
  app.post('/quotes', async (req, res) => {
    const fields = readQuoteFields(req.body);
    if (!fields) {
      res.status(400).json({ error: 'text and author are required' });
      return;
    }
    const result = await pool.query(
      'INSERT INTO quote_app.quotes (text, author) VALUES ($1, $2) RETURNING id, text, author',
      [fields.text, fields.author],
    );
    res.status(201).json(result.rows[0]);
  });

  // Update a quote.
  app.put('/quotes/:id', async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'id must be a positive whole number' });
      return;
    }
    const fields = readQuoteFields(req.body);
    if (!fields) {
      res.status(400).json({ error: 'text and author are required' });
      return;
    }
    const result = await pool.query(
      'UPDATE quote_app.quotes SET text = $1, author = $2 WHERE id = $3 RETURNING id, text, author',
      [fields.text, fields.author, id],
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'quote not found' });
      return;
    }
    res.json(result.rows[0]);
  });

  // Delete a quote.
  app.delete('/quotes/:id', async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'id must be a positive whole number' });
      return;
    }
    const result = await pool.query('DELETE FROM quote_app.quotes WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'quote not found' });
      return;
    }
    res.status(204).end();
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'not found' });
  });

  // Error handling.
  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'request body is not valid JSON' });
      return;
    }
    console.error(error);
    res.status(500).json({ error: 'internal error' });
  });

  return app;
}
