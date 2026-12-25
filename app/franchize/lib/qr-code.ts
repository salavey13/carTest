import "server-only";
import { deflateSync } from "node:zlib";

/**
 * Dependency-free QR encoder for Bike City event ticket payloads (PR #1430).
 *
 * WHY IT EXISTS: the profile tickets panel needs a scannable QR image, but
 * the ticket payload is a signed credential — handing it to a third-party
 * QR service (the RentalQrCode.tsx pattern) would leak a valid ticket, and
 * adding an npm dependency means regenerating both `bun.lock` (CI runs
 * `bun install --frozen-lockfile`) and `package-lock.json` (Vercel runs
 * `npm ci`). A narrow, well-tested server-side encoder keeps the client
 * dependency-free and the payload server-side only.
 *
 * SCOPE (deliberately narrow): byte mode only, error-correction level M
 * only, versions 1-10 (byte capacity 14..213 — ticket payloads are ~140-180
 * bytes), PNG data-URL output. Algorithm follows ISO/IEC 18004; the
 * structure mirrors Project Nayuki's public-domain QR generator
 * (github.com/nayuki/QR-Code-generator), re-derived and simplified for this
 * one use.
 *
 * VERIFICATION: round-trip decoded with jsQR in a sandbox harness across
 * version boundaries + 200 realistic payload shapes (100% decode) — see
 * docs/event-ticket-foundation-worklog.md, Round 3. If this encoder ever
 * misbehaves, swapping to the `qrcode` npm package is a one-function change
 * behind `eventTicketQrDataUrl` — the route's fallback keeps working either
 * way (qrImage null → panel shows the copyable payload blob).
 */

// Error-correction codewords per block and block count, EC level M, v1..v10.
const ECC_PER_BLOCK = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const NUM_BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const MAX_VERSION = 10;
// Mask penalty weights (ISO/IEC 18004 §8.8.2).
const PENALTY_N1 = 3, PENALTY_N2 = 3, PENALTY_N3 = 40, PENALTY_N4 = 10;

// ── GF(256) arithmetic, primitive polynomial 0x11D ──────────────────────────
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

/** Generator polynomial for a Reed-Solomon block of `degree` EC codewords. */
function rsDivisor(degree: number): number[] {
  const result: number[] = new Array(degree).fill(0);
  result[degree - 1] = 1; // start from the monomial x^0
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 2);
  }
  return result;
}

/** Reed-Solomon remainder of `data` modulo the generator polynomial. */
function rsRemainder(data: number[], divisor: number[]): number[] {
  const result: number[] = divisor.map(() => 0);
  for (const b of data) {
    const factor = b ^ result[0];
    result.shift();
    result.push(0);
    for (let i = 0; i < result.length; i++) result[i] ^= gfMul(divisor[i], factor);
  }
  return result;
}

// ── Geometry tables ─────────────────────────────────────────────────────────
function numRawDataModules(ver: number): number {
  let result = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (ver >= 7) result -= 36;
  }
  return result;
}

function alignmentPositions(ver: number): number[] {
  if (ver === 1) return [];
  const size = ver * 4 + 17;
  const numAlign = Math.floor(ver / 7) + 2;
  const step = Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

/** Byte-mode capacity for a version at EC level M. */
function byteCapacity(ver: number): number {
  const dataCodewords = Math.floor(numRawDataModules(ver) / 8) - ECC_PER_BLOCK[ver - 1] * NUM_BLOCKS[ver - 1];
  return dataCodewords - (ver <= 9 ? 2 : 3); // minus mode(4b) + count(8b|16b) header
}

// ── Data codewords (byte mode, EC level M) ──────────────────────────────────
function dataCodewords(payload: Buffer, ver: number): number[] {
  const capacityBits = (Math.floor(numRawDataModules(ver) / 8) - ECC_PER_BLOCK[ver - 1] * NUM_BLOCKS[ver - 1]) * 8;
  const bits: number[] = [];
  const appendBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  appendBits(0b0100, 4); // byte mode indicator
  appendBits(payload.length, ver <= 9 ? 8 : 16); // character count
  for (const b of payload) appendBits(b, 8);
  appendBits(0, Math.min(4, capacityBits - bits.length)); // terminator
  appendBits(0, (8 - (bits.length % 8)) % 8); // byte alignment
  for (let pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) appendBits(pad, 8);
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    bytes.push(b);
  }
  return bytes;
}

