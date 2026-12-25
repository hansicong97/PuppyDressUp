import type { CharacterId, Outfit, WardrobeItem } from '../data/content';
import { walkPose, type LegPose, type Pose } from './gait';
import { daisy, ink, oval, paper, shape, star, turn, shadow, type Pen } from './ink';

const palettes = {
  xiaobai: { face: '#e0d9d5', fur: '#f1ebe4', ear: '#827774', shade: '#b7aaa3', light: '#f6f2ea' },
  xiaojimao: { face: '#ffc979', fur: '#ffdb92', ear: '#cd7a3c', shade: '#e49c52', light: '#ffebba' },
};
type Fur = typeof palettes.xiaobai;
const yellow = '#ffdb37';
const red = '#f36344';
const navy = '#345679';
const coatColor: Record<string, string> = {
  raincoat: yellow,
  tee: '#fff8ed',
  apron: '#ec9577',
  sailor: '#fcf7e7',
  cape: '#8ebd69',
};

function hat(c: Pen, id: string) {
  if (id === 'none') return;
  if (id === 'beret') {
    shape(c, 'M-47 -25 C-74 -44 -22 -71 10 -62 C42 -58 60 -40 42 -27 Q8 -16 -47 -25Z', '#fa7d64');
    shape(c, 'M-46 -25 Q-9 -32 41 -28 Q46 -23 40 -19 Q7 -23 -43 -17 Q-50 -20 -46 -25Z', '#dc5944');
    shape(c, 'M-9 -61 Q-23 -74 -11 -74 L-3 -62Z', '#eb735d');
    shape(c, 'M-42 -42 Q-29 -54 -13 -54', '', '#ffb796', 5);
    star(c, -26, -29, 0.76);
  } else if (id === 'berry') {
    shape(c, 'M-51 -22 C-54 -77 44 -88 50 -23 Q2 -41 -51 -22Z', '#fc6456');
    shape(c, 'M-52 -25 Q-11 -44 49 -26 C65 -21 52 -11 38 -14 Q-7 -23 -44 -10 Q-59 -9 -52 -25Z', '#ff8c81');
    shape(
      c,
      'M-13 -66 L-14 -77 Q-8 -82 -6 -76 L-5 -66 Q16 -72 24 -59 Q11 -55 3 -58 Q2 -49 -8 -48 Q-14 -52 -16 -57 Q-29 -49 -37 -56 Q-29 -65 -13 -66Z',
      '#82b861',
    );
    for (const [x, y] of [
      [-39, -37],
      [-24, -46],
      [1, -39],
      [16, -48],
      [32, -38],
    ])
      oval(c, x, y, 2.2, 3.3, '#fff5ae');
  } else if (id === 'straw') {
    shape(c, 'M-48 -23 C-48 -78 43 -77 45 -26Z', '#ffdc88');
    shape(c, 'M-46 -36 Q1 -50 44 -35 L47 -22 L-48 -19Z', '#da6b4e');
    shape(c, 'M-78 -10 Q-77 -28 -26 -30 Q34 -40 69 -19 Q87 -4 55 -5 Q3 -22 -55 -5 Q-77 1 -78 -10Z', '#ffe19b');
    shape(c, 'M-64 -14 Q-26 -31 52 -19', '', '#dfa14d', 2.2);
    daisy(c, -31, -34, 0.69);
  } else if (id === 'crown') {
    shape(c, 'M-45 -27 L-47 -61 L-22 -44 L-6 -72 L12 -44 L39 -63 L39 -31 Q3 -16 -45 -27Z', '#ffcd52');
    shape(c, 'M-46 -31 Q-4 -24 39 -36 L39 -26 Q9 -15 -44 -23Z', '#fff1a3');
    for (const x of [-47, 39]) oval(c, x, -62, 5, 5, '#fff0a1', ink);
    star(c, -6, -70, 0.65, paper);
    for (const x of [-32, -6, 22]) daisy(c, x, -30, x === -6 ? 0.79 : 0.61);
  } else {
    // Soft sage bucket hat. Leave a gap above the brim for the far ear.
    shape(c, 'M-51 -17 Q-50 -51 -30 -58 Q8 -69 33 -52 Q46 -43 49 -22 L36 -14Z', '#bdcf97');
    shape(c, 'M-43 -28 Q1 -42 43 -29 L49 -19 L-45 -14Z', '#9dae7d', '');
    shape(
      c,
      'M-58 -15 C-42 -28 47 -42 59 -16 C63 -9 57 -7 51 -8 C31 -14 -9 -12 -35 -3 C-58 5 -75 -5 -58 -15Z',
      '#c6dca7',
    );
    shape(c, 'M-59 -11 Q-34 -26 42 -24', '', '#ebf2bd', 2.4);
    shape(c, 'M3 -57 Q22 -56 29 -42', '', '#e3eab7', 3.5);
    daisy(c, -26, -39, 1);
  }
}

