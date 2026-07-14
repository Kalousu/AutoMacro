// Tab switching
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabButtons.forEach(button => {
  button.addEventListener('click', () => {
    const targetTab = button.dataset.tab;
    
    // Remove active class from all tabs and contents
    tabButtons.forEach(btn => btn.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));
    
    // Add active class to clicked tab and corresponding content
    button.classList.add('active');
    document.getElementById(targetTab).classList.add('active');
  });
});

// ===== AUTO-CLICKER =====
const clickIntervalInput = document.getElementById('click-interval');
const positionRadios = document.querySelectorAll('input[name="position"]');
const fixedPositionGroup = document.getElementById('fixed-position-group');
const posXInput = document.getElementById('pos-x');
const posYInput = document.getElementById('pos-y');
const startClickerBtn = document.getElementById('start-clicker');
const stopClickerBtn = document.getElementById('stop-clicker');
const clickerStatus = document.getElementById('clicker-status');

// Show/hide fixed position inputs
positionRadios.forEach(radio => {
  radio.addEventListener('change', (e) => {
    if (e.target.value === 'fixed') {
      fixedPositionGroup.style.display = 'block';
    } else {
      fixedPositionGroup.style.display = 'none';
    }
  });
});

startClickerBtn.addEventListener('click', () => {
  const interval = parseInt(clickIntervalInput.value);
  const positionType = document.querySelector('input[name="position"]:checked').value;
  
  let x = null;
  let y = null;
  
  if (positionType === 'fixed') {
    x = parseInt(posXInput.value);
    y = parseInt(posYInput.value);
  }
  
  window.electronAPI.startAutoClicker(interval, x, y);
  
  startClickerBtn.disabled = true;
  stopClickerBtn.disabled = false;
  clickerStatus.classList.add('running');
  clickerStatus.querySelector('.status-text').textContent = 'Clicking...';
});

stopClickerBtn.addEventListener('click', () => {
  window.electronAPI.stopAutoClicker();
  
  startClickerBtn.disabled = false;
  stopClickerBtn.disabled = true;
  clickerStatus.classList.remove('running');
  clickerStatus.querySelector('.status-text').textContent = 'Ready';
});

window.electronAPI.onAutoClickerStatus((status) => {
  if (status === 'stopped') {
    startClickerBtn.disabled = false;
    stopClickerBtn.disabled = true;
    clickerStatus.classList.remove('running');
    clickerStatus.querySelector('.status-text').textContent = 'Ready';
  }
});

window.electronAPI.onAutoClickerError((error) => {
  alert(`Auto-Clicker Error: ${error}`);
  stopClickerBtn.click();
});

const pickPositionBtn = document.getElementById('pick-position');

pickPositionBtn.addEventListener('click', () => {
  pickPositionBtn.disabled = true;
  window.electronAPI.pickPosition();
});

window.electronAPI.onPickPositionCountdown((n) => {
  pickPositionBtn.textContent = `Move mouse… ${n}`;
});

window.electronAPI.onPickPositionResult((pos) => {
  posXInput.value = pos.x;
  posYInput.value = pos.y;
  pickPositionBtn.disabled = false;
  pickPositionBtn.innerHTML = `<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg> Pick Position (3s)`;
});

// ===== MACRO RECORDER =====
const startRecordingBtn = document.getElementById('start-recording');
const stopRecordingBtn = document.getElementById('stop-recording');
const recorderStatus = document.getElementById('recorder-status');
const saveMacroSection = document.getElementById('save-macro-section');
const macroNameInput = document.getElementById('macro-name');
const saveMacroBtn = document.getElementById('save-macro');

let currentRecordedMacro = [];

startRecordingBtn.addEventListener('click', () => {
  window.electronAPI.startRecording();
  
  startRecordingBtn.disabled = true;
  stopRecordingBtn.disabled = false;
  recorderStatus.classList.add('recording');
  recorderStatus.querySelector('.status-text').textContent = 'Recording... (Note: Manual recording - use Player tab to test)';
  saveMacroSection.style.display = 'none';
});

