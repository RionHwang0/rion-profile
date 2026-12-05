// Sample the actual letterforms once, then move the same ink dots between words.
const GRID_W = 320;
const GRID_H = 108;
const STEP = 2.5;
const COUNT = 1850;
const typefaces = new Map();
const palettes = {
  doc: ['#f09b71', '#a44029', '#782b1c', '#35201d'],
  data: ['#d2c8e9', '#8574bc', '#625096', '#28223e'],
};

function letterPoints(word) {
  if (typefaces.has(word)) return typefaces.get(word);
  const mask = document.createElement('canvas');
  mask.width = GRID_W;
  mask.height = GRID_H;
  const ctx = mask.getContext('2d', { willReadFrequently: true });
  ctx.font = '900 120px "Helvetica Neue", Arial, sans-serif';
  const metrics = ctx.measureText(word);
  const capHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
  const size = 120 * Math.min((GRID_W - 19) / metrics.width, (GRID_H - 19) / capHeight);
  ctx.font = '900 ' + size + 'px "Helvetica Neue", Arial, sans-serif';
  const final = ctx.measureText(word);
  ctx.fillText(
    word,
    (GRID_W - final.width) / 2,
    (GRID_H + final.actualBoundingBoxAscent - final.actualBoundingBoxDescent) / 2,
  );
  const pixels = ctx.getImageData(0, 0, GRID_W, GRID_H).data;
  const samples = [];
  for (let y = 1; y < GRID_H; y += STEP) {
    for (let x = 1; x < GRID_W; x += STEP) {
      if (pixels[(Math.floor(y) * GRID_W + Math.floor(x)) * 4 + 3] > 110) {
        samples.push({ x: x - GRID_W / 2, y: y - GRID_H / 2 });
      }
    }
  }
  // Keep the texture even at rest. Pair samples along the horizontal axis so
  // that changing words moves strokes across the page in a legible wave.
  samples.sort((a, b) => a.x - b.x || a.y - b.y);
  const points = Array.from(
    { length: COUNT },
    (_, i) => samples[Math.floor((i * samples.length) / COUNT)],
  );
  typefaces.set(word, points);
  return points;
}

export function createKineticType(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dots = Array.from({ length: COUNT }, (_, i) => ({
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
    bend: Math.sin(i * 6.17) * 22 + Math.cos(i * 0.37) * 9,
    delay: (0.14 * i) / COUNT,
  }));
  let target;
  let colors;
  let width = 0,
    height = 0;
  let frame = 0,
    started = 0,
    duration = 0;
  let motion = true,
    visible = true;
  let ripple;
  const px = new Float32Array(COUNT),
    py = new Float32Array(COUNT);

  function draw(now) {
    frame = 0;
    if (!target || !width || !visible) return;
    const progress = duration ? Math.min(1, Math.max(0, (now - started) / duration)) : 1;
    const rippleTime = ripple ? (now - ripple.start) / 680 : 1;
    if (rippleTime >= 1) ripple = null;
    const scale = Math.min(width / 352, height / 153);
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < COUNT; i++) {
      const dot = dots[i];
      const t = Math.min(1, Math.max(0, (progress - dot.delay) / (1 - dot.delay)));
      const ease = t * t * (3 - 2 * t);
      const arc = Math.sin(ease * Math.PI);
      dot.x = dot.startX + (target[i].x - dot.startX) * ease;
      dot.y = dot.startY + (target[i].y - dot.startY) * ease + arc * dot.bend;
      let x = width / 2 + (dot.x - dot.y * 0.115) * scale;
      let y = height / 2 + (dot.y - dot.x * 0.067) * scale;
      if (ripple) {
        const dx = x - ripple.x,
          dy = y - ripple.y;
        const distance = Math.hypot(dx, dy) || 1;
        const band = (distance - rippleTime * 115) / 34;
        const kick = Math.exp(-band * band) * (1 - rippleTime) * Math.min(scale * 13, 18);
        x += (dx / distance) * kick;
        y += (dy / distance) * kick;
      }
      px[i] = x;
      py[i] = y;
    }
    // Four offset impressions give each glyph a shallow, inked side face.
    const radius = Math.max(0.65, scale * 1.03);
    for (let layer = 0; layer < 4; layer++) {
      const depth = (3 - layer) * scale * 1.9;
      ctx.fillStyle = colors[layer];
      ctx.beginPath();
      for (let i = 0; i < COUNT; i++) {
        const x = px[i] + depth,
          y = py[i] + depth * 1.06;
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    if (motion && (progress < 1 || ripple)) schedule();
  }
  function schedule() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }
  function finish() {
    duration = 0;
    ripple = null;
    schedule();
  }
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    schedule();
  }
  new ResizeObserver(resize).observe(canvas);
  function disturb(event) {
    if (!motion || !visible) return;
    const rect = canvas.getBoundingClientRect();
    ripple = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      start: performance.now(),
    };
    schedule();
  }
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') disturb(event);
  });
  canvas.addEventListener('pointerdown', disturb);
  return {
    display(word, path, animate) {
      const first = !target;
      target = letterPoints(word);
      colors = palettes[path];
      for (let i = 0; i < COUNT; i++) {
        const dot = dots[i];
        dot.startX = first ? target[i].x * 1.08 + dot.bend * 0.5 : dot.x;
        dot.startY = first ? target[i].y * 0.52 + dot.bend * 0.9 : dot.y;
      }
      started = performance.now();
      duration = animate && motion ? 760 : 0;
      schedule();
    },
    setMotion(enabled) {
      motion = enabled;
      if (!enabled) finish();
    },
    setVisible(enabled) {
      visible = enabled;
      if (visible) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
  };
}
