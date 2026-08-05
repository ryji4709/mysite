const DATASETS = {
  kyushu: {
    url: "./public/data/kyushu.json",
    bounds: [
      [30.6, 129.6],
      [34.3, 132.4],
    ],
    center: [32.7, 130.8],
    zoom: 8,
  },
  japan: {
    url: "./public/data/japan-major.json",
    bounds: [
      [24, 122],
      [46, 148],
    ],
    center: [36.5, 137.5],
    zoom: 5,
  },
};

const START_MS = Date.parse("2016-04-14T00:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;

const els = {
  play: document.getElementById("btn-play"),
  reset: document.getElementById("btn-reset"),
  speedBtns: [...document.querySelectorAll(".speed-btn")],
  modeBtns: [...document.querySelectorAll(".mode-btn")],
  timeline: document.getElementById("timeline"),
  clockDate: document.getElementById("clock-date"),
  clockTime: document.getElementById("clock-time"),
  shown: document.getElementById("stat-shown"),
  max: document.getElementById("stat-max"),
  total: document.getElementById("stat-total"),
  banner: document.getElementById("event-banner"),
  eventMag: document.getElementById("event-mag"),
  eventPlace: document.getElementById("event-place"),
  endLabel: document.getElementById("end-label"),
};

const map = L.map("map", {
  zoomControl: false,
  attributionControl: true,
  minZoom: 4,
  maxZoom: 12,
  worldCopyJump: false,
}).setView(DATASETS.kyushu.center, DATASETS.kyushu.zoom);

L.tileLayer(
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: "abcd",
    maxZoom: 19,
  }
).addTo(map);

L.control.zoom({ position: "bottomright" }).addTo(map);

const markersLayer = L.layerGroup().addTo(map);

const state = {
  events: [],
  endMs: Date.now(),
  cursorMs: START_MS,
  nextIndex: 0,
  playing: false,
  speed: 3,
  mode: "kyushu",
  maxMag: 0,
  raf: 0,
  lastFrame: 0,
  bannerTimer: 0,
};

const dateFmt = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFmt = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function magColor(mag) {
  if (mag >= 7) return "#ff3b2f";
  if (mag >= 6) return "#ff6a3d";
  if (mag >= 5) return "#f0b429";
  if (mag >= 4) return "#7fd1b9";
  return "#5a8f9e";
}

function magRadius(mag) {
  return Math.max(5, (mag - 2.8) * 5.2);
}

function placeLabel(place) {
  if (!place) return "震源情報なし";
  return place
    .replace(/, Japan$/, "")
    .replace(/^The /, "")
    .replace(/ Earthquake$/, " 地震");
}

