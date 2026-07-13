const overlayImage = document.getElementById('overlay-image');
const lockBtn = document.getElementById('lock-btn');
const closeBtn = document.getElementById('close-btn');
const body = document.body;

let isLocked = false;

// Receive overlay settings from main process
window.electronAPI.onSetOverlayImage((data) => {
  const { imagePath, opacity, scale } = data;
  
  overlayImage.src = imagePath;
  overlayImage.style.opacity = opacity / 100;
  overlayImage.style.transform = `scale(${scale / 100})`;
});

// Update overlay settings
window.electronAPI.onUpdateOverlaySettings((data) => {
  const { opacity, scale } = data;
  
  overlayImage.style.opacity = opacity / 100;
  overlayImage.style.transform = `scale(${scale / 100})`;
});

// Lock/Unlock position
lockBtn.addEventListener('click', () => {
  isLocked = !isLocked;
  
  if (isLocked) {
    body.style.webkitAppRegion = 'no-drag';
    body.style.cursor = 'default';
    lockBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 9.9-1"/>
      </svg>
    `;
    lockBtn.style.background = 'rgba(16, 185, 129, 0.3)';
    lockBtn.style.borderColor = 'rgba(16, 185, 129, 0.5)';
  } else {
    body.style.webkitAppRegion = 'drag';
    body.style.cursor = 'move';
    lockBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
    `;
    lockBtn.style.background = 'rgba(59, 130, 246, 0.2)';
    lockBtn.style.borderColor = 'rgba(59, 130, 246, 0.4)';
  }
});

// Close overlay
closeBtn.addEventListener('click', () => {
  window.close();
});

// Prevent default drag behavior on image
overlayImage.addEventListener('dragstart', (e) => {
  e.preventDefault();
});
