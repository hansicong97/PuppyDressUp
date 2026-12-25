import { art, sticker } from './media';
import { $, all, click } from '../ui/shell';
import { currentLook } from '../data/content';
import { places, type PoiId } from '../data/townMap';
import { shuffle, type Round } from './puzzles';

export function timing({ app, body, id, goal, hint, win }: Round, onBake?: (i: number) => void) {
  const flight = id === 'balloon';
  const item = flight ? 'balloon' : 'apple';
  const verb = flight ? '拉动缆绳' : id === 'bakery' ? '取出面包' : '翻面';
  let progress = 0,
    phase = -Math.PI / 2,
    center = 50,
    pos = 4;
  const apron = id === 'bakery' && currentLook(app.state).top === 'apron';
  let radius = app.state.calm || apron ? 23 : 15;
  goal('指针进入绿色时，' + verb);
  body.innerHTML = `${onBake ? '' : '<div class="bakes">' + sticker(item).repeat(3) + '</div>'}
    <div class="timing-bar"><i></i><b></b></div>
    <button class="primary" id="bake">${verb}</button>`;
  const zone = $('.timing-bar i'),
    needle = $('.timing-bar b');
  function mark() {
    zone.style.left = center - radius + '%';
    zone.style.width = radius * 2 + '%';
  }
  mark();
  hint(apron ? '面包围裙让绿色区域更宽了！' : '成功 0 / 3 次');
  const button = $<HTMLButtonElement>('#bake');
  button.focus({ preventScroll: true });
  app.panel.animate((_, dt) => {
    if (progress === 3) return;
    phase += dt * (app.state.calm ? 1.28 : 2.12 + progress * 0.24);
    pos = 50 + Math.sin(phase) * 46;
    needle.style.left = pos + '%';
  });
  button.onclick = () => {
    if (Math.abs(pos - center) > radius) {
      hint('差一点，再试试！已经成功的次数会保留。', true);
      radius = Math.min(25, radius + 3);
      mark();
      app.audio.no();
      return;
    }
    if (onBake) onBake(progress);
    else all('.bakes img')[progress].classList.add('toasted');
    app.audio.ding(progress++);
    hint('成功 ' + progress + ' / 3 次');
    if (progress === 3) {
      button.disabled = true;
      app.panel.delay(win, onBake ? 950 : 350);
      return;
    }
    center = progress === 1 ? 71 : 34;
    phase = progress === 1 ? -Math.PI / 2 : Math.PI / 2;
    pos = progress === 1 ? 4 : 96;
    mark();
  };
}

export function fishing({ app, body, goal, hint, win }: Round) {
  goal('等浮漂沉入水下再收竿');
  body.innerHTML =
    '<div class="fish-pond"><i></i><b>!</b><span>' +
    sticker('fish') +
    '</span></div><button id="cast" class="primary">抛竿</button>';
  const rod = $<HTMLButtonElement>('#cast'),
    pond = $('.fish-pond');
  let mode = 'idle',
    version = 0,
    misses = 0;
  const reset = (text: string) => {
    version++;
    mode = 'idle';
    rod.textContent = '重新抛竿';
    misses++;
    hint(text, true);
    app.audio.no();
    pond.className = 'fish-pond';
  };
  hint('点击抛竿，留意红色浮漂。');
  rod.focus({ preventScroll: true });
  rod.onclick = () => {
    if (mode === 'idle') {
      const cast = ++version;
      mode = 'wait';
      rod.textContent = '收竿';
      app.audio.water();
      hint('还没咬钩，等一等…');
      pond.classList.add('cast');
      app.panel.delay(
        () => {
          if (cast !== version) return;
          mode = 'bite';
          pond.classList.add('bite');
          app.audio.ding(2);
          hint('咬钩了！快收竿！');
          app.panel.delay(
            () => {
              if (cast === version && mode === 'bite') reset('小鱼游走了，再抛一次吧。');
            },
            (app.state.calm || currentLook(app.state).top === 'sailor' ? 3500 : 1650) + misses * 500,
          );
        },
        1450 + Math.random() * 1740,
      );
    } else if (mode === 'wait') reset('收早啦，看到感叹号时再收竿。');
    else if (mode === 'bite') {
      mode = 'caught';
      rod.disabled = true;
      pond.className = 'fish-pond caught';
      hint('钓到一条小鱼，轻轻把它放回水里。');
      app.audio.water();
      app.panel.delay(win, 850);
    }
  };
}

export function gather({ app, body, id, goal, hint, win }: Round) {
  const beach = id === 'beach',
    name = beach ? '贝壳' : '萤火虫';
  goal('找出 5 ' + (beach ? '枚' : '只') + name);
  let n = 0;
  const order = shuffle([
    [13, 22],
    [31, 67],
    [49, 17],
    [60, 75],
    [83, 54],
    [82, 19],
    [16, 78],
    [55, 49],
  ]).slice(0, 5);
  body.innerHTML =
    '<div class="gather ' +
    (beach ? 'beach' : 'forest') +
    '">' +
    order
      .map(
        ([x, y], i) =>
          '<button style="left:' +
          x +
          '%;top:' +
          y +
          '%;animation-delay:-' +
          i * 0.79 +
          's" data-find="' +
          i +
          '" aria-label="' +
          name +
          (i + 1) +
          '">' +
          (beach ? sticker('shell') : '<i></i>') +
          '</button>',
      )
      .join('') +
    '</div>';
  hint('找到 0 / 5');
  click('[data-find]', (b) => {
    b.hidden = true;
    app.audio.ding(n++);
    hint('找到 ' + n + ' / 5');
    if (n === 5) app.panel.delay(win, 365);
  });
}

