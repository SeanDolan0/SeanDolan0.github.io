const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1350;
const LINE_HEIGHT = 1.3;

const canvas = document.getElementById("storyCanvas");
const ctx = canvas.getContext("2d");

const fileInput = document.getElementById("fileInput");
const scaleInput = document.getElementById("scaleInput");
const scaleLabel = document.getElementById("scaleLabel");
const cameraTextArea = document.getElementById("cameraText");
const locationTextArea = document.getElementById("locationText");
const cameraOffsetXInput = document.getElementById("cameraOffsetX");
const textOffsetYInput = document.getElementById("textOffsetY");
const locationOffsetXInput = document.getElementById("locationOffsetX");
const textSizeInput = document.getElementById("textSize");
const textOffsetYValue = document.getElementById("textOffsetYValue");
const cameraOffsetXValue = document.getElementById("cameraOffsetXValue");
const locationOffsetXValue = document.getElementById("locationOffsetXValue");
const textSizeValue = document.getElementById("textSizeValue");
const exportBtn = document.getElementById("exportBtn");
const refreshMetadataBtn = document.getElementById("refreshMetadata");
const metadataStatus = document.getElementById("metadataStatus");
const settingsList = document.getElementById("settingsList");
const toggleCamera = document.getElementById("toggleCamera");
const toggleLens = document.getElementById("toggleLens");
const toggleAperture = document.getElementById("toggleAperture");
const toggleShutter = document.getElementById("toggleShutter");
const toggleIso = document.getElementById("toggleIso");
const toggleFocal = document.getElementById("toggleFocal");
const toggleFocal35 = document.getElementById("toggleFocal35");
const toggleEv = document.getElementById("toggleEv");
const toggleWB = document.getElementById("toggleWB");
const toggleMetering = document.getElementById("toggleMetering");
const toggleFlash = document.getElementById("toggleFlash");
const toggleDate = document.getElementById("toggleDate");
const toggleLocationCaps = document.getElementById("toggleLocationCaps");

const toggleByKey = {
  camera: toggleCamera,
  lens: toggleLens,
  aperture: toggleAperture,
  shutter: toggleShutter,
  iso: toggleIso,
  focal: toggleFocal,
  focal35: toggleFocal35,
  ev: toggleEv,
  wb: toggleWB,
  metering: toggleMetering,
  flash: toggleFlash,
  date: toggleDate,
};

const state = {
  image: null,
  imageBox: null,
  baseScale: 1,
  metadata: {},
  cameraAutoText: "",
  cameraCustomText: "",
  textSize: Number(textSizeInput.value),
  settingsOrder: [],
};

