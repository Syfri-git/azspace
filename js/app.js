/* ══════════════════════════════════════════════════════
   Arnaud & Zoey Space — app.js
   Main application logic
══════════════════════════════════════════════════════ */

/* ─── WMO Weather Code → description + emoji ────────── */
const WMO = {
  0:  { d: 'Clear sky',         e: '☀️' },
  1:  { d: 'Mainly clear',      e: '🌤️' },
  2:  { d: 'Partly cloudy',     e: '⛅' },
  3:  { d: 'Overcast',          e: '☁️' },
  45: { d: 'Foggy',             e: '🌫️' },
  48: { d: 'Icy fog',           e: '🌫️' },
  51: { d: 'Light drizzle',     e: '🌦️' },
  53: { d: 'Drizzle',           e: '🌦️' },
  55: { d: 'Heavy drizzle',     e: '🌧️' },
  61: { d: 'Light rain',        e: '🌧️' },
  63: { d: 'Rain',              e: '🌧️' },
  65: { d: 'Heavy rain',        e: '🌧️' },
  71: { d: 'Light snow',        e: '🌨️' },
  73: { d: 'Snow',              e: '🌨️' },
  75: { d: 'Heavy snow',        e: '❄️' },
  77: { d: 'Snow grains',       e: '❄️' },
  80: { d: 'Light showers',     e: '🌦️' },
  81: { d: 'Showers',           e: '🌧️' },
  82: { d: 'Heavy showers',     e: '⛈️' },
  85: { d: 'Snow showers',      e: '🌨️' },
  86: { d: 'Heavy snow showers',e: '❄️' },
  95: { d: 'Thunderstorm',      e: '⛈️' },
  96: { d: 'Thunderstorm',      e: '⛈️' },
  99: { d: 'Thunderstorm',      e: '⛈️' },
};

/* ─── Utility: pad number ───────────────────────────── */
const pad = (n, len = 2) => String(n).padStart(len, '0');

/* ─── Utility: Haversine distance (km) ─────────────── */
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180)
    * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ─── Utility: Great-circle intermediate points ─────── */
function greatCirclePoints(lat1, lon1, lat2, lon2, n = 120) {
  const toR = d => d * Math.PI / 180;
  const toD = r => r * 180 / Math.PI;
  const φ1 = toR(lat1), λ1 = toR(lon1);
  const φ2 = toR(lat2), λ2 = toR(lon2);

  const d = 2 * Math.asin(Math.sqrt(
    Math.sin((φ2 - φ1) / 2) ** 2
    + Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2
  ));

  if (d === 0) return [[lat1, lon1]];

  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
    const z = A * Math.sin(φ1) + B * Math.sin(φ2);
    pts.push([toD(Math.atan2(z, Math.sqrt(x * x + y * y))), toD(Math.atan2(y, x))]);
  }
  return pts;
}

/* ─── Utility: format duration ─────────────────────── */
function durationParts(ms) {
  if (ms < 0) ms = 0;
  const totalSeconds = Math.floor(ms / 1000);
  const days    = Math.floor(totalSeconds / 86400);
  const hours   = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

/* ══════════════════════════════════════════════════════
   STARS CANVAS
══════════════════════════════════════════════════════ */
function initStars() {
  const canvas = document.getElementById('stars-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const resize = () => {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  // Create star objects (position stored as fraction 0–1)
  const COUNT = 200;
  const stars = Array.from({ length: COUNT }, () => ({
    x:      Math.random(),
    y:      Math.random(),
    r:      Math.random() * 1.4 + 0.2,
    base:   Math.random() * 0.55 + 0.08,
    phase:  Math.random() * Math.PI * 2,
    speed:  Math.random() * 0.6 + 0.2,
    purple: Math.random() > 0.5,
  }));

  let t = 0;
  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    t += 0.012;
    stars.forEach(s => {
      const opacity = s.base * (0.55 + 0.45 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = opacity;
      ctx.fillStyle = s.purple ? '#c4b5fd' : '#93c5fd';
      ctx.beginPath();
      ctx.arc(s.x * canvas.width, s.y * canvas.height, s.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(animate);
  };
  animate();
}

/* ══════════════════════════════════════════════════════
   NAVIGATION
══════════════════════════════════════════════════════ */
function initNavigation() {
  // Smooth scroll for sidebar links
  document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) target.scrollIntoView({ behavior: 'smooth' });
      // Close mobile overlay
      closeMobileMenu();
    });
  });

  // Active state via IntersectionObserver
  const sections = document.querySelectorAll('.section');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        document.querySelectorAll('.nav-link').forEach(l => {
          l.classList.toggle('active', l.dataset.section === id);
        });
      }
    });
  }, { rootMargin: '-20% 0px -75% 0px', threshold: 0 });

  sections.forEach(s => observer.observe(s));

  // Mobile hamburger
  const hamburger = document.getElementById('hamburger');
  const overlay   = document.getElementById('mobile-overlay');
  if (hamburger && overlay) {
    hamburger.addEventListener('click', () => {
      const open = overlay.classList.toggle('open');
      hamburger.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', open);
      overlay.setAttribute('aria-hidden', !open);
      // Show/hide as flex
      overlay.style.display = open ? 'flex' : 'none';
      // Force reflow for transition
      if (open) { overlay.offsetHeight; overlay.style.opacity = '1'; }
    });
  }
}

function closeMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const overlay   = document.getElementById('mobile-overlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  overlay.style.opacity = '0';
  setTimeout(() => { if (!overlay.classList.contains('open')) overlay.style.display = 'none'; }, 300);
  if (hamburger) {
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  }
  if (overlay) overlay.setAttribute('aria-hidden', 'true');
}

/* ══════════════════════════════════════════════════════
   TIMERS
══════════════════════════════════════════════════════ */
let prevSec = -1;

function initTimers(cfg) {
  const togetherSince = new Date(cfg.dates.together_since);
  const nextMeeting   = new Date(cfg.dates.next_meeting);
  const meetingLabel  = cfg.dates.next_meeting_label || 'Until we meet again';

  document.getElementById('meeting-label').textContent = meetingLabel;

  function tick() {
    const now = Date.now();

    // Together counter
    const t = durationParts(now - togetherSince.getTime());
    document.getElementById('t-days').textContent  = t.days;
    document.getElementById('t-hours').textContent = pad(t.hours);
    document.getElementById('t-min').textContent   = pad(t.minutes);
    setVal('t-sec', pad(t.seconds));

    // Meeting countdown
    const diff = nextMeeting.getTime() - now;
    if (diff > 0) {
      const m = durationParts(diff);
      document.getElementById('m-days').textContent  = m.days;
      document.getElementById('m-hours').textContent = pad(m.hours);
      document.getElementById('m-min').textContent   = pad(m.minutes);
      setVal('m-sec', pad(m.seconds));
    } else {
      // Meeting date passed — show celebration
      ['m-days','m-hours','m-min','m-sec'].forEach(id => {
        document.getElementById(id).textContent = '🎉';
      });
      document.getElementById('meeting-label').textContent = 'You are together! 🎉';
    }
  }

  tick();
  setInterval(tick, 1000);
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.textContent !== val) {
    el.textContent = val;
    el.classList.remove('flash');
    void el.offsetWidth; // reflow
    el.classList.add('flash');
  }
}

/* ══════════════════════════════════════════════════════
   TIMELINE
══════════════════════════════════════════════════════ */
function renderTimeline(events) {
  const container = document.getElementById('timeline');
  if (!container || !events?.length) return;

  container.innerHTML = events.map((ev, i) => {
    const side    = i % 2 === 0 ? '' : 'tl-right';
    const hl      = ev.highlight  ? 'tl-highlight' : '';
    const upcoming= ev.upcoming   ? 'tl-upcoming'  : '';
    const emoji   = ev.emoji || '♡';
    return `
      <div class="tl-item ${side} ${hl} ${upcoming}" data-emoji="${emoji}">
        <div class="tl-card">
          <p class="tl-date">${ev.date}</p>
          <h4 class="tl-title">${ev.title}</h4>
          <p class="tl-desc">${ev.description}</p>
        </div>
      </div>`;
  }).join('');

  // Staggered reveal
  const items = container.querySelectorAll('.tl-item');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('tl-revealed');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });
  items.forEach(item => obs.observe(item));
}

/* ══════════════════════════════════════════════════════
   GALLERY
══════════════════════════════════════════════════════ */
function renderGallery(data) {
  const container = document.getElementById('gallery-container');
  if (!container || !data?.images?.length) return;

  container.innerHTML = data.images.map(img => `
    <div class="gallery-item">
      <img src="${img.src}" alt="${img.alt || ''}" loading="lazy" />
      <div class="gallery-overlay">
        <span class="gallery-caption">${img.caption || ''}</span>
      </div>
    </div>
  `).join('');
}

