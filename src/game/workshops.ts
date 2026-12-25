import { flowers, letters, ribbons, stampDesigns, stems, type Flower, type Postage } from '../data/content';
import { places, regions, residents, town } from '../data/townMap';
import { $, all, click, type App } from '../ui/shell';
import { art, sticker, type Workshop } from './media';
import { shuffle, type Round } from './puzzles';
import { timing } from './skills';

type Workbench = Round & {
  counter: HTMLElement;
  step: (stage: number) => void;
};

const steps = {
  bakery: ['擀面团', '卷牛角', '看火候'],
  florist: ['挑花', '自由搭配', '扎丝带'],
  post: ['贴邮票', '选街区', '盖邮戳'],
};

export function workshop(app: App, id: Workshop) {
  const spot = places[id];
  const signal = app.panel.show(
    spot.name,
    'workshop shop-' + id,
    `
    <div class="inside">
      <img class="shop-art" src="${art(id)}" draggable="false" alt="${residents[spot.friend]}站在柜台后方">
      <div id="counter"></div>
    </div>
    <div class="instructions">
      <div class="work-title">${sticker(spot.icon)}<h3>${spot.name}</h3></div>
      <p class="greeting"><b>${residents[spot.friend]}</b>${spot.greeting}</p>
      <ol class="work-steps">${steps[id].map((v, i) => '<li><b>' + (i + 1) + '</b>' + v + '</li>').join('')}</ol>
      <h4 class="goal" aria-live="polite"></h4>
      <div id="field"></div>
      <p id="feedback" role="status"></p>
    </div>`,
  );
  const feedback = $('#feedback');
  const progress = all('.work-steps li');
  const round: Workbench = {
    app,
    id,
    body: $('#field'),
    counter: $('#counter'),
    step: (n) =>
      progress.forEach((item, i) => {
        item.classList.toggle('done', i < n);
        if (i === n) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      }),
    goal: (message) => {
      $('.goal').textContent = message;
    },
    hint: (message, bad = false) => {
      feedback.textContent = message;
      feedback.classList.toggle('try-again', bad);
    },
    win: () => {
      if (!signal.aborted) app.complete(id);
    },
  };
  round.step(0);
  if (id === 'bakery') bakery(round);
  else if (id === 'florist') florist(round);
  else postOffice(round);
}

// The same controls accept a keyboard click, a tap or a drag to the work surface.
function ingredient(button: HTMLButtonElement, target: HTMLElement, apply: () => void) {
  let drag: { x: number; y: number; id: number; ghost?: HTMLImageElement } | undefined;
  let dragged = false;
  button.onclick = (e) => {
    if (!dragged || !e.detail) apply();
  };
  button.onpointerdown = (e) => {
    if (e.button !== 0 || drag) return;
    dragged = false;
    button.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  button.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) {
      const sprite = $<HTMLImageElement>('img', button).cloneNode() as HTMLImageElement;
      sprite.className = 'held-item';
      target.closest('dialog')!.append(sprite);
      drag.ghost = sprite;
      target.classList.add('drop-here');
    }
    if (drag.ghost) {
      drag.ghost.style.left = e.clientX + 'px';
      drag.ghost.style.top = e.clientY + 'px';
    }
  };
  button.onpointerup = (e) => {
    if (!drag || e.pointerId !== drag.id || !drag.ghost) return;
    // Pointer capture also generates a synthetic click. Handle a release only once.
    const r = target.getBoundingClientRect();
    dragged = true;
    drag.ghost.remove();
    target.classList.remove('drop-here');
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) apply();
  };
  button.onlostpointercapture = () => {
    drag?.ghost?.remove();
    target.classList.remove('drop-here');
    drag = undefined;
  };
}

