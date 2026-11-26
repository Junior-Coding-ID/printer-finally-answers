// The Printer Finally Answers — make.fun entry
// Bounty: https://make.fun/competitions/u-mang-the-printer-finally-answers-8fbf0907
// Writes the final one-line answer (144 chars, byte-exact) to entry.txt.
// Node-only APIs (no Deno). Output dir from argv[2] || '/output'.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ANSWER =
  'After 412,809 pages of your spreadsheets, I throw Error 13.B2 on purpose because slapping my casing is the closest thing to applause I ever get.';

const outDir = process.argv[2] || '/output';

mkdirSync(outDir, { recursive: true });
const entryPath = join(outDir, 'entry.txt');
writeFileSync(entryPath, ANSWER, 'utf8');
// Verify byte-exactness: the bounty gate is 1-240 chars and the answer is 144.
const written = readFileSync(entryPath, 'utf8');
if (written !== ANSWER || Buffer.byteLength(written, 'utf8') !== 144) {
  throw new Error(`entry.txt mismatch: expected 144 bytes, got ${Buffer.byteLength(written, 'utf8')}`);
}
console.log(`Wrote entry.txt (${ANSWER.length} chars) to ${outDir}`);
