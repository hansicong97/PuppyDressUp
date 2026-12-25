import { currentLook, letters, type GameState } from '../data/content';
import { places, regions, residents, WIDTH, HEIGHT, type Friend } from '../data/townMap';
import { art, asset, picture, sticker } from '../game/media';
import { oval, shadow, turn } from '../game/ink';
import { duck, flash } from '../game/nature';
import { puppy } from '../game/puppy';
import { addPhoto, type Photo } from '../state/photos';
import { $, click, type App } from './shell';

export function festivalReady(state: GameState) {
  return state.clovers.length === regions.length || state.letter === letters.length;
}

export function invitation(state: GameState) {
  const ready = festivalReady(state);
  return `<button data-festival class="ticket" ${ready ? '' : 'disabled'}>
    ${sticker('star')}<span><strong>小镇灯会</strong><small>${ready ? '朋友们在钟楼广场等你合影' : '送出全部明信片，或找齐七株四叶草'}</small></span><b>${ready ? '入场 ›' : '待开启'}</b>
    </button>`;
}

const guests = letters.map((l) => places[l.target].friend);
const seats: [number, number, number][] = [
  [314, 769, 203],
  [489, 789, 187],
  [646, 803, 176],
  [1107, 796, 195],
  [1274, 775, 191],
  [1439, 738, 196],
  [970, 635, 176],
  [796, 627, 172],
];

/** The commemorative print always uses the full plate, even in portrait mode. */
export function festival(app: App, done: (photo: Photo, saved: boolean) => void) {
  const { state, audio, panel } = app;
  const signal = panel.show(
    '小镇灯会',
    'festival',
    `
    <div class="lantern-stage">
      <canvas id="celebration" width="${WIDTH}" height="${HEIGHT}" aria-label="小狗和居民们的夜晚广场合影"></canvas>
      <p id="light-hint">正在布置广场…</p>
    </div>
    <div class="invitees">${guests.map((key, i) => '<button disabled aria-label="邀请' + residents[key] + '" aria-pressed="false" data-lamp="' + i + '">' + sticker(key) + '</button>').join('')}</div>
    <button id="group-photo" class="primary" hidden>${sticker('camera')}拍大合照</button>`,
  );
  const canvas = $<HTMLCanvasElement>('#celebration');
  const c = canvas.getContext('2d')!;
  const invited = new Map<number, number>([
    [6, -1],
    [7, -1],
  ]);
  const scene = picture(art('festival'));
  const cast: Friend[] = [...guests, 'cat', 'bunny'];
  const images = cast.map((key) => picture(asset(key)));
  const info = $('#light-hint');
  const shoot = $<HTMLButtonElement>('#group-photo');
  const look = currentLook(state);
  let time = 0,
    ready = false;
  function paint(print = false) {
    const t = state.calm ? 0.85 : time;
    c.drawImage(scene, 0, 0);
    for (const [i, since] of [...invited].sort(([a], [b]) => seats[a][1] - seats[b][1])) {
      const [x, y, h] = seats[i];
      const appear = state.calm || print ? 1 : Math.min(1, (time - since) * 2);
      const jump = 55 * Math.sin(appear * Math.PI);
      shadow(c, x, y, h * 0.37);
      turn(c, x, y - jump);
      c.globalAlpha = appear;
      c.drawImage(images[i], -h / 2, -h, h, h);
      c.restore();
      if (i < 6) {
        const lx = 170 + i * 267,
          ly = 103 + 75 * Math.sin(i * 0.65);
        const glow = c.createRadialGradient(lx, ly, 15, lx, ly, 90);
        glow.addColorStop(0, '#fff396a8');
        glow.addColorStop(1, '#ff8b1400');
        c.fillStyle = glow;
        c.fillRect(lx - 90, ly - 90, 180, 180);
        flash(c, lx, ly, 1.8 + Math.sin(t * 3 + i) * 0.5, '#fffdbc');
      }
    }
    puppy(c, 868, 827, 1.18, state.character, look, {
      time: t,
      pace: 0,
      phase: 0,
      run: false,
      face: 1,
      joy: print ? 0.27 : 0,
    });
    if (state.ducks)
      [734, 1014, 1125].forEach((x, i) => duck(c, { x, y: 844 + i * 6 }, 1, i ? -1 : 1, i, t));
    if (invited.size === cast.length) {
      for (let i = 0; i < 55; i++) {
        const x = 70 + ((107 * i) % 1550),
          y = (i * 79 + 41 * t) % 910;
        if (i % 3 === 0) flash(c, x, y, 0.75 + 0.45 * Math.sin(i + t * 3), '#fffbc3');
        else oval(c, x, y, 7, 3.6, ['#ffdd66', '#ff8b86', '#f7ffde'][i % 3], '', 0, t + i);
      }
    }
  }
  void Promise.all([scene, ...images].map((img) => img.decode()))
    .then(() => {
      if (signal.aborted) return;
      ready = true;
      info.textContent = '点亮六盏灯，邀请朋友来广场';
      for (const button of document.querySelectorAll<HTMLButtonElement>('[data-lamp]')) button.disabled = false;
      paint();
      if (!state.calm)
        panel.animate((_, dt) => {
          time += dt;
          paint();
        });
    })
    .catch(() => {
      if (!signal.aborted) info.textContent = '灯会未能开场，请稍后再来。';
    });

  click('[data-lamp]', (b) => {
    const i = Number(b.dataset.lamp);
    if (!ready || invited.has(i)) return;
    invited.set(i, time);
    b.setAttribute('aria-pressed', 'true');
    info.textContent = residents[guests[i]] + '来啦！  ' + (invited.size - 2) + ' / 6';
    audio.ding(i);
    if (invited.size === cast.length) {
      info.textContent = '大家到齐啦！';
      audio.win();
      shoot.hidden = false;
      $('.invitees').hidden = true;
    }
    paint();
  });
  shoot.onclick = () => {
    shoot.disabled = true;
    audio.shutter();
    paint(true);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          shoot.disabled = false;
          info.textContent = '没拍清楚，再来一张吧。';
          return;
        }
        const photo: Photo = {
          when: Date.now(),
          region: 'plaza',
          festival: true,
          dog: state.character,
          look: { ...look },
          image: blob,
        };
        void addPhoto(photo).then((saved) => {
          if (!signal.aborted) done(photo, saved);
        });
      },
      'image/webp',
      0.95,
    );
  };
}