function head(c: Pen, fur: Fur, cap: string, time: number, swing: number, happy: boolean, panting = false) {
  const golden = fur === palettes.xiaojimao;
  turn(c, 28, -32, 0.08 + 0.12 * swing);
  if (golden) shape(c, 'M-11 -1 Q2 -28 20 -5 C30 12 26 41 6 39 L-15 15Z', fur.ear);
  else {
    shape(c, 'M-15 1 Q2 -56 16 -30 Q23 -14 14 12Z', fur.face);
    shape(c, 'M-6 -3 Q3 -44 11 -24 L11 -8Z', fur.ear, '');
  }
  c.restore();
  shape(
    c,
    'M-43 -12 Q-30 -46 3 -45 Q43 -47 48 -6 C66 4 60 31 36 39 Q15 48 -22 41 C-49 34 -57 12 -43 -12Z',
    fur.face,
  );
  shape(c, 'M-40 16 Q-14 42 24 34 Q35 35 42 31 Q27 46 -9 42 Q-39 39 -40 16Z', fur.shade, '');
  shape(c, 'M-15 29 Q-14 7 18 4 Q44 -6 50 0 C64 10 52 32 33 37 Q6 44 -8 37Z', '#fff9ef', '');
  shape(c, 'M48 -6 C66 4 60 31 36 39 Q15 48 -22 41', '', ink, 2.6);
  turn(c, -35, -8, 0.03 + swing * 0.23 + 0.04 * Math.sin(time * 3));
  if (golden) {
    shape(c, 'M5 -9 C-9 -14 -32 7 -29 21 Q-30 29 -23 28 C-26 44 -7 45 -2 38 C9 41 17 10 8 -2Z', fur.ear);
    shape(c, 'M-22 17 Q-17 4 -12 2 M-17 23 Q-16 18 -12 15', '', '#ed9e53', 3);
  } else {
    shape(c, 'M-4 -11 C-19 -6 -31 11 -29 23 C-28 39 -6 48 5 34 C14 20 11 3 5 -6Z', fur.ear);
    shape(c, 'M-24 13 Q-17 -1 -10 -1 M-23 20 L-22 18', '', '#a69993', 3);
    shape(c, 'M-14 34 Q2 37 5 14 Q5 43 -14 34Z', '#655957', '');
  }
  c.restore();
  if (cap === 'none') {
    shape(c, 'M-16 -39 Q-12 -54 1 -51 L-2 -45 Q15 -54 19 -42', fur.face);
    shape(c, 'M-28 -26 Q-15 -34 0 -31', '', fur.light, 4);
  }
  const blink = time % 4.53 > 4.37;
  if (happy || blink) shape(c, 'M1 2 Q5 -5 10 1 M26 0 Q31 -7 34 0', '', ink, 3.1);
  else {
    oval(c, 6, 0, 3.45, 5, ink);
    oval(c, 31, -1, 3.2, 4.6, ink);
    oval(c, 7, -2, 1, 1, paper);
    oval(c, 32, -2, 0.9, 0.9, paper);
  }
  oval(c, 31, 10, 6, 3.9, '#211714');
  oval(c, 32, 8.7, 2, 0.8, '#a58f7c');
  oval(c, -6, 12, 10, 5.2, '#ffb09b91');
  oval(c, 47, 10, 5.3, 4, '#ffb09b85');
  for (const [x, y] of [
    [-10, 10],
    [-6, 15],
    [-2, 10],
  ])
    oval(c, x, y, 1.6, 1.6, ink);
  if (happy) {
    shape(c, 'M13 18 Q22 23 34 17 Q32 36 22 32 Q16 30 13 18Z', '#87362b');
    shape(c, 'M18 27 Q23 21 30 26 Q24 36 18 27Z', '#ff8662', '');
  } else if (Math.sin(time * 1.5) > 0.1 || panting) {
    oval(c, 20, 24, 6.4, 8, '#a53e2e', ink, 2.1, 0.33);
    oval(c, 19, 27, 4.7, 4, '#ff8560');
  } else shape(c, 'M17 18 Q22 25 28 18 Q31 22 36 18', '', ink, 2.1);
  hat(c, cap);
}

