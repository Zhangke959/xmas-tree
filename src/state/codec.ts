import LZString from 'lz-string';
import type { CardState, MusicId } from './schema';
import { MUSIC_META } from './schema';
import { DEFAULT_MESSAGE, defaultCard, normalizeCard } from './defaults';
import { AURORA_TONE_IDS, LEGACY_PALETTE_IDS, TREE_TONE_IDS } from '../scene/palettes';

/**
 * Share links carry a whole card inside the URL hash. Two containers are in
 * play, whichever is shorter wins:
 *
 * `~` + base64url(bit stream) — v8, best for short cards (the default card is
 *     only four characters). Wire format:
 *       4   version = 8 (7 = same layout without the letter flag)
 *       3   tree tone index
 *       3   aurora tone index
 *       2   music index
 *       1   letter flag (1 = sealed letter, 0 = tree only)
 *       2   mode for `to`     (0 literal, 1 empty, 2 the default value)
 *       2   mode for `from`
 *       2   mode for `text`
 *       ... literal strings: varint byte length + UTF-8 bytes
 *
 * `z` + LZString.compressToEncodedURIComponent(text) — v8, used once the wish
 *     is long enough that deflating the text beats the raw UTF-8 bit stream
 *     (roughly past a dozen characters). Payload:
 *       "<tree>,<aurora>,<music>,<0|1>" U+0001 <to> U+0001 <from> U+0001 <text>
 *     (a three-number head still decodes as letter = true)
 */
const VERSION = 8;
const LEGACY_V7 = 7;
const LEGACY_V6 = 6;
const LEGACY_V3 = 3;
const LEGACY_V4 = 4;
const LEGACY_V5 = 5;

const MUSICS: MusicId[] = MUSIC_META.map((entry) => entry.id);

const indexOf = <T,>(list: readonly T[], value: T): number => {
  const index = list.indexOf(value);
  return index < 0 ? 0 : index;
};

class BitWriter {
  private bytes: number[] = [];
  private current = 0;
  private used = 0;

  bits(value: number, width: number) {
    for (let i = width - 1; i >= 0; i--) {
      this.current = (this.current << 1) | ((value >>> i) & 1);
      this.used += 1;
      if (this.used === 8) {
        this.bytes.push(this.current);
        this.current = 0;
        this.used = 0;
      }
    }
  }

  varint(value: number) {
    let rest = Math.max(0, Math.floor(value));
    while (rest >= 0x80) {
      this.bits((rest & 0x7f) | 0x80, 8);
      rest >>>= 7;
    }
    this.bits(rest, 8);
  }

  text(value: string) {
    const bytes = new TextEncoder().encode(value);
    this.varint(bytes.length);
    for (const byte of bytes) this.bits(byte, 8);
  }

  finish(): Uint8Array {
    if (this.used > 0) this.bytes.push((this.current << (8 - this.used)) & 0xff);
    return Uint8Array.from(this.bytes);
  }
}

class BitReader {
  private position = 0;
  private current = 0;
  private left = 0;

  constructor(private readonly bytes: Uint8Array) {}

  bits(width: number): number {
    let value = 0;
    for (let i = 0; i < width; i++) {
      if (this.left === 0) {
        if (this.position >= this.bytes.length) throw new Error('eof');
        this.current = this.bytes[this.position++];
        this.left = 8;
      }
      this.left -= 1;
      value = (value << 1) | ((this.current >>> this.left) & 1);
    }
    return value;
  }

  varint(): number {
    let value = 0;
    let shift = 0;
    for (;;) {
      const byte = this.bits(8);
      value |= (byte & 0x7f) << shift;
      if ((byte & 0x80) === 0) break;
      shift += 7;
      if (shift > 21) throw new Error('varint');
    }
    return value >>> 0;
  }