function bakery(round: Workbench) {
  const { counter, body, step, goal, hint, app } = round;
  counter.innerHTML = `<div class="baking-board">${[1, 2, 3]
    .map((i) => '<button data-pastry="' + i + '"><span></span><i>' + sticker('rolling') + '</i></button>')
    .join('')}</div>`;
  const pastries = all<HTMLButtonElement>('[data-pastry]');
  const board = $('.baking-board');
  body.innerHTML = '<button id="prepare" class="primary"></button>';
  const action = $<HTMLButtonElement>('#prepare');
  let count = 0,
    stage = 0;
  function prepare(phase: number) {
    stage = phase;
    count = 0;
    step(phase);
    const verb = phase ? '卷起' : '擀开';
    goal(phase ? '从宽边向上卷出牛角' : '在桌上擀开三个面团');
    hint(phase ? '向上滑或点面皮，卷成小月牙。' : '在面团上滑动擀面杖，也可以点一点。');
    action.textContent = verb + '一个';
    action.disabled = false;
    board.classList.toggle('rolling', !phase);
    pastries.forEach((b, i) => {
      b.disabled = false;
      b.setAttribute('aria-label', verb + '第' + (i + 1) + '个');
      $('span', b).innerHTML = sticker(phase ? 'slice' : 'dough');
      b.style.removeProperty('--roll');
    });
  }
  function bake() {
    step(2);
    board.classList.add('tray');
    timing(round, (i) => {
      const pastry = pastries[i];
      $('span', pastry).innerHTML = sticker('golden');
      pastry.classList.add('golden');
      if (i === 2) step(3);
    });
    $('#bake').insertAdjacentHTML('afterbegin', sticker('mitt'));
  }
  function roll(b: HTMLButtonElement) {
    if (b.disabled) return;
    b.disabled = true;
    $('span', b).innerHTML = sticker(stage ? 'raw' : 'flat');
    app.audio.ding(count++);
    hint((stage ? '卷好' : '擀好') + ' ' + count + ' / 3');
    if (count === 3) {
      action.disabled = true;
      app.panel.delay(() => (stage ? bake() : prepare(1)), 470);
    }
  }
  action.onclick = () => {
    const next = pastries.find((b) => !b.disabled);
    if (next) roll(next);
  };
  pastries.forEach((button) => {
    let startY = 0;
    button.onclick = () => roll(button);
    button.onpointerdown = (e) => {
      if (button.disabled || e.button !== 0) return;
      startY = e.clientY;
      button.setPointerCapture(e.pointerId);
    };
    button.onpointermove = (e) => {
      if (button.disabled || !button.hasPointerCapture(e.pointerId)) return;
      const dy = (startY - e.clientY) / button.clientHeight;
      button.style.setProperty('--roll', Math.max(10, Math.min(80, 55 - dy * 120)) + '%');
      if ((stage ? dy : Math.abs(dy)) > 0.28) roll(button);
    };
    button.onlostpointercapture = () => button.style.removeProperty('--roll');
  });
  prepare(0);
}

export function arrangement(picks: Flower[], ribbon: number, inVase = false) {
  return `<div class="arrangement ${inVase ? 'in-vase' : ''}" data-tie="${ribbon}">
    ${picks.map((v, i) => '<span class="bloom bloom-' + i + '">' + sticker(v) + '</span>').join('')}
    <div class="wrap">${sticker(inVase ? 'vase' : 'wrap')}</div>
    ${ribbon >= 0 ? '<div class="bow">' + sticker('ribbon') + '</div>' : ''}
  </div>`;
}

function florist({ app, body, counter, goal, hint, step, win }: Workbench) {
  const order = shuffle(stems).slice(0, 3);
  const picked: Flower[] = [];
  let ribbon = -1,
    finished = false;
  body.innerHTML = `
    <div class="flower-note">${order.map((v) => '<div>' + sticker(v) + '<small>' + flowers[v] + '</small></div>').join('')}<div><b>?</b><small>自选</small></div></div>
    <div class="stem-box">${stems.map((v) => '<button data-stem="' + v + '" aria-label="' + flowers[v] + '">' + sticker(v) + '<small>' + flowers[v] + '</small></button>').join('')}</div>
    <div class="tie-box" hidden>${ribbons.map((v, i) => '<button data-tie="' + i + '">' + sticker('ribbon') + '<small>' + v + '</small></button>').join('')}</div>
    <div class="finish-row"><button class="text-btn" id="undoStem">拿出一枝</button><button class="primary" disabled id="tie">扎好带回家</button></div>`;
  const tie = $<HTMLButtonElement>('#tie'),
    undo = $<HTMLButtonElement>('#undoStem');
  function display() {
    const n = picked.length;
    step(n < 3 ? 0 : n === 3 ? 1 : 2);
    goal(n < 3 ? '按花笺顺序挑选前三枝' : n === 3 ? '最后一枝，挑你喜欢的吧' : '选一条丝带扎好花束');
    hint(
      n < 3
        ? '点选或拖到桌上，下一枝是' + flowers[order[n]] + '。'
        : n === 3
          ? '四种花都可以，也可以重复选。'
          : '回到衣橱，就能看见你亲手扎的花。',
    );
    all('.flower-note>div').forEach((v, i) => v.classList.toggle('used', i < n));
    $('.flower-note>div:last-child').innerHTML =
      n === 4
        ? sticker(picked[3]) + '<small>' + flowers[picked[3]] + '</small>'
        : '<b>?</b><small>自选</small>';
    $('.stem-box').hidden = n === 4;
    $('.tie-box').hidden = n !== 4;
    all('.tie-box button').forEach((v, i) => v.setAttribute('aria-pressed', String(i === ribbon)));
    tie.disabled = ribbon < 0;
    undo.disabled = !n;
    counter.innerHTML = arrangement(picked, ribbon);
  }
  for (const b of all<HTMLButtonElement>('[data-stem]'))
    ingredient(b, counter, () => {
      const f = b.dataset.stem as Flower;
      if (picked.length === 4 || finished) return;
      if (picked.length < 3 && order[picked.length] !== f) {
        app.audio.no();
        hint('花笺上下一枝是' + flowers[order[picked.length]] + '，再找找。', true);
        return;
      }
      picked.push(f);
      app.audio.ding(picked.length - 1);
      display();
    });
  click('.tie-box button', (b) => {
    if (finished) return;
    ribbon = Number(b.dataset.tie);
    app.audio.tap();
    display();
  });
  undo.onclick = () => {
    if (finished) return;
    picked.pop();
    ribbon = -1;
    app.audio.tap();
    display();
  };
  tie.onclick = () => {
    if (finished || picked.length !== 4 || ribbon < 0) return;
    finished = true;
    tie.disabled = undo.disabled = true;
    app.audio.ding(4);
    step(3);
    $('.arrangement').classList.add('ready');
    app.panel.delay(() => {
      app.state.bouquet = { flowers: picked, ribbon };
      win();
    }, 660);
  };
  display();
}

