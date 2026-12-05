// Each route is a folded strip of individual threads. The centerline and its normal
// are sampled once. Wind and pointer movement deform only the cross section.
const extent = { width: 680, height: 427 };
const start = [37, 241];
const routes = [
  {
    color: [242, 152, 110],
    edge: [255, 211, 170],
    width: 66,
    twist: 0.4,
    segments: [
      [92, 241, 122, 253, 185, 222],
      [265, 184, 264, 88, 361, 86],
      [473, 84, 485, 199, 394, 212],
      [327, 222, 305, 154, 369, 120],
      [448, 77, 532, 92, 612, 92],
    ],
  },
  {
    color: [112, 173, 195],
    edge: [199, 233, 240],
    width: 57,
    twist: 1.2,
    segments: [
      [87, 240, 148, 231, 209, 235],
      [298, 240, 309, 329, 409, 329],
      [489, 329, 495, 254, 431, 252],
      [369, 250, 378, 304, 442, 316],
      [510, 328, 561, 326, 612, 326],
    ],
  },
];
const clamp = (n) => Math.max(0, Math.min(1, n));
const mix = (a, b, t) => a + (b - a) * t;
const rgb = (color, alpha = 1) => 'rgba(' + color.map(Math.round).join(',') + ',' + alpha + ')';

function sampleRoute(route) {
  const points = [];
  let [x0, y0] = start;
  for (const [index, [x1, y1, x2, y2, x3, y3]] of route.segments.entries()) {
    for (let j = index === 0 ? 0 : 1; j <= 25; j++) {
      const s = j / 25,
        r = 1 - s;
      const x = r ** 3 * x0 + 3 * r * r * s * x1 + 3 * r * s * s * x2 + s ** 3 * x3;
      const y = r ** 3 * y0 + 3 * r * r * s * y1 + 3 * r * s * s * y2 + s ** 3 * y3;
      const dx = r * r * (x1 - x0) + 2 * r * s * (x2 - x1) + s * s * (x3 - x2);
      const dy = r * r * (y1 - y0) + 2 * r * s * (y2 - y1) + s * s * (y3 - y2);
      const length = Math.hypot(dx, dy) || 1;
      const t = (index + s) / route.segments.length;
      const envelope = Math.sin(Math.PI * t) ** 0.83;
      points.push({
        x,
        y,
        t,
        nx: -dy / length,
        ny: dx / length,
        envelope,
        width: route.width * envelope * (0.74 + 0.26 * Math.cos(t * Math.PI * 4 - 0.6)),
      });
    }
    [x0, y0] = [x3, y3];
  }
  return points;
}

const shapes = routes.map(sampleRoute);
const strandCount = 56;
// Reuse the per-thread geometry on each frame, including on high-DPI mobile screens.
const meshes = shapes.map((samples) =>
  Array.from({ length: strandCount + 1 }, () => samples.map(() => [0, 0])),
);

