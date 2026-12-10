// Builds the app icon (.ico) in memory so no binary asset is needed.
import zlib from "node:zlib";

/** Pixel sizes embedded in the ICO; Windows picks one per display scale (16 = 100%, 24 = 150%, 32 = 200%). */
const SIZES = [16, 24, 32, 48, 256];
const SUPERSAMPLING = 4;

type Rgba = [number, number, number];

const ORANGE: Rgba = [0xd9, 0x77, 0x57];
const GREEN: Rgba = [0x3f, 0xd1, 0x5a];
const YELLOW: Rgba = [0xff, 0xd3, 0x3d];
const BLACK: Rgba = [0x1a, 0x1a, 0x1a];
const OUTLINE_WIDTH = 0.045;

/** Signed distance to a rounded box centered at (cx, cy) with half extents (hx, hy) and corner radius r. */
function distanceRoundedBox(x: number, y: number, cx: number, cy: number, hx: number, hy: number, r: number): number {
  const qx = Math.abs(x - cx) - hx + r;
  const qy = Math.abs(y - cy) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Returns the color at a point of the unit square, or null when transparent. */
function sampleColor(x: number, y: number): Rgba | null {
  // "parallel" sign: two slanted outlined bars (slanted so it does not read as a pause button)
  const shearedX = x + (y - 0.5) * 0.4;
  const bars: [number, Rgba][] = [
    [0.385, GREEN],
    [0.615, YELLOW],
  ];
  for (const [barX, color] of bars) {
    const distance = distanceRoundedBox(shearedX, y, barX, 0.5, 0.07, 0.26, 0.07);
    if (distance < 0) return color;
    if (distance < OUTLINE_WIDTH) return BLACK;
  }
  if (distanceRoundedBox(x, y, 0.5, 0.5, 0.47, 0.47, 0.2) < 0) return ORANGE;
  return null;
}

/** Rasterizes the icon at one size as PNG scanlines (RGBA, filter byte per row). */
function drawPixels(size: number): Buffer {
  const rows: Buffer[] = [];
  const samples = SUPERSAMPLING * SUPERSAMPLING;
  for (let py = 0; py < size; py++) {
    const row = Buffer.alloc(1 + size * 4);
    for (let px = 0; px < size; px++) {
      const sum: [number, number, number, number] = [0, 0, 0, 0];
      // average sub-pixel samples for anti-aliasing
      for (let sy = 0; sy < SUPERSAMPLING; sy++) {
        for (let sx = 0; sx < SUPERSAMPLING; sx++) {
          const color = sampleColor((px + (sx + 0.5) / SUPERSAMPLING) / size, (py + (sy + 0.5) / SUPERSAMPLING) / size);
          if (!color) continue;
          sum[0] += color[0];
          sum[1] += color[1];
          sum[2] += color[2];
          sum[3] += 1;
        }
      }
      if (sum[3] === 0) continue;
      row.set([Math.round(sum[0] / sum[3]), Math.round(sum[1] / sum[3]), Math.round(sum[2] / sum[3]), Math.round((255 * sum[3]) / samples)], 1 + px * 4);
    }
    rows.push(row);
  }
  return Buffer.concat(rows);
}

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function encodePngChunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Returns the icon at one size as a PNG file. */
export function buildIconPng(size: number): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), encodePngChunk("IHDR", header), encodePngChunk("IDAT", zlib.deflateSync(drawPixels(size))), encodePngChunk("IEND", Buffer.alloc(0))]);
}

/** Returns the icon as a multi-size ICO file (PNG payloads), for the tray and the Start menu shortcut. */
export function buildIconIco(): Buffer {
  const pngs = SIZES.map((size) => buildIconPng(size));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries: Buffer[] = [];
  let offset = 6 + 16 * pngs.length;
  SIZES.forEach((size, index) => {
    const pngLength = pngs[index]?.length ?? 0;
    const entry = Buffer.alloc(16);
    // 0 means 256 in the ICO directory
    entry[0] = size % 256;
    entry[1] = size % 256;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(pngLength, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += pngLength;
  });
  return Buffer.concat([header, ...entries, ...pngs]);
}
