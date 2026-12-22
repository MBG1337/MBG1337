import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_400_PATH = path.join(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2',
);
const FONT_700_PATH = path.join(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2',
);

const FONT_FAMILY = 'JetBrains Mono';

// 5x7 pixel font for header name (supports A-Z, 0-9, -, _, ., space)
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

// Fallback simple line icons for brands not included in simple-icons (e.g., LinkedIn)
const FALLBACK_ICONS = {
  linkedin: {
    type: 'stroke',
    body: '<rect x="3" y="3" width="18" height="18" rx="3" stroke-width="1.9"/><line x1="8" y1="11" x2="8" y2="16.5" stroke-width="1.9"/><circle cx="8" cy="7.8" r="1.1" fill="currentColor" stroke="none"/><path d="M12 16.5v-3.2a2.2 2.2 0 0 1 4.4 0v3.2" stroke-width="1.9"/><line x1="12" y1="11" x2="12" y2="16.5" stroke-width="1.9"/>',
  },
  mail: {
    type: 'stroke',
    body: '<rect x="3" y="5" width="18" height="14" rx="2" stroke-width="1.9"/><path d="M3 7l9 6 9-6" stroke-width="1.9"/>',
  },
  globe: {
    type: 'stroke',
    body: '<circle cx="12" cy="12" r="9" stroke-width="1.9"/><ellipse cx="12" cy="12" rx="4" ry="9" stroke-width="1.6"/><line x1="3" y1="12" x2="21" y2="12" stroke-width="1.6"/>',
  },
  code: {
    type: 'stroke',
    body: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14" stroke-width="1.9"/>',
  },
};

const ICON_ALIASES = {
  cpp: 'cplusplus',
  'c++': 'cplusplus',
  nextjs: 'nextdotjs',
  nodejs: 'nodedotjs',
  tailwind: 'tailwindcss',
  twitter: 'x',
  email: 'gmail',
};

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function fmt(n) {
  return Math.round(n * 100) / 100;
}

function fmtInt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function seededRng(seedStr) {
  const hash = crypto.createHash('sha256').update(String(seedStr)).digest();
  let state = hash.readUInt32LE(0) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function shortHash(text) {
  return crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 7);
}