/* ══════════════════════════════════════════════════════
   MAP
══════════════════════════════════════════════════════ */
function initMap(cfg) {
  const p1 = cfg.couple.person1;
  const p2 = cfg.couple.person2;

  // Distance
  const km = haversine(p1.lat, p1.lon, p2.lat, p2.lon);
  const el = document.getElementById('distance-text');
  if (el) el.textContent =
    `${Math.round(km).toLocaleString()} km apart — `
    + `${Math.round(km * 0.621371).toLocaleString()} miles`;

  // Create map
  const map = L.map('map', {
    zoomControl: true,
    scrollWheelZoom: false,
  });

  // Dark tile layer (CartoDB Dark Matter)
  L.tileLayer(
    'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19,
    }
  ).addTo(map);

  // Great-circle geodesic line
  const gcPoints = greatCirclePoints(p1.lat, p1.lon, p2.lat, p2.lon, 150);
  L.polyline(gcPoints, {
    color: '#a78bfa',
    weight: 2.2,
    opacity: 0.72,
    dashArray: '6 4',
    lineCap: 'round',
  }).addTo(map);

  // Helper to create a custom DivIcon marker
  function makeMarker(person) {
    const icon = L.divIcon({
      html: `
        <div class="map-marker">
          <div class="marker-inner">${person.flag}</div>
          <div class="marker-ring"></div>
          <div class="marker-label">${person.name}</div>
        </div>`,
      className: '',
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      popupAnchor: [0, -28],
    });
    return L.marker([person.lat, person.lon], { icon })
      .bindPopup(`
        <div style="font-family:'Nunito',sans-serif; font-size:.85rem; color:#eae6f8; background:#1d2040; border:none; padding:4px 8px; border-radius:8px;">
          <strong>${person.flag} ${person.name}</strong><br/>
          <span style="color:#8b87b8">${person.location}</span>
        </div>`,
        {
          className: 'custom-popup',
          closeButton: false,
          maxWidth: 160,
        }
      );
  }

  makeMarker(p1).addTo(map);
  makeMarker(p2).addTo(map);

  // Fit bounds with padding
  map.fitBounds(
    [[p1.lat, p1.lon], [p2.lat, p2.lon]],
    { padding: [60, 60] }
  );

  // Custom popup style injection
  const style = document.createElement('style');
  style.textContent = `
    .custom-popup .leaflet-popup-content-wrapper,
    .custom-popup .leaflet-popup-tip {
      background: #1d2040;
      border: 1px solid rgba(139,92,246,.3);
      color: #eae6f8;
      box-shadow: 0 4px 20px rgba(0,0,0,.5);
    }
    .leaflet-popup-content { margin: 8px 12px; }
  `;
  document.head.appendChild(style);
}

