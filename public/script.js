// DOM Elements
const btnOn = document.getElementById('btn-on');
const btnOff = document.getElementById('btn-off');
const brightnessSlider = document.getElementById('brightness-slider');
const brightnessValue = document.getElementById('brightness-value');
const colorPicker = document.getElementById('color-picker');
const colorPresets = document.querySelectorAll('.color-preset');
const statusMessage = document.getElementById('status-message');

// Debounce function to limit API calls
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Show status message
function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.className = isError ? 'error' : 'success';
  setTimeout(() => {
    statusMessage.style.display = 'none';
  }, 3000);
}

// API call wrapper
async function apiCall(endpoint, data) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Request failed');
    }

    return result;
  } catch (error) {
    showStatus(`Error: ${error.message}`, true);
    throw error;
  }
}

// Convert hex color to RGB
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

// Power controls
btnOn.addEventListener('click', async () => {
  await apiCall('/api/power', { on: true });
  showStatus('Light turned on');
});

btnOff.addEventListener('click', async () => {
  await apiCall('/api/power', { on: false });
  showStatus('Light turned off');
});

// Brightness control
brightnessSlider.addEventListener('input', (e) => {
  brightnessValue.textContent = `${e.target.value}%`;
});

brightnessSlider.addEventListener('change', debounce(async (e) => {
  await apiCall('/api/brightness', { value: parseInt(e.target.value) });
  showStatus(`Brightness set to ${e.target.value}%`);
}, 300));

// Color picker
colorPicker.addEventListener('change', debounce(async (e) => {
  const rgb = hexToRgb(e.target.value);
  if (rgb) {
    await apiCall('/api/color', rgb);
    showStatus('Color updated');
  }
}, 300));

// Color presets
colorPresets.forEach(preset => {
  preset.addEventListener('click', async () => {
    const color = preset.getAttribute('data-color');
    const rgb = hexToRgb(color);
    if (rgb) {
      colorPicker.value = color;
      await apiCall('/api/color', rgb);
      showStatus('Color updated');
    }
  });
});

// ===== Panel Grid Control =====

const panelGrid = document.getElementById('panel-grid');
const panelColorPicker = document.getElementById('panel-color-picker');
const btnClearPanels = document.getElementById('btn-clear-panels');
const btnApplyPanels = document.getElementById('btn-apply-panels');
const toolBtns = document.querySelectorAll('.tool-btn');
const quickColors = document.querySelectorAll('.quick-color');

// State
let currentTool = 'draw';
let currentColor = '#ff0000';
let isDrawing = false;
const panelColors = new Array(81).fill('#000000');

// Tool selection
toolBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    toolBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentTool = btn.dataset.tool;
  });
});

// Quick color selection
quickColors.forEach(colorBtn => {
  colorBtn.addEventListener('click', () => {
    currentColor = colorBtn.dataset.color;
    panelColorPicker.value = currentColor;
  });
});

panelColorPicker.addEventListener('input', (e) => {
  currentColor = e.target.value;
});

// Create 9x9 grid
function createPanelGrid() {
  for (let i = 0; i < 81; i++) {
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.dataset.index = i;
    panel.style.backgroundColor = panelColors[i];

    // Mouse down - start drawing
    panel.addEventListener('mousedown', (e) => {
      e.preventDefault();
      isDrawing = true;
      paintPanel(i);
    });

    // Mouse enter while drawing
    panel.addEventListener('mouseenter', () => {
      if (isDrawing) {
        paintPanel(i);
      }
    });

    // Right click to erase
    panel.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      erasePanel(i);
    });

    panelGrid.appendChild(panel);
  }
}

// Stop drawing on mouse up
document.addEventListener('mouseup', () => {
  isDrawing = false;
});

// Paint a panel
function paintPanel(index) {
  const panel = document.querySelector(`.panel[data-index="${index}"]`);

  if (currentTool === 'draw') {
    panelColors[index] = currentColor;
    panel.style.backgroundColor = currentColor;
    panel.classList.add('drawing');
    setTimeout(() => panel.classList.remove('drawing'), 300);
  } else if (currentTool === 'erase') {
    erasePanel(index);
  } else if (currentTool === 'fill') {
    fillAll(currentColor);
  }
}

// Erase a panel
function erasePanel(index) {
  panelColors[index] = '#000000';
  const panel = document.querySelector(`.panel[data-index="${index}"]`);
  panel.style.backgroundColor = '#000000';
}

// Fill all panels
function fillAll(color) {
  panelColors.fill(color);
  document.querySelectorAll('.panel').forEach((panel, i) => {
    panel.style.backgroundColor = color;
  });
}

// Clear all panels
btnClearPanels.addEventListener('click', () => {
  fillAll('#000000');
  showStatus('Panels cleared');
});

// Pattern generators
document.getElementById('pattern-rainbow').addEventListener('click', () => {
  const rainbow = [
    '#ff0000', '#ff7f00', '#ffff00', '#00ff00',
    '#0000ff', '#4b0082', '#9400d3'
  ];
  for (let i = 0; i < 81; i++) {
    const colorIndex = Math.floor((i / 81) * rainbow.length);
    panelColors[i] = rainbow[colorIndex];
    document.querySelector(`.panel[data-index="${i}"]`).style.backgroundColor = rainbow[colorIndex];
  }
  showStatus('Rainbow pattern applied');
});

document.getElementById('pattern-gradient').addEventListener('click', () => {
  const startColor = hexToRgb(currentColor);
  for (let i = 0; i < 81; i++) {
    const factor = i / 80;
    const r = Math.round(startColor.r * (1 - factor));
    const g = Math.round(startColor.g * (1 - factor));
    const b = Math.round(startColor.b * (1 - factor));
    const color = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    panelColors[i] = color;
    document.querySelector(`.panel[data-index="${i}"]`).style.backgroundColor = color;
  }
  showStatus('Gradient pattern applied');
});

document.getElementById('pattern-checker').addEventListener('click', () => {
  for (let i = 0; i < 81; i++) {
    const row = Math.floor(i / 9);
    const col = i % 9;
    const color = (row + col) % 2 === 0 ? currentColor : '#000000';
    panelColors[i] = color;
    document.querySelector(`.panel[data-index="${i}"]`).style.backgroundColor = color;
  }
  showStatus('Checkerboard pattern applied');
});

document.getElementById('pattern-random').addEventListener('click', () => {
  for (let i = 0; i < 81; i++) {
    const r = Math.floor(Math.random() * 256);
    const g = Math.floor(Math.random() * 256);
    const b = Math.floor(Math.random() * 256);
    const color = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    panelColors[i] = color;
    document.querySelector(`.panel[data-index="${i}"]`).style.backgroundColor = color;
  }
  showStatus('Random pattern applied');
});

// Apply panel colors to lights
btnApplyPanels.addEventListener('click', async () => {
  const colors = panelColors.map(hex => hexToRgb(hex));
  await apiCall('/api/panels', { colors });
  showStatus('Panel colors applied!');
});

// Initialize grid
createPanelGrid();
