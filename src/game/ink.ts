export type Pen = CanvasRenderingContext2D;
export const ink = '#261c19';
export const paper = '#fffaf0';
const cache = new Map<string, Path2D>();

export function shape(c: Pen, d: string, color = '', stroke = ink, width = 2.45) {
  let path = cache.get(d);
  if (!path) {
    path = new Path2D(d);
    cache.set(d, path);
  }
  if (color) {
    c.fillStyle = color;
    c.fill(path);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(path);
  }
}
export function oval(
  c: Pen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  stroke = '',
  width = 2,
  angle = 0,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
  if (color) {
    c.fillStyle = color;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
export function turn(c: Pen, x: number, y: number, angle = 0, sx = 1, sy = sx) {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  c.lineCap = 'round';
  c.lineJoin = 'round';
}
export function shadow(c: Pen, x: number, y: number, size: number, alpha = 0.24) {
  oval(c, x, y, size, size * 0.218, 'rgba(92,52,39,' + alpha + ')', '', 0, 0.04);
}
export function daisy(c: Pen, x: number, y: number, size = 1) {
  turn(c, x, y, 0, size);
  shape(
    c,
    'M-6 -11 C-8 -26 10 -26 8 -11 C20 -20 28 -3 14 1 C27 8 16 22 7 12 C9 28 -10 26 -8 11 C-19 22 -28 7 -14 1 C-29 -3 -19 -21 -6 -11Z',
    '#fffef5',
    ink,
    2.2,
  );
  oval(c, 0, 1, 9, 9, '#ffca36');
  oval(c, -3, -3, 3.3, 2.1, '#ffe798');
  c.restore();
}
export function star(c: Pen, x: number, y: number, size = 1, color = '#ffcf43', outline = ink) {
  turn(c, x, y, 0, size);
  shape(
    c,
    'M-3 -9 Q0 -15 3 -9 L5 -5 L10 -4 Q16 -3 11 2 L7 5 L8 10 Q9 15 4 12 L0 10 L-5 13 Q-10 15 -9 9 L-8 5 L-12 1 Q-16 -4 -10 -4 L-5 -5 Z',
    color,
    outline,
    2,
  );
  c.restore();
}
export function clover(c: Pen, x: number, y: number, size = 1) {
  turn(c, x, y, 0.38, size);
  shape(c, 'M0 0 Q0 11 -6 17', '', ink, 3.4);
  shape(c, 'M0 0 Q0 10 -6 17', '', '#9fcc43', 1.6);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    shape(c, 'M0 1 C-13 -4 -7 -15 -1 -10 C4 -16 13 -7 0 1Z', i % 2 ? '#8ec83c' : '#b1d944', ink, 1.5);
  }
  c.restore();
}