function backOfHead(c: Pen, fur: Fur, cap: string, swing: number, yaw: number) {
  const golden = fur === palettes.xiaojimao;
  shape(c, 'M-50 -4 C-48 -60 48 -60 50 -4 Q55 44 0 44 Q-55 44 -50 -4Z', fur.face);
  shape(c, 'M-43 17 Q-12 50 42 18 Q33 42 0 42 Q-32 41 -43 17Z', fur.shade, '');
  if (cap === 'none') shape(c, 'M-16 -39 Q-12 -54 1 -51 L-2 -45 Q15 -54 19 -42', fur.face);
  for (const side of [-1, 1]) {
    const width = 1 - side * yaw * 0.26;
    turn(c, side * 40 - 3 * yaw, -10, 0.10 * swing - side * 0.04, side * width, 1);
    shape(
      c,
      golden
        ? 'M-7 -4 Q7 -17 19 7 Q29 28 20 27 Q21 40 9 37 Q3 42 -6 35 Q-14 28 -7 -4Z'
        : 'M-8 -4 Q5 -18 19 9 C32 38 2 46 -7 31 Q-13 21 -8 -4Z',
      fur.ear,
    );
    shape(c, 'M11 3 Q16 8 16 14 M17 19 L17 21', '', golden ? '#f5ab5b' : '#a99b95', 2.9);
    c.restore();
  }
  if (cap === 'daisy') {
    shape(c, 'M-49 -12 Q-51 -62 -3 -62 Q44 -63 49 -15Z', '#bdcf97');
    shape(c, 'M-46 -31 Q0 -23 46 -32 L50 -15 L-50 -15Z', '#9dae7d', '');
    shape(c, 'M-61 -12 Q-58 -24 -45 -24 Q0 -17 47 -25 Q62 -20 62 -8 Q59 2 39 -2 Q0 5 -44 -2 Q-67 0 -61 -12Z', '#c6dca7');
    shape(c, 'M-51 -13 Q-20 -8 18 -10 M-32 -45 Q-23 -55 -7 -55', '', '#eaf1bb', 3);
    daisy(c, 36 - yaw * 9, -35, 0.88);
  } else {
    turn(c, 0, 0, 0, -1, 1);
    hat(c, cap);
    c.restore();
  }
}