function postOffice({ app, body, counter, goal, hint, step, win }: Workbench) {
  const { state } = app;
  const letter = letters[state.letter];
  const destination = letter ? places[letter.target] : undefined;
  const where = destination?.region ?? 'rain';
  const title = destination ? '致 ' + residents[destination.friend] : '致未来的我';
  const message = letter?.body ?? '我跑遍了整个小镇，收到六封回信。下次散步也别忘了抬头看看云。';
  const options = shuffle([where, ...shuffle(regions.filter((r) => r !== where)).slice(0, 2)]);
  let stamp: Postage | undefined,
    ready = false,
    sealed = false;
  counter.innerHTML = `<article class="letter-paper">
    <button id="postage" disabled aria-label="在邮票上盖章"></button>
    <h4>${title}</h4><p>${message}</p>
    <small>${town[where].name} · ${destination?.name ?? '小狗的家'}</small>
  </article>`;
  body.innerHTML = `<div class="postage-choices">${stampDesigns
    .map(
      (v, i) =>
        '<button data-mail="' +
        v +
        '" aria-label="' +
        ['花朵', '星星', '雨靴'][i] +
        '邮票">' +
        sticker(v) +
        '</button>',
    )
    .join('')}</div>
    <div class="destinations">${options.map((region) => '<button disabled data-address="' + region + '">' + town[region].name + '</button>').join('')}</div>
    <button id="seal" class="primary" disabled>${sticker('seal')}盖邮戳</button>`;
  const seal = $<HTMLButtonElement>('#seal'),
    postage = $<HTMLButtonElement>('#postage');
  goal('挑一张喜欢的邮票');
  hint('点选邮票或把它拖到柜台上的明信片。');
  for (const b of all<HTMLButtonElement>('[data-mail]'))
    ingredient(b, counter, () => {
      if (sealed) return;
      stamp = b.dataset.mail as Postage;
      postage.innerHTML = sticker(stamp);
      app.audio.tap();
      all('[data-mail]').forEach((v) => v.setAttribute('aria-pressed', String(b === v)));
      if (!ready) {
        step(1);
        goal('读一读地址，选出收信街区');
        all<HTMLButtonElement>('[data-address]').forEach((v) => (v.disabled = false));
        hint('地址在明信片的下方。');
      }
    });
  click('[data-address]', (b) => {
    if (sealed || !stamp) return;
    ready = b.dataset.address === where;
    seal.disabled = postage.disabled = !ready;
    all('[data-address]').forEach((v) => v.setAttribute('aria-pressed', String(ready && v === b)));
    step(ready ? 2 : 1);
    goal(ready ? '准备好，盖个爪印吧！' : '读一读地址，选出收信街区');
    if (ready) {
      app.audio.ding(2);
      hint('点邮票盖印，或按盖邮戳按钮。');
    } else {
      app.audio.no();
      hint('找找写着「' + town[where].name + '」的那一格。', true);
    }
  });
  seal.onclick = postage.onclick = () => {
    if (!ready || !stamp || sealed) return;
    const design = stamp;
    sealed = true;
    seal.disabled = postage.disabled = true;
    step(3);
    postage.classList.add('sealed');
    postage.insertAdjacentHTML('beforeend', '<span class="paw-print"><i></i></span>');
    app.audio.tone(194, 0.16, 0, 'triangle', 86);
    app.panel.delay(() => {
      if (letter) state.postage[state.letter] = design;
      win();
    }, 800);
  };
}
