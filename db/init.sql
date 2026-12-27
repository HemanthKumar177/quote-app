-- PostgreSQL runs every file in /docker-entrypoint-initdb.d once, when it creates an empty data directory.
-- The database and the user come from POSTGRES_DB and POSTGRES_USER in .env.

-- A schema groups the tables of one application. quote_app is this application's schema.
CREATE SCHEMA IF NOT EXISTS quote_app AUTHORIZATION quote;

CREATE TABLE IF NOT EXISTS quote_app.quotes (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL CHECK (length(trim(text)) > 0),
  author TEXT NOT NULL CHECK (length(trim(author)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO quote_app.quotes (text, author)
VALUES ('Small steps still move the project forward.', 'Team');
