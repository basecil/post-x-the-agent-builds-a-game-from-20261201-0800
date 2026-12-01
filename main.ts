// main.ts — entry program for the post-x bounty.
// Copies POST.json from the repository root to the output directory.
// Node 22 stdlib only: no network, no environment secrets, no files
// outside the repository. The two grader runs write identical bytes.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const source = join(botDir, 'POST.json');
if (!existsSync(source)) {
  // Fail loudly with the exact path, so a bad run is diagnosable
  // instead of dying on a bare ENOENT from copyFileSync.
  throw new Error(`POST.json not found in bot directory: ${source}`);
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(source, join(outputDir, 'POST.json'));
