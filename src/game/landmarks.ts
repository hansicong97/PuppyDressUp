import type { GameState } from '../data/content';
import { oval, shape, turn, type Pen } from './ink';

const wood = '#582e16';
const roof = new Path2D('M175 138 L310 1 L355 1 L471 139 L458 161 L481 370 L156 370 L191 168Z');
const pedestal = new Path2D('M359 482 L375 389 L421 373 L460 386 L481 471 L415 505Z');

// Axle, slats and pegs all share a local coordinate system. Paint the cast shadow
// only on the windmill wall, so the lattice is silhouetted against the distant field.
function sail(c: Pen, shade: boolean) {
  if (shade) {
    shape(c, 'M-9 0H9V211H-9Z M-25 53H25L42 219H-42Z', '#41200e', '');
    return;
  }
  shape(c, 'M-8 9H8V206H-8Z', '#ad5d2a', wood, 2);
  shape(c, 'M-4 10H6V200H-4Z', '#f4b569', '');
  shape(c, 'M-2 21L-2 49 M4 73L4 160', '', '#ffdd90', 2.3);
  for (let j = 0; j < 6; j++) {
    const d = 18 + 3 * j;
    turn(c, 0, 56 + j * 31, 0, d / 30, 1);
    shape(c, 'M-31 -5 L31 -5 L31 6 L-31 6Z', '#e5a65d', wood, 1.8);
    shape(c, 'M-30 -3H30', '', '#ffdfa5', 3.3);
    shape(c, 'M-27 4L27 3', '', '#bd763b', 1.7);
    c.restore();
  }
  for (const side of [-1, 1]) {
    turn(c, 0, 0, 0, side, 1);
    shape(c, 'M16 49 L24 50 L42 217 L32 217Z', '#ebac68', wood, 1.85);
    shape(c, 'M20 52 L37 213', '', '#ffe2a2', 3.5);
    shape(c, 'M19 87L25 146 M33 157 L36 186', '', '#ce7840', 1.1);
    for (let i = 0; i <= 5; i++) oval(c, 20 + i * 3.3, 56 + 31 * i, 1.4, 1.7, '#9a512e');
    c.restore();
  }
  shape(c, 'M-40 207 L41 207 L42 216 L-41 216Z', '#fcce83', wood, 1.8);
  shape(c, 'M-39 210 H40', '', '#fff0bb', 2);
  for (const s of [-1, 1]) oval(c, s * 35, 212, 1.7, 1.7, '#b76438');
}
function windmill(c: Pen, t: number) {
  const rotation = 0.55 + 0.182 * t + 0.097 * Math.sin(t * 0.9);
  for (const shade of [true, false]) {
    c.save();
    if (shade) {
      c.clip(roof);
      c.globalAlpha = 0.17;
      c.translate(-10, 14);
    }
    c.transform(0.95, -0.04, 0, 0.97, 375, 155);
    c.rotate(rotation);
    for (let i = 0; i < 4; i++) {
      sail(c, shade);
      c.rotate(Math.PI / 2);
    }
    c.restore();
  }
  oval(c, 371, 158, 19, 19, '#95542a', wood, 2);
  oval(c, 376, 155, 17, 17, '#eea753', wood, 2);
  oval(c, 376, 154, 14, 14, '', '#ffdb89', 2);
  oval(c, 377, 155, 5, 5, '#a8642e', wood, 1.4);
  oval(c, 376, 153, 3, 3, '#ffe6b0');
}
function easel(c: Pen, colors: string[]) {
  turn(c, 1416, 622, 0.19, 0.51, 0.58);
  shape(
    c,
    'M-5 28 L-5 132 L6 132 L6 25Z M-5 118 Q-50 113 -80 73 Q-33 72 -5 118Z M6 93 Q33 42 78 46 Q52 88 6 93Z',
    '#78a750',
    '#537334',
    2.2,
  );
  for (let i = 0; i < 8; i++) {
    oval(c, 0, -45, 18, 37, colors[i] ?? (i % 2 ? '#ffb126' : '#ffda43'), '#8a5126', 2.2);
    shape(c, 'M-7 -56 Q-11 -69 -2 -75', '', '#fffbd058', 4);
    c.rotate(Math.PI / 4);
  }
  oval(c, 0, 0, 32, 32, colors[8] ?? '#99542a', '#6c4426', 3);
  for (let i = 0; i < 16; i++)
    oval(c, Math.cos(2.4 * i) * Math.sqrt(i) * 6, Math.sin(2.4 * i) * Math.sqrt(i) * 6, 2.4, 3.1, '#fbe2825e');
  c.restore();
}

// Orthographic projection of two wheels perpendicular to the shaft. Each paddle
// spans the distance between the two rims, with its own near edge and top face.
const wheelX = 382,
  wheelY = 365,
  depthX = 60,
  depthY = 16;