function shoe(c: Pen, id: string, away = false, heel = 0) {
  const duck = id === 'duck-boots',
    cloth = id === 'cloth';
  const base = duck
    ? '#ffdf35'
    : id === 'berry-boots'
      ? '#fa6957'
      : cloth
        ? '#93c8ab'
        : id === 'sea-boots'
          ? '#7dc9ee'
          : '#b0a1e6';
  if (away) {
    shape(c, 'M-14 -23 Q0 -20 14 -23 L14 -13 Q22 3 0 3 Q-22 3 -14 -13Z', base);
    shape(c, 'M-15 -24 Q0 -21 15 -24 L15 -19 Q0 -16 -15 -19Z', duck ? '#ffc12c' : paper, ink, 1.8);
    shape(c, 'M-9 -13 L-9 -10', '', duck ? '#fff59c' : paper, 2.5);
    turn(c, 0, -1 - 3 * heel, 0, 1, 0.44 + heel * 0.84);
    shape(c, 'M-15 -3 Q-11 -8 0 -7 Q11 -8 15 -3 Q16 6 0 6 Q-16 6 -15 -3Z', duck ? '#f6a325' : '#d9bda3', ink, 2);
    c.globalAlpha *= Math.min(1, heel * 1.8);
    shape(c, 'M-7 -2 L-5 1 M0 -3 L2 1 M7 -3 L9 0', '', '#83432988', 1.7);
    c.restore();
    return;
  }
  shape(c, 'M-13 -24 Q-3 -20 14 -24 L13 -16 Q26 -16 28 -7 Q29 2 18 2 L-9 2 Q-15 2 -14 -6Z', base);
  shape(c, 'M-12 -3 Q7 0 26 -4 Q25 1 15 1 L-10 1Z', duck ? '#f8b623' : paper, '');
  if (duck) {
    oval(c, 9, -14, 2.45, 2.8, ink);
    shape(c, 'M21 -11 C25 -19 36 -15 32 -9 Q39 -3 27 -3 Q19 -5 21 -11Z', '#ff9f15', ink, 2);
    shape(c, 'M-9 -15 L-9 -11', '', '#fff58a', 3);
  } else if (cloth) {
    shape(c, 'M-16 -24 L13 -25 L15 -17 L-15 -17Z', '#fffdf2', ink, 1.8);
    shape(c, 'M5 -14 L13 -11 M1 -10 L8 -7', '', paper, 2.4);
  } else {
    shape(c, 'M-14 -28 Q-1 -24 14 -28 L16 -22 Q3 -18 -16 -22Z', paper, ink, 1.9);
    if (id === 'berry-boots') daisy(c, -3, -13, 0.34);
    if (id === 'moon-boots') star(c, 0, -12, 0.54);
    if (id === 'sea-boots') shape(c, 'M-10 -11 Q-5 -17 0 -11 T10 -11', '', paper, 3);
  }
}

