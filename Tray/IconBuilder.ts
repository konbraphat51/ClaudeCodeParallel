// Builds the tray icon (.ico, base64) in memory so no binary asset is needed.
import zlib from "node:zlib";

const SIZE = 32;

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Draws a 2x2 grid of rounded tiles, one per parallel session. */
function drawPixels(): Buffer {
  const rows: Buffer[] = [];
  for (let y = 0; y < SIZE; y++) {
    const row = Buffer.alloc(1 + SIZE * 4);
    for (let x = 0; x < SIZE; x++) {
      const localX = x % 16;
      const localY = y % 16;
      const isTile = localX >= 2 && localX < 14 && localY >= 2 && localY < 14;
      const isCorner = (localX === 2 || localX === 13) && (localY === 2 || localY === 13);
      if (isTile && !isCorner) row.set([0xd9, 0x77, 0x57, 0xff], 1 + x * 4);
    }
    rows.push(row);
  }
  return Buffer.concat(rows);
}

/** Returns the tray icon as a base64-encoded ICO (PNG payload). */
export function buildIconBase64(): string {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk("IHDR", header), pngChunk("IDAT", zlib.deflateSync(drawPixels())), pngChunk("IEND", Buffer.alloc(0))]);
  const ico = Buffer.alloc(22);
  ico.writeUInt16LE(1, 2);
  ico.writeUInt16LE(1, 4);
  ico[6] = SIZE;
  ico[7] = SIZE;
  ico.writeUInt16LE(1, 10);
  ico.writeUInt16LE(32, 12);
  ico.writeUInt32LE(png.length, 14);
  ico.writeUInt32LE(22, 18);
  return Buffer.concat([ico, png]).toString("base64");
}