function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function formatMonthDay(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatMonth(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(usedWords).join(' ');
  if (remaining) {
    if (remaining.length > maxChars) {
      lines.push(`${remaining.slice(0, maxChars - 1).trimEnd()}…`);
    } else {
      lines.push(remaining);
    }
  }
  return lines.slice(0, maxLines);
}

function roundedRectTag(x, y, w, h, r, extra = '') {
  return `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="${fmt(r)}"${extra} />`;
}

function getIconMarkup(slug, color, size, x = 0, y = 0) {
  const raw = String(slug || '').toLowerCase().trim();
  const key = ICON_ALIASES[raw] || raw;
  const exportName = `si${key.charAt(0).toUpperCase()}${key.slice(1)}`;
  const siIcon = simpleIcons[exportName];
  if (siIcon && siIcon.path) {
    const scale = fmt(size / 24);
    return `<g transform="translate(${fmt(x)}, ${fmt(y)}) scale(${scale})"><path fill="${color}" d="${siIcon.path}"/></g>`;
  }
  const fb = FALLBACK_ICONS[key] || FALLBACK_ICONS.code;
  const scale = fmt(size / 24);
  const body = fb.body.replaceAll('currentColor', color);
  return `<g transform="translate(${fmt(x)}, ${fmt(y)}) scale(${scale})" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}

// Compute largest-remainder percentages summing to exact 100
function allocateHundred(items) {
  const total = items.reduce((sum, item) => sum + item.size, 0);
  if (total <= 0) return [];
  const raw = items.map((item, idx) => {
    const exact = (item.size / total) * 100;
    const base = Math.floor(exact);
    return { ...item, idx, exact, pct: base, rem: exact - base };
  });
  let remaining = 100 - raw.reduce((s, r) => s + r.pct, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem || a.idx - b.idx);
  for (let i = 0; i < byRem.length && remaining > 0; i += 1) {
    byRem[i].pct += 1;
    remaining -= 1;
  }
  return raw;
}

// Build deterministic sample data clearly flagged as sample: true
function buildSampleData(username) {
  const rng = seededRng(`sample-${username}`);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 364);
  // Align to Sunday start just like GitHub contribution calendars
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const weeks = [];
  const cursor = new Date(start);
  let totalContributions = 0;
  let dayIdx = 0;

  while (cursor <= today) {
    const week = [];
    for (let wd = 0; wd < 7; wd += 1) {
      if (cursor > today) break;
      const dateStr = cursor.toISOString().slice(0, 10);
      // Create realistic clusters including one crisp 18-day sample streak
      const inStreak = dayIdx >= 285 && dayIdx <= 302;
      const inCurrent = dayIdx >= 359;
      let count = 0;
      if (inStreak) {
        count = 2 + Math.floor(rng() * 8);
      } else if (inCurrent) {
        count = 1 + Math.floor(rng() * 5);
      } else {
        const wave = Math.sin(dayIdx / 19) * 0.25 + 0.52;
        if (rng() < wave) {
          const r = rng();
          count = r < 0.45 ? 1 + Math.floor(rng() * 2) : r < 0.8 ? 3 + Math.floor(rng() * 4) : 7 + Math.floor(rng() * 7);
        }
      }
      const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 8 ? 3 : 4;
      totalContributions += count;
      week.push({ date: dateStr, count, level, weekday: wd });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      dayIdx += 1;
    }
    if (week.length > 0) weeks.push(week);
  }

  return {
    sample: true,
    user: {
      login: username,
      name: username,
      followers: 10,
    },
    stats: {
      commits: 420,
      prs: 28,
      issues: 14,
      stars: 16,
      repos: 18,
      forks: 4,
      followers: 10,
    },
    languages: [
      { name: 'TypeScript', size: 380000 },
      { name: 'PHP', size: 230000 },
      { name: 'Rust', size: 150000 },
      { name: 'CSS', size: 110000 },
      { name: 'JavaScript', size: 90000 },
      { name: 'Lua', size: 40000 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
  };
}

function computeStreaks(weeks) {
  const days = weeks.flat().sort((a, b) => a.date.localeCompare(b.date));
  if (days.length === 0) {
    return {
      days: [],
      total: 0,
      rangeStart: '',
      rangeEnd: '',
      longest: { length: 0, start: '', end: '', dates: new Set() },
      current: { length: 0, start: '', end: '' },
    };
  }

  let total = 0;
  let runLen = 0;
  let runStartIdx = 0;
  let bestLen = 0;
  let bestStartIdx = 0;
  let bestEndIdx = 0;

  for (let i = 0; i < days.length; i += 1) {
    const c = days[i].count || 0;
    total += c;
    if (c > 0) {
      if (runLen === 0) runStartIdx = i;
      runLen += 1;
      if (runLen > bestLen) {
        bestLen = runLen;
        bestStartIdx = runStartIdx;
        bestEndIdx = i;
      }
    } else {
      runLen = 0;
    }
  }

  const bestDates = new Set();
  const bestOrderedDates = [];
  if (bestLen > 0) {
    for (let i = bestStartIdx; i <= bestEndIdx; i += 1) {
      bestDates.add(days[i].date);
      bestOrderedDates.push(days[i].date);
    }
  }

  // Current streak: allow today to be 0 if yesterday was active (GitHub convention)
  let endPtr = days.length - 1;
  if (endPtr >= 0 && (days[endPtr].count || 0) === 0 && endPtr > 0 && (days[endPtr - 1].count || 0) > 0) {
    endPtr -= 1;
  }
  let currLen = 0;
  let currStart = '';
  let currEnd = '';
  if (endPtr >= 0 && (days[endPtr].count || 0) > 0) {
    currEnd = days[endPtr].date;
    let p = endPtr;
    while (p >= 0 && (days[p].count || 0) > 0) {
      currStart = days[p].date;
      currLen += 1;
      p -= 1;
    }
  }

  return {
    days,
    total,
    rangeStart: days[0].date,
    rangeEnd: days[days.length - 1].date,
    longest: {
      length: bestLen,
      start: bestLen > 0 ? days[bestStartIdx].date : '',
      end: bestLen > 0 ? days[bestEndIdx].date : '',
      dates: bestDates,
      orderedDates: bestOrderedDates,
    },
    current: {
      length: currLen,
      start: currStart,
      end: currEnd,
    },
  };
}

// Read photo with sharp, crop to face, mask plain/blue background, quantize into 40x40 x 7 shades
async function buildPortraitGrid(photoPath, crop = {}) {
  const GRID = 40;
  const fullPath = path.resolve(ROOT, photoPath);
  const src = sharp(fullPath).toColourspace('srgb');
  const meta = await src.metadata();
  const w = meta.width || 1;
  const h = meta.height || 1;

  const cropSizeRatio = Math.min(1, Math.max(0.2, crop.size ?? 0.72));
  const side = Math.round(Math.min(w, h) * cropSizeRatio);
  const left = Math.max(0, Math.min(w - side, Math.round(w * (crop.x ?? (1 - cropSizeRatio) / 2))));
  const top = Math.max(0, Math.min(h - side, Math.round(h * (crop.y ?? 0.04))));

  // Crop at full resolution, gently sharpen to preserve brows/smirk/cube edges, then resize to 40x40
  const { data, info } = await sharp(fullPath)
    .toColourspace('srgb')
    .extract({ left, top, width: side, height: side })
    .sharpen({ sigma: 1.2 })
    .resize(GRID, GRID, { kernel: sharp.kernel.mitchell })
    .removeAlpha()
    .raw({ depth: 'uchar' })
    .toBuffer({ resolveWithObject: true });

  const ch = info.channels;
  const pixels = [];
  for (let i = 0; i < GRID * GRID; i += 1) {
    const r = data[i * ch];
    const g = data[i * ch + 1];
    const b = data[i * ch + 2];
    pixels.push({ r, g, b });
  }

  // Flood-fill background detection from outer border edges (top + sides)
  const isBg = new Uint8Array(GRID * GRID);
  const colorDist = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);

  // Sample top border to distinguish cool cyan-blue forest/sky from plain solid backgrounds
  const borderSamples = [];
  for (let x = 0; x < GRID; x += 1) borderSamples.push(pixels[x]);
  for (let y = 0; y < Math.floor(GRID * 0.55); y += 1) {
    borderSamples.push(pixels[y * GRID]);
    borderSamples.push(pixels[y * GRID + (GRID - 1)]);
  }
  const avgBorder = borderSamples.reduce(
    (acc, p) => ({ r: acc.r + p.r, g: acc.g + p.g, b: acc.b + p.b }),
    { r: 0, g: 0, b: 0 },
  );
  avgBorder.r /= borderSamples.length;
  avgBorder.g /= borderSamples.length;
  avgBorder.b /= borderSamples.length;

  // Cyan/teal forest sky always has g substantially above r (e.g. sky/trees: g-r >= 10),
  // whereas dark maroon/purple cheeks (r > g) and indigo scarf (g - r ≈ 2) stay protected!
  const borderCyan = avgBorder.g > avgBorder.r + 4 && avgBorder.b > avgBorder.g;

  const looksLikeBg = (p, x, y) => {
    if (borderCyan) {
      const isCyanTree = p.b > p.g && p.g >= p.r + 4 && p.b > 22;
      const isDarkSky = p.r < 34 && p.g >= p.r + 3 && p.b >= p.g + 5 && p.b < 90;
      const isLeftTrunk = x <= 2 && p.r < 35 && p.g < 35 && p.b < 45;
      const isGrass = y >= 28 && p.g > p.r + 5 && p.g >= p.b - 10;
      return isCyanTree || isDarkSky || isLeftTrunk || isGrass;
    }
    return colorDist(p, avgBorder) < 34;
  };

  const queue = [];
  const push = (x, y) => {
    if (x < 0 || x >= GRID || y < 0 || y >= GRID) return;
    const idx = y * GRID + x;
    if (isBg[idx]) return;
    if (looksLikeBg(pixels[idx], x, y)) {
      isBg[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < GRID; x += 1) {
    push(x, 0);
    push(x, 1);
  }
  for (let y = 0; y < GRID; y += 1) {
    push(0, y);
    push(GRID - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const x = idx % GRID;
    const y = Math.floor(idx / GRID);
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }

  // Keep only the largest connected foreground component(s) via 4-connectivity (drops stray tree specks)
  const visited = new Uint8Array(GRID * GRID);
  const components = [];
  for (let i = 0; i < GRID * GRID; i += 1) {
    if (isBg[i] || visited[i]) continue;
    const comp = [];
    const stack = [i];
    visited[i] = 1;
    while (stack.length > 0) {
      const cur = stack.pop();
      comp.push(cur);
      const cx = cur % GRID;
      const cy = Math.floor(cur / GRID);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
        const ni = ny * GRID + nx;
        if (!isBg[ni] && !visited[ni]) {
          visited[ni] = 1;
          stack.push(ni);
        }
      }
    }
    components.push(comp);
  }
  components.sort((a, b) => b.length - a.length);
  for (let c = 1; c < components.length; c += 1) {
    if (components[c].length < 25) {
      for (const idx of components[c]) isBg[idx] = 1;
    }
  }

  // Blend standard luminance with max channel + gamma 0.62 so bandana, eyes, pupils, brows, 3D cube corner & smirk all stay distinct!
  const fgLums = [];
  const rawLum = new Float32Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i += 1) {
    const { r, g, b } = pixels[i];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const mx = Math.max(r, g, b);
    rawLum[i] = 0.55 * l + 0.45 * mx;
    if (!isBg[i]) fgLums.push(rawLum[i]);
  }
  fgLums.sort((a, b) => a - b);
  const pLow = fgLums[Math.floor(fgLums.length * 0.02)] ?? 0;
  const pHigh = fgLums[Math.floor(fgLums.length * 0.98)] ?? 255;
  const span = Math.max(12, pHigh - pLow);

  const grid = new Int8Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i += 1) {
    if (isBg[i]) {
      grid[i] = -1;
      continue;
    }
    const norm = Math.max(0, Math.min(1, (rawLum[i] - pLow) / span));
    const curved = Math.pow(norm, 0.62);
    grid[i] = Math.min(6, Math.max(0, Math.floor(curved * 7)));
  }

  return { size: GRID, cells: grid };
}

// Font subsetter helper per card
function createFontRegistry(font400Buf, font700Buf) {
  const cache = new Map();

  async function subset(buf, weight, text) {
    const unique = [...new Set([...String(text), ' '])].sort().join('');
    const key = `${weight}:${unique}`;
    if (cache.has(key)) return cache.get(key);
    const out = await subsetFont(buf, unique, { targetFormat: 'woff2' });
    const b64 = Buffer.from(out).toString('base64');
    cache.set(key, b64);
    return b64;
  }

  return {
    createCollector() {
      const reg = new Set([' ']);
      const bold = new Set([' ']);
      return {
        use(str, isBold = false) {
          for (const ch of String(str ?? '')) {
            if (isBold) bold.add(ch);
            else reg.add(ch);
          }
          return str;
        },
        async buildCss() {
          const rules = [];
          const regChars = [...reg].join('');
          const b400 = await subset(font400Buf, 400, regChars);
          rules.push(
            `@font-face{font-family:'${FONT_FAMILY}';font-style:normal;font-weight:400;font-display:block;src:url('data:font/woff2;base64,${b400}') format('woff2');}`,
          );
          if (bold.size > 1) {
            const boldChars = [...bold].join('');
            const b700 = await subset(font700Buf, 700, boldChars);
            rules.push(
              `@font-face{font-family:'${FONT_FAMILY}';font-style:normal;font-weight:700;font-display:block;src:url('data:font/woff2;base64,${b700}') format('woff2');}`,
            );
          }
          return rules.join('\n');
        },
      };
    },
  };
}

function wrapSvg({ width, height, title, css, body, fontsCss, bg, border }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style><![CDATA[
${fontsCss}
* { box-sizing: border-box; }
text { font-family: '${FONT_FAMILY}', ui-monospace, SFMono-Regular, Menlo, monospace; }
.bg { fill: ${bg}; }
.frame { fill: ${bg}; stroke: ${border}; stroke-width: 1.5; }
${css}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}
  ]]></style>
  <rect class="frame" x="0.75" y="0.75" width="${fmt(width - 1.5)}" height="${fmt(height - 1.5)}" rx="16" />
${body}
</svg>
`;
}

function renderBadge(text, x, y, t, fonts, anchor = 'end') {
  fonts.use(text, false);
  const w = Math.max(76, text.length * 6.8 + 18);
  const rx = anchor === 'end' ? x - w : x;
  return `
  <g>
    <rect x="${fmt(rx)}" y="${fmt(y)}" width="${fmt(w)}" height="22" rx="6" fill="${t.squares[0]}" stroke="${t.border}" stroke-width="1" />
    <rect x="${fmt(rx + 8)}" y="${fmt(y + 8)}" width="6" height="6" rx="1.5" fill="${t.squares[3]}" />
    <text x="${fmt(rx + 19)}" y="${fmt(y + 15)}" font-size="10.5" font-weight="400" fill="${t.secondary}">${esc(text)}</text>
  </g>`;
}

// ---------- CARD 1: HEADER (1280 x 420) ----------
async function renderHeaderCard(config, portrait, mode, t, fontReg) {
  const W = 1280;
  const H = 420;
  const CYCLE = 13;
  const fonts = fontReg.createCollector();
  const isDark = mode === 'dark';

  // Left: 40x40 portrait rounded squares
  const pSize = portrait.size;
  const pPitch = 8.5;
  const pSq = 6.9;
  const pRx = 1.7;
  const pTotal = (pSize - 1) * pPitch + pSq;
  const pOx = 40;
  const pOy = (H - pTotal) / 2;

  // Group empty background cells into 1 crisp static group + subtle frame
  let emptyRects = '';
  // Group foreground cells by (waveBucket 0..15, shade 0..6) for tiny file size + smooth diagonal ripple
  const buckets = Array.from({ length: 16 }, () => Array.from({ length: 7 }, () => ''));

  for (let y = 0; y < pSize; y += 1) {
    for (let x = 0; x < pSize; x += 1) {
      const val = portrait.cells[y * pSize + x];
      const cx = pOx + x * pPitch;
      const cy = pOy + y * pPitch;
      const rect = `<rect x="${fmt(cx)}" y="${fmt(cy)}" width="${pSq}" height="${pSq}" rx="${pRx}"/>`;
      if (val < 0) {
        emptyRects += rect;
      } else {
        // Light mode: dark luminance -> darkest crimson (index 6), bright -> lightest (index 0)
        // Dark mode: FLIPPED so dark luminance -> deepest shadow (0), bright glowing eyes/bandana -> brightest (6)
        const shadeIdx = isDark ? val : 6 - val;
        const wave = Math.min(15, Math.floor(((x + y) / ((pSize - 1) * 2)) * 16));
        buckets[wave][shadeIdx] += rect;
      }
    }
  }

  let portraitSvg = `<g fill="${t.squares[0]}" opacity="${isDark ? '0.68' : '0.62'}">${emptyRects}</g>`;
  let portraitCss = '';
  for (let w = 0; w < 16; w += 1) {
    const startPct = fmt(1 + w * 0.85);
    const fullPct = fmt(startPct + 3.2);
    const clearStart = fmt(88 + (w / 15) * 4);
    const clearEnd = fmt(clearStart + 3.2);
    portraitCss += `
.pw${w} { transform-box: fill-box; transform-origin: center; animation: pw-${w} ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes pw-${w} {
  0%, ${startPct}% { opacity: 0; transform: scale(0.45); }
  ${fullPct}%, ${clearStart}% { opacity: 1; transform: scale(1); }
  ${clearEnd}%, 100% { opacity: 0; transform: scale(0.45); }
}`;
    for (let s = 0; s < 7; s += 1) {
      if (!buckets[w][s]) continue;
      portraitSvg += `<g class="pw${w}" fill="${t.portrait[s]}">${buckets[w][s]}</g>`;
    }
  }

  // Right: 5x7 pixel font name grid
  const rawName = String(config.headerName || config.username || 'DEV').toUpperCase().slice(0, 8);
  const letterGrids = [...rawName].map((ch) => PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[' ']);
  const textCols = letterGrids.reduce((sum, g) => sum + g[0].length, 0) + Math.max(0, letterGrids.length - 1);
  const padX = 2;
  const padY = 1;
  const gridCols = textCols + padX * 2;
  const gridRows = 9;

  const rightX = 418;
  const rightW = W - rightX - 40;
  const gPitch = Math.min(18.5, rightW / gridCols);
  const gSq = gPitch * 0.82;
  const gRx = Math.max(2, gSq * 0.22);
  const gridW = (gridCols - 1) * gPitch + gSq;
  const gridH = (gridRows - 1) * gPitch + gSq;
  const gOx = rightX + (rightW - gridW) / 2;
  const gOy = 104;

  // Build bitmap lookup
  const nameMask = Array.from({ length: gridRows }, () => Array(gridCols).fill(false));
  let colPtr = padX;
  for (const glyph of letterGrids) {
    const gw = glyph[0].length;
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < gw; c += 1) {
        if (glyph[r][c] === '1') {
          nameMask[padY + r][colPtr + c] = true;
        }
      }
    }
    colPtr += gw + 1;
  }

  // Deterministic random contribution levels for initial state
  const rng = seededRng(`header-grid-${config.username}-${rawName}`);
  let nameGridSvg = '';
  let nameCss = '';
  const litColor = isDark ? t.squares[4] : t.squares[3];
  const litAlt = isDark ? t.squares[3] : t.squares[4];
  const sweepColor = t.sweep || (isDark ? '#DCF0FF' : '#7CC0FF');

  for (let c = 0; c < gridCols; c += 1) {
    const colFrac = c / Math.max(1, gridCols - 1);
    const tReveal = fmt(10 + colFrac * 15);
    const tRevealDone = fmt(tReveal + 3.2);
    const tSweep1 = fmt(30 + colFrac * 10);
    const tSweep1Peak = fmt(tSweep1 + 2.2);
    const tSweep1End = fmt(tSweep1 + 4.8);
    const tSweep2 = fmt(62 + colFrac * 10);
    const tSweep2Peak = fmt(tSweep2 + 2.2);
    const tSweep2End = fmt(tSweep2 + 4.8);
    const tClear = fmt(88 + colFrac * 4.5);
    const tClearEnd = fmt(tClear + 3);

    nameCss += `
.bgc${c} { animation: bgc-${c} ${CYCLE}s ease-out infinite; }
@keyframes bgc-${c} {
  0%, 4% { opacity: 0.92; }
  ${tReveal}% { opacity: 0.92; }
  ${tRevealDone}%, ${tClear}% { opacity: 0.16; }
  ${tClearEnd}%, 100% { opacity: 0; }
}
.nmc${c} { transform-box: fill-box; transform-origin: center; animation: nmc-${c} ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes nmc-${c} {
  0%, ${tReveal}% { opacity: 0; transform: scale(0.4); }
  ${tRevealDone}%, ${tClear}% { opacity: 1; transform: scale(1); }
  ${tClearEnd}%, 100% { opacity: 0; transform: scale(0.4); }
}
.swp${c} { animation: swp-${c} ${CYCLE}s ease-in-out infinite; opacity: 0; }
@keyframes swp-${c} {
  0%, ${tSweep1}% { opacity: 0; }
  ${tSweep1Peak}% { opacity: 0.85; }
  ${tSweep1End}%, ${tSweep2}% { opacity: 0; }
  ${tSweep2Peak}% { opacity: 0.6; }
  ${tSweep2End}%, 100% { opacity: 0; }
}`;
  }

  // Group cells by column so CSS keyframes stay super clean and SVG stays light
  for (let c = 0; c < gridCols; c += 1) {
    // Soft resting empty base grid behind everything
    let baseRects = '';
    const randByLevel = ['', '', '', '', ''];
    let litMain = '';
    let litAccent = '';
    for (let r = 0; r < gridRows; r += 1) {
      const cx = gOx + c * gPitch;
      const cy = gOy + r * gPitch;
      const rect = roundedRectTag(cx, cy, gSq, gSq, gRx);
      baseRects += rect;
      const rv = rng();
      const lvl = rv < 0.25 ? 0 : rv < 0.5 ? 1 : rv < 0.75 ? 2 : rv < 0.92 ? 3 : 4;
      randByLevel[lvl] += rect;
      if (nameMask[r][c]) {
        if (r === 1 || r === 2) litAccent += rect;
        else litMain += rect;
      }
    }
    nameGridSvg += `<g fill="${t.squares[0]}">${baseRects}</g>`;
    nameGridSvg += `<g class="bgc${c}" style="opacity:0">`;
    for (let lvl = 1; lvl <= 4; lvl += 1) {
      if (randByLevel[lvl]) nameGridSvg += `<g fill="${t.squares[lvl]}">${randByLevel[lvl]}</g>`;
    }
    nameGridSvg += `</g>`;
    if (litMain || litAccent) {
      nameGridSvg += `<g class="nmc${c}">`;
      if (litMain) nameGridSvg += `<g fill="${litColor}">${litMain}</g>`;
      if (litAccent) nameGridSvg += `<g fill="${litAlt}">${litAccent}</g>`;
      nameGridSvg += `</g>`;
      nameGridSvg += `<g class="swp${c}" fill="${sweepColor}">${litMain}${litAccent}</g>`;
    }
  }

  // Right text metadata
  const kicker = fonts.use(`// github.com/${config.username}`, false);
  const roleLines = wrapText(config.role, 58, 2);
  roleLines.forEach((l) => fonts.use(l, false));
  const loc = fonts.use(config.location, false);
  const legendLess = fonts.use('Less', false);
  const legendMore = fonts.use('More', false);

  const metaCss = `
.hfade { animation: hfade ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes hfade {
  0%, 16% { opacity: 0; transform: translateY(8px); }
  26%, 89% { opacity: 1; transform: translateY(0); }
  94%, 100% { opacity: 0; transform: translateY(6px); }
}`;

  const roleYStart = gOy + gridH + 40;
  const roleSvg = roleLines
    .map(
      (line, i) =>
        `<text x="${fmt(rightX)}" y="${fmt(roleYStart + i * 26)}" font-size="18" font-weight="400" fill="${t.text}">${esc(line)}</text>`,
    )
    .join('\n  ');

  const locY = roleYStart + roleLines.length * 26 + 18;
  // Crisp square location pin glyph
  const pinSvg = `<g transform="translate(${fmt(rightX)}, ${fmt(locY - 12)})" fill="${t.squares[3]}">
    <rect x="2" y="0" width="8" height="8" rx="2" />
    <rect x="4" y="2" width="4" height="4" rx="1" fill="${t.card}" />
    <rect x="4.5" y="8" width="3" height="3" rx="0.8" />
    <rect x="5" y="11" width="2" height="2" rx="0.5" opacity="0.7" />
  </g>`;

  // Mini 5-level legend on bottom right
  const legRight = W - 40;
  const legY = locY - 11;
  let legendSvg = `<text x="${fmt(legRight)}" y="${fmt(locY)}" text-anchor="end" font-size="11" fill="${t.secondary}">${esc(legendMore)}</text>`;
  const sqStart = legRight - 36 - 5 * 12;
  for (let i = 0; i < 5; i += 1) {
    legendSvg += `<rect x="${fmt(sqStart + i * 12)}" y="${fmt(legY)}" width="9" height="9" rx="2" fill="${t.squares[i]}" />`;
  }
  legendSvg += `<text x="${fmt(sqStart - 7)}" y="${fmt(locY)}" text-anchor="end" font-size="11" fill="${t.secondary}">${esc(legendLess)}</text>`;

  // Portrait subtle frame box
  const framePad = 8;
  const portraitFrame = `<rect x="${fmt(pOx - framePad)}" y="${fmt(pOy - framePad)}" width="${fmt(pTotal + framePad * 2)}" height="${fmt(pTotal + framePad * 2)}" rx="12" fill="none" stroke="${t.border}" stroke-width="1" />`;

  const body = `
  ${portraitFrame}
  <g>${portraitSvg}</g>

  <g class="hfade">
    <rect x="${fmt(rightX)}" y="56" width="8" height="8" rx="2" fill="${t.squares[3]}" />
    <text x="${fmt(rightX + 16)}" y="64" font-size="13" fill="${t.secondary}">${esc(kicker)}</text>
  </g>

  <rect x="${fmt(gOx - 10)}" y="${fmt(gOy - 10)}" width="${fmt(gridW + 20)}" height="${fmt(gridH + 20)}" rx="12" fill="none" stroke="${t.border}" stroke-width="1" opacity="0.8" />
  <g>${nameGridSvg}</g>

  <g class="hfade">
    ${roleSvg}
    ${pinSvg}
    <text x="${fmt(rightX + 20)}" y="${fmt(locY)}" font-size="14" fill="${t.secondary}">${esc(loc)}</text>
    ${legendSvg}
  </g>`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — ${config.role}`,
    css: portraitCss + nameCss + metaCss,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 2: ABOUT / LATEST COMMITS (git log --graph) ----------
async function renderAboutCard(config, data, mode, t, fontReg) {
  const W = 1280;
  const liveCommits = Array.isArray(data?.recentCommits) && data.recentCommits.length > 0 ? data.recentCommits : null;
  const entries = (liveCommits || config.about || []).slice(0, 6);
  const rowH = 54;
  const topPad = 68;
  const H = topPad + entries.length * rowH + 24;
  const CYCLE = 12;
  const fonts = fontReg.createCollector();

  const headerTitle = fonts.use('git log --graph --oneline', true);
  const headerMeta = fonts.use(
    liveCommits ? `${entries.length} latest commits · live` : `${entries.length} commits · main`,
    false,
  );

  const lineX = 56;
  const lineY1 = topPad + 16;
  const lineY2 = topPad + (entries.length - 1) * rowH + 16;
  const lineLen = Math.max(10, lineY2 - lineY1);

  let css = `
