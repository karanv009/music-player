// Bounded, read-only parsing of common embedded cover-art formats.
// No audio decoding and no network requests.
export type Cover = { bytes: Uint8Array<ArrayBuffer>; extension: "jpg" | "png" | "webp" };
export type ReadAt = (position: number, length: number) => Promise<Uint8Array<ArrayBuffer>>;
const MAX_IMAGE = 2 * 1024 * 1024;
const MAX_TAG = 8 * 1024 * 1024;
const text = (b: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...b.subarray(start, start + length));
function be(b: Uint8Array, p: number, count: number) {
  if (p < 0 || p + count > b.length) return -1;
  let result = 0;
  for (let n = 0; n < count; n++) result = result * 256 + b[p + n];
  return result;
}
function syncsafe(b: Uint8Array, p: number) {
  if (p + 4 > b.length) return -1;
  let n = 0;
  for (let i = p; i < p + 4; i++) {
    if (b[i] & 0x80) return -1;
    n = n * 128 + b[i];
  }
  return n;
}
function picture(bytes: Uint8Array): Cover | null {
  if (bytes.length < 12 || bytes.length > MAX_IMAGE) return null;
  const extension = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff ? "jpg"
    : be(bytes, 0, 4) === 0x89504e47 && be(bytes, 4, 4) === 0x0d0a1a0a ? "png"
    : text(bytes, 0, 4) === "RIFF" && text(bytes, 8, 4) === "WEBP" ? "webp" : null;
  return extension ? { bytes: new Uint8Array(bytes), extension } : null;
}
function deunsync(raw: Uint8Array) {
  const out = new Uint8Array(raw.length);
  let k = 0;
  for (let i = 0; i < raw.length; i++) {
    out[k++] = raw[i];
    if (raw[i] === 0xff && raw[i + 1] === 0) i++;
  }
  return out.subarray(0, k);
}
function parsePictureFrame(frame: Uint8Array, v2: boolean) {
  const enc = frame[0];
  if (enc > 3 || frame.length < 6) return null;
  let p = v2 ? 4 : frame.indexOf(0, 1) + 1;
  if (p <= 0 || p >= frame.length) return null;
  const type = frame[p++];
  if (enc === 1 || enc === 2) {
    while (p + 1 < frame.length && (frame[p] !== 0 || frame[p + 1] !== 0)) p += 2;
    if (p + 1 >= frame.length) return null;
    p += 2;
  } else {
    const end = frame.indexOf(0, p);
    if (end < 0) return null;
    p = end + 1;
  }
  const cover = picture(frame.subarray(p));
  return cover ? { type, cover } : null;
}
async function id3(read: ReadAt, start: number, size: number): Promise<Cover | null> {
  const h = await read(start, 10);
  if (h.length !== 10 || text(h, 0, 3) !== "ID3") return null;
  const version = h[3], flags = h[5], length = syncsafe(h, 6);
  if (![2, 3, 4].includes(version) || length < 1 || length > MAX_TAG || length + 10 > size) return null;
  if (version === 2 && (flags & 0x40)) return null; // compressed tags are unsupported
  let bytes: Uint8Array = await read(start + 10, length);
  if (version < 4 && (flags & 0x80)) bytes = deunsync(bytes);
  let p = 0;
  if (version >= 3 && (flags & 0x40)) {
    const extended = version === 4 ? syncsafe(bytes, 0) : be(bytes, 0, 4) + 4;
    if (extended < 4 || extended > bytes.length) return null;
    p = extended;
  }
  const v2 = version === 2, header = v2 ? 6 : 10;
  let alternative: Cover | null = null;
  while (p + header <= bytes.length) {
    const id = text(bytes, p, v2 ? 3 : 4);
    if (!/^[A-Z0-9]+$/.test(id)) break;
    const n = v2 ? be(bytes, p + 3, 3) : version === 4 ? syncsafe(bytes, p + 4) : be(bytes, p + 4, 4);
    if (n <= 0 || p + header + n > bytes.length) break;
    if (id === "APIC" || id === "PIC") {
      const formatFlags = v2 ? 0 : bytes[p + 9];
      // Skip encrypted/compressed frames; account for group ID/data-length fields.
      if (!(version === 3 && (formatFlags & 0xc0)) && !(version === 4 && (formatFlags & 0x0c))) {
        let frame = bytes.subarray(p + header, p + header + n);
        if (version === 3 && (formatFlags & 0x20)) frame = frame.subarray(1);
        if (version === 4) {
          if ((flags & 0x80) || (formatFlags & 0x02)) frame = deunsync(frame);
          if (formatFlags & 0x40) frame = frame.subarray(1);
          if (formatFlags & 0x01) frame = frame.subarray(4);
        }
        const found = parsePictureFrame(frame, v2);
        if (found?.type === 3) return found.cover;
        if (found && !alternative) alternative = found.cover;
      }
    }
    p += header + n;
  }
  return alternative;
}
function flacPicture(block: Uint8Array) {
  let p = 4;
  const mimeLength = be(block, p, 4);
  if (mimeLength < 0 || mimeLength > block.length - p - 4) return null;
  p += 4 + mimeLength;
  const descriptionLength = be(block, p, 4);
  if (descriptionLength < 0 || descriptionLength > block.length - p - 4) return null;
  p += 4 + descriptionLength + 16; // width, height, bit depth, color count
  const n = be(block, p, 4);
  if (n < 0 || n > block.length - p - 4) return null;
  return picture(block.subarray(p + 4, p + 4 + n));
}
async function flac(read: ReadAt, size: number) {
  let alternative: Cover | null = null;
  let p = 4;
  for (let blocks = 0; blocks < 128 && p + 4 <= size; blocks++) {
    const h = await read(p, 4);
    if (h.length !== 4) break;
    const n = be(h, 1, 3);
    if (p + 4 + n > size) break;
    if ((h[0] & 0x7f) === 6 && n <= MAX_IMAGE + 65536) {
      const block = await read(p + 4, n);
      const cover = flacPicture(block);
      if (cover && be(block, 0, 4) === 3) return cover;
      if (cover && !alternative) alternative = cover;
    }
    p += 4 + n;
    if (h[0] & 0x80) break;
  }
  return alternative;
}
async function mp4(read: ReadAt, size: number) {
  let budget = 2048;
  async function walk(start: number, end: number, parent: string, depth: number): Promise<Cover | null> {
    if (depth > 7) return null;
    for (let p = start; p + 8 <= end && budget-- > 0;) {
      const h = await read(p, Math.min(16, end - p));
      if (h.length < 8) return null;
      let n = be(h, 0, 4), header = 8;
      const name = text(h, 4, 4);
      if (n === 1) {
        if (h.length < 16) return null;
        n = be(h, 8, 4) * 4294967296 + be(h, 12, 4);
        header = 16;
      } else if (n === 0) n = end - p;
      if (!Number.isSafeInteger(n) || n < header || n > end - p) return null;
      const body = p + header, next = p + n;
      if (parent === "covr" && name === "data" && next - body >= 8 && next - body - 8 <= MAX_IMAGE) {
        const cover = picture(await read(body + 8, next - body - 8));
        if (cover) return cover;
      } else if (["moov", "udta", "meta", "ilst", "covr"].includes(name)) {
        const cover = await walk(body + (name === "meta" ? 4 : 0), next, name, depth + 1);
        if (cover) return cover;
      }
      p = next;
    }
    return null;
  }
  return walk(0, size, "", 0);
}
export async function findEmbeddedArtwork(read: ReadAt, size: number): Promise<Cover | null> {
  if (!Number.isSafeInteger(size) || size < 12) return null;
  const first = await read(0, 12);
  if (text(first, 0, 3) === "ID3") return id3(read, 0, size);
  if (text(first, 0, 4) === "fLaC") return flac(read, size);
  if (text(first, 4, 4) === "ftyp" || text(first, 4, 4) === "moov" || text(first, 4, 4) === "free" || text(first, 4, 4) === "mdat") return mp4(read, size);
  if (text(first, 0, 4) === "RIFF" && text(first, 8, 4) === "WAVE") {
    for (let p = 12, n = 0; p + 8 <= size && n < 512; n++) {
      const h = await read(p, 8);
      if (h.length < 8) break;
      const len = h[4] + h[5] * 256 + h[6] * 65536 + h[7] * 16777216;
      if (len > size - p - 8) break;
      if (text(h, 0, 4).toLowerCase() === "id3 ") return id3(read, p + 8, len);
      p += 8 + len + (len % 2);
    }
  }
  return null;
}