function updateClock(ms) {
  const d = new Date(ms);
  els.clockDate.textContent = dateFmt.format(d).replace(/\//g, ".");
  els.clockTime.textContent = timeFmt.format(d) + " JST";
}

function updateStats() {
  els.shown.textContent = String(state.nextIndex);
  els.max.textContent = state.maxMag ? `M${state.maxMag.toFixed(1)}` : "—";
  els.total.textContent = String(state.events.length);
}

function setPlayUi(playing) {
  els.play.textContent = playing ? "一時停止" : "再生";
  els.play.setAttribute("aria-pressed", playing ? "true" : "false");
}

function showBanner(event) {
  els.eventMag.textContent = `M${event.mag.toFixed(1)}`;
  els.eventPlace.textContent = placeLabel(event.place);
  els.banner.hidden = false;
  clearTimeout(state.bannerTimer);
  state.bannerTimer = window.setTimeout(() => {
    els.banner.hidden = true;
  }, 3200);
}

function addMarker(event, animate = true) {
  const size = magRadius(event.mag);
  const major = event.mag >= 6;
  const icon = L.divIcon({
    className: "",
    html: `<div class="quake-dot${major ? " is-major" : ""}" style="width:${size}px;height:${size}px;background:${magColor(event.mag)};opacity:${animate ? 0.95 : 0.55}"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

  const marker = L.marker([event.lat, event.lon], {
    icon,
    interactive: true,
    keyboard: false,
  });

  const when = `${dateFmt.format(new Date(event.t)).replace(/\//g, ".")} ${timeFmt.format(new Date(event.t))}`;
  const depth =
    event.depth == null ? "—" : `${event.depth.toFixed(1)} km`;
  marker.bindPopup(
    `<strong>M${event.mag.toFixed(1)}</strong><br>${placeLabel(event.place)}<br>${when} JST<br>深さ ${depth}`
  );
  marker.addTo(markersLayer);
}

function clearMarkers() {
  markersLayer.clearLayers();
}

function syncTimeline() {
  const span = Math.max(1, state.endMs - START_MS);
  const ratio = (state.cursorMs - START_MS) / span;
  els.timeline.value = String(Math.round(ratio * 1000));
}

function renderTo(ms, { animateNew = true } = {}) {
  state.cursorMs = Math.min(Math.max(ms, START_MS), state.endMs);

  while (
    state.nextIndex < state.events.length &&
    state.events[state.nextIndex].t <= state.cursorMs
  ) {
    const event = state.events[state.nextIndex];
    addMarker(event, animateNew);
    if (event.mag > state.maxMag) state.maxMag = event.mag;
    if (animateNew && event.mag >= 6) showBanner(event);
    state.nextIndex += 1;
  }

  updateClock(state.cursorMs);
  updateStats();
  syncTimeline();
}

function rebuildTo(ms) {
  clearMarkers();
  state.nextIndex = 0;
  state.maxMag = 0;
  els.banner.hidden = true;
  renderTo(ms, { animateNew: false });
}

function stopPlayback() {
  state.playing = false;
  setPlayUi(false);
  if (state.raf) cancelAnimationFrame(state.raf);
  state.raf = 0;
}

function tick(now) {
  if (!state.playing) return;
  if (!state.lastFrame) state.lastFrame = now;
  const delta = now - state.lastFrame;
  state.lastFrame = now;

  const advance = delta * state.speed * DAY_MS * 0.02;
  const next = state.cursorMs + advance;

  if (next >= state.endMs) {
    renderTo(state.endMs);
    stopPlayback();
    return;
  }

  renderTo(next);
  state.raf = requestAnimationFrame(tick);
}

function startPlayback() {
  if (!state.events.length) return;
  if (state.cursorMs >= state.endMs) {
    rebuildTo(START_MS);
  }
  state.playing = true;
  state.lastFrame = 0;
  setPlayUi(true);
  state.raf = requestAnimationFrame(tick);
}

async function loadDataset(mode) {
  stopPlayback();
  const config = DATASETS[mode];
  state.mode = mode;

  const res = await fetch(config.url);
  if (!res.ok) throw new Error(`データ取得に失敗しました (${res.status})`);
  const data = await res.json();
  state.events = data.events || [];
  state.endMs = state.events.length
    ? Math.max(state.events[state.events.length - 1].t, Date.now())
    : Date.now();

  const endDate = dateFmt.format(new Date(state.endMs)).replace(/\//g, ".");
  els.endLabel.textContent = endDate;

  map.fitBounds(config.bounds, { padding: [40, 40] });
  rebuildTo(START_MS);
  updateStats();
}

els.play.addEventListener("click", () => {
  if (state.playing) stopPlayback();
  else startPlayback();
});

els.reset.addEventListener("click", () => {
  stopPlayback();
  rebuildTo(START_MS);
});

function setActiveButtons(buttons, attr, value) {
  for (const btn of buttons) {
    const active = btn.dataset[attr] === value;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
}

for (const btn of els.speedBtns) {
  btn.addEventListener("click", () => {
    state.speed = Number(btn.dataset.speed);
    setActiveButtons(els.speedBtns, "speed", btn.dataset.speed);
  });
}

for (const btn of els.modeBtns) {
  btn.addEventListener("click", async () => {
    if (btn.dataset.mode === state.mode) return;
    setActiveButtons(els.modeBtns, "mode", btn.dataset.mode);
    try {
      await loadDataset(btn.dataset.mode);
    } catch (err) {
      console.error(err);
      els.clockDate.textContent = "読込失敗";
    }
  });
}

els.timeline.addEventListener("input", () => {
  stopPlayback();
  const ratio = Number(els.timeline.value) / 1000;
  const ms = START_MS + (state.endMs - START_MS) * ratio;
  rebuildTo(ms);
});

window.addEventListener("resize", () => {
  map.invalidateSize();
});

loadDataset("kyushu")
  .then(() => {
    // Auto-start after a short beat so the first viewport settles.
    window.setTimeout(() => startPlayback(), 900);
  })
  .catch((err) => {
    console.error(err);
    els.clockDate.textContent = "読込失敗";
    els.clockTime.textContent = "データを確認してください";
  });
