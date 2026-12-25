-- 002_create_glucose_readings.sql
-- Glucose readings table with strict assignment constraints

CREATE TABLE IF NOT EXISTS glucose_readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  time_slot VARCHAR(32) NOT NULL,
  glucose_value INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT glucose_readings_value_range CHECK (glucose_value >= 40 AND glucose_value <= 600),
  CONSTRAINT glucose_readings_time_slot_check CHECK (
    time_slot IN (
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner'
    )
  ),
  CONSTRAINT glucose_readings_user_date_slot_unique UNIQUE (user_id, reading_date, time_slot)
);

CREATE INDEX IF NOT EXISTS glucose_readings_user_date_idx
  ON glucose_readings (user_id, reading_date DESC);
