// The painting: a night garden pond at dusk, the brass ring over it,
// the moonbeam from the top, the stars that come out as the scene dims.
// Everything is drawn on one canvas, from the ring's own state, so a
// screenshot is always exactly what a player sees. The palette stays
// low-contrast and warm; as the light falls every colour darkens toward
// the same deep indigo, so the scene stays readable at its dimmest.
import { FIELD, FONT, FONT_UI, PALETTE, RING } from './config.js';
import { range } from './random.js';

/** Darken a hex colour by `factor` (1 = as painted, 0 = black). */
export function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r},${g},${b})`;
}

/** Blend two hex colours; `t` 0 gives `a`, 1 gives `b`. */
export function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_GOODNIGHT = 'goodnight';

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');

  // The night sky, fixed for the session: stars and fireflies placed once
  // from the seed, so the same seed always paints the same garden.
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: range(random, 30, FIELD.width - 30),
      y: range(random, 24, 420),
      radius: range(random, 0.6, 1.9),
      phase: range(random, 0, Math.PI * 2),
      speed: range(random, 0.15, 0.5),
    });
  }
  const fireflies = [];
  for (let i = 0; i < 6; i += 1) {
    fireflies.push({
      x: range(random, 120, FIELD.width - 120),
      y: range(random, 430, 640),
      radius: range(random, 2, 3.4),
      phase: range(random, 0, Math.PI * 2),
      drift: range(random, 4, 12),
    });
  }

  function fit() {
    // Size the drawing buffer to the window (the canvas element itself
    // starts at 300x150; without this everything paints into that small
    // buffer and the rest of the scene never appears).
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = ((rect.width - FIELD.width * scale) / 2) * dpr;
    const offsetY = ((rect.height - FIELD.height * scale) / 2) * dpr;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offsetX, offsetY);
  }

  function drawSky(light, timeSec) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, shade(PALETTE.skyTop, light));
    gradient.addColorStop(1, shade(PALETTE.skyBottom, light));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Stars come out as the light falls: faint at dusk, clear by night.
    const starStrength = 0.25 + 0.75 * (1 - light);
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * star.speed + star.phase);
      ctx.globalAlpha = starStrength * twinkle;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(light, moonScale, timeSec) {
    const x = 1085;
    const y = 118;
    const radius = 46 * moonScale;
    const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 3.2);
    glow.addColorStop(0, `rgba(244,234,210,${0.34 * light + 0.08})`);
    glow.addColorStop(1, 'rgba(244,234,210,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 3.2, y - radius * 3.2, radius * 6.4, radius * 6.4);
    ctx.fillStyle = shade(PALETTE.moon, 0.35 + 0.65 * light);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    // Two quiet craters, so the moon is a moon and not a lamp.
    ctx.fillStyle = shade(PALETTE.moonGlow, (0.35 + 0.65 * light) * 0.55);
    ctx.beginPath();
    ctx.arc(x - radius * 0.3, y - radius * 0.15, radius * 0.16, 0, Math.PI * 2);
    ctx.arc(x + radius * 0.25, y + radius * 0.28, radius * 0.11, 0, Math.PI * 2);
    ctx.fill();
    void timeSec;
  }

  function drawPond(light, timeSec) {
    ctx.fillStyle = shade(PALETTE.pond, light);
    ctx.beginPath();
    ctx.ellipse(640, 680, 720, 60, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // The moon's reflection: a slow shimmer on the water.
    ctx.fillStyle = shade(PALETTE.pondShine, light);
    for (let i = 0; i < 5; i += 1) {
      const wobble = Math.sin(timeSec * 0.4 + i * 1.3) * 6;
      const width = 120 - i * 18;
      ctx.globalAlpha = (0.35 - i * 0.05) * light + 0.06;
      ctx.fillRect(1085 - width / 2 + wobble, 632 + i * 8, width, 4);
    }
    ctx.globalAlpha = 1;
  }

  function drawBeam(light, strength) {
    // The moonbeam: a soft cone from the top of the frame to the ring's
    // crown. It brightens while a petal is being held in it.
    const top = 0;
    const bottom = RING.centreY - RING.radius - 6;
    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, `rgba(247,236,200,${0.2 * light * strength})`);
    gradient.addColorStop(1, `rgba(247,236,200,${0.06 * light * strength})`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(RING.centreX - 26, top);
    ctx.lineTo(RING.centreX + 26, top);
    ctx.lineTo(RING.centreX + 64, bottom);
    ctx.lineTo(RING.centreX - 64, bottom);
    ctx.closePath();
    ctx.fill();
  }

  function petalPoint(angleDeg, radius) {
    const radians = (angleDeg * Math.PI) / 180;
    return {
      x: RING.centreX + Math.sin(radians) * radius,
      y: RING.centreY - Math.cos(radians) * radius,
    };
  }

  function drawRing(ring, light, timeSec) {
    const { angleDeg, settled, glowSec } = ring.state;
    const nextIndex = ring.nextPetalIndex();
    const stepAngle = 360 / RING.petals;

    // The ring's own soft shadow on the pond.
    ctx.fillStyle = 'rgba(5,7,15,0.35)';
    ctx.beginPath();
    ctx.ellipse(RING.centreX, RING.centreY + RING.radius + 26, RING.radius * 0.92, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // The brass band: a wide dark rim, then the warm metal.
    ctx.lineWidth = 26;
    ctx.strokeStyle = shade(PALETTE.brassDark, light);
    ctx.beginPath();
    ctx.arc(RING.centreX, RING.centreY, RING.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 18;
    ctx.strokeStyle = shade(PALETTE.brass, light);
    ctx.beginPath();
    ctx.arc(RING.centreX, RING.centreY, RING.radius, 0, Math.PI * 2);
    ctx.stroke();
    // A thin bright edge, so the ring reads even at its dimmest.
    ctx.lineWidth = 2;
    ctx.strokeStyle = shade(PALETTE.petal, 0.35 + 0.65 * light);
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(RING.centreX, RING.centreY, RING.radius - 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // The seven petals: a small leaf at each notch, turned outward.
    for (let i = 0; i < RING.petals; i += 1) {
      const worldAngle = angleDeg + i * stepAngle;
      const point = petalPoint(worldAngle, RING.radius);
      const settledPetal = i < settled;
      const isNext = i === nextIndex && !ring.state.locked;
      const pulse = isNext ? 0.65 + 0.35 * Math.sin(timeSec * 1.1) : 1;
      // A fresh settle flares, then fades to a lasting warm glow: the
      // ring visibly gathers gold as the session goes.
      const glow = settledPetal
        ? (glowSec > 0 ? Math.min(1, glowSec / 1.2) * 0.55 : 0.22)
        : 0;

      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate((worldAngle * Math.PI) / 180);
      const petalLength = settledPetal || isNext ? 34 : 28;
      const petalWidth = settledPetal || isNext ? 17 : 13;
      if (isNext || glow > 0) {
        const halo = ctx.createRadialGradient(0, -petalLength / 2, 2, 0, -petalLength / 2, 48);
        const haloStrength = isNext ? 0.5 * pulse : glow;
        halo.addColorStop(0, `rgba(255,207,125,${haloStrength})`);
        halo.addColorStop(1, 'rgba(255,207,125,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(-48, -petalLength / 2 - 48, 96, 96);
      }
      ctx.fillStyle = settledPetal
        ? shade(PALETTE.petalSettled, 0.4 + 0.6 * light)
        : shade(PALETTE.petal, (isNext ? 0.85 : 0.45) * light + 0.15);
      ctx.globalAlpha = isNext ? pulse : 1;
      ctx.beginPath();
      ctx.ellipse(0, -petalLength / 2 - 4, petalWidth / 2, petalLength / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // While a petal is held in the beam, a thin arc grows around the
    // crown: the slow count, made visible, with no numbers anywhere.
    if (ring.state.holdSec > 0.05 && !ring.state.locked) {
      const progress = ring.state.holdSec / 1.2;
      ctx.lineWidth = 4;
      ctx.strokeStyle = `rgba(255,217,160,${0.85 * light + 0.1})`;
      ctx.beginPath();
      ctx.arc(RING.centreX, RING.centreY, RING.radius + 26, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawFireflies(light, timeSec) {
    for (const fly of fireflies) {
      const x = fly.x + Math.sin(timeSec * 0.22 + fly.phase) * fly.drift;
      const y = fly.y + Math.cos(timeSec * 0.17 + fly.phase * 2) * fly.drift * 0.5;
      const glow = 0.35 + 0.3 * Math.sin(timeSec * 0.9 + fly.phase);
      ctx.fillStyle = `rgba(255,233,168,${Math.max(0.08, glow * light)})`;
      ctx.beginPath();
      ctx.arc(x, y, fly.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawProgressDots(ring, light) {
    const dotY = 668;
    const spacing = 26;
    const startX = RING.centreX - ((RING.petals - 1) * spacing) / 2;
    for (let i = 0; i < RING.petals; i += 1) {
      const filled = i < ring.state.settled;
      ctx.fillStyle = filled
        ? shade(PALETTE.petalSettled, 0.4 + 0.6 * light)
        : `rgba(154,163,184,${0.35 * light + 0.12})`;
      ctx.beginPath();
      ctx.arc(startX + i * spacing, dotY, filled ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawText(lines, light) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const line of lines) {
      ctx.font = line.font;
      ctx.fillStyle = line.color ?? shade(PALETTE.text, 0.55 + 0.45 * light);
      ctx.globalAlpha = line.alpha ?? 1;
      ctx.fillText(line.text, line.x, line.y);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Paint one frame. `view` carries the session: the ring, the breath,
   * the screen, the light level, and the clock. Every screen is painted
   * from the same scene, so the title, the play and the breathing cue
   * all read as one unhurried night.
   */
  function draw(view) {
    const { ring, breath, screen, light, timeSec } = view;
    fit();
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);

    const moonScale = screen === SCREEN_BREATH ? breath.moonScale() : 1;
    const beamStrength = screen === SCREEN_PLAY || screen === SCREEN_TITLE
      ? 1 + (ring.state.holdSec > 0 ? 0.9 : 0)
      : 0.4;

    drawSky(light, timeSec);
    drawMoon(light, moonScale, timeSec);
    drawBeam(light, beamStrength);
    drawPond(light, timeSec);
    drawRing(ring, light, timeSec);
    drawFireflies(light, timeSec);

    if (screen === SCREEN_TITLE) {
      drawText([
        { text: 'Lullock', font: `64px ${FONT}`, x: 640, y: 100 },
        { text: 'a bedtime puzzle that dims you to sleep', font: `italic 24px ${FONT}`, x: 640, y: 148 },
        { text: 'Drag the ring, or use the arrow keys.', font: `19px ${FONT_UI}`, x: 640, y: 612, color: shade(PALETTE.muted, 0.6 + 0.4 * light) },
        { text: 'Hold the glowing petal in the moonlight until it settles.', font: `19px ${FONT_UI}`, x: 640, y: 640, color: shade(PALETTE.muted, 0.6 + 0.4 * light) },
        { text: 'Click or press any key to begin.', font: `19px ${FONT_UI}`, x: 640, y: 674 },
      ], light);
    } else if (screen === SCREEN_PLAY) {
      drawProgressDots(ring, light);
      const hint = ring.state.settled === 0
        ? 'Turn the ring. Hold the glowing petal in the moonlight.'
        : 'Slowly. There is nowhere else to be.';
      drawText([
        { text: hint, font: `19px ${FONT_UI}`, x: 640, y: 118, color: shade(PALETTE.muted, 0.6 + 0.4 * light) },
      ], light);
    } else if (screen === SCREEN_BREATH) {
      drawText([
        { text: breath.words(), font: `56px ${FONT}`, x: 640, y: 300 },
        { text: breath.countWords(), font: `italic 22px ${FONT}`, x: 640, y: 352, color: shade(PALETTE.muted, 0.6 + 0.4 * light) },
      ], light);
    } else if (screen === SCREEN_GOODNIGHT) {
      drawText([
        { text: 'Goodnight.', font: `64px ${FONT}`, x: 640, y: 300 },
        { text: 'The ring is asleep. Press any key to begin again.', font: `20px ${FONT_UI}`, x: 640, y: 356, color: shade(PALETTE.muted, 0.6 + 0.4 * light) },
      ], light);
    }

    // The dusk itself: a soft dark veil that deepens as the light falls,
    // plus a vignette that gathers the eye toward the ring.
    const veil = (1 - light) * 0.22;
    if (veil > 0.01) {
      ctx.fillStyle = `rgba(4,6,14,${veil})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    const vignette = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
    vignette.addColorStop(0, 'rgba(4,6,14,0)');
    vignette.addColorStop(1, `rgba(4,6,14,${0.22 + (1 - light) * 0.25})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  return { draw };
}
