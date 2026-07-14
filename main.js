const { app, BrowserWindow, ipcMain, globalShortcut, dialog } = require('electron');
const path = require('path');
const robot = require('robotjs');
const { uIOhook, UiohookKey } = require('uiohook-napi');

let store;
(async () => {
  const Store = (await import('electron-store')).default;
  store = new Store();
})();

let mainWindow;
let overlayWindow = null;
let autoClickerInterval = null;
let isRecording = false;
let recordedMacro = [];
let recordingStartTime = 0;
let macroTimeouts = [];
let keyMappings = {}; // { fromKeycode: toKey }
let keyMapperActive = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#0a0e27',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    frame: true,
    titleBarStyle: 'default'
  });

  mainWindow.loadFile('src/index.html');
  
  // Open DevTools in development
  // mainWindow.webContents.openDevTools();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Auto-Clicker functionality
ipcMain.on('start-autoclicker', (event, { interval, x, y }) => {
  if (autoClickerInterval) {
    clearInterval(autoClickerInterval);
  }

  autoClickerInterval = setInterval(() => {
    try {
      if (x !== null && y !== null) {
        robot.moveMouse(x, y);
      }
      robot.mouseClick();
    } catch (error) {
      event.reply('autoclicker-error', error.message);
    }
  }, interval);

  event.reply('autoclicker-status', 'running');
});

ipcMain.on('stop-autoclicker', (event) => {
  if (autoClickerInterval) {
    clearInterval(autoClickerInterval);
    autoClickerInterval = null;
  }
  event.reply('autoclicker-status', 'stopped');
});

// Macro Recording
ipcMain.on('start-recording', (event) => {
  isRecording = true;
  recordedMacro = [];
  recordingStartTime = Date.now();
  let lastMoveTime = 0;

  uIOhook.on('mousemove', (e) => {
    if (!isRecording) return;
    const now = Date.now();
    if (now - lastMoveTime < 16) return; // ~60fps throttle
    lastMoveTime = now;
    recordedMacro.push({
      type: 'mouseMove',
      x: e.x,
      y: e.y,
      delay: now - recordingStartTime
    });
  });

  uIOhook.on('mousedown', (e) => {
    if (!isRecording) return;
    const buttonMap = { 1: 'left', 2: 'right', 3: 'middle' };
    recordedMacro.push({
      type: 'mouseClick',
      button: buttonMap[e.button] || 'left',
      x: e.x,
      y: e.y,
      delay: Date.now() - recordingStartTime
    });
  });

  uIOhook.on('keydown', (e) => {
    if (!isRecording) return;
    recordedMacro.push({
      type: 'keyPress',
      key: e.keycode,
      delay: Date.now() - recordingStartTime
    });
  });

  uIOhook.start();
  event.reply('recording-status', 'recording');
});

ipcMain.on('stop-recording', (event) => {
  isRecording = false;
  uIOhook.stop();
  uIOhook.removeAllListeners();
  event.reply('recording-status', 'stopped');
  event.reply('macro-recorded', recordedMacro);
});

// Macro Playback
ipcMain.on('play-macro', (event, { macro, repeat }) => {
  let playCount = 0;
  const maxRepeats = repeat === -1 ? Infinity : repeat;
  let stopped = false;

  macroTimeouts.forEach(clearTimeout);
  macroTimeouts = [];

  const playOnce = (onDone) => {
    if (!macro.length) { onDone(); return; }
    const firstDelay = macro[0].delay || 0;

    macro.forEach((action) => {
      const t = setTimeout(() => {
        if (stopped) return;
        try {
          if (action.type === 'mouseMove') {
            robot.moveMouse(action.x, action.y);
          } else if (action.type === 'mouseClick') {
            if (action.x != null && action.y != null) robot.moveMouse(action.x, action.y);
            robot.mouseClick(action.button || 'left');
          } else if (action.type === 'keyPress') {
            robot.keyTap(action.key);
          }
        } catch (error) {
          event.reply('macro-error', error.message);
        }
      }, (action.delay || 0) - firstDelay);
      macroTimeouts.push(t);
    });

    const totalDuration = (macro[macro.length - 1]?.delay || 0) - firstDelay + 50;
    const doneTimer = setTimeout(onDone, totalDuration);
    macroTimeouts.push(doneTimer);
  };

  const runNext = () => {
    if (stopped || playCount >= maxRepeats) {
      if (!stopped) event.reply('macro-status', 'stopped');
      return;
    }
    playCount++;
    playOnce(runNext);
  };

  event.reply('macro-status', 'playing');
  runNext();
});

ipcMain.on('stop-macro', (event) => {
  macroTimeouts.forEach(clearTimeout);
  macroTimeouts = [];
  event.reply('macro-status', 'stopped');
});

// Save/Load Macros
ipcMain.on('save-macro', (event, { name, macro }) => {
  const macros = store.get('macros', {});
  macros[name] = macro;
  store.set('macros', macros);
  event.reply('macro-saved', name);
});