function jacket(c: Pen, id: string, away = false) {
  if (away) {
    shape(c, 'M-24 -29 Q-35 -17 -42 19 Q-46 31 0 31 Q46 31 42 19 Q35 -17 24 -29 Q0 -40 -24 -29Z', coatColor[id]);
    if (id === 'raincoat' || id === 'cape') {
      shape(c, 'M-41 18 Q-14 26 41 18 Q43 29 0 29 Q-43 29 -41 18Z', id === 'raincoat' ? '#f4b92b' : '#77a85a', '');
      shape(c, 'M-30 9 L-33 17 M30 9 L33 17', '', id === 'raincoat' ? '#fff299' : '#b4d387', 2.6);
    }
  } else shape(c, 'M-20 -29 Q-34 -7 -46 22 Q-19 38 40 24 Q42 -5 22 -29 Q-1 -39 -20 -29Z', coatColor[id]);
  if (away) {
    if (id === 'tee') {
      shape(c, 'M-32 -10 Q0 -4 32 -10 L35 -2 Q0 4 -35 -2Z M-37 6 Q0 14 37 6 L39 14 Q0 22 -39 14Z', '#69add5', '');
      shape(c, 'M-25 -27 Q0 -12 25 -27 L23 -32 L-23 -32Z', navy);
    } else if (id === 'raincoat' || id === 'cape') {
      shape(
        c,
        'M-30 -25 Q0 -37 30 -25 Q32 -4 0 4 Q-32 -4 -30 -25Z',
        id === 'raincoat' ? '#ffee75' : '#a9d488',
      );
      shape(c, 'M-26 -17 Q-23 -9 -6 -5', '', id === 'raincoat' ? '#f2bd21' : '#83a25e', 2.2);
    } else if (id === 'apron') {
      shape(c, 'M-23 -25 L-12 -26 L15 4 L3 7Z M25 -28 L14 -28 L-12 4 L-5 11Z', paper);
      shape(c, 'M-35 -1 L31 -4 L35 3 L-39 8Z', paper);
      shape(c, 'M-2 2 Q-30 -19 -21 4 Q-24 17 -2 6 Q19 19 16 2 Q21 -15 -2 2Z', paper);
    } else shape(c, 'M-28 -23 L-31 -1 Q-3 11 26 -4 L23 -28Z', navy);
    return;
  }
  if (id === 'raincoat') {
    shape(c, 'M-43 21 Q-19 27 37 19 L39 24 Q-8 34 -43 21Z', '#f4b92b', '');
    shape(c, 'M-23 -30 L-45 -23 L-27 -13 Q-10 -17 5 -30Z', '#ffed6b');
    shape(c, 'M-18 -26 L4 -14 L10 -25 L22 -15 L23 -29Z', '#ffef73', ink, 1.85);
    shape(c, 'M-23 2 L-4 3 L-5 13 Q-16 21 -24 12Z', '#ffdf4b', ink, 1.9);
    oval(c, 19, -5, 4.2, 4.4, red, ink, 1.9);
    oval(c, 21, 11, 4.2, 4.4, red, ink, 1.9);
    shape(c, 'M-20 5 L-8 6 M30 17 L34 16', '', '#fff291', 1.9);
  } else if (id === 'apron') {
    shape(
      c,
      'M-17 -28 L-8 -29 L-5 -14 L16 -15 L18 -28 L25 -27 L25 -10 Q29 2 39 20 Q9 33 -35 24 L-20 -10Z',
      paper,
    );
    shape(c, 'M-11 5 L16 5 L15 13 Q1 23 -10 13Z', '#f6b29b', ink, 1.7);
    oval(c, 3, -4, 4, 3, '#bd6449');
    for (const x of [-2, 3, 8]) oval(c, x, -9, 1.4, 2, '#bd6449');
    shape(c, 'M-31 -3 Q-50 -20 -50 -6 Q-50 4 -29 0 Q-54 14 -41 15 L-26 5Z', '#fff9e6');
  } else if (id === 'tee') {
    shape(
      c,
      'M-31 -11 Q-4 -5 30 -9 L32 -1 Q-5 3 -35 -4Z M-40 7 Q-12 15 36 7 L38 15 Q1 24 -43 14Z',
      '#69add5',
      '',
    );
    shape(c, 'M-22 -24 Q0 -5 21 -25 L18 -31 L-16 -30Z', navy);
  } else if (id === 'sailor') {
    shape(c, 'M-20 -34 L-39 -18 L7 1 L28 -19 L24 -35Z', navy);
    shape(c, 'M-27 -19 L6 -5 L21 -18', '', paper, 1.7);
    shape(c, 'M8 -9 Q-4 -4 -1 12 L9 7 L16 13 L14 -7Z', red);
    shape(c, 'M-38 17 Q-14 26 35 17', '', navy, 3.4);
  } else {
    shape(
      c,
      'M-20 -34 Q-50 0 -56 17 Q-45 31 -30 23 Q-14 37 1 24 Q21 35 28 21 Q46 26 48 14 L21 -33Z',
      '#7bae68',
    );
    shape(c, 'M6 -17 L5 21', '', '#527448', 2.3);
    daisy(c, 6, -10, 0.56);
  }
}

