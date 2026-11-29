// Interactive play-test for Lullock: drives the real game in headless
// Chromium with keyboard and mouse and checks the loop end to end —
// title, start with a key, drag the ring to settle two petals by hand,
// light falls, no page errors. Prints PASS/FAIL per check.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';

const root = new URL('./', import.meta.url).pathname;
const server = spawn('node', ['serve.ts', '--port', '8124'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({
  executablePath: '/home/hatch/workspace/makefun/threejs-fps-02/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (err) => errors.push('PAGE ERROR: ' + String(err).slice(0, 300)));
page.on('console', (msg) => {
  if (msg.type() === 'error' && !msg.text().includes('404')) errors.push('CONSOLE ERROR: ' + msg.text().slice(0, 300));
});
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`);
const state = () => page.evaluate(() => {
  const g = window.__lullock;
  return {
    screen: g.screen,
    settled: g.settled(),
    light: g.light(),
    errorDeg: g.ring.state.errorDeg,
    velocity: g.ring.state.velocityDegPerSec,
    angle: g.ring.state.angleDeg,
  };
});

await page.goto('http://localhost:8124/', { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(800);
let s = await state();
check('title screen on load', s.screen === 'title', s.screen);
check('ring drifts on its own on the title screen', Math.abs(s.velocity - 3) < 0.5, `vel=${s.velocity.toFixed(2)} deg/s`);

await page.keyboard.press('Enter');
await page.waitForTimeout(300);
s = await state();
check('a key starts play', s.screen === 'play', s.screen);

// Drag the ring by hand: grip it at 3 o'clock and walk the mouse around
// the circle in small steps, steering the glowing petal into the beam
// and holding it there until it settles. Two petals, the slow way.
const CX = 640;
const CY = 380;
const R = 190;
const pointAt = (angleDeg) => {
  const radians = (angleDeg * Math.PI) / 180;
  return { x: CX + Math.sin(radians) * R, y: CY - Math.cos(radians) * R };
};
let mouseAngle = 90;
const start = pointAt(mouseAngle);
await page.mouse.move(start.x, start.y);
await page.mouse.down();
let settledTarget = 2;
let settledAt = null;
const deadline = Date.now() + 120000;
while (Date.now() < deadline) {
  s = await state();
  if (s.settled >= settledTarget) { settledAt = s.settled; break; }
  // Steer toward the beam, a degree or two at a time; hold still inside it.
  let stepDeg = 0;
  if (Math.abs(s.errorDeg) > 6) stepDeg = Math.max(-1.2, Math.min(1.2, -s.errorDeg * 0.2));
  mouseAngle = (mouseAngle + stepDeg + 360) % 360;
  const p = pointAt(mouseAngle);
  await page.mouse.move(p.x, p.y);
  await page.waitForTimeout(50);
}
await page.mouse.up();
// Let the seen light ease to its settled level before reading it.
await page.waitForTimeout(5000);
s = await state();
check('dragging settles petals by hand', settledAt !== null && settledAt >= 2, `settled=${s.settled}`);
check('light fell after settles', s.light < 0.9, `light=${s.light.toFixed(2)}`);
check('ring still drifts gently after settling', Math.abs(s.velocity) < 19, `vel=${s.velocity.toFixed(2)} deg/s`);
check('no page errors', errors.length === 0, errors.join(' | '));

await browser.close();
server.kill();
console.log('done');
