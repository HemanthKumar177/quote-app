import express from 'express';

// The server sets ready to false when it starts shutting down, so the load balancer stops sending requests.
export const state = { ready: true };

// Build the Express application. Quotes live in memory in this stage; Workshop 3 moves them to PostgreSQL.
export function createApp() {
  const app = express();
  app.use(express.json());

  const quotes = [{ id: 1, text: 'Small steps still move the project forward.', author: 'Team' }];
  let nextId = 2;

  // Liveness and summary: is the process answering?
  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Readiness: should this instance receive traffic right now?
  app.get('/ready', (req, res) => {
    if (!state.ready) {
      res.status(503).json({ ready: false });
      return;
    }
    res.json({ ready: true });
  });

  app.get('/quotes', (req, res) => {
    res.json(quotes);
  });

  app.post('/quotes', (req, res) => {
    const { text, author } = req.body ?? {};
    if (typeof text !== 'string' || typeof author !== 'string' || text.trim() === '' || author.trim() === '') {
      res.status(400).json({ error: 'text and author are required' });
      return;
    }
    const quote = { id: nextId, text: text.trim(), author: author.trim() };
    nextId += 1;
    quotes.push(quote);
    res.status(201).json(quote);
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'not found' });
  });

  // Express 5 passes errors from async handlers here. Log the detail on the server, return a short message.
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