function drawRoute(ctx, route, samples, strips, strength, clock, tilt) {
  const wave = samples.map((p) => {
    const twist = 9.4 * p.t + route.twist + 0.28 * Math.sin(clock * 0.47 + p.t * 5);
    return {
      ...p,
      turn: Math.cos(twist),
      fold: Math.sin(twist),
      x: p.x + p.envelope * (tilt.x * 11 + 3.2 * Math.cos(p.t * 7 + clock * 0.58)),
      y: p.y + p.envelope * (tilt.y * 10 + 4.4 * Math.sin(p.t * 8 - clock * 0.56)),
    };
  });
  for (let n = 0; n <= strandCount; n++) {
    const u = (2 * n) / strandCount - 1;
    const arch = 1 - u * u;
    for (let i = 0; i < wave.length; i++) {
      const p = wave[i];
      const normal = p.width * (u * p.turn + 0.8 * arch * p.fold);
      const tangent = p.width * (0.64 * u * p.fold - 0.32 * arch * p.turn);
      strips[n][i][0] = p.x + p.nx * normal + p.ny * tangent;
      strips[n][i][1] = p.y + p.ny * normal - p.nx * tangent;
    }
  }

  // Layer the folds in their order along the path so nearer sheets cover the crossing.
  const chunks = [
    [0, 50],
    [50, 75],
    [75, 100],
    [100, 125],
  ];
  for (const [from, to] of chunks) {
    for (let n = 0; n < strandCount; n++) {
      const a = strips[n],
        b = strips[n + 1];
      const u = n / strandCount;
      const sheen = (0.5 + 0.5 * Math.cos(u * 5.8 - 0.65)) ** 2;
      const brightness = (0.34 + 0.59 * sheen) * (0.35 + 0.65 * strength);
      const distant = route.color.map((c, i) => mix([16, 20, 22][i], c, brightness));
      const surface = distant.map((c, i) => mix(c, route.edge[i], strength * 0.08));
      ctx.beginPath();
      ctx.moveTo(a[from][0], a[from][1]);
      for (let k = from + 1; k <= to; k++) ctx.lineTo(a[k][0], a[k][1]);
      for (let k = to; k >= from; k--) ctx.lineTo(b[k][0], b[k][1]);
      ctx.closePath();
      ctx.fillStyle = rgb(surface, 0.56 + 0.36 * strength);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(a[from][0], a[from][1]);
      for (let k = from + 1; k <= to; k++) ctx.lineTo(a[k][0], a[k][1]);
      const glint = 0.33 + 0.53 * sheen + 0.11 * Math.sin(n * 0.93);
      ctx.strokeStyle = rgb(route.edge, (0.15 + 0.76 * strength) * glint);
      ctx.lineWidth = n % 7 === 0 ? 0.86 : 0.56;
      ctx.stroke();
    }
  }

  if (strength > 0.08) {
    for (const [lane, offset] of [
      [0.21, 0],
      [0.63, 0.37],
      [0.83, 0.71],
    ]) {
      const line = strips[Math.floor(lane * strandCount)];
      const distance = ((clock * 0.15 + offset) % 1) * (line.length - 1);
      const at = Math.floor(distance),
        next = Math.min(at + 1, line.length - 1);
      const x = mix(line[at][0], line[next][0], distance - at);
      const y = mix(line[at][1], line[next][1], distance - at);
      ctx.beginPath();
      ctx.moveTo(line[Math.max(0, at - 4)][0], line[Math.max(0, at - 4)][1]);
      for (let i = Math.max(0, at - 3); i <= at; i++) ctx.lineTo(line[i][0], line[i][1]);
      ctx.lineTo(x, y);
      ctx.strokeStyle = rgb(route.edge, 0.65 * strength);
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = rgb([255, 244, 219], 0.9 * strength);
      ctx.beginPath();
      ctx.arc(x, y, 1.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function setupThreads(canvas, motionButton) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let moving = !preference.matches;
  let target = 0,
    blend = 0,
    elapsed = 2.1,
    last = 0,
    frame = 0;
  let visible = true,
    width = 0,
    height = 0;
  const tilt = { x: 0, y: 0 },
    aim = { x: 0, y: 0 };
  let glow;

  function pin(x, y, color, active) {
    ctx.beginPath();
    ctx.arc(x, y, active ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = '#101416';
    ctx.fill();
    ctx.strokeStyle = rgb(color, active ? 0.85 : 0.55);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, active ? 2.6 : 1.4, 0, Math.PI * 2);
    ctx.fillStyle = rgb(color);
    ctx.fill();
  }

  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, extent.width, extent.height);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, extent.width, extent.height);
    const gains = [1 - blend, blend];
    const order = blend < 0.5 ? [1, 0] : [0, 1];
    for (const i of order) drawRoute(ctx, routes[i], shapes[i], meshes[i], gains[i], elapsed, tilt);
    pin(...start, [235, 232, 214], true);
    pin(612, 92, routes[0].edge, blend < 0.5);
    pin(612, 326, routes[1].edge, blend >= 0.5);
  }

  function tick(now) {
    frame = 0;
    if (!moving || !visible || document.hidden) return;
    if (!last || now - last >= 31) {
      const dt = last ? Math.min((now - last) / 1000, 0.08) : 0;
      last = now;
      elapsed += dt;
      const follow = 1 - Math.exp(-dt * 7);
      blend = mix(blend, target, follow);
      tilt.x = mix(tilt.x, aim.x, follow);
      tilt.y = mix(tilt.y, aim.y, follow);
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (moving && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const box = canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 1.75);
    width = Math.round(box.width * dpr);
    height = Math.round(box.height * dpr);
    if (!width || !height) return;
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(width / extent.width, 0, 0, height / extent.height, 0, 0);
    glow = ctx.createRadialGradient(360, 197, 10, 360, 197, 270);
    glow.addColorStop(0, 'rgba(107,92,73,.095)');
    glow.addColorStop(1, 'rgba(16,20,22,0)');
    draw();
  }
  function updateMotion() {
    motionButton.classList.toggle('is-paused', !moving);
    const label = moving ? '움직임 일시정지' : '움직임 재생';
    motionButton.setAttribute('aria-label', label);
    motionButton.title = label;
    if (!moving) {
      blend = target;
      draw();
    }
    resume();
  }
  motionButton.hidden = false;
  motionButton.addEventListener('click', () => {
    moving = !moving;
    updateMotion();
  });
  preference.addEventListener('change', () => {
    moving = !preference.matches;
    updateMotion();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!moving || event.pointerType !== 'mouse') return;
    const rect = canvas.getBoundingClientRect();
    aim.x = 2 * clamp((event.clientX - rect.left) / rect.width) - 1;
    aim.y = 2 * clamp((event.clientY - rect.top) / rect.height) - 1;
  });
  canvas.addEventListener('pointerleave', () => {
    aim.x = 0;
    aim.y = 0;
  });
  document.addEventListener('visibilitychange', resume);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    resume();
  }).observe(canvas);
  resize();
  updateMotion();
  canvas.classList.add('rendered');
  return (selected) => {
    target = selected === 'data' ? 1 : 0;
    if (!moving || !visible) {
      blend = target;
      draw();
    }
  };
}
