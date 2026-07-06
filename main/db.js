const path = require('path');
const { app } = require('electron');
const Database = require('better-sqlite3');

let db;

function initDatabase() {
  try {
    const dbPath = path.join(app.getPath('userData'), 'upright.db');
    db = new Database(dbPath);
    console.log(`Database initialized at: ${dbPath}`);

    // Create sessions table
    db.prepare(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        duration INTEGER NOT NULL,
        posture_result TEXT NOT NULL,
        good_checks INTEGER NOT NULL,
        poor_checks INTEGER NOT NULL,
        reminder_count INTEGER NOT NULL
      )
    `).run();

    // Create settings table
    db.prepare(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `).run();

    // Seed default settings if empty
    const count = db.prepare('SELECT COUNT(*) as count FROM settings').get().count;
    if (count === 0) {
      const defaults = {
        monitoringInterval: 30, // seconds
        notificationFrequency: 5, // minutes
        notificationSound: true,
        launchOnStartup: false,
        backgroundMonitoring: true,
        theme: 'dark',
        sensitivity: 50, // 0-100%
        sustainedThreshold: 3, // consecutive bad checks before alerting
        reminders: JSON.stringify({
          water: false,
          stand: false,
          stretch: false,
          eyeCare: false
        })
      };

      const insert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
      for (const [key, val] of Object.entries(defaults)) {
        insert.run(key, typeof val === 'object' ? JSON.stringify(val) : String(val));
      }
      console.log('Seeded default settings.');
    }
  } catch (error) {
    console.error('Failed to initialize database:', error);
  }
}

function getSettings() {
  try {
    const rows = db.prepare('SELECT * FROM settings').all();
    const settings = {};
    rows.forEach(row => {
      let val = row.value;
      // Parse JSON objects or numbers/booleans where applicable
      if (val === 'true') val = true;
      else if (val === 'false') val = false;
      else if (!isNaN(val) && val.trim() !== '') val = Number(val);
      else {
        try {
          val = JSON.parse(val);
        } catch (e) {
          // Keep as string
        }
      }
      settings[row.key] = val;
    });
    return settings;
  } catch (error) {
    console.error('Error fetching settings:', error);
    return {};
  }
}

function saveSetting(key, value) {
  try {
    const stringVal = typeof value === 'object' ? JSON.stringify(value) : String(value);
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, stringVal);
    return { success: true };
  } catch (error) {
    console.error(`Error saving setting ${key}:`, error);
    return { success: false, error: error.message };
  }
}

function saveSession(sessionData) {
  try {
    const { date, time, duration, posture_result, good_checks, poor_checks, reminder_count } = sessionData;
    const stmt = db.prepare(`
      INSERT INTO sessions (date, time, duration, posture_result, good_checks, poor_checks, reminder_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(date, time, duration, posture_result, good_checks, poor_checks, reminder_count);
    return { success: true, id: info.lastInsertRowid };
  } catch (error) {
    console.error('Error saving session:', error);
    return { success: false, error: error.message };
  }
}

function getSessions() {
  try {
    return db.prepare('SELECT * FROM sessions ORDER BY id DESC').all();
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return [];
  }
}

function deleteSession(id) {
  try {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
    return { success: true };
  } catch (error) {
    console.error(`Error deleting session ${id}:`, error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  initDatabase,
  getSettings,
  saveSetting,
  saveSession,
  getSessions,
  deleteSession
};