function arm(c: Pen, fur: Fur, shirt: string, side: number, angle: number) {
  turn(c, side * 25, -17, angle);
  shape(c, 'M-11 -2 Q-1 -13 11 -3 L11 27 L-11 27Z', coatColor[shirt]);
  if (shirt === 'tee' || shirt === 'sailor')
    shape(c, 'M-9 11 L10 11', '', shirt === 'tee' ? '#69add5' : navy, 5);
  shape(c, 'M-10 23 Q-17 39 -2 42 Q15 45 12 23 Q1 18 -10 23Z', fur.fur);
  shape(c, 'M-8 26 Q0 23 10 26', '', fur.shade, 2.2);
  c.restore();
}

function backSleeve(c: Pen, fur: Fur, shirt: string, side: number, stride: number) {
  // In the rear view the paws move in depth, passing alongside the coat.
  const swing = side * stride;
  turn(c, side * 29, -17, -side * (0.49 + swing * 0.16), side, 0.9 + swing * 0.18);
  oval(c, 1, 29, 11, 12, fur.fur, ink, 2.5);
  shape(c, 'M-9 -4 Q4 -12 11 1 Q15 9 13 23 Q4 30 -11 24Z', coatColor[shirt]);
  if (shirt === 'tee' || shirt === 'sailor')
    shape(c, 'M-7 13 Q4 16 12 12', '', shirt === 'tee' ? '#69add5' : navy, 4);
  c.restore();
}

// Start inside the coat and end inside the boot cuff. A rounded thigh tapers
// towards the ankle, with the knee bending on the returning step.
function leg(c: Pen, fur: Fur, pose: LegPose) {
  const { hipX, hipY, ankleX, ankleY, bend } = pose;
  const kneeX = (hipX + ankleX) * 0.5 + bend;
  const kneeY = (hipY + ankleY) * 0.5;
  c.beginPath();
  c.moveTo(hipX - 13, hipY);
  c.quadraticCurveTo(kneeX - 14, kneeY, ankleX - 9, ankleY);
  c.lineTo(ankleX + 9, ankleY);
  c.quadraticCurveTo(kneeX + 14, kneeY, hipX + 13, hipY);
  c.closePath();
  c.fillStyle = fur.fur;
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 2.4;
  c.stroke();
  c.save();
  c.clip();
  oval(c, hipX, hipY, 32, 20, '#9a583528');
  c.restore();
}

