const { app, BrowserWindow, ipcMain, Notification, Tray, Menu, nativeImage, session } = require('electron');
const path = require('path');
const fs = require('fs');
const db = require('./db');

let mainWindow = null;
let tray = null;
let isQuitting = false;

// Base64 PNG data for tray icons (16x16 pixels)
const ICONS_BASE64 = {
  idle: 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAANUlEQVQ4T2NkoBAwUqifAev/g+H/B8b/eLyAawA2AwwM/4kKDFMDOMXBpwa02kDSDsIpADzNEy1N5N6cAAAAAElFTkSuQmCC',
  good: 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAOUlEQVQ4T2Nk4GD4z0AEYGIgEzASaziysYEYYGIgEzASaziysYEYYGIgEzASaziysYExGBgY/uPTAQC5Sg8LIbJ0pgAAAABJRU5ErkJggg==',
  poor: 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAOUlEQVQ4T2Nk+M/wH0QAJgYyASOxhiMbG1ADJgYyASOxhiMbG1ADJgYyASOxhiMbGxiDgYHhPz4dAAAi1A8LIbr1pwAAAABJRU5ErkJggg=='
};

function ensureTrayIconsExist() {
  const assetsDir = path.join(app.getPath('userData'), 'tray_icons');
  if (!fs.existsSync(assetsDir)) {
    fs.mkdirSync(assetsDir, { recursive: true });
  }

  const paths = {};
  for (const [key, base64] of Object.entries(ICONS_BASE64)) {
    const filePath = path.join(assetsDir, `tray_${key}.png`);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, Buffer.from(base64, 'base64'));
    }
    paths[key] = filePath;
  }
  return paths;
}

let iconPaths = {};

function createTray() {
  try {
    iconPaths = ensureTrayIconsExist();
    const idleIcon = nativeImage.createFromPath(iconPaths.idle);
    tray = new Tray(idleIcon);
    tray.setToolTip('Upright — Posture Assistant');

    updateTrayMenu('idle');
  } catch (error) {
    console.error('Error creating tray:', error);
  }
}

function updateTrayMenu(status = 'idle') {
  if (!tray) return;

  // Set tray icon based on status
  if (iconPaths[status]) {
    const icon = nativeImage.createFromPath(iconPaths[status]);
    tray.setImage(icon);
  }

  const statusTexts = {
    idle: 'Idle',
    good: 'Monitoring - Good Posture',
    poor: 'Monitoring - Poor Posture'
  };

  const contextMenu = Menu.buildFromTemplate([
    { label: `Status: ${statusTexts[status]}`, enabled: false },
    { type: 'separator' },
    {
      label: 'Start Monitoring',
      click: () => {
        if (mainWindow) mainWindow.webContents.send('tray-command', 'start');
      }
    },
    {
      label: 'Pause Monitoring',
      click: () => {
        if (mainWindow) mainWindow.webContents.send('tray-command', 'pause');
      }
    },
    {
      label: 'Stop Monitoring',
      click: () => {
        if (mainWindow) mainWindow.webContents.send('tray-command', 'stop');
      }
    },
    { type: 'separator' },
    {
      label: 'Open Dashboard',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 980,
    minHeight: 650,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false // Vital for webcam intervals while window is minimized/hidden
    },
    show: false,
    autoHideMenuBar: true
  });

  // Load from Vite dev server during development, or build folder in production
  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    // Open devtools in dev mode
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      
      // Let the user know the app is still running in the background
      const settings = db.getSettings();
      if (settings.backgroundMonitoring !== false) {
        new Notification({
          title: 'Upright is running in the background',
          body: 'You can access Upright anytime from the system tray icon.'
        }).show();
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Security: Strip out network permissions and block non-local requests
function setupSecurity() {
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    // Allow local development assets, file protocol, devtools, and websockets (for vite HMR)
    if (
      url.startsWith('file://') ||
      url.startsWith('devtools://') ||
      url.startsWith('http://localhost:') ||
      url.startsWith('ws://localhost:')
    ) {
      callback({ cancel: false });
    } else {
      console.warn(`Blocked network request to: ${url}`);
      callback({ cancel: true });
    }
  });
}

app.whenReady().then(() => {
  db.initDatabase();
  setupSecurity();
  createTray();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
});

// IPC IPC Main handlers for database and native functionalities
ipcMain.handle('get-settings', () => {
  return db.getSettings();
});

ipcMain.handle('save-setting', (event, key, value) => {
  return db.saveSetting(key, value);
});

ipcMain.handle('save-session', (event, sessionData) => {
  return db.saveSession(sessionData);
});

ipcMain.handle('get-sessions', () => {
  return db.getSessions();
});

ipcMain.handle('delete-session', (event, id) => {
  return db.deleteSession(id);
});

ipcMain.handle('show-notification', (event, title, body, sound) => {
  const notification = new Notification({
    title,
    body,
    silent: !sound
  });
  notification.show();
  return { success: true };
});

ipcMain.handle('toggle-startup', (event, enable) => {
  try {
    app.setLoginItemSettings({
      openAtLogin: enable,
      path: app.getPath('exe')
    });
    return { success: true };
  } catch (error) {
    console.error('Error toggling startup:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.on('update-tray-status', (event, status) => {
  updateTrayMenu(status);
});