export function catchApples({ app, body, goal, hint, win }: Round) {
  goal('移动篮子，接住 5 个红苹果');
  body.innerHTML = `<div class="apple-field">
    <div id="falling">${sticker('apple')}</div>
    <svg id="basket" viewBox="0 0 112 62">
      <path d="M7 15Q56 -2 105 15L96 52Q56 65 16 52Z" fill="#e19b4c" stroke="#703b20" stroke-width="3.5"/>
      <path d="M21 28Q57 36 94 28M24 42Q57 50 91 42M32 22L37 49M56 25V52M80 22L75 49" fill="none" stroke="#fbd579" stroke-width="5" stroke-linecap="round"/>
      <path d="M8 12Q56 21 104 12Q112 16 106 23Q56 33 6 23Q0 17 8 12Z" fill="#ffcc71" stroke="#703b20" stroke-width="3"/>
    </svg>
  </div>
  <div class="basket-buttons"><button class="secondary" data-slide="-1">向左</button><strong>0 / 5</strong><button class="secondary" data-slide="1">向右</button></div>`;
  hint('拖动、点位置或用左右方向键接苹果。');
  const field = $('.apple-field'),
    basket = $('#basket'),
    fruit = $('#falling');
  let x = 50,
    fx = 50,
    fy = 3,
    n = 0,
    pressed = false;
  function position(p: number) {
    x = Math.max(9, Math.min(91, p));
    basket.style.left = x + '%';
  }
  function aim(e: PointerEvent) {
    const r = field.getBoundingClientRect();
    position(((e.clientX - r.left) / r.width) * 100);
  }
  field.onpointerdown = (e) => {
    pressed = true;
    field.setPointerCapture(e.pointerId);
    aim(e);
  };
  field.onpointermove = (e) => {
    if (pressed) aim(e);
  };
  field.onlostpointercapture = () => {
    pressed = false;
  };
  click('[data-slide]', (b) => position(x + Number(b.dataset.slide) * 18));
  document.addEventListener(
    'keydown',
    (e) => {
      if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) {
        e.preventDefault();
        position(x + (['a', 'ArrowLeft'].includes(e.key) ? -13 : 13));
      }
    },
    { signal: app.panel.signal },
  );
  app.panel.animate((_, dt) => {
    if (n >= 5) return;
    fy += dt * (app.state.calm ? 28 : 43 + n * 3);
    fruit.style.top = fy + '%';
    if (fy < 82) return;
    if (Math.abs(fx - x) < (currentLook(app.state).hat === 'straw' ? 23 : 15)) {
      app.audio.ding(n++);
      $('.basket-buttons strong').textContent = n + ' / 5';
      hint('接到了！');
      if (n === 5) {
        fruit.hidden = true;
        app.panel.delay(win, 315);
        return;
      }
    } else {
      app.audio.no();
      hint('差一点！下一个马上来。', true);
    }
    fx = 10 + Math.random() * 80;
    fy = -4;
    fruit.style.left = fx + '%';
  });
}

export function paintFlower({ app, body, hint, goal, win }: Round) {
  const colors = ['#ffca36', '#ff845c', '#f6a1b3', '#a49bde', '#8bbe73', '#924a27'];
  let pen = colors[0];
  const painted = new Set<Element>();
  const petal = (i: number) =>
    '<ellipse tabindex="0" role="button" aria-label="花瓣' +
    (i + 1) +
    '" data-fill="' +
    i +
    '" rx="18" ry="38" cx="100" cy="41" transform="rotate(' +
    i * 45 +
    ' 100 89)"/>';
  goal('选颜料，给花瓣和花心涂色');
  body.innerHTML = `<div class="paint">
    <svg viewBox="0 0 200 184" fill="#fffdfa" stroke="#644023" stroke-linejoin="round" stroke-width="2.5">
      <path d="M97 125L96 181H103L102 120Z M96 159Q81 127 48 137Q61 165 96 159Z M103 157Q115 128 149 136Q131 166 103 157Z" fill="#83b764"/>
      ${Array.from({ length: 8 }, (_, i) => petal(i)).join('')}
      <circle data-fill="8" role="button" tabindex="0" aria-label="花心" cx="100" cy="89" r="33"/>
    </svg>
    <div class="colors">${colors.map((color, i) => '<button data-color="' + color + '" aria-label="' + ['黄', '橙', '粉', '紫', '绿', '棕'][i] + '色" style="background:' + color + '"></button>').join('')}</div>
    <button id="finishPaint" class="primary" disabled>完成画作</button>
  </div>`;
  hint('还差 9 块，颜色由你决定。');
  function choose(color: string) {
    pen = color;
    all('[data-color]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === pen)));
  }
  choose(pen);
  click('[data-color]', (b) => {
    choose(b.dataset.color!);
    app.audio.tap();
  });
  for (const item of all('[data-fill]')) {
    const paint = () => {
      item.setAttribute('fill', pen);
      painted.add(item);
      app.audio.tap();
      const left = 9 - painted.size;
      hint(left ? '还差 ' + left + ' 块，颜色由你决定。' : '画好啦，还可以继续改颜色。');
      $<HTMLButtonElement>('#finishPaint').disabled = left > 0;
    };
    item.onclick = paint;
    item.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        paint();
      }
    };
  }
  click('#finishPaint', () => {
    app.state.painting = all('[data-fill]').map((n) => n.getAttribute('fill')!);
    win();
  });
}

export function showBackground(container: HTMLElement, id: PoiId) {
  // Resolve before passing it into var(). Otherwise the browser uses the CSS bundle's directory.
  const url = new URL(art(places[id].region), document.baseURI);
  container.style.setProperty('--scene', 'url("' + url.href + '")');
}
