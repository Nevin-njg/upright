-- Upright SQLite Database Schema Reference

-- 1. Sessions Table
-- Stores session summaries after monitoring stops.
-- Biometrics, images, and coordinate data are strictly excluded.
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,                -- YYYY-MM-DD format
  time TEXT NOT NULL,                -- HH:MM:SS format
  duration INTEGER NOT NULL,         -- Session duration in seconds
  posture_result TEXT NOT NULL,      -- Overall posture classification ('good' or 'poor')
  good_checks INTEGER NOT NULL,      -- Count of individual checks evaluated as good posture
  poor_checks INTEGER NOT NULL,      -- Count of individual checks evaluated as poor posture
  reminder_count INTEGER NOT NULL    -- Total posture alarms and wellness notifications triggered
);

-- 2. Settings Table
-- Stores application parameters and user preferences as key-value pairs.
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL                -- Text representation of configurations (values/JSON strings)
);
