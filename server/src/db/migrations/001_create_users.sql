-- 001_create_users.sql
-- Users table for Sweety - Blood Glucose Tracker

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_name_not_blank CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT users_email_not_blank CHECK (char_length(btrim(email)) > 0)
);

-- Enforce case-insensitive uniqueness on normalized emails
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (LOWER(email));