// Cookie helpers
const COOKIE_PREFIX = "ipg_";
function setCookie(name, value, days = 365) {
  try {
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    document.cookie = `${COOKIE_PREFIX}${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
  } catch {}
}

function getCookie(name) {
  const key = `${COOKIE_PREFIX}${name}=`;
  return document.cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(key))
    ?.slice(key.length);
}

function updateSettingsOrderFromDOM() {
  if (!settingsList) return;
  state.settingsOrder = Array.from(settingsList.querySelectorAll('.setting-item'))
    .map(el => el.dataset.setting)
    .filter(Boolean);
}

function reorderSettingsList(order) {
  if (!settingsList || !Array.isArray(order) || !order.length) return;
  const map = new Map();
  Array.from(settingsList.querySelectorAll('.setting-item')).forEach((el) => {
    map.set(el.dataset.setting, el);
  });
  order.forEach((key) => {
    const el = map.get(key);
    if (el) settingsList.appendChild(el);
  });
  updateSettingsOrderFromDOM();
}

function loadSettingsFromCookies() {
  // Load numeric/text inputs
  const inputIds = ["scaleInput", "cameraOffsetX", "locationOffsetX", "textOffsetY", "textSize"];
  inputIds.forEach((id) => {
    const v = getCookie(`input_${id}`);
    if (v !== undefined && v !== null) {
      const el = document.getElementById(id);
      if (el) el.value = v;
    }
  });

  // Update display values for sliders
  if (textOffsetYValue) textOffsetYValue.textContent = textOffsetYInput.value;
  if (cameraOffsetXValue) cameraOffsetXValue.textContent = cameraOffsetXInput.value;
  if (locationOffsetXValue) locationOffsetXValue.textContent = locationOffsetXInput.value;
  if (textSizeValue) textSizeValue.textContent = textSizeInput.value;

  // Update text size in state
  state.textSize = Number(textSizeInput.value);

  // Load text areas
  const cameraCustom = getCookie("cameraCustomText");
  if (cameraCustom !== undefined && cameraCustom !== null) {
    state.cameraCustomText = decodeURIComponent(cameraCustom);
  }
  const locationTextVal = getCookie("locationText");
  if (locationTextVal !== undefined && locationTextVal !== null) {
    locationTextArea.value = decodeURIComponent(locationTextVal);
  }

  // Load toggles
  Object.keys(toggleByKey).forEach((key) => {
    const raw = getCookie(`toggle_${key}`);
    if (raw !== undefined && raw !== null) {
      const t = toggleByKey[key];
      if (t) t.checked = raw === "1" || raw === "true";
    }
  });

  // Load location caps toggle
  const locCapRaw = getCookie("toggleLocationCaps");
  if (locCapRaw !== undefined && locCapRaw !== null) {
    toggleLocationCaps.checked = locCapRaw === "1" || locCapRaw === "true";
  }

  // Load order
  const orderRaw = getCookie("settingsOrder");
  if (orderRaw) {
    try {
      const order = JSON.parse(decodeURIComponent(orderRaw));
      if (Array.isArray(order)) reorderSettingsList(order);
    } catch {}
  }

  // After loading, compose text from toggles + order and render
  composeCameraAutoText();
  updateScaleLabel();
  render();
}

function clearCanvas() {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
}

function getScale() {
  const percent = Number(scaleInput.value) / 100;
  return state.baseScale * percent;
}

function updateScaleLabel() {
  if (!state.image) {
    scaleLabel.textContent = "Adjust after loading a photo.";
    return;
  }
  const scale = getScale();
  const drawWidth = Math.round(state.image.naturalWidth * scale);
  const drawHeight = Math.round(state.image.naturalHeight * scale);
  scaleLabel.textContent = `Fits inside ${STORY_WIDTH}×${STORY_HEIGHT}. Showing ${drawWidth} × ${drawHeight}px (${scaleInput.value}% of fit).`;
}

function drawMultiline(text, x, y, align = "left") {
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  const lines = text ? text.split("\n") : [];
  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * state.textSize * LINE_HEIGHT);
  });
}

function render() {
  clearCanvas();

  let box = null;
  if (state.image) {
    const fitScale = Math.min(
      STORY_WIDTH / state.image.naturalWidth,
      STORY_HEIGHT / state.image.naturalHeight
    );
    state.baseScale = fitScale;
    const scale = getScale();
    const drawWidth = state.image.naturalWidth * scale;
    const drawHeight = state.image.naturalHeight * scale;
    const x = (STORY_WIDTH - drawWidth) / 2;
    const y = (STORY_HEIGHT - drawHeight) / 2;
    box = { x, y, w: drawWidth, h: drawHeight };
    ctx.drawImage(state.image, x, y, drawWidth, drawHeight);
  }
  state.imageBox = box;

  ctx.fillStyle = "#0f172a";
  ctx.font = `${state.textSize}px "Recursive", system-ui, sans-serif`;

  const cameraText = cameraTextArea.value || "";
  const locationText = locationTextArea.value || "";
  const baseBox = box || { x: 0, y: STORY_HEIGHT * 0.55, w: STORY_WIDTH, h: STORY_HEIGHT * 0.3 };

  const cameraX = baseBox.x + Number(cameraOffsetXInput.value);
  const cameraY = baseBox.y + baseBox.h + Number(textOffsetYInput.value);
  drawMultiline(cameraText, cameraX, cameraY, "left");

  const locationX = baseBox.x + baseBox.w - Number(locationOffsetXInput.value);
  const locationY = baseBox.y + baseBox.h + Number(textOffsetYInput.value);
  const finalLocationText = toggleLocationCaps?.checked ? locationText.toUpperCase() : locationText;
  drawMultiline(finalLocationText, locationX, locationY, "right");
}

function normalizeAperture(raw) {
  if (!raw) return "";
  const cleaned = raw.toString().replace(/f?\s*\/?\s*/i, "").trim();
  return cleaned ? `f/${cleaned}` : "";
}

function normalizeShutter(raw) {
  if (!raw) return "";
  const cleaned = raw.toString().replace(/\s*s(ec)?\.?/i, "").trim();
  return cleaned ? `${cleaned}s` : "";
}

function normalizeIso(raw) {
  if (!raw) return "";
  const cleaned = raw.toString().replace(/iso/gi, "").trim();
  return cleaned ? `ISO ${cleaned}` : "";
}

function normalizeFocal(raw) {
  if (!raw) return "";
  const cleaned = raw.toString().replace(/mm/gi, "").trim();
  return cleaned ? `${cleaned}mm` : "";
}

function normalizeFocal35(raw) {
  if (!raw) return "";
  const cleaned = raw.toString().replace(/mm/gi, "").trim();
  return cleaned ? `${cleaned}mm (35mm)` : "";
}

function normalizeEv(raw) {
  if (!raw) return "";
  const cleaned = raw.toString().replace(/\s*ev\s*/i, "").trim();
  return cleaned ? `${cleaned} EV` : "";
}

function normalizeWB(raw) {
  if (!raw) return "";
  const text = raw.toString().trim();
  return text ? `WB ${text}` : "";
}

function normalizeMetering(raw) {
  if (!raw) return "";
  const text = raw.toString().trim();
  return text ? `Metering ${text}` : "";
}

function normalizeFlash(raw) {
  if (!raw) return "";
  const text = raw.toString().trim();
  return text ? `Flash ${text}` : "";
}

function normalizeLens(raw) {
  if (!raw) return "";
  return raw.toString().trim();
}

function normalizeCamera(make, model) {
  const m = model || "";
  const mk = make || "";
  return (m || mk) ? `${mk ? mk + " " : ""}${m}`.trim() : "";
}

function normalizeDate(raw) {
  if (!raw) return "";
  // Expect "YYYY:MM:DD HH:MM:SS"; format to "YYYY-MM-DD HH:MM"
  const text = raw.toString().trim();
  const match = text.match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}:\d{2})(?::\d{2})?/);
  if (match) {
    const [, y, m, d, hm] = match;
    return `${y}-${m}-${d} ${hm}`;
  }
  return text;
}

function composeCameraAutoText() {
  const parts = [];
  const currentLine = [];
  const order = state.settingsOrder?.length ? state.settingsOrder : Object.keys(toggleByKey);
  
  order.forEach((key) => {
    if (key === "__linebreak__") {
      if (currentLine.length > 0) {
        parts.push(currentLine.join(" "));
        currentLine.length = 0;
      }
      return;
    }
    const toggle = toggleByKey[key];
    const val = state.metadata?.[key];
    if (toggle && toggle.checked && val) {
      currentLine.push(val);
    }
  });
  
  if (currentLine.length > 0) {
    parts.push(currentLine.join(" "));
  }
  
  state.cameraAutoText = parts.join("\n");
  updateCameraTextArea();
}

function updateCameraTextArea() {
  const pieces = [];
  if (state.cameraAutoText) {
    pieces.push(state.cameraAutoText);
  }
  if (state.cameraCustomText) {
    pieces.push(state.cameraCustomText);
  }
  cameraTextArea.value = pieces.join("\n");
  render();
}

async function readMetadata(file) {
  if (!window.ExifReader) {
    metadataStatus.textContent =
      "ExifReader library not loaded. Please ensure the ExifReader script is available.";
    return {};
  }
  try {
    const buffer = await file.arrayBuffer();
    const tags = await ExifReader.load(buffer);
    const aperture =
      normalizeAperture(tags?.FNumber?.description || tags?.ApertureValue?.description);
    const shutter = normalizeShutter(
      tags?.ExposureTime?.description || tags?.ShutterSpeedValue?.description
    );
    const iso = normalizeIso(tags?.ISOSpeedRatings?.description || tags?.ISO?.description);
    const focal = normalizeFocal(tags?.FocalLength?.description);
    const focal35 = normalizeFocal35(tags?.FocalLengthIn35mmFilm?.description);
    const camera = normalizeCamera(tags?.Make?.description, tags?.Model?.description);
    const lens = normalizeLens(tags?.LensModel?.description || tags?.LensSpecification?.description);
    const ev = normalizeEv(tags?.ExposureBiasValue?.description);
    const wb = normalizeWB(tags?.WhiteBalance?.description);
    const metering = normalizeMetering(tags?.MeteringMode?.description);
    const flash = normalizeFlash(tags?.Flash?.description);
    const date = normalizeDate(tags?.DateTimeOriginal?.description);

    metadataStatus.textContent = [
      camera ? `Camera: ${camera}` : null,
      lens ? `Lens: ${lens}` : null,
      aperture ? `Aperture ${aperture}` : null,
      shutter ? `Shutter ${shutter}` : null,
      iso ? iso : null,
      focal ? focal : null,
      focal35 ? focal35 : null,
      ev ? ev : null,
      wb ? wb : null,
      metering ? metering : null,
      flash ? flash : null,
      date ? date : null,
    ]
      .filter(Boolean)
      .join(" · ") || "No metadata found.";

    return { camera, lens, aperture, shutter, iso, focal, focal35, ev, wb, metering, flash, date };
  } catch (error) {
    metadataStatus.textContent = "Failed to read EXIF metadata from image file.";
    console.error("Metadata read error", error);
    return {};
  }
}

fileInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      state.image = img;
      render();
      updateScaleLabel();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
  state.metadata = await readMetadata(file);
  composeCameraAutoText();
});

[scaleInput, cameraOffsetXInput, textOffsetYInput, locationOffsetXInput, textSizeInput].forEach(
  (input) => {
    input.addEventListener("input", () => {
      if (input === textSizeInput) {
        state.textSize = Number(textSizeInput.value);
      }
      // Update display values
      if (input === textOffsetYInput && textOffsetYValue) textOffsetYValue.textContent = input.value;
      if (input === cameraOffsetXInput && cameraOffsetXValue) cameraOffsetXValue.textContent = input.value;
      if (input === locationOffsetXInput && locationOffsetXValue) locationOffsetXValue.textContent = input.value;
      if (input === textSizeInput && textSizeValue) textSizeValue.textContent = input.value;
      // Persist value
      if (input && input.id) setCookie(`input_${input.id}`, input.value);
      updateScaleLabel();
      render();
    });
  }
);

// Click to edit slider values
const sliderDisplays = [
  { display: textOffsetYValue, input: textOffsetYInput },
  { display: cameraOffsetXValue, input: cameraOffsetXInput },
  { display: locationOffsetXValue, input: locationOffsetXInput },
  { display: textSizeValue, input: textSizeInput },
];

sliderDisplays.forEach(({ display, input }) => {
  if (display) {
    display.addEventListener("click", () => {
      const val = prompt(`Enter value (${input.min}-${input.max}):`, input.value);
      if (val !== null) {
        const num = Math.max(Number(input.min), Math.min(Number(input.max), Number(val)));
        input.value = num;
        input.dispatchEvent(new Event("input"));
      }
    });
  }
});

cameraTextArea.addEventListener("input", () => {
  const val = cameraTextArea.value;
  if (state.cameraAutoText && val.startsWith(state.cameraAutoText)) {
    const remainder = val.slice(state.cameraAutoText.length).replace(/^\n/, "");
    state.cameraCustomText = remainder;
  } else {
    state.cameraCustomText = val;
  }
  setCookie("cameraCustomText", state.cameraCustomText);
  render();
});

locationTextArea.addEventListener("input", () => {
  setCookie("locationText", locationTextArea.value);
  render();
});

toggleLocationCaps.addEventListener("change", () => {
  setCookie("toggleLocationCaps", toggleLocationCaps.checked ? "1" : "0");
  render();
});

Object.entries(toggleByKey).forEach(([key, toggle]) => {
  toggle.addEventListener("change", () => {
    setCookie(`toggle_${key}`, toggle.checked ? "1" : "0");
    composeCameraAutoText();
  });
});

// Drag-and-drop ordering for settings
let draggedItem = null;
if (settingsList) {
  settingsList.addEventListener('dragstart', (e) => {
    const item = e.target.closest('.setting-item');
    if (!item) return;
    draggedItem = item;
    item.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });

  settingsList.addEventListener('dragend', () => {
    if (draggedItem) draggedItem.classList.remove('dragging');
    draggedItem = null;
    updateSettingsOrderFromDOM();
    composeCameraAutoText();
    setCookie("settingsOrder", JSON.stringify(state.settingsOrder));
  });

  settingsList.addEventListener('dragover', (e) => {
    e.preventDefault();
    const target = e.target.closest('.setting-item');
    if (!draggedItem || !target || target === draggedItem) return;
    const rect = target.getBoundingClientRect();
    const before = (e.clientY - rect.top) < rect.height / 2;
    settingsList.insertBefore(draggedItem, before ? target : target.nextSibling);
  });

  // Initialize order from DOM on load
  updateSettingsOrderFromDOM();
}

refreshMetadataBtn.addEventListener("click", composeCameraAutoText);

exportBtn.addEventListener("click", () => {
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 19).replace(/:/g, "-");
  link.download = `insta-story-${stamp}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
});

// Initial load from cookies then paint
loadSettingsFromCookies();