/** Split data into blocks, append RS error correction, and interleave. */
function addEccAndInterleave(data: number[], ver: number): number[] {
  const numBlocks = NUM_BLOCKS[ver - 1];
  const blockEccLen = ECC_PER_BLOCK[ver - 1];
  const rawCodewords = Math.floor(numRawDataModules(ver) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);
  const divisor = rsDivisor(blockEccLen);
  const blocks: number[][] = [];
  for (let i = 0, k = 0; i < numBlocks; i++) {
    const dat = data.slice(k, k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1));
    k += dat.length;
    const ecc = rsRemainder(dat, divisor);
    if (i < numShortBlocks) dat.push(0); // placeholder skipped during interleave
    blocks.push(dat.concat(ecc));
  }
  const result: number[] = [];
  for (let i = 0; i < blocks[0].length; i++) {
    for (let j = 0; j < blocks.length; j++) {
      if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) result.push(blocks[j][i]);
    }
  }
  return result;
}

// ── Function patterns ───────────────────────────────────────────────────────
function buildBase(ver: number) {
  const size = ver * 4 + 17;
  const dark: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (x: number, y: number, isDark: boolean) => {
    if (x < 0 || x >= size || y < 0 || y >= size) throw new Error(`module out of range (${x},${y})`);
    dark[y][x] = isDark;
    isFunction[y][x] = true;
  };
  // Timing patterns (row/col 6).
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  // Finder patterns + their 1-module separators (Chebyshev ring trick).
  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const x = cx + dx, y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, dist !== 2 && dist !== 4);
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);
  // Alignment patterns (skip the three finder corners).
  const pos = alignmentPositions(ver);
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) continue;
      const cx = pos[j], cy = pos[i];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
  }
  // Reserve format + version info areas as function modules (values set per mask).
  drawFormatBits(set, size, 0);
  if (ver >= 7) drawVersionBits(set, size, ver);
  return { size, dark, isFunction };
}

function formatBits(mask: number): number {
  // EC level M contributes formatBits = 0 (L=01, M=00, Q=11, H=10).
  const data = (0 << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

function drawFormatBits(set: (x: number, y: number, dark: boolean) => void, size: number, mask: number) {
  const bits = formatBits(mask);
  const bit = (i: number) => ((bits >>> i) & 1) !== 0;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true); // the permanently dark module
}

function drawVersionBits(set: (x: number, y: number, dark: boolean) => void, size: number, ver: number) {
  let rem = ver;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  const bits = (ver << 12) | rem;
  for (let i = 0; i < 18; i++) {
    const b = ((bits >>> i) & 1) !== 0;
    const a = size - 11 + (i % 3);
    const b2 = Math.floor(i / 3);
    set(a, b2, b);
    set(b2, a, b);
  }
}

// ── Codeword placement (two-column zigzag from the right) ───────────────────
function placeCodewords(base: ReturnType<typeof buildBase>, codewords: number[]) {
  const { size, dark, isFunction } = base;
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunction[y][x] && i < codewords.length * 8) {
          dark[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
          i++;
        }
      }
    }
  }
}

// ── Masks (x = column, y = row) ─────────────────────────────────────────────
const MASK_FNS: Array<(x: number, y: number) => boolean> = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x, y) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x * y) % 3) + ((x + y) % 2)) % 2 === 0,
];

// ── Mask penalty score (ISO/IEC 18004 §8.8.2, lower is better) ──────────────
function penalty(grid: boolean[][]): number {
  const size = grid.length;
  let score = 0;
  // Rule 1: runs of >= 5 same-coloured modules per row and per column.
  const scoreLine = (line: boolean[]) => {
    let run = 1;
    for (let i = 1; i <= line.length; i++) {
      if (i < line.length && line[i] === line[i - 1]) run++;
      else {
        if (run >= 5) score += PENALTY_N1 + (run - 5);
        run = 1;
      }
    }
  };
  for (let y = 0; y < size; y++) {
    scoreLine(grid[y]);
    const col: boolean[] = [];
    for (let x = 0; x < size; x++) col.push(grid[x][y]);
    scoreLine(col);
  }
  // Rule 2: 2x2 blocks of one colour.
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = grid[y][x];
      if (grid[y][x + 1] === c && grid[y + 1][x] === c && grid[y + 1][x + 1] === c) score += PENALTY_N2;
    }
  }
  // Rule 3: finder-like 1:1:3:1:1 patterns (dark- and light-centred), with a
  // 4-module light border treated as quiet zone (grid padded by 4 lights).
  const m = size + 8;
  const padded: boolean[][] = Array.from({ length: m }, () => new Array<boolean>(m).fill(false));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) padded[y + 4][x + 4] = grid[y][x];
  const matchesPattern = (get: (i: number) => boolean) => {
    // dark-centred: D L L L D L L L D, and the light-centred inverse.
    let darkCentre = true, lightCentre = true;
    for (let k = 0; k < 9; k++) {
      const v = get(k);
      const wantDark = k === 0 || k === 4 || k === 8;
      darkCentre = darkCentre && v === wantDark;
      lightCentre = lightCentre && v === !wantDark;
    }
    return darkCentre || lightCentre;
  };
  for (let y = 0; y < m; y++) {
    for (let x = 0; x + 9 <= m; x++) {
      if (matchesPattern((k) => padded[y][x + k])) score += PENALTY_N3;
      if (matchesPattern((k) => padded[x + k][y])) score += PENALTY_N3;
    }
  }
  // Rule 4: deviation from a 50% dark balance.
  let darkCount = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (grid[y][x]) darkCount++;
  const total = size * size;
  const k = Math.ceil(Math.abs(darkCount * 20 - total * 10) / total) - 1;
  score += k * PENALTY_N4;
  return score;
}