  text(): string {
    const length = this.varint();
    if (length > 4096) throw new Error('text too long');
    if (length === 0) return '';
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) out[i] = this.bits(8);
    return new TextDecoder().decode(out);
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

const MODE_LITERAL = 0;
const MODE_EMPTY = 1;
const MODE_DEFAULT = 2;

export function encodeCard(card: CardState): string {
  const packed = encodePacked(card);
  const squeezed = encodeCompressed(card);
  return squeezed.length < packed.length ? squeezed : packed;
}

/** LZ-compressed container: wins as soon as the wish is more than a few words. */
function encodeCompressed(card: CardState): string {
  const head = [
    indexOf(TREE_TONE_IDS, card.tree),
    indexOf(AURORA_TONE_IDS, card.aurora),
    indexOf(MUSICS, card.music),
    card.letter ? 1 : 0,
  ].join(',');
  // Tree-only cards carry no letter copy, so the link stays short.
  const [to, from, text] = card.letter ? [card.to, card.from, card.text] : ['', '', ''];
  const payload = [head, to, from, text].join('\u0001');
  return `z${LZString.compressToEncodedURIComponent(payload)}`;
}

function encodePacked(card: CardState): string {
  const writer = new BitWriter();
  writer.bits(VERSION, 4);
  writer.bits(indexOf(TREE_TONE_IDS, card.tree), 3);
  writer.bits(indexOf(AURORA_TONE_IDS, card.aurora), 3);
  writer.bits(indexOf(MUSICS, card.music), 2);
  writer.bits(card.letter ? 1 : 0, 1);

  const fields: Array<[string, string]> = [
    [card.to, ''],
    [card.from, ''],
    [card.text, DEFAULT_MESSAGE],
  ];
  for (const [value, fallback] of fields) {
    const mode = value === '' ? MODE_EMPTY : value === fallback ? MODE_DEFAULT : MODE_LITERAL;
    writer.bits(mode, 2);
    if (mode === MODE_LITERAL) writer.text(value);
  }

  return `~${toBase64Url(writer.finish())}`;
}

/* ------------------------------- v8 ------------------------------- */

const SEP = '\u0001';

function decodeCompressed(payload: string): CardState | null {
  const body = payload.slice(1);
  // Copy/paste paths sometimes percent-encode the two non-base64 symbols the
  // LZString alphabet uses, so try the raw string first and the decoded one next.
  const candidates = [body];
  if (/%[0-9a-f]{2}/i.test(body)) {
    candidates.push(body.replace(/%2B/gi, '+').replace(/%24/g, '$'));
    try {
      candidates.push(decodeURIComponent(body));
    } catch {
      /* keep the replaced variant */
    }
  }
  for (const candidate of candidates) {
    const raw = LZString.decompressFromEncodedURIComponent(candidate);
    if (!raw) continue;
    const parts = raw.split(SEP);
    if (parts.length !== 4) continue;
    const head = parts[0].split(',');
    if (head.length !== 3 && head.length !== 4) continue;
    const [treeIndex, auroraIndex, musicIndex] = head.map((value) => Number(value));
    if (!Number.isInteger(treeIndex) || !Number.isInteger(auroraIndex) || !Number.isInteger(musicIndex)) continue;
    const letter = head.length === 4 ? head[3] === '1' : true;
    const tree = TREE_TONE_IDS[treeIndex];
    const aurora = AURORA_TONE_IDS[auroraIndex];
    const music = MUSICS[musicIndex];
    if (!tree || !aurora || !music) continue;
    return normalizeCard({
      tree,
      aurora,
      music,
      to: parts[1],
      from: parts[2],
      text: parts[3],
      letter,
      ts: Date.now(),
    });
  }
  return null;
}

/* ------------------------------- legacy ------------------------------- */

const LEGACY_THEME_PALETTE: Record<string, string> = {
  mixed: 'aurora',
  blue: 'ice',
  green: 'forest',
  pink: 'rose',
};

/** Old 2D palettes never had an aurora equivalent; keep the closest mood. */
const LEGACY_SCENE_PALETTE: Record<string, string> = {
  warm: 'aurora',
  mint: 'forest',
  berry: 'rose',
  gold: 'platinum',
};

/** Legacy decoders emit the old single-palette field; normalizeCard maps it. */
type Decoded = Partial<CardState> & { palette?: string };

const readLegacyTexts = (reader: BitReader): Decoded => {
  const defaults = ['你', '我', '圣诞快乐！愿这棵树替我把一整年的好运，都挂在你身上。'];
  const read = (fallback: string) => (reader.bits(1) === 1 ? fallback : reader.text());
  return { to: read(defaults[0]), from: read(defaults[1]), text: read(defaults[2]) };
};

function decodeV5(reader: BitReader): Decoded {
  const theme = ['blue', 'green', 'mixed', 'pink'][reader.bits(2)] ?? 'mixed';
  reader.bits(1); // photo
  reader.bits(1); // gift
  reader.bits(1); // card
  reader.bits(1); // sock
  reader.bits(3); // photo id
  const music = MUSICS[reader.bits(2)];
  const texts = readLegacyTexts(reader);
  // two more legacy fields (gift title/body) follow the shared three
  return { ...texts, music, palette: LEGACY_THEME_PALETTE[theme] ?? 'aurora' };
}

function decodeV4(reader: BitReader): Decoded {
  const theme = ['blue', 'green', 'mixed', 'pink'][reader.bits(2)] ?? 'mixed';
  reader.bits(1);
  reader.bits(1);
  reader.bits(1);
  reader.bits(1);
  reader.bits(3);
  const texts = readLegacyTexts(reader);
  return { ...texts, music: 'none', palette: LEGACY_THEME_PALETTE[theme] ?? 'aurora' };
}

function decodeV3(reader: BitReader): Decoded {
  const scenePalette = ['warm', 'mint', 'berry', 'gold'][reader.bits(2)] ?? 'warm';
  reader.bits(3); // background
  reader.bits(2); // snow
  reader.bits(2); // tree style
  reader.bits(2); // topper
  reader.bits(5); // size
  reader.bits(2); // stocking skin
  reader.bits(2); // gift kind
  const music = MUSICS[reader.bits(2)];
  if (reader.bits(1) === 0) {
    const count = reader.bits(5);
    for (let i = 0; i < count; i++) {
      reader.bits(10);
      reader.bits(10);
      reader.bits(3);
      if (reader.bits(5) === 31) reader.bits(24);
    }
  }
  const texts = readLegacyTexts(reader);
  return {
    ...texts,
    music,
    palette: LEGACY_SCENE_PALETTE[scenePalette] ?? 'aurora',
  };
}

function decodeJsonPayload(payload: string): Decoded | null {
  const json = LZString.decompressFromEncodedURIComponent(payload);
  if (!json) return null;
  const raw = JSON.parse(json) as Record<string, unknown>;
  if (!raw || typeof raw !== 'object') return null;

  const message = (raw.message ?? {}) as Partial<CardState>;
  const compact = Array.isArray(raw.m) ? (raw.m as unknown[]) : null;
  const theme = typeof raw.theme === 'string' ? raw.theme : undefined;
  const music = typeof raw.music === 'string' ? (raw.music as MusicId) : undefined;

  return {
    palette: theme ? (LEGACY_THEME_PALETTE[theme] ?? 'aurora') : 'aurora',
    to: typeof message.to === 'string' ? message.to : compact && typeof compact[0] === 'string' ? compact[0] : undefined,
    from:
      typeof message.from === 'string' ? message.from : compact && typeof compact[1] === 'string' ? compact[1] : undefined,
    text:
      typeof message.text === 'string' ? message.text : compact && typeof compact[2] === 'string' ? compact[2] : undefined,
    music: music ?? (typeof raw.u === 'number' ? MUSICS[raw.u] : undefined),
  };
}

export function decodeCard(payload: string): CardState | null {
  try {
    if (payload.startsWith('~')) {
      const reader = new BitReader(fromBase64Url(payload.slice(1)));
      const version = reader.bits(4);
      if (version === VERSION || version === LEGACY_V7) {
        const hasLetterFlag = version === VERSION;
        const tree = TREE_TONE_IDS[reader.bits(3)] ?? 'silver';
        const aurora = AURORA_TONE_IDS[reader.bits(3)] ?? 'aurora';
        const music = MUSICS[reader.bits(2)] ?? 'jingle';
        const letter = hasLetterFlag ? reader.bits(1) === 1 : true;
        const read = (fallback: string) => {
          const mode = reader.bits(2);
          if (mode === MODE_EMPTY) return '';
          if (mode === MODE_DEFAULT) return fallback;
          return reader.text();
        };
        return normalizeCard({
          tree,
          aurora,
          music,
          to: read(''),
          from: read(''),
          text: read(DEFAULT_MESSAGE),
          letter,
          ts: Date.now(),
        });
      }
      if (version === LEGACY_V6) {
        // v6 stored one palette; both knobs inherit it.
        const palette = LEGACY_PALETTE_IDS[reader.bits(3)] ?? 'aurora';
        const music = MUSICS[reader.bits(2)] ?? 'jingle';
        const read = (fallback: string) => {
          const mode = reader.bits(2);
          if (mode === MODE_EMPTY) return '';
          if (mode === MODE_DEFAULT) return fallback;
          return reader.text();
        };
        return normalizeCard({
          palette,
          music,
          to: read(''),
          from: read(''),
          text: read(DEFAULT_MESSAGE),
          ts: Date.now(),
        } as Partial<CardState>);
      }
      if (version === LEGACY_V5) return normalizeCard(decodeV5(reader));
      if (version === LEGACY_V4) return normalizeCard(decodeV4(reader));
      if (version === LEGACY_V3) return normalizeCard(decodeV3(reader));
      return null;
    }
    if (payload.startsWith('z')) {
      const squeezed = decodeCompressed(payload);
      if (squeezed) return squeezed;
    }
    const legacy = decodeJsonPayload(payload);
    return legacy ? normalizeCard(legacy) : null;
  } catch {
    return null;
  }
}

const PREFIX = '#/t/';

export function parsePayloadFromHash(hash: string): string | null {
  if (!hash.startsWith(PREFIX)) return null;
  const payload = hash.slice(PREFIX.length);
  return payload.length > 2 ? payload : null;
}

export function buildShareUrl(card: CardState): string {
  const base = `${location.origin}${location.pathname}`;
  return `${base}${PREFIX}${encodeCard(card)}`;
}
