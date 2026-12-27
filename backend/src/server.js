import { createApp, state } from './app.js';
import { config } from './config.js';
import { createPool } from './db.js';

const pool = createPool();
const app = createApp({ pool });
const server = app.listen(config.port, config.host, () => {
  console.log(`quote-app backend listening on http://${config.host}:${config.port}`);
});

// Docker sends SIGTERM when it stops a container. Stop accepting new work, close the database pool, then exit.
function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  state.ready = false;
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