stopRecordingBtn.addEventListener('click', () => {
  window.electronAPI.stopRecording();
  
  startRecordingBtn.disabled = false;
  stopRecordingBtn.disabled = true;
  recorderStatus.classList.remove('recording');
  recorderStatus.querySelector('.status-text').textContent = 'Recording stopped';
});

window.electronAPI.onRecordingStatus((status) => {
  if (status === 'stopped') {
    startRecordingBtn.disabled = false;
    stopRecordingBtn.disabled = true;
    recorderStatus.classList.remove('recording');
  }
});

window.electronAPI.onMacroRecorded((macro) => {
  currentRecordedMacro = macro;
  saveMacroSection.style.display = 'block';
  recorderStatus.querySelector('.status-text').textContent = `Recorded ${macro.length} events`;
});

saveMacroBtn.addEventListener('click', () => {
  const name = macroNameInput.value.trim();

  if (!name) {
    alert('Please enter a macro name');
    return;
  }

  if (!currentRecordedMacro || currentRecordedMacro.length === 0) {
    alert('No recorded macro to save');
    return;
  }

  window.electronAPI.saveMacro(name, currentRecordedMacro);
  macroNameInput.value = '';
  saveMacroSection.style.display = 'none';
  recorderStatus.querySelector('.status-text').textContent = 'Ready';
});

window.electronAPI.onMacroSaved((name) => {
  alert(`Macro "${name}" saved successfully!`);
  loadMacroList();
});

// ===== MACRO PLAYER =====
const macroSelect = document.getElementById('macro-select');
const repeatCountInput = document.getElementById('repeat-count');
const infiniteRepeatCheckbox = document.getElementById('infinite-repeat');
const playMacroBtn = document.getElementById('play-macro');
const stopMacroBtn = document.getElementById('stop-macro');
const deleteMacroBtn = document.getElementById('delete-macro');
const playerStatus = document.getElementById('player-status');

let loadedMacros = {};

function loadMacroList() {
  window.electronAPI.loadMacros();
}

window.electronAPI.onMacrosLoaded((macros) => {
  loadedMacros = macros;
  macroSelect.innerHTML = '';
  
  if (Object.keys(macros).length === 0) {
    macroSelect.innerHTML = '<option value="">No macros saved</option>';
    playMacroBtn.disabled = true;
    deleteMacroBtn.disabled = true;
  } else {
    Object.keys(macros).forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      macroSelect.appendChild(option);
    });
    playMacroBtn.disabled = false;
    deleteMacroBtn.disabled = false;
  }
});

infiniteRepeatCheckbox.addEventListener('change', (e) => {
  repeatCountInput.disabled = e.target.checked;
});

playMacroBtn.addEventListener('click', () => {
  const selectedMacro = macroSelect.value;
  
  if (!selectedMacro || !loadedMacros[selectedMacro]) {
    alert('Please select a macro');
    return;
  }
  
  const repeat = infiniteRepeatCheckbox.checked ? -1 : parseInt(repeatCountInput.value);
  
  window.electronAPI.playMacro(loadedMacros[selectedMacro], repeat);
  
  playMacroBtn.disabled = true;
  stopMacroBtn.disabled = false;
  playerStatus.classList.add('playing');
  playerStatus.querySelector('.status-text').textContent = 'Playing macro...';
});

stopMacroBtn.addEventListener('click', () => {
  window.electronAPI.stopMacro();
  
  playMacroBtn.disabled = false;
  stopMacroBtn.disabled = true;
  playerStatus.classList.remove('playing');
  playerStatus.querySelector('.status-text').textContent = 'Ready';
});

deleteMacroBtn.addEventListener('click', () => {
  const selectedMacro = macroSelect.value;
  
  if (!selectedMacro) {
    alert('Please select a macro to delete');
    return;
  }
  
  if (confirm(`Are you sure you want to delete the macro "${selectedMacro}"?`)) {
    window.electronAPI.deleteMacro(selectedMacro);
  }
});

