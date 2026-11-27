// The Printer Finally Answers — make.fun entry v2
// Bounty: https://make.fun/c/u-mang-the-printer-finally-answers-8fbf0907
// The program writes the locked one-line comeback (99 chars, byte-exact)
// to entry.txt inside the grader's output directory. Node-only APIs.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ENTRY_TEXT =
  "I queued your last slap as a print job; it's the first thing you've sent me without pressing Print.";

const EXPECTED_CHARS = 99;
const FILE_NAME = 'entry.txt';

function outputDir(): string {
  return (
    process.env.MAKEFUN_OUTPUT_DIR ||
    process.env.MAKEFUN_OUTPUT ||
    '/output'
  );
}

function writeEntry(dir: string): string {
  mkdirSync(dir, { recursive: true });
  const target = join(dir, FILE_NAME);
  writeFileSync(target, ENTRY_TEXT, 'utf8');
  return target;
}

function verifyEntry(target: string): void {
  const back = readFileSync(target, 'utf8');
  if (back !== ENTRY_TEXT) {
    throw new Error('entry.txt does not match the locked text');
  }
  // The bounty gate also refuses a file that is only white space.
  if (back.trim().length === 0) {
    throw new Error('entry.txt must not be only white space');
  }
  if (back.length !== EXPECTED_CHARS) {
    throw new Error(
      `entry.txt must be ${EXPECTED_CHARS} chars, got ${back.length}`,
    );
  }
  if (Buffer.byteLength(back, 'utf8') !== EXPECTED_CHARS) {
    throw new Error('entry.txt byte length mismatch');
  }
}

const dir = outputDir();
const target = writeEntry(dir);
verifyEntry(target);
console.log(`Wrote entry.txt (${EXPECTED_CHARS} chars) to ${dir}`);