function rim(c: Pen, angle: number, front: boolean) {
  c.save();
  c.transform(0.71, -0.25, 0, 0.985, wheelX - (front ? 0 : depthX), wheelY - (front ? 0 : depthY));
  c.rotate(angle);
  for (let i = 0; i < 8; i++) {
    shape(c, 'M-9 -97 L9 -97 L8 -12 L-9 -12Z', front ? '#db9149' : '#955126', '#452813', 2.7);
    if (front) {
      shape(c, 'M-6 -95 V-20', '', '#ffcf87', 3);
      shape(c, 'M0 -71 L1 -46 M4 -85 V-60', '', '#b96836', 1.3);
    }
    c.rotate(Math.PI / 4);
  }
  oval(c, 0, 0, 98, 98, '', '#49270f', 25);
  oval(c, 0, 0, 98, 98, '', front ? '#da8c41' : '#9d5a27', 20);
  oval(c, 0, 0, 106, 106, '', front ? '#ffdb93' : '#c07f43', 3.5);
  oval(c, 0, 0, 91, 91, '', '#a36332', 2.5);
  if (front) {
    for (let i = 0; i < 8; i++) {
      oval(c, 0, -99, 4.5, 4.5, '#6a4329', '#68401d', 1.9);
      oval(c, -1, -100, 2.7, 2.7, '#ffeabb');
      shape(c, 'M19 -98 Q31 -96 43 -90', '', '#ffc782', 2.2);
      c.rotate(Math.PI / 4);
    }
  }
  oval(c, 0, 0, 25, 25, front ? '#f1b667' : '#713d20', wood, 3);
  oval(c, 0, 0, 20, 20, '', '#ffe0a4', 2.4);
  c.restore();
}

function waterwheel(c: Pen, img: HTMLImageElement, time: number, working: boolean) {
  const rotation = -0.14 - (working ? time * 0.65 : 0);
  rim(c, rotation, false);
  // Work from the far bank of buckets toward the viewer.
  const paddles = Array.from({ length: 14 }, (_, i) => {
    const a = (i * Math.PI) / 7 + rotation,
      x = Math.cos(a),
      y = Math.sin(a);
    return { x, y, z: x - 0.48 * y };
  }).sort((a, b) => b.z - a.z);
  for (const { x, y } of paddles) {
    c.save();
    c.transform(
      1,
      depthY / depthX,
      0.71 * x,
      -0.25 * x + 0.985 * y,
      wheelX + 0.71 * x * 111,
      wheelY + (-0.25 * x + 0.985 * y) * 111,
    );
    shape(c, 'M-61 -35H-1V0H-61Z', x < 0 ? '#ba7437' : '#744523', wood, 2.3);
    shape(c, 'M-53 -26L-9 -25 M-56 -13 L-34 -14', '', '#d89b54', 1.9);
    c.restore();
    turn(c, wheelX + 0.71 * x * 111, wheelY + (-0.25 * x + 0.985 * y) * 111, 0.261);
    shape(c, 'M-66 -5H1V6H-66Z', x < 0 ? '#f9c778' : '#bb7733', wood, 1.7);
    shape(c, 'M-62 -3L-4 -3', '', '#ffe9ac', 2.4);
    c.restore();
  }
  rim(c, rotation, true);
  c.save();
  c.clip(pedestal);
  c.drawImage(img, 355, 370, 138, 143, 355, 370, 138, 143);
  c.restore();
  turn(c, wheelX, wheelY);
  shape(c, 'M0 -16Q-16 0 -2 17L36 26L41 -5Z', '#a9632e', wood, 2);
  shape(c, 'M3 -10L40 0L37 7L-2 -2Z', '#ffd499', '');
  shape(c, 'M5 -14 Q-7 -2 0 17L11 20Q4 5 15 -11Z', '#aa9176', wood, 1.8);
  oval(c, 38, 10, 12, 16, '#e5aa63', wood, 2, 0.23);
  oval(c, 40, 10, 4, 5, '#8a522d', wood, 1.8, 0.23);
  oval(c, 41, 8, 1.8, 2.5, '#ffe5bf');
  c.restore();
  // Rivulets fall from a turning bucket under gravity, then scatter as foam.
  const flow = working ? 17 : 4;
  for (let i = 0; i < flow; i++) {
    const x = 248 + ((i * 37) % 57);
    const y = 337 + ((i * 43) % 89);
    const a = (time * 1.85 + i * 0.17) % 1;
    const fall = (481 - y) * a * a;
    const px = x + Math.sin(i * 39) * a * 14;
    if (working) {
      c.save();
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x - 5, y + 18, x - 10, 481 + 8 * Math.sin(i));
      c.lineWidth = i % 2 ? 3.5 : 5.3;
      c.strokeStyle = i % 2 ? '#a6edff6a' : '#f9fff977';
      c.stroke();
      c.restore();
    }
    oval(c, px, y + fall, 1.5, 2 + 8 * a, '#f0feff', undefined, 0, 0.12);
    oval(c, x - 20 + (i % 4) * 11, 486 - Math.sin(a * Math.PI) * (7 + (i % 4) * 4), 3, 3.6, '#e5fbff');
  }
}

export function landmarks(c: Pen, img: HTMLImageElement, state: GameState, t: number) {
  if (state.region === 'hill') {
    windmill(c, t);
    easel(c, state.painting);
  } else if (state.region === 'creek') {
    waterwheel(c, img, t, state.stamps.includes('mill'));
  } else if (state.region === 'harbor' && state.stamps.includes('beacon')) {
    const angle = 3.03 + 0.17 * Math.sin(t * 1.18);
    turn(c, 1412, 105, angle);
    const beam = c.createLinearGradient(0, 0, 580, 0);
    beam.addColorStop(0, '#fffaccab');
    beam.addColorStop(1, '#fffacb00');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(0, -13);
    c.lineTo(580, -89);
    c.lineTo(580, 89);
    c.lineTo(0, 13);
    c.fill();
    c.restore();
  } else if (state.region === 'forest') {
    const camp = state.stamps.includes('camp');
    for (let i = 0; i < (camp ? 18 : 7); i++) {
      const f = (i * 0.39 + t * 0.69) % 1;
      oval(c, 1297 + Math.sin(i * 79 + f * 4) * 21, 320 - 86 * f, 1.9 * (1 - f), 4 * (1 - f), '#ffdf74');
    }
  }
}
