# AutoMacro

A cross-platform desktop app for auto-clicking, macro recording/playback, and picture overlay. Built with Electron.

## Features

- **Auto-Clicker** — configurable interval, current or fixed position
- **Macro Recorder** — records real mouse movements, clicks, and keyboard inputs
- **Macro Player** — plays back macros with repeat count or infinite loop
- **Picture Overlay** — always-on-top image overlay with adjustable opacity and scale
- **Configurable Hotkeys** — rebind all actions in the Options tab

## Requirements

- [Node.js](https://nodejs.org/) v18 or higher
- npm (included with Node.js)
- Platform-specific build tools (see below)

## Installation

```bash
git clone https://github.com/Kalousu/AutoMacro.git
cd AutoMacro
npm install
npm start
```

### Windows — required before `npm install`

`robotjs` and `uiohook-napi` are native modules that need C++ build tools.

**Option A — Visual Studio Build Tools (recommended):**
1. Download [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
2. In the installer, select **"Desktop development with C++"**
3. Also install **Python** (3.x) if not already present
4. Run `npm install`

**Option B — windows-build-tools (older approach):**
```powershell
# Run PowerShell as Administrator
npm install --global windows-build-tools
npm install
```

### macOS — required before `npm install`

```bash
xcode-select --install
npm install
```

After first launch, grant **Accessibility** permissions:  
System Settings → Privacy & Security → Accessibility → enable AutoMacro (or Electron)

### Linux

```bash
sudo apt-get install libxtst-dev libpng++-dev
npm install
```

Add your user to the `input` group if hotkeys don't work:
```bash
sudo usermod -a -G input $USER
# then log out and back in
```

## Build

```bash
# macOS
npm run build:mac

# Windows
npm run build:win

# Linux
npm run build:linux
```

Output is in `dist/`.

## Project Structure

```
AutoMacro/
├── main.js              # Electron main process
├── preload.js           # IPC bridge
├── package.json
└── src/
    ├── index.html       # Main window
    ├── styles.css
    ├── renderer.js      # Main window logic
    ├── overlay.html     # Overlay window
    └── overlay-renderer.js
```

## Troubleshooting

**`npm install` fails on Windows**  
→ Install Visual Studio Build Tools with "Desktop development with C++" (see above)

**Hotkeys / recording not working on macOS**  
→ Grant Accessibility permissions in System Settings → Privacy & Security → Accessibility

**Antivirus flags the app**  
→ Expected — the app controls mouse and keyboard input. Add an exception for AutoMacro.

**App won't start**  
→ Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`

## License

ISC
