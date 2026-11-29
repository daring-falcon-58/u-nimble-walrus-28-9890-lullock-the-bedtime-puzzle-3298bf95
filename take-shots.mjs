// Takes Lullock's screenshots: serves game/ locally, opens each ?shot=
// scene in headless Chromium, waits for window.__shotReady, and saves a
// 1280x720 JPEG. Prints each file's bytes; the gate allows at most
// 256 KiB per screenshot.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const root = new URL('./', import.meta.url).pathname;
const shots = JSON.parse(readFileSync(`${root}shots.json`, 'utf8'));
const server = spawn('node', ['serve.ts', '--port', '8123'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({
  executablePath: '/home/hatch/workspace/makefun/threejs-fps-02/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (err) => console.log('PAGE ERROR:', String(err).slice(0, 400)));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log('CONSOLE ERROR:', msg.text().slice(0, 400));
});

for (const shot of shots) {
  await page.goto(`http://localhost:8123/${shot.query}`, { waitUntil: 'load', timeout: 60000 });
  try {
    await page.waitForFunction(() => window.__shotReady, null, { timeout: 30000 });
  } catch {
    console.log(`TIMEOUT waiting for __shotReady on ${shot.name}`);
  }
  await page.waitForTimeout(500);
  const path = `${root}screenshots/${shot.name}`;
  await page.screenshot({ path, type: 'jpeg', quality: 82, timeout: 60000 });
  const size = statSync(path).size;
  console.log(`${shot.name}: ${size} bytes${size > 262144 ? '  *** OVER 256 KiB ***' : ''}`);
}
await browser.close();
server.kill();
console.log('done');
