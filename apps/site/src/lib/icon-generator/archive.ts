export interface ZipEntry {
  name: string;
  bytes: Uint8Array;
}

export interface IcoEntry {
  size: number;
  bytes: Uint8Array;
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = (crcTable[(c ^ (bytes[i] ?? 0)) & 0xff] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildIco(entries: readonly IcoEntry[]): Uint8Array {
  const headerSize = 6 + entries.length * 16;
  const totalBytes = headerSize + entries.reduce((sum, entry) => sum + entry.bytes.length, 0);
  const out = new Uint8Array(totalBytes);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, entries.length, true);

  let offset = headerSize;
  entries.forEach((entry, index) => {
    const dir = 6 + index * 16;
    const dim = entry.size >= 256 ? 0 : entry.size;
    out[dir] = dim;
    out[dir + 1] = dim;
    out[dir + 2] = 0;
    out[dir + 3] = 0;
    view.setUint16(dir + 4, 1, true);
    view.setUint16(dir + 6, 32, true);
    view.setUint32(dir + 8, entry.bytes.length, true);
    view.setUint32(dir + 12, offset, true);
    out.set(entry.bytes, offset);
    offset += entry.bytes.length;
  });

  return out;
}

interface PreparedZipEntry {
  nameBytes: Uint8Array;
  bytes: Uint8Array;
  crc: number;
  offset: number;
}

function writeLocalHeader(view: DataView, out: Uint8Array, entry: PreparedZipEntry): number {
  const pos = entry.offset;
  view.setUint32(pos, 0x04034b50, true);
  view.setUint16(pos + 4, 20, true);
  view.setUint16(pos + 6, 0x0800, true);
  view.setUint16(pos + 8, 0, true);
  view.setUint16(pos + 10, 0, true);
  view.setUint16(pos + 12, 0x5421, true);
  view.setUint32(pos + 14, entry.crc, true);
  view.setUint32(pos + 18, entry.bytes.length, true);
  view.setUint32(pos + 22, entry.bytes.length, true);
  view.setUint16(pos + 26, entry.nameBytes.length, true);
  view.setUint16(pos + 28, 0, true);
  out.set(entry.nameBytes, pos + 30);
  out.set(entry.bytes, pos + 30 + entry.nameBytes.length);
  return pos + 30 + entry.nameBytes.length + entry.bytes.length;
}

function writeCentralHeader(view: DataView, out: Uint8Array, pos: number, entry: PreparedZipEntry): number {
  view.setUint32(pos, 0x02014b50, true);
  view.setUint16(pos + 4, 20, true);
  view.setUint16(pos + 6, 20, true);
  view.setUint16(pos + 8, 0x0800, true);
  view.setUint16(pos + 10, 0, true);
  view.setUint16(pos + 12, 0, true);
  view.setUint16(pos + 14, 0x5421, true);
  view.setUint32(pos + 16, entry.crc, true);
  view.setUint32(pos + 20, entry.bytes.length, true);
  view.setUint32(pos + 24, entry.bytes.length, true);
  view.setUint16(pos + 28, entry.nameBytes.length, true);
  view.setUint16(pos + 30, 0, true);
  view.setUint16(pos + 32, 0, true);
  view.setUint16(pos + 34, 0, true);
  view.setUint16(pos + 36, 0, true);
  view.setUint32(pos + 38, 0, true);
  view.setUint32(pos + 42, entry.offset, true);
  out.set(entry.nameBytes, pos + 46);
  return pos + 46 + entry.nameBytes.length;
}

export function buildZip(entries: readonly ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const prepared: PreparedZipEntry[] = [];
  let localTotal = 0;
  let centralTotal = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    prepared.push({
      nameBytes,
      bytes: entry.bytes,
      crc: crc32(entry.bytes),
      offset: localTotal,
    });
    localTotal += 30 + nameBytes.length + entry.bytes.length;
    centralTotal += 46 + nameBytes.length;
  }

  const out = new Uint8Array(localTotal + centralTotal + 22);
  const view = new DataView(out.buffer);
  for (const entry of prepared) {
    writeLocalHeader(view, out, entry);
  }

  let cursor = localTotal;
  for (const entry of prepared) {
    cursor = writeCentralHeader(view, out, cursor, entry);
  }

  view.setUint32(cursor, 0x06054b50, true);
  view.setUint16(cursor + 4, 0, true);
  view.setUint16(cursor + 6, 0, true);
  view.setUint16(cursor + 8, prepared.length, true);
  view.setUint16(cursor + 10, prepared.length, true);
  view.setUint32(cursor + 12, centralTotal, true);
  view.setUint32(cursor + 16, localTotal, true);
  view.setUint16(cursor + 20, 0, true);
  return out;
}