/* ══════════════════════════════════════════════════════
   WORLD CARDS (Time + Weather)
══════════════════════════════════════════════════════ */
async function fetchWeather(lat, lon) {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?`
      + `latitude=${lat}&longitude=${lon}`
      + `&current=temperature_2m,weathercode`
      + `&timezone=auto`;
    const res  = await fetch(url);
    const data = await res.json();
    return data.current;
  } catch {
    return null;
  }
}

function buildWorldCard(person, index) {
  const el = document.createElement('div');
  el.className = `world-card wc-${index + 1}`;
  el.dataset.tz = person.timezone;
  el.innerHTML = `
    <div class="wc-location">
      <span class="wc-flag">${person.flag}</span>
      <div class="wc-name-wrap">
        <span class="wc-name">${person.name}</span>
        <span class="wc-place">${person.location}</span>
      </div>
    </div>
    <div class="wc-time" id="wc-time-${index}">--:--:--</div>
    <div class="wc-date" id="wc-date-${index}">Loading…</div>
    <div class="wc-weather" id="wc-weather-${index}">
      <span class="wc-loading">Fetching weather…</span>
    </div>`;
  return el;
}

async function initWorldCards(cfg) {
  const container = document.getElementById('world-cards');
  if (!container) return;

  const people = [cfg.couple.person1, cfg.couple.person2];

  people.forEach((p, i) => {
    container.appendChild(buildWorldCard(p, i));
  });

  // Update clocks every second
  function updateClocks() {
    people.forEach((p, i) => {
      const now  = new Date();
      const opts = { timeZone: p.timezone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
      const dOpts= { timeZone: p.timezone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      const timeEl = document.getElementById(`wc-time-${i}`);
      const dateEl = document.getElementById(`wc-date-${i}`);
      if (timeEl) timeEl.textContent = now.toLocaleTimeString('en-GB', opts);
      if (dateEl) dateEl.textContent = now.toLocaleDateString('en-US', dOpts);
    });
  }
  updateClocks();
  setInterval(updateClocks, 1000);

  // Fetch weather for both
  const weatherResults = await Promise.all(
    people.map(p => fetchWeather(p.lat, p.lon))
  );

  weatherResults.forEach((w, i) => {
    const weatherEl = document.getElementById(`wc-weather-${i}`);
    if (!weatherEl) return;
    if (!w) {
      weatherEl.innerHTML = '<span class="wc-loading">Weather unavailable</span>';
      return;
    }
    const code = w.weathercode ?? 0;
    const info = WMO[code] || WMO[0];
    const temp = Math.round(w.temperature_2m ?? 0);
    weatherEl.innerHTML = `
      <span class="wc-weather-icon">${info.e}</span>
      <div class="wc-weather-info">
        <div class="wc-temp">${temp}°C</div>
        <div class="wc-desc">${info.d}</div>
      </div>`;
  });
}

/* ══════════════════════════════════════════════════════
   REVEAL ANIMATIONS (section content)
══════════════════════════════════════════════════════ */
function initRevealObserver() {
  const targets = document.querySelectorAll('.reveal-target');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('revealed');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.06 });
  targets.forEach(t => obs.observe(t));
}

/* ══════════════════════════════════════════════════════
   DATA LOADERS
══════════════════════════════════════════════════════ */

// Inline fallback data (used when JSON can't be fetched, e.g. file:// protocol)
const FALLBACK = {
  config: {
    couple: {
      person1: { name:'Arnaud', location:'Nice, France',    lat:43.7102, lon:7.2620,    timezone:'Europe/Paris',   flag:'🇫🇷', color:'#6366f1' },
      person2: { name:'Zoey',   location:'Beijing, China',  lat:39.9042, lon:116.4074,  timezone:'Asia/Shanghai',  flag:'🇨🇳', color:'#a855f7' }
    },
    dates: { together_since:'2024-01-01T00:00:00', next_meeting:'2026-12-25T00:00:00', next_meeting_label:'Until we meet again ✈️' },
    site:  { title:'Arnaud & Zoey Space', tagline:'A love story written across continents' }
  },
  timeline: [
    { date:'January 2024',  title:'The Beginning',       description:'The day our story began. Two hearts found each other across the world.', emoji:'💫', highlight:true },
    { date:'February 2024', title:'First Conversation',  description:'We talked for hours, discovering how perfectly our worlds fit together.', emoji:'💬' },
    { date:'To Be Written', title:'The Next Chapter',    description:'Our story is still being written, one day at a time…',                   emoji:'✨', upcoming:true }
  ],
  gallery: {
    images: Array.from({length:9}, (_,i) => ({
      src: `https://picsum.photos/seed/couple${i+1}/400/${300 + i*40}`,
      alt: 'A beautiful memory',
      caption: 'Add your caption here'
    }))
  }
};

async function loadJSON(path, fallback) {
  try {
    const r = await fetch(path);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch {
    console.warn(`Could not load ${path}, using fallback.`);
    return fallback;
  }
}

/* ══════════════════════════════════════════════════════
   MAIN INIT
══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  // 1. Stars (runs immediately — visual first)
  initStars();

  // 2. Navigation
  initNavigation();

  // 3. Reveal observer
  initRevealObserver();

  // 4. Load all data in parallel
  const [cfg, timeline, gallery] = await Promise.all([
    loadJSON('data/config.json',   FALLBACK.config),
    loadJSON('data/timeline.json', FALLBACK.timeline),
    loadJSON('data/gallery.json',  FALLBACK.gallery),
  ]);

  // 5. Apply config-driven text overrides
  const title = cfg.site?.title;
  if (title) document.title = title;
  const n1El = document.getElementById('home-name1');
  const n2El = document.getElementById('home-name2');
  const tagEl = document.getElementById('home-tagline');
  if (n1El) n1El.textContent = cfg.couple.person1.name;
  if (n2El) n2El.textContent = cfg.couple.person2.name;
  if (tagEl) tagEl.textContent = cfg.site?.tagline || '';

  // 6. Timers
  initTimers(cfg);

  // 7. Timeline
  renderTimeline(timeline);

  // 8. Gallery
  renderGallery(gallery);

  // 9. Map (Leaflet must be loaded)
  if (typeof L !== 'undefined') {
    initMap(cfg);
  } else {
    console.warn('Leaflet not loaded — map disabled.');
  }

  // 10. World cards (time + weather)
  await initWorldCards(cfg);
});