import { HEIGHT, WIDTH, town, type Region, type Point } from '../data/townMap';
import { duckStepLength, footfall } from './gait';
import { turn, shadow, shape, ink, oval, paper, clover, type Pen } from './ink';

const gold = '#ffea6f';
const orange = '#ff9b1f';
export function duck(
  c: Pen,
  position: Point,
  scale: number,
  face: number,
  index: number,
  t: number,
  phase = 0,
  pace = 0,
  leap = 0,
  calm = false,
) {
  const moving = pace > 0.1;
  const motion = calm ? 0.35 : 1;
  const step = motion * (Math.cos(phase * Math.PI) * pace + Math.sin(t * 4 + index * 2) * (1 - pace) * 0.26);
  const waddle = Math.sin(phase * Math.PI) * motion * pace;
  const stretch = index === 1 ? (1 - pace) * (0.5 + 0.5 * Math.sin(t * 2.1)) : 0;
  const lift = 5 * Math.abs(waddle);
  const { x, y } = position;
  shadow(c, x + 3 * scale, y, 34 * scale * (1 - leap * 0.23), 0.23);
  turn(c, x, y - leap * scale * 30, -0.1 * leap, face * scale, scale);
  if (leap > 0) {
    turn(c, 5, -91, 0, leap);
    shape(c, 'M0 11 Q-22 -3 -12 -11 Q-6 -16 0 -8 Q8 -17 14 -9 Q20 -2 0 11Z', '#ff8b7a', '#6d3428', 1.8);
    c.restore();
  }
  for (const side of [1, -1]) {
    const foot = footfall(phase, side);
    const dx = foot.reach * duckStepLength * 0.5 * pace;
    const dy = foot.lift * (calm ? 5 : 10) * pace;
    const hip = side * (9 - 5 * pace);
    const length = Math.hypot(dx, 11 + lift - dy);
    turn(c, hip, -20 - lift, -Math.atan2(dx, 11 + lift - dy));
    c.scale(1, length / 11);
    shape(c, 'M-3 0 L-3 12 L3 12 L3 0', orange, ink, 1.9);
    c.restore();
    turn(c, hip + dx, -6 - dy, foot.tilt * 0.62 * pace * motion);
    shape(c, 'M-4 -4 Q0 -7 4 -3 Q14 -8 13 -1 Q14 5 1 5 Q-8 5 -4 -4Z', orange, ink, 1.9);
    c.restore();
  }
  turn(c, waddle * 3, -31 - lift, -0.08 + 0.19 * waddle);
  shape(
    c,
    'M-24 -5 C-35 -4 -38 -12 -33 -14 Q-28 -17 -21 -10 Q-9 -20 14 -12 C33 5 17 22 -4 20 Q-32 19 -24 -5Z',
    gold,
    ink,
    2.1,
  );
  shape(c, 'M-18 13 Q-5 25 13 13 Q-1 17 -18 13Z', '#ffc537', '');
  turn(c, -11, 0, step * 0.7 + 0.07 - stretch * 0.67);
  shape(c, 'M5 -7 Q-9 -6 -20 -14 Q-25 -17 -24 -9 Q-23 1 -12 4 Q-18 4 -16 7 Q-13 12 5 7', gold, ink, 2.1);
  c.restore();
  turn(c, 10 + 3 * step, -21 + stretch * 16, -0.12 + stretch * 0.42 - 0.1 * waddle);
  shape(c, 'M-20 5 Q-20 -21 2 -21 C27 -21 29 12 12 18 Q1 23 -12 14', gold, ink, 2.2);
  if (index === 2 || stretch > 0.6) shape(c, 'M6 -2 Q10 -8 15 -2', '', ink, 2.1);
  else oval(c, 10, -4, 2.7, 3.6, ink);
  oval(c, 1, 5, 5.5, 4, '#ffac80');
  shape(c, 'M19 -4 Q24 1 30 -6 C36 -10 38 -2 32 2 Q35 8 26 9 Q18 8 19 -4Z', orange, ink, 1.9);
  shape(c, 'M22 3 Q27 4 32 2', '', ink, 1.3);
  if (index === 2) clover(c, 44, 2, 0.84);
  c.restore();
  c.restore();
  if (moving && index === 1)
    shape(c, 'M-34 -49 Q-53 -61 -39 -63 Q-33 -57 -34 -49Z M-24 -60 Q-32 -80 -22 -73Z', '#d7f3ff', ink, 1.4);
  if (index === 0 && !moving && Math.sin(t * 2) > 0)
    shape(c, 'M20 -75 L21 -82 M29 -72 L34 -80 M37 -65 L43 -68', '', ink, 2.6);
  c.restore();
}

