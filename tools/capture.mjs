// Capture the four dossier screenshots from the staged ?shot= states
// using headless Chrome against the local server, then convert to JPEG.
// Run: node tools/capture.mjs   (needs Chrome + ffmpeg on this machine)
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const entry = join(here, '..');
const shotsDir = join(entry, 'screenshots');
mkdirSync(shotsDir, { recursive: true });

const CHROME = process.env.CHROME ||
  join(process.env.HOME, '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const PORT = 8931;

const server = spawn('node', [join(entry, 'serve.ts')], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 900));

const SHOTS = [
  ['1-start.jpg', 'start'],
  ['2-play.jpg', 'play'],
  ['3-action.jpg', 'action'],
  ['4-end.jpg', 'end'],
];

try {
  for (const [name, shot] of SHOTS) {
    const png = join(shotsDir, name.replace('.jpg', '.png'));
    const jpg = join(shotsDir, name);
    execFileSync(CHROME, [
      '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
      '--window-size=1280,820', '--force-device-scale-factor=1',
      '--virtual-time-budget=5000',
      `--screenshot=${png}`,
      `http://localhost:${PORT}/?shot=${shot}&seed=7`,
    ], { stdio: 'pipe', timeout: 60000 });
    if (!existsSync(png)) throw new Error(`no screenshot for ${shot}`);
    execFileSync('python3', ['-c',
      'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=86)',
      png, jpg], { stdio: 'pipe', timeout: 30000 });
    execFileSync('rm', [png]);
    console.log(name, statSync(jpg).size, 'bytes');
  }
} finally {
  server.kill();
}