window.electronAPI.onMacroStatus((status) => {
  if (status === 'stopped') {
    playMacroBtn.disabled = false;
    stopMacroBtn.disabled = true;
    playerStatus.classList.remove('playing');
    playerStatus.querySelector('.status-text').textContent = 'Ready';
  }
});

window.electronAPI.onMacroError((error) => {
  alert(`Macro Error: ${error}`);
  stopMacroBtn.click();
});

window.electronAPI.onMacroDeleted((name) => {
  alert(`Macro "${name}" deleted successfully!`);
  loadMacroList();
});

// ===== PICTURE OVERLAY =====
const selectImageBtn = document.getElementById('select-image');
const selectedImageName = document.getElementById('selected-image-name');
const overlayOpacitySlider = document.getElementById('overlay-opacity');
const overlayScaleSlider = document.getElementById('overlay-scale');
const opacityValue = document.getElementById('opacity-value');
const scaleValue = document.getElementById('scale-value');
const showOverlayBtn = document.getElementById('show-overlay');
const hideOverlayBtn = document.getElementById('hide-overlay');
const overlayStatus = document.getElementById('overlay-status');

let selectedImagePath = null;
let isOverlayActive = false;

selectImageBtn.addEventListener('click', () => {
  window.electronAPI.selectImage();
});

window.electronAPI.onImageSelected((path) => {
  selectedImagePath = path;
  const fileName = path.split('/').pop();
  selectedImageName.textContent = fileName;
  showOverlayBtn.disabled = false;
});

overlayOpacitySlider.addEventListener('input', (e) => {
  opacityValue.textContent = e.target.value;
  
  if (isOverlayActive) {
    window.electronAPI.updateOverlay(
      parseInt(e.target.value),
      parseInt(overlayScaleSlider.value)
    );
  }
});

overlayScaleSlider.addEventListener('input', (e) => {
  scaleValue.textContent = e.target.value;
  
  if (isOverlayActive) {
    window.electronAPI.updateOverlay(
      parseInt(overlayOpacitySlider.value),
      parseInt(e.target.value)
    );
  }
});

showOverlayBtn.addEventListener('click', () => {
  if (!selectedImagePath) {
    alert('Please select an image first');
    return;
  }
  
  const opacity = parseInt(overlayOpacitySlider.value);
  const scale = parseInt(overlayScaleSlider.value);
  
  window.electronAPI.createOverlay(selectedImagePath, opacity, scale);
});

hideOverlayBtn.addEventListener('click', () => {
  window.electronAPI.closeOverlay();
});

window.electronAPI.onOverlayCreated(() => {
  isOverlayActive = true;
  showOverlayBtn.disabled = true;
  hideOverlayBtn.disabled = false;
  overlayStatus.querySelector('.status-text').textContent = 'Overlay active';
});

window.electronAPI.onOverlayClosed(() => {
  isOverlayActive = false;
  showOverlayBtn.disabled = false;
  hideOverlayBtn.disabled = true;
  overlayStatus.querySelector('.status-text').textContent = 'No overlay active';
});

// ===== GLOBAL HOTKEYS =====
window.electronAPI.onHotkeyPressed((action) => {
  if (action === 'autoclicker-start' && !startClickerBtn.disabled) {
    startClickerBtn.click();
  } else if (action === 'autoclicker-stop' && !stopClickerBtn.disabled) {
    stopClickerBtn.click();
  } else if (action === 'recording-start' && !startRecordingBtn.disabled) {
    startRecordingBtn.click();
  } else if (action === 'recording-stop' && !stopRecordingBtn.disabled) {
    stopRecordingBtn.click();
  } else if (action === 'macro-play' && !playMacroBtn.disabled) {
    playMacroBtn.click();
  } else if (action === 'macro-stop' && !stopMacroBtn.disabled) {
    stopMacroBtn.click();
  }
});

// Load macros on startup
loadMacroList();

// ===== OPTIONS / HOTKEY BINDINGS =====
const DEFAULT_HOTKEYS = {
  'autoclicker-start': 'F6',
  'autoclicker-stop':  'F7',
  'recording-start':   'F8',
  'recording-stop':    'F9',
  'macro-play':        'F10',
  'macro-stop':        'F11',
};