export function butterfly(c: Pen, t: number, flap: number) {
  turn(c, 0, 0, 0.46 + Math.sin(t * 3.6) * 0.26, 1.12);
  c.setLineDash([2, 6]);
  c.lineDashOffset = -t * 31;
  shape(c, 'M1 14 C-7 39 -32 11 -39 52', '', ink, 1.9);
  c.setLineDash([]);
  shape(c, 'M-2 0 Q-2 -12 -10 -12 M2 -1 Q1 -10 8 -15', '', ink, 1.6);
  for (const d of [-1, 1]) {
    // Fold both pairs at the thorax. The hind wings trail the forewings.
    turn(c, d, 3, d * (flap - 1) * 0.27, d * (0.21 + 0.86 * flap), 1);
    shape(c, 'M0 0 C23 -4 16 20 5 16 Q0 14 0 0Z', '#ff9961', ink, 2);
    oval(c, 7, 9, 2.6, 2.1, paper);
    turn(c, 0, 0, (flap - 1) * 0.35, 1, 1.17 - flap * 0.17);
    shape(c, 'M0 0 C2 -26 29 -26 21 -7 Q17 5 0 3Z', '#ff704a', ink, 2.2);
    oval(c, 13, -10, 3.6, 4, paper);
    c.restore();
    c.restore();
  }
  oval(c, 0, -3, 3, 3, ink);
  oval(c, 0, 4, 2.4, 7, '#5b3829', ink, 1.2);
  c.restore();
}

export function flash(c: Pen, x: number, y: number, s: number, color: string) {
  turn(c, x, y, 0, s);
  shape(c, 'M0 -11 Q1 0 9 0 Q1 1 0 11 Q-1 0 -9 0 Q-1 0 0 -11Z', color, '');
  c.restore();
}

export function surface(c: Pen, region: Region, time: number) {
  const { glints, puddles } = town[region];
  const t = time;
  for (const [x, y, rx, ry] of glints) {
    for (let i = 1; i < 13; i++) {
      const glow = Math.max(0, Math.sin(i * 24 + t * 2.7 + x));
      if (glow < 0.08) continue;
      const px = x + Math.sin(i * 349 + x) * rx * 0.91 + Math.cos(t + i) * 7,
        py = y + Math.cos(i * 7 + y) * ry * 0.89;
      flash(c, px, py, glow * (i % 2 ? 0.65 : 1.18), '#fffdec');
      oval(c, px, py, 13 * glow, 1.25, '#fffff890');
    }
  }
  for (const [x, y, w] of puddles) {
    const v = (t * 0.41 + x * 0.013) % 1;
    oval(
      c,
      x + Math.sin(x) * w * 0.38,
      y + 1,
      2 + v * w * 0.5,
      1 + v * w * 0.13,
      '',
      'rgba(255,255,255,' + (1 - v) + ')',
      2,
    );
    flash(c, x + w * 0.58, y - 5, 0.6 + 0.35 * Math.sin(t * 3 + x), '#fffef1');
  }
  if (region === 'plaza') {
    for (let i = 0; i < 12; i++) {
      const a = (i * 0.173 + t * 1.43) % 1;
      const x = 550 + (i % 2 ? 1 : -1) * a * (i % 3 ? 124 : 154);
      oval(c, x, 496 + 84 * a - 78 * Math.sin(a * 3.14), 2, 3.5, '#ecffffc4');
    }
  }
  if (region === 'harbor' || region === 'forest') {
    const [x, y] = region === 'harbor' ? [1403, 87] : [1302, 313];
    const radius = 60 + Math.sin(t * 4) * 6;
    const glow = c.createRadialGradient(x, y, 6, x, y, radius);
    glow.addColorStop(0, '#ffed8b7a');
    glow.addColorStop(1, '#ffb53800');
    c.fillStyle = glow;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

export function pollen(c: Pen, region: Region, t: number) {
  for (let i = 1; i <= 24; i++) {
    const x = ((i * 103.2 + 17 * t + 26 * Math.sin(i + t * 1.4)) % (WIDTH + 80)) - 40;
    const y = ((i * 271.7 + 21 * t + 12 * Math.sin(i + t * 1.2)) % (HEIGHT + 60)) - 30;
    if (region === 'forest') {
      const f = Math.max(0.1, 0.55 + Math.sin(3 * t + i) * 0.45);
      oval(c, x, y, 12 * f, 12 * f, '#ffda3f35');
      oval(c, x, y, 6 * f, 6 * f, '#ffe95984');
      oval(c, x, y, 3 * f, 3 * f, '#ffffaf');
    } else {
      const v = 0.9 + 0.4 * Math.sin(i * 49);
      oval(c, x + 11, y + 25, 5 * v, 2 * v, '#7e4b3820');
      oval(
        c,
        x,
        y,
        5.4 * v,
        (0.8 + Math.abs(2 * Math.cos(i + t * 2))) * v,
        i % 3 ? '#fffef2e3' : '#ffadc0d9',
        '',
        0,
        i + t * 2,
      );
    }
  }
}

export function splash(c: Pen, p: Point, t: number) {
  turn(c, p.x, p.y);
  c.globalAlpha *= Math.min(1, (1 - t) * 2.4);
  for (let i = 0; i < 3; i++) {
    const r = t * 64 + 8 + i * 13;
    oval(c, 0, 0, r, r * 0.23, '', i === 1 ? '#fff' : '#579cca', 2);
  }
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    const k = Math.sin(i * 33);
    const height = 24 + Math.abs(k) * 52;
    turn(
      c,
      side * (23 + (53 + k * 38) * t),
      -height * 4 * t * (1 - t) + k * 12,
      side * (0.2 + t * 2),
      0.7 + Math.abs(k) * 0.34,
    );
    shape(c, 'M0 11 Q-12 -8 -2 -10 Q6 -12 5 -3Z', '#a2deff', '#357bb1', 1.6);
    oval(c, 0, -5, 2, 3, paper);
    c.restore();
  }
  c.restore();
}
