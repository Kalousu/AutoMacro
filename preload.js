const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Auto-Clicker
  startAutoClicker: (interval, x, y) => ipcRenderer.send('start-autoclicker', { interval, x, y }),
  stopAutoClicker: () => ipcRenderer.send('stop-autoclicker'),
  onAutoClickerStatus: (callback) => ipcRenderer.on('autoclicker-status', (event, status) => callback(status)),
  onAutoClickerError: (callback) => ipcRenderer.on('autoclicker-error', (event, error) => callback(error)),
  pickPosition: () => ipcRenderer.send('pick-position'),
  onPickPositionCountdown: (callback) => ipcRenderer.on('pick-position-countdown', (event, n) => callback(n)),
  onPickPositionResult: (callback) => ipcRenderer.on('pick-position-result', (event, pos) => callback(pos)),

  // Macro Recording
  startRecording: () => ipcRenderer.send('start-recording'),
  stopRecording: () => ipcRenderer.send('stop-recording'),
  onRecordingStatus: (callback) => ipcRenderer.on('recording-status', (event, status) => callback(status)),
  onMacroRecorded: (callback) => ipcRenderer.on('macro-recorded', (event, macro) => callback(macro)),

  // Macro Playback
  playMacro: (macro, repeat) => ipcRenderer.send('play-macro', { macro, repeat }),
  stopMacro: () => ipcRenderer.send('stop-macro'),
  onMacroStatus: (callback) => ipcRenderer.on('macro-status', (event, status) => callback(status)),
  onMacroError: (callback) => ipcRenderer.on('macro-error', (event, error) => callback(error)),

  // Macro Storage
  saveMacro: (name, macro) => ipcRenderer.send('save-macro', { name, macro }),
  loadMacros: () => ipcRenderer.send('load-macros'),
  deleteMacro: (name) => ipcRenderer.send('delete-macro', name),
  onMacroSaved: (callback) => ipcRenderer.on('macro-saved', (event, name) => callback(name)),
  onMacrosLoaded: (callback) => ipcRenderer.on('macros-loaded', (event, macros) => callback(macros)),
  onMacroDeleted: (callback) => ipcRenderer.on('macro-deleted', (event, name) => callback(name)),

  // Picture Overlay
  createOverlay: (imagePath, opacity, scale) => ipcRenderer.send('create-overlay', { imagePath, opacity, scale }),
  closeOverlay: () => ipcRenderer.send('close-overlay'),
  updateOverlay: (opacity, scale) => ipcRenderer.send('update-overlay', { opacity, scale }),
  selectImage: () => ipcRenderer.send('select-image'),
  onImageSelected: (callback) => ipcRenderer.on('image-selected', (event, path) => callback(path)),
  onOverlayCreated: (callback) => ipcRenderer.on('overlay-created', () => callback()),
  onOverlayClosed: (callback) => ipcRenderer.on('overlay-closed', () => callback()),

  // Overlay Window (for overlay.html)
  onSetOverlayImage: (callback) => ipcRenderer.on('set-overlay-image', (event, data) => callback(data)),
  onUpdateOverlaySettings: (callback) => ipcRenderer.on('update-overlay-settings', (event, data) => callback(data)),

  // Global Hotkeys
  onHotkeyPressed: (callback) => ipcRenderer.on('hotkey-pressed', (event, action) => callback(action)),

  // Hotkey Settings
  saveHotkeys: (hotkeys) => ipcRenderer.send('save-hotkeys', hotkeys),
  loadHotkeys: () => ipcRenderer.send('load-hotkeys'),
  registerHotkeys: (hotkeys) => ipcRenderer.send('register-hotkeys', hotkeys),
  onHotkeysLoaded: (callback) => ipcRenderer.on('hotkeys-loaded', (event, hotkeys) => callback(hotkeys)),

  // Key Mapper
  setKeyMappings: (mappings) => ipcRenderer.send('set-key-mappings', mappings),
  loadKeyMappings: () => ipcRenderer.send('load-key-mappings'),
  onKeyMappingsLoaded: (callback) => ipcRenderer.on('key-mappings-loaded', (event, mappings) => callback(mappings)),
});