.gline { stroke-dasharray: ${fmt(lineLen)}; stroke-dashoffset: 0; animation: gline ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes gline {
  0%, 3% { stroke-dashoffset: ${fmt(lineLen)}; }
  22%, 88% { stroke-dashoffset: 0; }
  94%, 100% { stroke-dashoffset: ${fmt(lineLen)}; }
}`;

  let rowsSvg = `<line class="gline" x1="${lineX}" y1="${lineY1}" x2="${lineX}" y2="${lineY2}" stroke="${t.squares[2]}" stroke-width="2.5" stroke-linecap="round" />`;

  entries.forEach((entry, i) => {
    const cy = topPad + i * rowH + 16;
    const hash = entry.sha ? String(entry.sha).slice(0, 7) : shortHash(`${entry.message}|${entry.date}`);
    const isHead = i === 0;
    const repoPrefix = entry.repo ? `${entry.repo}: ` : '';
    const maxMsgLen = isHead ? 62 : 76;
    const rawCombined = `${repoPrefix}${entry.message || ''}`;
    const trimmed = rawCombined.length > maxMsgLen ? `${rawCombined.slice(0, maxMsgLen - 1).trimEnd()}…` : rawCombined;
    const msg = fonts.use(trimmed, false);
    const date = fonts.use(entry.date, false);
    fonts.use(hash, true);

    const tStart = fmt(2 + i * 4.5);
    const tIn = fmt(tStart + 4);
    const tOut = fmt(88 + i * 1.2);
    const tOutEnd = fmt(tOut + 3.2);

    css += `
.cr${i} { transform-box: fill-box; transform-origin: left center; animation: cr-${i} ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes cr-${i} {
  0%, ${tStart}% { opacity: 0; transform: translateX(-10px); }
  ${tIn}%, ${tOut}% { opacity: 1; transform: translateX(0); }
  ${tOutEnd}%, 100% { opacity: 0; transform: translateX(-6px); }
}`;

    // Subtle horizontal separator between rows
    if (i < entries.length - 1) {
      rowsSvg += `<line x1="88" y1="${cy + 30}" x2="${W - 36}" y2="${cy + 30}" stroke="${t.border}" stroke-width="1" opacity="0.65" />`;
    }

    const nodeFill = isHead ? t.squares[3] : t.squares[2];
    const outerNode = isHead
      ? `<rect x="${lineX - 9}" y="${cy - 9}" width="18" height="18" rx="4" fill="${t.card}" stroke="${t.squares[3]}" stroke-width="2" />`
      : `<rect x="${lineX - 7}" y="${cy - 7}" width="14" height="14" rx="3" fill="${t.card}" stroke="${t.squares[2]}" stroke-width="1.5" />`;

    let badgeSvg = '';
    let msgX = 178;
    if (isHead) {
      const headLabel = fonts.use('(HEAD -> main)', true);
      const pillW = 128;
      badgeSvg = `
      <rect x="${msgX}" y="${cy - 11}" width="${pillW}" height="22" rx="5" fill="${t.squares[0]}" stroke="${t.squares[2]}" stroke-width="1" />
      <text x="${msgX + pillW / 2}" y="${cy + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${t.squares[mode === 'dark' ? 4 : 3]}">${esc(headLabel)}</text>`;
      msgX += pillW + 12;
    }

    rowsSvg += `
    <g class="cr${i}">
      ${outerNode}
      <rect x="${lineX - 4}" y="${cy - 4}" width="8" height="8" rx="2" fill="${nodeFill}" />
      <text x="90" y="${cy + 5}" font-size="14" font-weight="700" fill="${t.squares[mode === 'dark' ? 4 : 3]}">${esc(hash)}</text>
      ${badgeSvg}
      <text x="${msgX}" y="${cy + 5}" font-size="15" font-weight="400" fill="${t.text}">${esc(msg)}</text>
      <text x="${W - 38}" y="${cy + 5}" text-anchor="end" font-size="13" fill="${t.secondary}">${esc(date)}</text>
    </g>`;
  });

  const body = `
  <g>
    <rect x="34" y="25" width="10" height="10" rx="2.5" fill="${t.squares[3]}" />
    <text x="54" y="34" font-size="14" font-weight="700" fill="${t.text}">${esc(headerTitle)}</text>
    <text x="${W - 38}" y="34" text-anchor="end" font-size="12" fill="${t.secondary}">${esc(headerMeta)}</text>
    <line x1="34" y1="50" x2="${W - 34}" y2="50" stroke="${t.border}" stroke-width="1" />
  </g>
  ${rowsSvg}`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — ${liveCommits ? 'Latest GitHub commits' : 'About git log'}`,
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 3: STACK (8 square tiles per row) ----------
async function renderStackCard(config, mode, t, fontReg) {
  const W = 1280;
  const items = (config.stack || []).slice(0, 16);
  const COLS = 8;
  const rows = Math.max(1, Math.ceil(items.length / COLS));
  const tileW = 136;
  const tileH = 124;
  const gap = 16;
  const gridW = COLS * tileW + (COLS - 1) * gap;
  const ox = (W - gridW) / 2;
  const oy = 70;
  const H = oy + rows * tileH + (rows - 1) * gap + 32;
  const CYCLE = 12.5;
  const fonts = fontReg.createCollector();

  const heading = fonts.use('// stack & tools', true);
  const meta = fonts.use(`${items.length} tools`, false);

  let css = '';
  let tilesSvg = '';

  items.forEach((item, i) => {
    const r = Math.floor(i / COLS);
    const c = i % COLS;
    const tx = ox + c * (tileW + gap);
    const ty = oy + r * (tileH + gap);
    const label = fonts.use(item.name, false);

    // Subtle flip-in wave using scaleX (reliable across all SVG-as-img engines!)
    const tStart = fmt(2 + i * 1.15);
    const tPeak = fmt(tStart + 4.5);
    const tOut = fmt(87 + (i / Math.max(1, items.length - 1)) * 5);
    const tOutEnd = fmt(tOut + 3);

    css += `
.st${i} { transform-box: fill-box; transform-origin: center; animation: st-${i} ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes st-${i} {
  0%, ${tStart}% { opacity: 0; transform: scaleX(0.08) scaleY(0.88); }
  ${tPeak}%, ${tOut}% { opacity: 1; transform: scaleX(1) scaleY(1); }
  ${tOutEnd}%, 100% { opacity: 0; transform: scaleX(0.08) scaleY(0.88); }
}`;

    const iconColor = mode === 'dark' ? t.text : t.text;
    const accentCorner = t.squares[(i % 3) + 2];
    const iconSvg = getIconMarkup(item.icon || item.name, iconColor, 38, tx + (tileW - 38) / 2, ty + 24);
    const fontSize = label.length > 11 ? 11.5 : 12.5;

    tilesSvg += `
    <g class="st${i}">
      <rect x="${fmt(tx)}" y="${fmt(ty)}" width="${tileW}" height="${tileH}" rx="12" fill="${t.squares[0]}" fill-opacity="${mode === 'dark' ? '0.68' : '0.52'}" stroke="${t.border}" stroke-width="1" />
      <rect x="${fmt(tx + tileW - 14)}" y="${fmt(ty + 10)}" width="5" height="5" rx="1.2" fill="${accentCorner}" />
      ${iconSvg}
      <text x="${fmt(tx + tileW / 2)}" y="${fmt(ty + 94)}" text-anchor="middle" font-size="${fontSize}" font-weight="400" fill="${t.text}">${esc(label)}</text>
    </g>`;
  });

  const body = `
  <g>
    <rect x="34" y="25" width="10" height="10" rx="2.5" fill="${t.squares[3]}" />
    <text x="54" y="34" font-size="14" font-weight="700" fill="${t.text}">${esc(heading)}</text>
    <text x="${W - 38}" y="34" text-anchor="end" font-size="12" fill="${t.secondary}">${esc(meta)}</text>
    <line x1="34" y1="50" x2="${W - 34}" y2="50" stroke="${t.border}" stroke-width="1" />
  </g>
  ${tilesSvg}`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — Tech stack`,
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 4: STATS (half-width 630, log-scale stacked blocks) ----------
async function renderStatsCard(config, data, mode, t, fontReg) {
  const W = 630;
  const H = 356;
  const CYCLE = 11.5;
  const fonts = fontReg.createCollector();

  const heading = fonts.use('// stats', true);
  const s = data.stats;
  const metrics = [
    { key: 'commits', label: 'Commits', value: s.commits },
    { key: 'prs', label: 'PRs', value: s.prs },
    { key: 'issues', label: 'Issues', value: s.issues },
    { key: 'stars', label: 'Stars', value: s.stars },
    { key: 'repos', label: 'Repos', value: s.repos },
  ];

  const MAX_BLOCKS = 12;
  const maxVal = Math.max(100, ...metrics.map((m) => m.value || 0)) * 1.15;
  const blockW = 68;
  const blockH = 12;
  const blockGap = 4;
  const colGap = 34;
  const totalColsW = metrics.length * blockW + (metrics.length - 1) * colGap;
  const ox = (W - totalColsW) / 2;
  const baseBottomY = 290;

  let css = '';
  let chartSvg = '';

  metrics.forEach((m, ci) => {
    const cx = ox + ci * (blockW + colGap);
    const val = Math.max(0, Number(m.value) || 0);
    const blocks =
      val === 0
        ? 0
        : Math.max(1, Math.min(MAX_BLOCKS, Math.round((Math.log10(val + 1) / Math.log10(maxVal + 1)) * MAX_BLOCKS)));

    // Ghost empty slots so it reads like a stacked square meter
    for (let bi = 0; bi < MAX_BLOCKS; bi += 1) {
      const by = baseBottomY - (bi + 1) * blockH - bi * blockGap;
      chartSvg += `<rect x="${fmt(cx)}" y="${fmt(by)}" width="${blockW}" height="${blockH}" rx="3" fill="${t.squares[0]}" opacity="${mode === 'dark' ? '0.44' : '0.42'}" />`;
    }

    // Active stacked blocks dropping in from above!
    for (let bi = 0; bi < blocks; bi += 1) {
      const by = baseBottomY - (bi + 1) * blockH - bi * blockGap;
      const lvl = Math.min(4, Math.max(1, 1 + Math.floor((bi / Math.max(1, MAX_BLOCKS - 1)) * 3.8)));
      const cls = `sb_${ci}_${bi}`;
      const tStart = fmt(2 + ci * 2.1 + bi * 1.1);
      const tLand = fmt(tStart + 3.6);
      const tClear = fmt(88 + ci * 1.1);
      const tClearEnd = fmt(tClear + 3.2);
      css += `
.${cls} { animation: ${cls} ${CYCLE}s cubic-bezier(0.34,1.3,0.5,1) infinite; }
@keyframes ${cls} {
  0%, ${tStart}% { opacity: 0; transform: translateY(-28px); }
  ${tLand}%, ${tClear}% { opacity: 1; transform: translateY(0); }
  ${tClearEnd}%, 100% { opacity: 0; transform: translateY(10px); }
}`;
      chartSvg += `<rect class="${cls}" x="${fmt(cx)}" y="${fmt(by)}" width="${blockW}" height="${blockH}" rx="3" fill="${t.squares[lvl]}" />`;
    }

    // Value label right above top block
    const topY = baseBottomY - blocks * (blockH + blockGap) - 10;
    const valStr = fonts.use(fmtInt(val), true);
    const lblStr = fonts.use(m.label, false);
    const nCls = `sn_${ci}`;
    const nStart = fmt(4 + ci * 2.1 + blocks * 1.1);
    const nIn = fmt(nStart + 3.2);
    const nClear = fmt(88 + ci * 1.1);
    const nClearEnd = fmt(nClear + 3.2);
    css += `
.${nCls} { animation: ${nCls} ${CYCLE}s ease-out infinite; }
@keyframes ${nCls} {
  0%, ${nStart}% { opacity: 0; transform: translateY(-6px); }
  ${nIn}%, ${nClear}% { opacity: 1; transform: translateY(0); }
  ${nClearEnd}%, 100% { opacity: 0; }
}`;

    chartSvg += `<text class="${nCls}" x="${fmt(cx + blockW / 2)}" y="${fmt(topY)}" text-anchor="middle" font-size="16" font-weight="700" fill="${t.text}">${esc(valStr)}</text>`;
    chartSvg += `<text x="${fmt(cx + blockW / 2)}" y="${baseBottomY + 26}" text-anchor="middle" font-size="12.5" fill="${t.secondary}">${esc(lblStr)}</text>`;
  });

  const footerNote = fonts.use(`log scale · ${fmtInt(s.followers || 0)} followers`, false);
  const badgeSvg = data.sample ? renderBadge('Sample data', W - 28, 19, t, fonts, 'end') : '';
  const rightHeader = data.sample
    ? badgeSvg
    : `<text x="${W - 28}" y="34" text-anchor="end" font-size="11.5" fill="${t.secondary}">${esc(footerNote)}</text>`;

  const body = `
  <g>
    <rect x="28" y="25" width="10" height="10" rx="2.5" fill="${t.squares[3]}" />
    <text x="48" y="34" font-size="14" font-weight="700" fill="${t.text}">${esc(heading)}</text>
    ${rightHeader}
    <line x1="28" y1="50" x2="${W - 28}" y2="50" stroke="${t.border}" stroke-width="1" />
  </g>
  ${chartSvg}
  <text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="10.5" fill="${t.secondary}" opacity="0.85">${esc(footerNote)}</text>`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — GitHub stats${data.sample ? ' (sample data)' : ''}`,
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 5: LANGUAGES (half-width 630, 10x10 square grid) ----------
async function renderLanguagesCard(config, data, mode, t, fontReg) {
  const W = 630;
  const H = 356;
  const CYCLE = 12;
  const fonts = fontReg.createCollector();

  const heading = fonts.use('// languages', true);
  const rawLangs = (data.languages || []).filter((l) => l.size > 0);
  const top5 = rawLangs.slice(0, 5);
  const restSize = rawLangs.slice(5).reduce((sum, l) => sum + l.size, 0);
  const combined = restSize > 0 ? [...top5, { name: 'Other', size: restSize }] : top5;
  const allocated = allocateHundred(combined);

  // Build 100 cells assigned sequentially to each language
  const cellColors = [];
  const palette = t.languages;
  allocated.forEach((lang, idx) => {
    const color = palette[idx % palette.length];
    lang.color = color;
    for (let k = 0; k < lang.pct; k += 1) {
      cellColors.push({ color, idx });
    }
  });
  while (cellColors.length < 100) cellColors.push({ color: t.squares[0], idx: 99 });

  const gx = 32;
  const gy = 76;
  const cellPitch = 24;
  const cellSq = 20;

  let css = '';
  // Batch animations into 20 crisp steps (5 squares per step) for silky fill & compact SVG
  for (let step = 0; step < 20; step += 1) {
    const tStart = fmt(2 + step * 1.15);
    const tOn = fmt(tStart + 2.2);
    const tOff = fmt(88 + (step / 19) * 4);
    const tOffEnd = fmt(tOff + 2.6);
    css += `
.lg${step} { transform-box: fill-box; transform-origin: center; animation: lg-${step} ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes lg-${step} {
  0%, ${tStart}% { opacity: 0; transform: scale(0.45); }
  ${tOn}%, ${tOff}% { opacity: 1; transform: scale(1); }
  ${tOffEnd}%, 100% { opacity: 0; transform: scale(0.45); }
}`;
  }

  let gridSvg = '';
  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * cellPitch;
    const y = gy + r * cellPitch;
    const step = Math.floor(i / 5);
    gridSvg += `<rect class="lg${step}" x="${x}" y="${y}" width="${cellSq}" height="${cellSq}" rx="4" fill="${cellColors[i].color}" />`;
  }

  // Legend beside the 10x10 grid
  const lx = 302;
  const lyStart = 88;
  const rowStep = 36;
  let legendSvg = '';
  allocated.forEach((lang, idx) => {
    const ry = lyStart + idx * rowStep;
    const name = fonts.use(lang.name, false);
    const pctStr = fonts.use(`${lang.pct}%`, true);
    const tStart = fmt(6 + idx * 3.5);
    const tIn = fmt(tStart + 3.5);
    const tOff = fmt(89 + idx * 0.8);
    const tOffEnd = fmt(tOff + 2.5);
    css += `
.ll${idx} { animation: ll-${idx} ${CYCLE}s ease-out infinite; }
@keyframes ll-${idx} {
  0%, ${tStart}% { opacity: 0; transform: translateX(8px); }
  ${tIn}%, ${tOff}% { opacity: 1; transform: translateX(0); }
  ${tOffEnd}%, 100% { opacity: 0; }
}`;
    legendSvg += `
    <g class="ll${idx}">
      <rect x="${lx}" y="${ry}" width="14" height="14" rx="3.5" fill="${lang.color}" stroke="${t.border}" stroke-width="0.6" />
      <text x="${lx + 24}" y="${ry + 12}" font-size="14" fill="${t.text}">${esc(name)}</text>
      <text x="${W - 32}" y="${ry + 12}" text-anchor="end" font-size="14" font-weight="700" fill="${t.text}">${esc(pctStr)}</text>
      <line x1="${lx}" y1="${ry + 24}" x2="${W - 32}" y2="${ry + 24}" stroke="${t.border}" stroke-width="1" opacity="0.65" />
    </g>`;
  });

  const subLabel = fonts.use('1 square = 1% of repo code', false);
  const badgeSvg = data.sample ? renderBadge('Sample data', W - 28, 19, t, fonts, 'end') : '';

  const body = `
  <g>
    <rect x="28" y="25" width="10" height="10" rx="2.5" fill="${t.squares[3]}" />
    <text x="48" y="34" font-size="14" font-weight="700" fill="${t.text}">${esc(heading)}</text>
    ${badgeSvg}
    <line x1="28" y1="50" x2="${W - 28}" y2="50" stroke="${t.border}" stroke-width="1" />
  </g>
  ${gridSvg}
  ${legendSvg}
  <text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="10.5" fill="${t.secondary}" opacity="0.85">${esc(subLabel)}</text>`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — Top languages${data.sample ? ' (sample data)' : ''}`,
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 6: STREAK (full year graph + longest streak ripple + stats) ----------
async function renderStreakCard(config, data, mode, t, fontReg) {
  const W = 1280;
  const H = 312;
  const CYCLE = 13.5;
  const fonts = fontReg.createCollector();

  const weeks = data.calendar?.weeks || [];
  const streak = computeStreaks(weeks);
  const heading = fonts.use('// contribution streak', true);
  const badgeSvg = data.sample ? renderBadge('Sample data', W - 34, 19, t, fonts, 'end') : '';

  // Graph geometry
  const gx = 68;
  const gy = 104;
  const pitch = 14.4;
  const sq = 11.4;
  const numWeeks = weeks.length;

  let css = '';
  let graphSvg = '';

  // Month labels above week columns (skip tiny leading overlap)
  let lastMonth = '';
  for (let wi = 0; wi < numWeeks; wi += 1) {
    const firstDay = weeks[wi]?.[0];
    if (!firstDay) continue;
    const m = formatMonth(firstDay.date);
    if (m !== lastMonth) {
      const nextMonthSoon = wi === 0 && weeks[1]?.[0] && formatMonth(weeks[1][0].date) !== m;
      const nextMonthSoon2 = wi === 0 && weeks[2]?.[0] && formatMonth(weeks[2][0].date) !== m;
      if (!nextMonthSoon && !nextMonthSoon2) {
        fonts.use(m, false);
        graphSvg += `<text x="${fmt(gx + wi * pitch)}" y="${gy - 14}" font-size="11" fill="${t.secondary}">${esc(m)}</text>`;
      }
      lastMonth = m;
    }
  }

  // Weekday labels on left
  for (const [wd, label] of [
    [1, 'Mon'],
    [3, 'Wed'],
    [5, 'Fri'],
  ]) {
    fonts.use(label, false);
    graphSvg += `<text x="${gx - 10}" y="${fmt(gy + wd * pitch + 9)}" text-anchor="end" font-size="10.5" fill="${t.secondary}">${label}</text>`;
  }

  // Group normal calendar squares by week wave bucket (0..17) so SVG stays compact & fast
  const weekBuckets = Array.from({ length: 18 }, () => ['', '', '', '', '']);
  const streakCells = [];
  const streakOrderMap = new Map();
  (streak.longest.orderedDates || []).forEach((d, idx) => streakOrderMap.set(d, idx));

  for (let wi = 0; wi < numWeeks; wi += 1) {
    const wb = Math.min(17, Math.floor((wi / Math.max(1, numWeeks - 1)) * 18));
    for (const day of weeks[wi] || []) {
      const x = gx + wi * pitch;
      const y = gy + day.weekday * pitch;
      const rect = roundedRectTag(x, y, sq, sq, 2.4);
      const lvl = Math.max(0, Math.min(4, day.level || 0));
      weekBuckets[wb][lvl] += rect;
      if (streak.longest.dates.has(day.date)) {
        streakCells.push({
          x,
          y,
          idx: streakOrderMap.get(day.date) ?? 0,
        });
      }
    }
  }

  // Base pop-in week buckets
  for (let wb = 0; wb < 18; wb += 1) {
    const tStart = fmt(1.5 + wb * 0.85);
    const tOn = fmt(tStart + 2.4);
    const tOff = fmt(88 + (wb / 17) * 4);
    const tOffEnd = fmt(tOff + 3);
    css += `
.cw${wb} { transform-box: fill-box; transform-origin: center; animation: cw-${wb} ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes cw-${wb} {
  0%, ${tStart}% { opacity: 0; transform: scale(0.5); }
  ${tOn}%, ${tOff}% { opacity: 1; transform: scale(1); }
  ${tOffEnd}%, 100% { opacity: 0; transform: scale(0.5); }
}`;
    graphSvg += `<g class="cw${wb}">`;
    for (let lvl = 0; lvl <= 4; lvl += 1) {
      if (weekBuckets[wb][lvl]) {
        graphSvg += `<g fill="${t.squares[lvl]}">${weekBuckets[wb][lvl]}</g>`;
      }
    }
    graphSvg += `</g>`;
  }

  // Longest streak highlight lighting up one day at a time!
  const streakLen = Math.max(1, streakCells.length);
  const hiStroke = t.streakStroke || (mode === 'dark' ? '#DCF0FF' : '#061B47');
  const hiFill = t.streakFill || (mode === 'dark' ? '#4A96F5' : '#1E6FE0');
  streakCells.sort((a, b) => a.idx - b.idx);
  const streakSpan = Math.min(20, streakLen * 1.15);
  for (const sc of streakCells) {
    const stepFrac = streakLen > 1 ? sc.idx / (streakLen - 1) : 0;
    const tStart = fmt(21 + stepFrac * streakSpan);
    const tPeak = fmt(tStart + 2.1);
    const tOff = fmt(89 + stepFrac * 3);
    const tOffEnd = fmt(tOff + 2.5);
    const cls = `sk${sc.idx}`;
    css += `
.${cls} { animation: ${cls} ${CYCLE}s ease-out infinite; }
@keyframes ${cls} {
  0%, ${tStart}% { opacity: 0; }
  ${tPeak}%, ${tOff}% { opacity: 1; }
  ${tOffEnd}%, 100% { opacity: 0; }
}`;
    graphSvg += `<rect class="${cls}" x="${fmt(sc.x - 0.8)}" y="${fmt(sc.y - 0.8)}" width="${fmt(sq + 1.6)}" height="${fmt(sq + 1.6)}" rx="3" fill="${hiFill}" stroke="${hiStroke}" stroke-width="1.4" />`;
  }

  // Legend below graph
  const legY = gy + 7 * pitch + 24;
  const legLess = fonts.use('Less', false);
  const legMore = fonts.use('More', false);
  const legEnd = gx + numWeeks * pitch - 3;
  graphSvg += `<text x="${fmt(legEnd)}" y="${legY + 9}" text-anchor="end" font-size="11" fill="${t.secondary}">${esc(legMore)}</text>`;
  const legSqStart = legEnd - 35 - 5 * 13;
  for (let i = 0; i < 5; i += 1) {
    graphSvg += `<rect x="${fmt(legSqStart + i * 13)}" y="${legY}" width="10" height="10" rx="2" fill="${t.squares[i]}" />`;
  }
  graphSvg += `<text x="${fmt(legSqStart - 8)}" y="${legY + 9}" text-anchor="end" font-size="11" fill="${t.secondary}">${esc(legLess)}</text>`;

  // Highlight key indicator on bottom left
  const keyText = fonts.use('Longest streak highlighted', false);
  graphSvg += `<rect x="${gx}" y="${legY}" width="10" height="10" rx="2" fill="${hiFill}" stroke="${hiStroke}" stroke-width="1.2" />`;
  graphSvg += `<text x="${gx + 16}" y="${legY + 9}" font-size="11" fill="${t.secondary}">${esc(keyText)}</text>`;

  // Right summary boxes: Total, Current Streak, Longest Streak
  const rx = 868;
  const rw = W - rx - 34;
  const totalRange =
    streak.rangeStart && streak.rangeEnd
      ? `${formatShortDate(streak.rangeStart)} – ${formatShortDate(streak.rangeEnd)}`
      : 'past year';
  const currRange =
    streak.current.length > 0
      ? `${formatMonthDay(streak.current.start)} – ${formatMonthDay(streak.current.end)}`
      : 'no active streak';
  const bestRange =
    streak.longest.length > 0
      ? `${formatMonthDay(streak.longest.start)} – ${formatMonthDay(streak.longest.end)}`
      : 'no streak yet';

  const boxes = [
    {
      label: 'Total Contributions',
      value: fmtInt(data.calendar?.totalContributions ?? streak.total),
      sub: totalRange,
      accent: false,
    },
    {
      label: 'Current Streak',
      value: `${fmtInt(streak.current.length)} ${streak.current.length === 1 ? 'day' : 'days'}`,
      sub: currRange,
      accent: false,
    },
    {
      label: 'Longest Streak',
      value: `${fmtInt(streak.longest.length)} ${streak.longest.length === 1 ? 'day' : 'days'}`,
      sub: bestRange,
      accent: true,
    },
  ];

  let statsSvg = '';
  boxes.forEach((b, i) => {
    const by = 74 + i * 72;
    const lbl = fonts.use(b.label, false);
    const val = fonts.use(b.value, true);
    const sub = fonts.use(b.sub, false);
    const tStart = fmt(8 + i * 4.5);
    const tIn = fmt(tStart + 4);
    const tOff = fmt(89 + i * 0.8);
    const tOffEnd = fmt(tOff + 2.8);
    css += `
.sbx${i} { animation: sbx-${i} ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes sbx-${i} {
  0%, ${tStart}% { opacity: 0; transform: translateX(10px); }
  ${tIn}%, ${tOff}% { opacity: 1; transform: translateX(0); }
  ${tOffEnd}%, 100% { opacity: 0; }
}`;
    const bStroke = b.accent ? t.squares[3] : t.border;
    const bFill = b.accent
      ? t.squares[0]
      : t.subtleBox || (mode === 'dark' ? '#0E1726' : '#E8F0F9');
    statsSvg += `
    <g class="sbx${i}">
      <rect x="${rx}" y="${by}" width="${rw}" height="60" rx="10" fill="${bFill}" stroke="${bStroke}" stroke-width="${b.accent ? '1.5' : '1'}" />
      <text x="${rx + 18}" y="${by + 25}" font-size="11.5" fill="${t.secondary}">${esc(lbl)}</text>
      <text x="${rx + 18}" y="${by + 46}" font-size="11" fill="${t.secondary}" opacity="0.85">${esc(sub)}</text>
      <text x="${rx + rw - 18}" y="${by + 37}" text-anchor="end" font-size="21" font-weight="700" fill="${b.accent ? t.squares[mode === 'dark' ? 4 : 3] : t.text}">${esc(val)}</text>
    </g>`;
  });

  const body = `
  <g>
    <rect x="34" y="25" width="10" height="10" rx="2.5" fill="${t.squares[3]}" />
    <text x="54" y="34" font-size="14" font-weight="700" fill="${t.text}">${esc(heading)}</text>
    ${badgeSvg}
    <line x1="34" y1="50" x2="${W - 34}" y2="50" stroke="${t.border}" stroke-width="1" />
  </g>
  ${graphSvg}
  <line x1="846" y1="74" x2="846" y2="${H - 34}" stroke="${t.border}" stroke-width="1" />
  ${statsSvg}`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — Contribution streak${data.sample ? ' (sample data)' : ''}`,
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 7A: PROJECTS HEADING ----------
async function renderProjectsHeading(config, mode, t, fontReg) {
  const W = 1280;
  const H = 74;
  const CYCLE = 11;
  const fonts = fontReg.createCollector();

  const heading = fonts.use('// featured projects', true);
  const count = (config.projects || []).slice(0, 4).length;
  const meta = fonts.use(`${count} repositories`, false);

  let css = '';
  let strip = '';
  for (let i = 0; i < 8; i += 1) {
    const tStart = fmt(2 + i * 2.2);
    const tOn = fmt(tStart + 4);
    const tOff = fmt(88 + i * 1.0);
    const tOffEnd = fmt(tOff + 2.5);
    css += `
.ph${i} { animation: ph-${i} ${CYCLE}s ease-out infinite; }
@keyframes ph-${i} {
  0%, ${tStart}% { opacity: 0.22; }
  ${tOn}%, ${tOff}% { opacity: 1; }
  ${tOffEnd}%, 100% { opacity: 0.22; }
}`;
    const lvl = i < 2 ? 1 : i < 5 ? 2 : i < 7 ? 3 : 4;
    strip += `<rect class="ph${i}" x="${W - 34 - 160 - (7 - i) * 14}" y="32" width="10" height="10" rx="2.5" fill="${t.squares[lvl]}" />`;
  }

  const body = `
  <g>
    <rect x="34" y="31" width="12" height="12" rx="3" fill="${t.squares[3]}" />
    <text x="58" y="42" font-size="17" font-weight="700" fill="${t.text}">${esc(heading)}</text>
    ${strip}
    <text x="${W - 34}" y="42" text-anchor="end" font-size="13" fill="${t.secondary}">${esc(meta)}</text>
  </g>`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — Featured projects`,
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 7B..E: PROJECT CARDS (half-width 630) ----------
async function renderProjectCard(project, index, mode, t, fontReg) {
  const W = 630;
  const H = 198;
  const CYCLE = 11.5;
  const fonts = fontReg.createCollector();

  const name = fonts.use(project.name, true);
  const descLines = wrapText(project.description, 52, 2);
  descLines.forEach((l) => fonts.use(l, false));
  const lang = fonts.use(project.language || 'Code', false);
  const tags = (project.tags || []).slice(0, 3);
  tags.forEach((tag) => fonts.use(tag, false));

  const stagger = index * 3.2;
  let css = `
.pjbody { animation: pjbody ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes pjbody {
  0%, ${fmt(2 + stagger)}% { opacity: 0; transform: translateY(8px); }
  ${fmt(10 + stagger)}%, ${fmt(89 + index * 0.5)}% { opacity: 1; transform: translateY(0); }
  ${fmt(94 + index * 0.5)}%, 100% { opacity: 0; transform: translateY(4px); }
}`;

  // Animated top bar of tiny squares
  let barSvg = '';
  const nSq = 12;
  for (let i = 0; i < nSq; i += 1) {
    const cls = `pjb${i}`;
    const ts = fmt(1 + stagger + i * 0.9);
    const to = fmt(ts + 3);
    const tc = fmt(88 + (i / nSq) * 4);
    css += `
.${cls} { animation: ${cls} ${CYCLE}s ease-out infinite; }
@keyframes ${cls} {
  0%, ${ts}% { opacity: 0.16; }
  ${to}%, ${tc}% { opacity: 1; }
  ${fmt(tc + 3)}%, 100% { opacity: 0.16; }
}`;
    const lvl = Math.min(4, Math.max(1, 1 + Math.floor((i / nSq) * 4)));
    barSvg += `<rect class="${cls}" x="${28 + i * 13}" y="18" width="9" height="4" rx="1.5" fill="${t.squares[lvl]}" />`;
  }

  // Right arrow square icon
  const arrowSvg = `<g transform="translate(${W - 56}, 32)" fill="none" stroke="${t.secondary}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="0" y="0" width="28" height="28" rx="7" fill="${t.squares[0]}" stroke="${t.border}" stroke-width="1" />
    <path d="M10 18L18 10M11.5 10H18V16.5" />
  </g>`;

  const descSvg = descLines
    .map(
      (line, i) =>
        `<text x="28" y="${96 + i * 24}" font-size="14.5" fill="${t.secondary}">${esc(line)}</text>`,
    )
    .join('\n    ');

  // Bottom tags right-aligned
  let tagX = W - 28;
  const tagSvgs = [];
  for (let i = tags.length - 1; i >= 0; i -= 1) {
    const tg = tags[i];
    const tw = Math.max(52, tg.length * 7.6 + 20);
    tagX -= tw;
    tagSvgs.push(
      `<rect x="${fmt(tagX)}" y="148" width="${fmt(tw)}" height="24" rx="6" fill="${t.squares[0]}" stroke="${t.border}" stroke-width="1" />
       <text x="${fmt(tagX + tw / 2)}" y="164" text-anchor="middle" font-size="11.5" fill="${t.text}">${esc(tg)}</text>`,
    );
    tagX -= 8;
  }

  const body = `
  ${barSvg}
  <g class="pjbody">
    <rect x="28" y="38" width="14" height="14" rx="3.5" fill="${t.squares[3]}" />
    <rect x="32" y="42" width="6" height="6" rx="1.5" fill="${t.card}" />
    <text x="52" y="51" font-size="20" font-weight="700" fill="${t.text}">${esc(name)}</text>
    ${arrowSvg}
    ${descSvg}
    <line x1="28" y1="136" x2="${W - 28}" y2="136" stroke="${t.border}" stroke-width="1" opacity="0.7" />
    <rect x="28" y="154" width="11" height="11" rx="3" fill="${t.squares[mode === 'dark' ? 4 : 3]}" />
    <text x="47" y="164" font-size="13" fill="${t.text}">${esc(lang)}</text>
    ${tagSvgs.join('\n    ')}
  </g>`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${project.name} — ${project.description}`,
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 8: LINK BUTTONS (quarter-width 302 x 92) ----------
async function renderLinkCard(link, index, mode, t, fontReg) {
  const W = 302;
  const H = 92;
  const CYCLE = 10.5;
  const fonts = fontReg.createCollector();

  const label = fonts.use(link.label, true);
  const handle = fonts.use(link.handle || '', false);
  const stagger = index * 3.5;

  let css = `
.lkin { transform-box: fill-box; transform-origin: center; animation: lkin ${CYCLE}s cubic-bezier(0.22,1,0.36,1) infinite; }
@keyframes lkin {
  0%, ${fmt(2 + stagger)}% { opacity: 0; transform: scale(0.88); }
  ${fmt(10 + stagger)}%, ${fmt(88 + index * 1.1)}% { opacity: 1; transform: scale(1); }
  ${fmt(94 + index * 1.1)}%, 100% { opacity: 0; transform: scale(0.92); }
}`;

  let bottomDots = '';
  for (let i = 0; i < 6; i += 1) {
    const cls = `ld${i}`;
    const ts = fmt(4 + stagger + i * 1.4);
    const to = fmt(ts + 3);
    css += `
.${cls} { animation: ${cls} ${CYCLE}s ease-out infinite; }
@keyframes ${cls} {
  0%, ${ts}% { opacity: 0.2; }
  ${to}%, ${fmt(88 + index * 1.1)}% { opacity: 1; }
  ${fmt(93 + index * 1.1)}%, 100% { opacity: 0.2; }
}`;
    bottomDots += `<rect class="${cls}" x="${W - 22 - (5 - i) * 9}" y="${H - 15}" width="6" height="4" rx="1.2" fill="${t.squares[Math.min(4, 1 + Math.floor(i / 1.5))]}" />`;
  }

  const iconBg = t.squares[mode === 'dark' ? 1 : 0];
  const iconColor = mode === 'dark' ? t.squares[4] : t.squares[4];
  const iconSvg = getIconMarkup(link.icon || link.label, iconColor, 26, 30, 33);

  const handleSize = handle.length > 18 ? 10.5 : 12;
  const body = `
  <g class="lkin">
    <rect x="18" y="21" width="50" height="50" rx="12" fill="${iconBg}" stroke="${t.border}" stroke-width="1" />
    ${iconSvg}
    <text x="82" y="42" font-size="16" font-weight="700" fill="${t.text}">${esc(label)}</text>
    <text x="82" y="61" font-size="${handleSize}" fill="${t.secondary}">${esc(handle)}</text>
    ${bottomDots}
  </g>`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: `${link.label} — ${link.handle || link.url}`,
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- CARD 9: FOOTER (git push origin main progress bar) ----------
async function renderFooterCard(config, mode, t, fontReg) {
  const W = 1280;
  const H = 96;
  const CYCLE = 11.5;
  const fonts = fontReg.createCollector();

  const promptChar = fonts.use('$', true);
  const cmdText = fonts.use('git push origin main', false);
  const doneText = fonts.use('Everything up-to-date', true);

  const N = 28;
  const barX = 304;
  const barW = 632;
  const pitch = barW / N;
  const sq = pitch - 5;
  const barY = 41;

  let css = `
.fdone { animation: fdone ${CYCLE}s ease-out infinite; }
@keyframes fdone {
  0%, 30% { opacity: 0; transform: translateX(-6px); }
  36%, 89% { opacity: 1; transform: translateX(0); }
  94%, 100% { opacity: 0; }
}`;
  let barSvg = '';
  for (let i = 0; i < N; i += 1) {
    const x = barX + i * pitch;
    const lvl = i < 6 ? 1 : i < 14 ? 2 : i < 22 ? 3 : 4;
    barSvg += `<rect x="${fmt(x)}" y="${barY}" width="${fmt(sq)}" height="14" rx="3" fill="${t.squares[0]}" />`;
    const cls = `fb${i}`;
    const tStart = fmt(3 + (i / (N - 1)) * 27);
    const tOn = fmt(tStart + 2);
    const tClear = fmt(88 + (i / (N - 1)) * 4);
    const tClearEnd = fmt(tClear + 2.5);
    css += `
.${cls} { animation: ${cls} ${CYCLE}s ease-out infinite; }
@keyframes ${cls} {
  0%, ${tStart}% { opacity: 0; transform: scale(0.6); }
  ${tOn}%, ${tClear}% { opacity: 1; transform: scale(1); }
  ${tClearEnd}%, 100% { opacity: 0; }
}`;
    barSvg += `<rect class="${cls}" style="transform-box:fill-box;transform-origin:center;" x="${fmt(x)}" y="${barY}" width="${fmt(sq)}" height="14" rx="3" fill="${t.squares[lvl]}" />`;
  }

  const body = `
  <g>
    <text x="38" y="53" font-size="16" font-weight="700" fill="${t.squares[mode === 'dark' ? 4 : 3]}">${esc(promptChar)}</text>
    <text x="58" y="53" font-size="15.5" fill="${t.text}">${esc(cmdText)}</text>
    ${barSvg}
    <g class="fdone">
      <rect x="984" y="42" width="10" height="10" rx="2.5" fill="${t.squares[mode === 'dark' ? 4 : 3]}" />
      <text x="1004" y="53" font-size="15" font-weight="700" fill="${t.text}">${esc(doneText)}</text>
    </g>
  </g>`;

  const fontsCss = await fonts.buildCss();
  return wrapSvg({
    width: W,
    height: H,
    title: 'git push origin main — Everything up-to-date',
    css,
    body,
    fontsCss,
    bg: t.card,
    border: t.border,
  });
}

// ---------- README GENERATION ----------
function pictureTag(name, alt, width, href = null) {
  const inner = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" /><img width="${width}" alt="${esc(alt)}" src="profile/cards/${name}-light.svg" /></picture>`;
  return href ? `<a href="${esc(href)}">${inner}</a>` : inner;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);
  const lines = [
    '<p align="center">',
    `  ${pictureTag('header', `${config.headerName} — ${config.role} (${config.location})`, '100%')}`,
    '</p>',
    '',
    '<p align="center">',
    `  ${pictureTag('about', `About ${config.headerName} as a git log graph`, '100%')}`,
    '</p>',
    '',
    '<p align="center">',
    `  ${pictureTag('stack', `${config.headerName}'s tech stack`, '100%')}`,
    '</p>',
    '',
    '<p align="center">',
    `  ${pictureTag('stats', `${config.headerName}'s GitHub stats`, '49%')}`,
    '  &nbsp;',
    `  ${pictureTag('languages', `${config.headerName}'s top languages`, '49%')}`,
    '</p>',
    '',
    '<p align="center">',
    `  ${pictureTag('streak', `${config.headerName}'s contribution graph and streak`, '100%')}`,
    '</p>',
    '',
    '<p align="center">',
    `  ${pictureTag('projects-heading', 'Featured projects', '100%')}`,
    '</p>',
  ];

  for (let i = 0; i < projects.length; i += 2) {
    lines.push('');
    lines.push('<p align="center">');
    lines.push(`  ${pictureTag(`project-${i}`, `${projects[i].name}: ${projects[i].description}`, '49%', projects[i].url)}`);
    if (projects[i + 1]) {
      lines.push('  &nbsp;');
      lines.push(`  ${pictureTag(`project-${i + 1}`, `${projects[i + 1].name}: ${projects[i + 1].description}`, '49%', projects[i + 1].url)}`);
    }
    lines.push('</p>');
  }

  lines.push('');
  lines.push('<p align="center">');
  links.forEach((link, i) => {
    lines.push(`  ${pictureTag(`link-${i}`, `${link.label} (${link.handle || link.url})`, '23%', link.url)}`);
    if (i < links.length - 1) lines.push('  &nbsp;');
  });
  lines.push('</p>');
  lines.push('');
  lines.push('<p align="center">');
  lines.push(`  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}`);
  lines.push('</p>');
  lines.push('');

  return lines.join('\n');
}

async function loadData(username) {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.stats && parsed.calendar && Array.isArray(parsed.calendar.weeks)) {
      console.log(`Loaded real GitHub data from profile/data/github.json (fetched ${parsed.fetchedAt || 'unknown'}).`);
      return { ...parsed, sample: Boolean(parsed.sample) };
    }
  } catch {
    // Missing or unreadable fetched data -> fall back to clearly labeled sample data
  }
  console.log('No profile/data/github.json found — rendering with labeled sample data.');
  return buildSampleData(username);
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const data = await loadData(config.username);

  const [font400, font700] = await Promise.all([
    fs.readFile(FONT_400_PATH),
    fs.readFile(FONT_700_PATH),
  ]);
  const fontReg = createFontRegistry(font400, font700);

  const portrait = await buildPortraitGrid(config.photo, config.photoCrop);
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  for (const mode of ['light', 'dark']) {
    const t = config.theme[mode];
    const jobs = [
      ['header', renderHeaderCard(config, portrait, mode, t, fontReg)],
      ['about', renderAboutCard(config, data, mode, t, fontReg)],
      ['stack', renderStackCard(config, mode, t, fontReg)],
      ['stats', renderStatsCard(config, data, mode, t, fontReg)],
      ['languages', renderLanguagesCard(config, data, mode, t, fontReg)],
      ['streak', renderStreakCard(config, data, mode, t, fontReg)],
      ['projects-heading', renderProjectsHeading(config, mode, t, fontReg)],
      ...(config.projects || []).slice(0, 4).map((p, i) => [
        `project-${i}`,
        renderProjectCard(p, i, mode, t, fontReg),
      ]),
      ...(config.links || []).slice(0, 4).map((l, i) => [
        `link-${i}`,
        renderLinkCard(l, i, mode, t, fontReg),
      ]),
      ['footer', renderFooterCard(config, mode, t, fontReg)],
    ];

    for (const [name, svgPromise] of jobs) {
      const svg = await svgPromise;
      const outPath = path.join(CARDS_DIR, `${name}-${mode}.svg`);
      await fs.writeFile(outPath, svg, 'utf8');
      written.push({ name: `${name}-${mode}.svg`, bytes: Buffer.byteLength(svg, 'utf8') });
    }
  }

  const readme = buildReadme(config);
  await fs.writeFile(README_PATH, readme, 'utf8');

  const totalKb = (written.reduce((s, f) => s + f.bytes, 0) / 1024).toFixed(1);
  console.log(`Rendered ${written.length} SVGs (${totalKb} KB total) into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