function bestMatrix(ver: number, codewords: number[]) {
  const base = buildBase(ver);
  placeCodewords(base, codewords);
  const size = base.size;
  let best: boolean[][] | null = null;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const grid = base.dark.map((row) => row.slice());
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!base.isFunction[y][x] && MASK_FNS[m](x, y)) grid[y][x] = !grid[y][x];
      }
    }
    // Format bits live inside function modules — draw them onto this copy.
    const bits = formatBits(m);
    const bit = (i: number) => ((bits >>> i) & 1) !== 0;
    const setF = (x: number, y: number, d: boolean) => {
      if (x >= 0 && x < size && y >= 0 && y < size) grid[y][x] = d;
    };
    for (let i = 0; i <= 5; i++) setF(8, i, bit(i));
    setF(8, 7, bit(6));
    setF(8, 8, bit(7));
    setF(7, 8, bit(8));
    for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(i));
    setF(8, size - 8, true);
    const score = penalty(grid);
    if (score < bestScore) {
      bestScore = score;
      best = grid;
    }
  }
  return best as boolean[][];
}

// ── PNG writer (RGB 8-bit, single IDAT) ─────────────────────────────────────
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function qrPng(grid: boolean[][], scale: number, margin: number): Buffer {
  const size = grid.length;
  const px = (size + margin * 2) * scale;
  const stride = px * 3 + 1; // +1 filter byte per scanline
  const raw = Buffer.alloc(stride * px);
  let off = 0;
  for (let py = 0; py < px; py++) {
    raw[off++] = 0; // filter: none
    const my = Math.floor(py / scale) - margin;
    const inRow = my >= 0 && my < size;
    for (let pxx = 0; pxx < px; pxx++) {
      const mx = Math.floor(pxx / scale) - margin;
      const isDark = inRow && mx >= 0 && mx < size && grid[my][mx];
      const v = isDark ? 0 : 255;
      raw[off++] = v;
      raw[off++] = v;
      raw[off++] = v;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(px, 0);
  ihdr.writeUInt32BE(px, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  // ihdr[10..12] stay zero: deflate, adaptive filtering off, no interlace
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ── Public API ──────────────────────────────────────────────────────────────
const QR_SCALE = 8;
const QR_MARGIN = 4; // quiet zone modules (spec minimum)

/**
 * Render a short ASCII payload (e.g. `franchize_event_<b64>.<sig>`) as a
 * scannable PNG data-URL. Synchronous and pure; throws when the payload
 * exceeds the supported version range — the route's caller catches and
 * degrades to the copyable payload blob.
 */
export function eventTicketQrDataUrl(payload: string): string {
  const bytes = Buffer.from(payload, "utf8");
  if (bytes.length === 0) throw new Error("qr payload is empty");
  const maxCapacity = byteCapacity(MAX_VERSION);
  if (bytes.length > maxCapacity) {
    throw new Error(`qr payload too long: ${bytes.length} > ${maxCapacity}`);
  }
  let ver = 1;
  while (ver <= MAX_VERSION && byteCapacity(ver) < bytes.length) ver++;
  const codewords = addEccAndInterleave(dataCodewords(bytes, ver), ver);
  const grid = bestMatrix(ver, codewords);
  return "data:image/png;base64," + qrPng(grid, QR_SCALE, QR_MARGIN).toString("base64");
}
