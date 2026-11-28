// The Printer Finally Answers — v3 dossier builder.
//
// Writes the entry line to the output directory and builds a
// deterministic dossier.json for it with the kit's vendor library.
//
// Run: node main.ts
// Output directory: MAKEFUN_OUTPUT_DIR, else MAKEFUN_OUTPUT, else /output.
// The program only ever clears the *contents* of the output directory;
// it never removes the directory itself.
//
// Written in plain JavaScript syntax inside this .ts file on purpose:
// `node --check main.ts` has to pass, and that check parses the file
// without type stripping.

import { buildDossier } from './vendor/makefun-game.ts';
import { deflateSync } from 'node:zlib';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// The entry line, exactly as submitted. One line, 91 characters.
const ENTRY_TEXT =
  'Paper jammed in Tray 2; the spot you keep slapping has the same wiring as my Cancel button.';

const OUTPUT_DIR =
  process.env.MAKEFUN_OUTPUT_DIR ?? process.env.MAKEFUN_OUTPUT ?? '/output';

// Text budget for the dossier the vendor library builds.
const DOSSIER_TEXT_MAX_BYTES = 64 * 1024;

/** Empty the output directory's contents, leaving the directory itself. */
function clearOutputDir(dir) {
  mkdirSync(dir, { recursive: true });
  for (const child of readdirSync(dir)) {
    rmSync(join(dir, child), { recursive: true, force: true });
  }
}

// ------------------------------------------------------------ tiny PNGs
// The dossier needs render images, so this builder draws three small
// solid-colour PNGs itself: fixed pixels, fixed compression, no clock,
// no randomness — the same bytes on every run.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  const typeBytes = new TextEncoder().encode(type);
  out.set(typeBytes, 4);
  out.set(data, 8);
  const merged = new Uint8Array(typeBytes.length + data.length);
  merged.set(typeBytes, 0);
  merged.set(data, typeBytes.length);
  view.setUint32(8 + data.length, crc32(merged));
  return out;
}

/** A solid-colour RGB PNG, built byte by byte. */
function solidPng(width, height, r, g, b) {
  const row = new Uint8Array(1 + width * 3);
  for (let x = 0; x < width; x++) {
    row[1 + x * 3] = r;
    row[1 + x * 3 + 1] = g;
    row[1 + x * 3 + 2] = b;
  }
  const raw = new Uint8Array(row.length * height);
  for (let y = 0; y < height; y++) raw.set(row, y * row.length);
  const ihdr = new Uint8Array(13);
  const header = new DataView(ihdr.buffer);
  header.setUint32(0, width);
  header.setUint32(4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', new Uint8Array(0)),
  ];
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

// ------------------------------------------------------------ the page

/** The single static page the dossier documents: the line on its own. */
function indexHtml() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The Printer Finally Answers</title>
<style>body { font-family: monospace; margin: 2em; } blockquote { font-size: 1.4em; }</style>
</head>
<body>
<h1>The Printer Finally Answers</h1>
<blockquote>${ENTRY_TEXT}</blockquote>
<p>One line, ${ENTRY_TEXT.length} characters.</p>
</body>
</html>
`;
}

// ------------------------------------------------------------ the dossier

/**
 * Build dossier.json from a throwaway staging tree (a game page plus
 * three renders), then delete the staging tree. The dossier's bytes
 * depend only on those fixed inputs, so two runs are byte-identical.
 */
function buildDossierJson() {
  const staging = mkdtempSync(join(tmpdir(), 'printer-v3-dossier-'));
  try {
    const gameDir = join(staging, 'game');
    const shotsDir = join(staging, 'screenshots');
    mkdirSync(gameDir, { recursive: true });
    mkdirSync(shotsDir, { recursive: true });
    writeFileSync(join(gameDir, 'index.html'), indexHtml(), 'utf8');
    const renders = [
      ['render-1.png', [245, 242, 234]], // paper
      ['render-2.png', [32, 32, 36]], // the machine
      ['render-3.png', [201, 162, 39]], // the amber warning light
    ];
    for (const [name, [r, g, b]] of renders) {
      writeFileSync(join(shotsDir, name), solidPng(96, 54, r, g, b));
    }
    return buildDossier(staging, { text_max_bytes: DOSSIER_TEXT_MAX_BYTES });
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

// ------------------------------------------------------------ entry point

function main() {
  clearOutputDir(OUTPUT_DIR);
  writeFileSync(join(OUTPUT_DIR, 'entry.txt'), ENTRY_TEXT, 'utf8');
  const dossier = buildDossierJson();
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
}

main();