export function puppy(
  c: Pen,
  x: number,
  y: number,
  scale: number,
  who: CharacterId,
  outfit: Outfit,
  pose: Pose,
) {
  const { time, pace, run, face, joy, skip = 0 } = pose;
  const fur = palettes[who];
  const { away, depth, yaw, stride, weight, sway, jumping, bounce, coatY, angle, legs } = walkPose(pose);
  const swing = stride + skip;
  shadow(c, x + (away ? 0 : face * 6 * scale), y, scale * (run ? 85 : 68) * (1 - 0.18 * jumping));
  turn(c, x, y, 0, face * scale, scale);
  for (const foot of legs) {
    leg(c, fur, foot);
    turn(c, foot.bootX, foot.bootY, foot.tilt, 0.91);
    shoe(c, outfit.shoes, away, foot.heel);
    c.restore();
  }
  if (!away) {
    turn(c, (run ? -53 : -33) + sway, (run ? -56 : -46) - bounce, -0.16 + 0.24 * Math.sin(time * 7) + swing * 0.22);
    shape(c, 'M4 -4 Q-14 2 -22 -14 Q-29 -27 -37 -15 Q-43 -8 -34 0 Q-16 17 6 7Z', fur.ear);
    shape(c, 'M-34 -2 Q-45 -8 -36 -17 Q-29 -25 -22 -14 L-22 -6 L-27 -8 L-27 -2Z', fur.light, ink, 1.6);
    c.restore();
  }
  turn(c, (run ? -9 : 0) + sway, coatY, angle);
  const reach = (1 - pace) * (0.5 + 0.5 * Math.sin(time * 1.7));
  // The arm on the side of the planted foot comes forward as that foot trails.
  const armSwing = stride * (0.96 - depth * 0.44) + pace * 0.21 - skip * 0.65;
  if (away) {
    for (const side of [-1, 1]) backSleeve(c, fur, outfit.top, side, stride);
  } else if (!run) arm(c, fur, outfit.top, 1, -0.54 + armSwing - jumping * 0.8 - reach * 0.99);
  jacket(c, outfit.top, away);
  if (away) {
    turn(c, -yaw * 19, 25, -0.4 + weight * 0.3 + swing * 0.18);
    shape(c, 'M1 7 Q-19 6 -21 -9 Q-23 -23 -12 -21 Q-7 -21 -6 -15 Q-5 -9 5 -7 Q14 4 1 7Z', fur.ear);
    shape(c, 'M-21 -8 Q-25 -23 -13 -21 Q-7 -21 -6 -13 L-9 -8 L-12 -10 L-14 -6Z', fur.light, ink, 1.8);
    c.restore();
  } else if (!run) arm(c, fur, outfit.top, -1, 0.48 - armSwing + jumping * 0.83 + reach * 0.18);
  c.restore();
  if (run) {
    for (const s of [1, -1]) {
      turn(c, 31 + s * 8, -42 - bounce, swing * s * 0.7);
      shape(c, 'M-10 -11 L12 -10 L11 24 L-11 24Z', coatColor[outfit.top]);
      oval(c, 4, 32, 15, 11, fur.fur, ink, 2.4);
      c.restore();
    }
  }
  const nod = away
    ? -0.09 * yaw + weight * 0.045
    : (run ? 0.025 : -0.23) - reach * 0.14 + 0.032 * Math.sin(time * 2.1) + swing * 0.063 - jumping * 0.15;
  turn(c, (run ? 49 : away ? yaw * 6 : 0) + sway * 1.2, (run ? -92 : -131) - bounce, nod);
  if (away) backOfHead(c, fur, outfit.hat, swing, yaw);
  else head(c, fur, outfit.hat, time, swing, joy > 0, pace > 0.2 || skip > 0.3);
  c.restore();
  c.restore();
}

export function portrait(c: Pen, who: CharacterId, outfit: Outfit) {
  const w = c.canvas.width;
  c.clearRect(0, 0, w, w);
  turn(c, w * 0.5, w * 0.61, -0.1, w / 133);
  head(c, palettes[who], outfit.hat, 1.2, 0, true);
  c.restore();
}

export function swatch(c: Pen, item: WardrobeItem) {
  const w = c.canvas.width,
    h = c.canvas.height;
  c.clearRect(0, 0, w, h);
  turn(c, w / 2, h / 2, 0, Math.min(w, h) / 120);
  if (item.category === 'hat') {
    if (item.id === 'none') {
      c.scale(0.78, 0.78);
      head(c, palettes.xiaobai, 'none', 0, 0, false);
    } else {
      c.scale(item.id === 'straw' ? 0.74 : 0.92, item.id === 'straw' ? 0.74 : 0.92);
      c.translate(0, 37);
      hat(c, item.id);
    }
  } else if (item.category === 'top') {
    c.scale(0.97, 0.97);
    arm(c, palettes.xiaobai, item.id, 1, -0.74);
    arm(c, palettes.xiaobai, item.id, -1, 0.74);
    jacket(c, item.id);
  } else {
    turn(c, -23, 7, -0.13, 1.68);
    shoe(c, item.id);
    c.restore();
    turn(c, 9, 30, 0.04, 1.68);
    shoe(c, item.id);
    c.restore();
  }
  c.restore();
}