let hotkeys = { ...DEFAULT_HOTKEYS };
let listeningBtn = null;

function loadHotkeys() {
  window.electronAPI.loadHotkeys();
}

window.electronAPI.onHotkeysLoaded((saved) => {
  hotkeys = { ...DEFAULT_HOTKEYS, ...saved };
  for (const [action, key] of Object.entries(hotkeys)) {
    const el = document.getElementById('bind-' + action);
    if (el) el.textContent = key;
  }
  window.electronAPI.registerHotkeys(hotkeys);
});

document.querySelectorAll('.hotkey-bind-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (listeningBtn === btn) {
      stopListening();
      return;
    }
    if (listeningBtn) stopListening();
    listeningBtn = btn;
    btn.classList.add('listening');
    btn.querySelector('.hotkey-bind-key').textContent = '...';
  });
});

function stopListening() {
  if (!listeningBtn) return;
  const action = listeningBtn.dataset.action;
  listeningBtn.classList.remove('listening');
  listeningBtn.querySelector('.hotkey-bind-key').textContent = hotkeys[action];
  listeningBtn = null;
}

document.addEventListener('keydown', (e) => {
  if (!listeningBtn) return;
  e.preventDefault();

  const key = normalizeKey(e);
  if (key === 'Escape') { stopListening(); return; }

  const action = listeningBtn.dataset.action;
  hotkeys[action] = key;
  listeningBtn.querySelector('.hotkey-bind-key').textContent = key;
  listeningBtn.classList.remove('listening');
  listeningBtn = null;

  window.electronAPI.saveHotkeys(hotkeys);
  window.electronAPI.registerHotkeys(hotkeys);
});

function normalizeKey(e) {
  if (e.key.startsWith('F') && e.key.length <= 3 && !isNaN(e.key.slice(1))) return e.key;
  const mods = [];
  if (e.ctrlKey)  mods.push('Ctrl');
  if (e.altKey)   mods.push('Alt');
  if (e.shiftKey) mods.push('Shift');
  const base = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  return [...mods, base].join('+');
}

loadHotkeys();

// ===== KEY MAPPER =====
const kmFromBtn = document.getElementById('km-from-btn');
const kmToBtn = document.getElementById('km-to-btn');
const kmConfirmBtn = document.getElementById('km-confirm-btn');
const kmList = document.getElementById('km-list');
const kmStatus = document.getElementById('km-status');

let kmMappings = {}; // { keycode: { label, toKey, toLabel } }
let kmListening = null; // 'from' | 'to'
let kmPending = { fromKeycode: null, fromLabel: null, toKey: null, toLabel: null };

function kmSetListening(which) {
  kmListening = which;
  if (which === 'from') {
    kmFromBtn.textContent = 'Press a key...';
    kmFromBtn.classList.add('listening');
    kmFromBtn.classList.remove('set');
  } else {
    kmToBtn.textContent = 'Press a key...';
    kmToBtn.classList.add('listening');
    kmToBtn.classList.remove('set');
  }
}

function kmStopListening() {
  kmFromBtn.classList.remove('listening');
  kmToBtn.classList.remove('listening');
  kmListening = null;
}

kmFromBtn.addEventListener('click', () => {
  if (kmListening === 'from') { kmStopListening(); return; }
  kmStopListening();
  kmSetListening('from');
});

kmToBtn.addEventListener('click', () => {
  if (kmListening === 'to') { kmStopListening(); return; }
  kmStopListening();
  kmSetListening('to');
});

document.addEventListener('keydown', (e) => {
  if (!kmListening) return;
  if (!document.getElementById('keymapper').classList.contains('active')) return;
  e.preventDefault();
  if (e.key === 'Escape') { kmStopListening(); return; }

  const label = kmKeyLabel(e);
  const keycode = e.keyCode;

  if (kmListening === 'from') {
    kmPending.fromKeycode = keycode;
    kmPending.fromLabel = label;
    kmFromBtn.textContent = label;
    kmFromBtn.classList.remove('listening');
    kmFromBtn.classList.add('set');
    kmListening = null;
    kmToBtn.disabled = false;
  } else {
    kmPending.toKey = kmKeyToRobotKey(e);
    kmPending.toLabel = label;
    kmToBtn.textContent = label;
    kmToBtn.classList.remove('listening');
    kmToBtn.classList.add('set');
    kmListening = null;
    if (kmPending.fromKeycode && kmPending.toKey) {
      kmConfirmBtn.disabled = false;
    }
  }
});