ipcMain.on('load-macros', (event) => {
  const macros = store.get('macros', {});
  event.reply('macros-loaded', macros);
});

ipcMain.on('delete-macro', (event, name) => {
  const macros = store.get('macros', {});
  delete macros[name];
  store.set('macros', macros);
  event.reply('macro-deleted', name);
});

// Picture Overlay functionality
ipcMain.on('create-overlay', (event, { imagePath, opacity, scale }) => {
  if (overlayWindow) {
    overlayWindow.close();
  }

  overlayWindow = new BrowserWindow({
    width: 400,
    height: 400,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  overlayWindow.loadFile('src/overlay.html');
  
  overlayWindow.webContents.on('did-finish-load', () => {
    overlayWindow.webContents.send('set-overlay-image', {
      imagePath,
      opacity,
      scale
    });
  });

  overlayWindow.on('closed', () => {
    overlayWindow = null;
    if (mainWindow) {
      mainWindow.webContents.send('overlay-closed');
    }
  });

  event.reply('overlay-created');
});

ipcMain.on('close-overlay', (event) => {
  if (overlayWindow) {
    overlayWindow.close();
    overlayWindow = null;
  }
  event.reply('overlay-closed');
});

ipcMain.on('update-overlay', (event, { opacity, scale }) => {
  if (overlayWindow) {
    overlayWindow.webContents.send('update-overlay-settings', { opacity, scale });
  }
});

ipcMain.on('pick-position', (event) => {
  let countdown = 3;
  event.reply('pick-position-countdown', countdown);
  const interval = setInterval(() => {
    countdown--;
    if (countdown > 0) {
      event.reply('pick-position-countdown', countdown);
    } else {
      clearInterval(interval);
      const pos = robot.getMousePos();
      event.reply('pick-position-result', pos);
    }
  }, 1000);
});

ipcMain.on('select-image', async (event) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'] }
    ]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    event.reply('image-selected', result.filePaths[0]);
  }
});

// Hotkey Settings
const DEFAULT_HOTKEYS = {
  'autoclicker-start': 'F6',
  'autoclicker-stop':  'F7',
  'recording-start':   'F8',
  'recording-stop':    'F9',
  'macro-play':        'F10',
  'macro-stop':        'F11',
};

function registerHotkeys(hotkeyMap) {
  globalShortcut.unregisterAll();
  for (const [action, key] of Object.entries(hotkeyMap)) {
    const accelerator = keyToAccelerator(key);
    try {
      globalShortcut.register(accelerator, () => {
        if (mainWindow) mainWindow.webContents.send('hotkey-pressed', action);
      });
    } catch (e) {
      // invalid accelerator — skip silently
    }
  }
}

function keyToAccelerator(key) {
  // Convert our stored format (e.g. "Ctrl+A", "F6") to Electron accelerator format
  return key.replace('Ctrl', 'CommandOrControl');
}

ipcMain.on('save-hotkeys', (event, hotkeyMap) => {
  store.set('hotkeys', hotkeyMap);
});

ipcMain.on('load-hotkeys', (event) => {
  const saved = store.get('hotkeys', {});
  event.reply('hotkeys-loaded', saved);
});

ipcMain.on('register-hotkeys', (event, hotkeyMap) => {
  registerHotkeys(hotkeyMap);
});

// Key Mapper
function applyKeyMappings(mappings) {
  keyMappings = mappings || {};
  const hasEntries = Object.keys(keyMappings).length > 0;

  if (hasEntries && !keyMapperActive) {
    uIOhook.on('keydown', (e) => {
      const toKey = keyMappings[e.keycode];
      if (toKey) {
        try { robot.keyTap(toKey); } catch (_) {}
      }
    });
    if (!isRecording) uIOhook.start();
    keyMapperActive = true;
  } else if (!hasEntries && keyMapperActive) {
    if (!isRecording) {
      uIOhook.stop();
      uIOhook.removeAllListeners();
    }
    keyMapperActive = false;
  }
}

ipcMain.on('set-key-mappings', (event, mappings) => {
  if (store) store.set('keyMappings', mappings);
  applyKeyMappings(mappings);
  event.reply('key-mappings-loaded', mappings);
});

ipcMain.on('load-key-mappings', (event) => {
  const saved = store ? store.get('keyMappings', {}) : {};
  applyKeyMappings(saved);
  event.reply('key-mappings-loaded', saved);
});

// Global shortcuts
app.whenReady().then(() => {
  createWindow();

  // Register default hotkeys (overridden once renderer sends register-hotkeys)
  const saved = store ? store.get('hotkeys', DEFAULT_HOTKEYS) : DEFAULT_HOTKEYS;
  registerHotkeys({ ...DEFAULT_HOTKEYS, ...saved });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // Quit app on all platforms when all windows are closed
  app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();

  if (autoClickerInterval) {
    clearInterval(autoClickerInterval);
  }

  macroTimeouts.forEach(clearTimeout);

  if (isRecording) {
    uIOhook.stop();
  }
});
