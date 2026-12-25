import { type Icon, type PoiId } from '../data/townMap';
import { sticker } from './media';
import { $, all, click, type App } from '../ui/shell';

export interface Round {
  app: App;
  id: PoiId;
  body: HTMLElement;
  hint: (message: string, bad?: boolean) => void;
  goal: (message: string) => void;
  win: () => void;
}

export function shuffle<T>(list: T[]) {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function matching({ app, body, id, hint, goal, win }: Round) {
  const pictures: Icon[] =
    id === 'tree' ? ['apple', 'berry', 'flower'] : ['butterfly', 'boot', 'shell', 'star'];
  const tiles = shuffle([...pictures, ...pictures]);
  let first = -1,
    done = 0,
    busy = false;
  goal('翻出两张相同的图案');
  body.innerHTML =
    '<div class="pairs ' +
    (tiles.length === 6 ? 'six' : '') +
    '">' +
    tiles
      .map(
        (pic, i) => `
    <button data-card="${i}" aria-label="第${i + 1}张卡">
      <b>?</b>${sticker(pic)}
    </button>`,
      )
      .join('') +
    '</div>';
  const cards = all<HTMLButtonElement>('[data-card]');
  hint('配对 0 / ' + pictures.length);
  click('[data-card]', (b) => {
    const i = Number(b.dataset.card);
    if (busy || i === first || b.disabled) return;
    b.classList.add('flipped');
    b.setAttribute('aria-label', '第' + (i + 1) + '张 · 图案' + (pictures.indexOf(tiles[i]) + 1));
    if (first < 0) {
      first = i;
      app.audio.tap();
      return;
    }
    const a = cards[first];
    if (tiles[first] === tiles[i]) {
      done++;
      a.disabled = b.disabled = true;
      app.audio.ding(done);
      hint('配对 ' + done + ' / ' + pictures.length);
      if (done === pictures.length) {
        busy = true;
        app.panel.delay(win, 360);
      }
    } else {
      busy = true;
      hint('这两张不一样，再翻翻看。', true);
      app.panel.delay(() => {
        for (const item of [a, b]) {
          item.classList.remove('flipped');
          item.setAttribute('aria-label', '第' + (Number(item.dataset.card) + 1) + '张卡');
        }
        busy = false;
        hint('配对 ' + done + ' / ' + pictures.length);
      }, 870);
    }
    first = -1;
  });
}

export function recipe({ app, body, id, hint, goal, win }: Round) {
  const data =
    id === 'cart'
      ? { icon: 'ice', names: ['草莓', '薄荷', '香芋', '柠檬'], title: '从左到右叠好冰淇淋' }
      : { icon: 'berry', names: ['草莓', '青梅', '蓝莓', '苹果'], title: '照食谱添入水果' };
  const colors = id === 'cart' ? [0, 167, 283, 59] : [0, 310, 171, 45];
  const pick = (i: number) => {
    const image = id === 'stall' && i === 3 ? 'apple' : (data.icon as Icon);
    const filter = 'hue-rotate(' + (image === 'apple' ? 0 : colors[i]) + 'deg)';
    return '<i style="filter:' + filter + '">' + sticker(image) + '</i><small>' + data.names[i] + '</small>';
  };
  let count = 0;
  const list = shuffle([0, 1, 2, 3]).slice(0, 3);
  list.push(Math.floor(Math.random() * 4));
  goal(data.title);
  body.innerHTML = `<div class="order-row">${list.map((i) => '<div>' + pick(i) + '</div>').join('')}</div>
    <div class="ingredient-row">${data.names.map((name, i) => '<button data-pick="' + i + '" aria-label="' + name + '">' + pick(i) + '</button>').join('')}</div>`;
  hint('还差 4 个');
  click('[data-pick]', (b) => {
    if (count >= list.length) return;
    if (Number(b.dataset.pick) !== list[count]) {
      hint('下一份是' + data.names[list[count]] + '，再找找。', true);
      app.audio.no();
      return;
    }
    all('.order-row>div')[count].classList.add('checked');
    app.audio.ding(count++);
    if (count === list.length) {
      hint('做好啦！');
      app.panel.delay(win, 310);
    } else hint('还差 ' + (list.length - count) + ' 个');
  });
}

export function echo({ app, body, id, hint, goal, win }: Round) {
  app.audio.listen(true);
  app.panel.onExit(() => app.audio.listen(false));
  const tones = id === 'bridge' ? ['低音', '中音', '高音'] : ['蓝', '粉', '黄', '绿'];
  const notes = shuffle(tones.map((_, i) => i));
  notes.push(Math.floor(Math.random() * tones.length));
  let n = 0,
    busy = false;
  goal('记住亮起的次序，再敲一遍');
  body.innerHTML = `<div class="notes">${notes.map(() => '<b>·</b>').join('')}</div>
    <div class="instrument">${tones.map((name, i) => '<button data-note="' + i + '"><i>♪</i>' + name + '</button>').join('')}</div>
    <button class="secondary" id="listen">播放旋律</button>`;
  const keys = all<HTMLButtonElement>('[data-note]');
  const trail = all('.notes b');
  const listen = $<HTMLButtonElement>('#listen');
  const light = (k: number, delay: number) => {
    keys[k].classList.add('lit');
    app.audio.ding(k);
    app.panel.delay(() => keys[k].classList.remove('lit'), delay);
  };
  const play = () => {
    if (busy) return;
    busy = true;
    n = 0;
    listen.disabled = true;
    hint('先听一遍，留意亮起的琴键。');
    trail.forEach((t) => (t.textContent = '·'));
    notes.forEach((k, i) =>
      app.panel.delay(
        () => {
          light(k, 410);
          trail[i].textContent = String(k + 1);
        },
        i * 675 + 250,
      ),
    );
    app.panel.delay(
      () => {
        busy = false;
        listen.disabled = false;
        listen.textContent = '再听一遍';
        hint('轮到你了，从左边第一个音开始。');
        trail.forEach((t) => (t.textContent = '·'));
      },
      notes.length * 675 + 200,
    );
  };
  listen.onclick = play;
  hint('点「播放旋律」开始。');
  let started = false;
  listen.addEventListener('click', () => {
    started = true;
  });
  click('[data-note]', (b) => {
    if (busy) return;
    const i = Number(b.dataset.note);
    light(i, 185);
    if (!started) {
      hint('这是试音，点「播放旋律」开始。');
      return;
    }
    if (notes[n] !== i) {
      hint('下一声是「' + tones[notes[n]] + '」，再来一次。', true);
      return;
    }
    trail[n++].textContent = String(i + 1);
    hint('已经敲对 ' + n + ' / ' + notes.length + ' 个音');
    if (n === notes.length) {
      busy = true;
      app.panel.delay(win, 325);
    }
  });
}

export function weigh({ app, body, id, hint, goal, win }: Round) {
  const cargo: Icon = id === 'boat' ? 'apple' : id === 'picnic' ? 'berry' : 'bread';
  const values = shuffle([1, 2, 3, 4, 5]);
  const target = 6 + Math.floor(Math.random() * 6);
  const chosen = new Set<number>();
  const total = () => [...chosen].reduce((sum, k) => sum + k, 0);
  goal('挑几份凑成 ' + target + ' 两');
  body.innerHTML = `<div class="balance"><div class="beam"><span>${target} 两</span><span id="weight"></span></div></div>
    <div class="goods">${values.map((i) => '<button data-weight="' + i + '" aria-pressed="false">' + sticker(cargo) + '<b>' + i + ' 两</b></button>').join('')}</div>`;
  const draw = () => {
    const amount = total();
    $('#weight').textContent = amount + ' 两';
    $('.beam').style.rotate = Math.min(14, Math.max(-14, (amount - target) * 2.8)) + 'deg';
    if (target === amount) {
      hint('刚刚好，平衡啦！');
      all<HTMLButtonElement>('[data-weight]').forEach((b) => (b.disabled = true));
      app.panel.delay(win, 550);
    } else
      hint(
        amount > target
          ? '多了 ' + (amount - target) + ' 两，再点一次可以拿下。'
          : '还差 ' + (target - amount) + ' 两。',
      );
  };
  click('[data-weight]', (b) => {
    const i = Number(b.dataset.weight);
    if (chosen.has(i)) chosen.delete(i);
    else chosen.add(i);
    b.setAttribute('aria-pressed', String(chosen.has(i)));
    app.audio.ding(chosen.size);
    draw();
  });
  draw();
}

// N,E,S,W are bits 0..3. The check follows actual connections, including alternative solutions.
export function pipePath(masks: number[]) {
  if (!(masks[0] & 8)) return new Set<number>();
  const connected = new Set([0]);
  const delta = [-3, 1, 3, -1];
  for (const i of connected)
    for (let d = 0; d < 4; d++) {
      if (!(masks[i] & (1 << d))) continue;
      const j = i + delta[d];
      if (j < 0 || j > 8 || (d === 1 && i % 3 === 2) || (d === 3 && i % 3 === 0)) continue;
      if (masks[j] & (1 << ((d + 2) % 4))) connected.add(j);
    }
  return connected;
}
export const rotatePipe = (m: number) => ((m << 1) & 15) | (m >> 3);
export const pipeDone = (m: number[]) => pipePath(m).has(8) && (m[8] & 2) !== 0;
export function pipes({ app, body, id, hint, goal, win }: Round) {
  const light = id === 'beacon';
  const solution = light ? [12, 6, 12, 5, 3, 9, 3, 10, 10] : [10, 12, 5, 6, 9, 3, 3, 10, 10];
  const masks = solution.map((m, i) => {
    const turns = i === 0 ? 1 : Math.floor(Math.random() * 4);
    for (let n = 0; n < turns; n++) m = rotatePipe(m);
    return m;
  });
  goal('点格子旋转，连通左上和右下');
  body.innerHTML =
    '<div class="pipes ' +
    (light ? 'wire' : '') +
    '"><b>➜</b>' +
    masks
      .map((_, i) => '<button aria-label="旋转第' + (i + 1) + '格" data-pipe="' + i + '"></button>')
      .join('') +
    '<b>➜</b></div><button class="text-btn" id="aide">帮我转一格</button>';
  const buttons = all<HTMLButtonElement>('[data-pipe]');
  let complete = false;
  function draw() {
    const connected = pipePath(masks);
    buttons.forEach((b, i) => {
      const paths = ['M32 32V0', 'M32 32H64', 'M32 32V64', 'M32 32H0'];
      const d = paths.filter((_, j) => masks[i] & (1 << j)).join(' ');
      b.innerHTML =
        '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round"><path d="' +
        d +
        '" stroke="#866043" stroke-width="23"/><path d="' +
        d +
        '" stroke="currentColor" stroke-width="16"/></svg>';
      b.classList.toggle('flow', connected.has(i));
    });
    if (pipeDone(masks)) {
      complete = true;
      hint(light ? '灯塔亮起来了！' : '听，溪水流过来了！');
      app.panel.delay(win, 525);
    } else hint(light ? '让金色的灯光沿线路走到出口。' : '让蓝色的溪水流到右下出口。');
  }
  click('[data-pipe]', (b) => {
    if (complete) return;
    const i = Number(b.dataset.pipe);
    masks[i] = rotatePipe(masks[i]);
    app.audio.tap();
    draw();
  });
  click('#aide', () => {
    if (complete) return;
    const i = masks.findIndex((v, j) => v !== solution[j]);
    if (i >= 0) {
      masks[i] = solution[i];
      app.audio.ding();
      draw();
    }
  });
  draw();
}