kmConfirmBtn.addEventListener('click', () => {
  if (!kmPending.fromKeycode || !kmPending.toKey) return;
  kmMappings[kmPending.fromKeycode] = { label: kmPending.fromLabel, toKey: kmPending.toKey, toLabel: kmPending.toLabel };
  kmSave();
  kmRender();
  kmReset();
});

function kmReset() {
  kmPending = { fromKeycode: null, fromLabel: null, toKey: null, toLabel: null };
  kmFromBtn.textContent = 'Click to set';
  kmFromBtn.classList.remove('set', 'listening');
  kmToBtn.textContent = 'Click to set';
  kmToBtn.classList.remove('set', 'listening');
  kmToBtn.disabled = true;
  kmConfirmBtn.disabled = true;
  kmListening = null;
}

function kmRender() {
  const entries = Object.entries(kmMappings);
  if (entries.length === 0) {
    kmList.innerHTML = '<p class="km-empty">No mappings yet</p>';
    kmStatus.querySelector('.status-text').textContent = 'No mappings active';
    kmStatus.classList.remove('running');
    return;
  }

  kmList.innerHTML = entries.map(([keycode, { label, toLabel }]) => `
    <div class="km-item" data-keycode="${keycode}">
      <div class="km-item-keys">
        <span class="km-tag">${label}</span>
        <svg class="km-item-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M5 12h14M13 6l6 6-6 6"/>
        </svg>
        <span class="km-tag">${toLabel}</span>
      </div>
      <button class="km-remove-btn" data-keycode="${keycode}" title="Remove">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
  `).join('');

  kmList.querySelectorAll('.km-remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      delete kmMappings[btn.dataset.keycode];
      kmSave();
      kmRender();
    });
  });

  const count = entries.length;
  kmStatus.querySelector('.status-text').textContent = `${count} mapping${count !== 1 ? 's' : ''} active`;
  kmStatus.classList.add('running');
}

function kmSave() {
  const payload = {};
  for (const [keycode, { toKey }] of Object.entries(kmMappings)) {
    payload[keycode] = toKey;
  }
  window.electronAPI.setKeyMappings(payload);
}

function kmKeyLabel(e) {
  if (e.key.length === 1) return e.key.toUpperCase();
  const map = { ' ': 'Space', 'ArrowUp': '↑', 'ArrowDown': '↓', 'ArrowLeft': '←', 'ArrowRight': '→' };
  return map[e.key] || e.key;
}

function kmKeyToRobotKey(e) {
  if (e.key.length === 1) return e.key.toLowerCase();
  const map = {
    'F1':'f1','F2':'f2','F3':'f3','F4':'f4','F5':'f5','F6':'f6',
    'F7':'f7','F8':'f8','F9':'f9','F10':'f10','F11':'f11','F12':'f12',
    'Enter':'enter','Backspace':'backspace','Tab':'tab','Escape':'escape',
    'Delete':'delete','Insert':'insert','Home':'home','End':'end',
    'PageUp':'pageup','PageDown':'pagedown',
    'ArrowUp':'up','ArrowDown':'down','ArrowLeft':'left','ArrowRight':'right',
    'Shift':'shift','Control':'control','Alt':'alt','Meta':'command',
    ' ':'space',
  };
  return map[e.key] || e.key.toLowerCase();
}

window.electronAPI.onKeyMappingsLoaded((mappings) => {
  for (const [keycode, toKey] of Object.entries(mappings)) {
    if (!kmMappings[keycode]) {
      kmMappings[keycode] = { label: `Key(${keycode})`, toKey, toLabel: toKey };
    }
  }
  kmRender();
});

window.electronAPI.loadKeyMappings();
