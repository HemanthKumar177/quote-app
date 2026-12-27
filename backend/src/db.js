import pg from 'pg';

// One pool of connections is shared by all requests. The connection string comes from DATABASE_URL.
export function createPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Copy backend/.env.example to backend/.env first.');
  }
  const pool = new pg.Pool({ connectionString, max: 5 });
  // An idle connection can fail, for example when PostgreSQL stops. Without this listener, Node exits the process.
  pool.on('error', (error) => {
    console.error('database pool error:', error.message);
  });
  return pool;
}
