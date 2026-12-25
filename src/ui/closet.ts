import {
  characters,
  currentLook,
  itemFor,
  sameLook,
  categories,
  slots,
  wardrobe,
  type Category,
  type CharacterId,
  type Outfit,
} from '../data/content';
import { puppy, swatch, portrait } from '../game/puppy';
import { sticker } from '../game/media';
import { arrangement } from '../game/workshops';
import { $, click, type App } from './shell';

const avatar = (who: CharacterId) => '<canvas width="184" height="184" data-face="' + who + '"></canvas>';
const dogIds = Object.keys(characters) as CharacterId[];

export function wardrobeRoom(app: App, profile = false) {
  const { panel, state, audio } = app;
  let who = state.character;
  const trying = { xiaobai: { ...state.looks.xiaobai }, xiaojimao: { ...state.looks.xiaojimao } };
  let category: Category | 'favorites' = 'hat';
  let happy = 0;
  const canWear = wardrobe.filter((v) => v.stamps <= state.stamps.length);
  const drawThumbnail = (c: HTMLCanvasElement, style: Outfit) => {
    puppy(c.getContext('2d')!, 95, 220, 0.96, who, style, {
      time: 1,
      pace: 0,
      phase: 0,
      joy: 0,
      face: 1,
      run: false,
    });
  };
  panel.show(
    '小狗的衣橱',
    'room',
    `
    <div id="stage">
      ${state.bouquet ? arrangement(state.bouquet.flowers, state.bouquet.ribbon, true) : ''}
      <canvas id="try" width="580" height="610" aria-label="穿搭预览"></canvas>
      <div class="switcher" role="group" aria-label="选择小狗">
        ${dogIds.map((d) => '<button data-dog="' + d + '">' + avatar(d) + '<span>' + characters[d].name + '</span></button>').join('')}
      </div>
      <div id="dog-note" hidden></div>
    </div>
    <div class="cupboard">
      <header><div>${sticker('shirt')}<h3>我的衣橱</h3></div><button class="text-btn" id="shuffle">换一套</button></header>
      <div class="tabs wear-tabs">${slots.map((k) => '<button data-tab="' + k + '">' + categories[k] + '</button>').join('')}<button data-tab="favorites">收藏</button></div>
      <div class="wear-scroll"><div id="pieces"></div></div>
      <p id="effect"></p>
      <footer><button id="saveLook" class="secondary"></button><button class="primary" id="wear">穿好去散步</button></footer>
    </div>`,
  );
  const stage = $<HTMLCanvasElement>('#try');
  const pen = stage.getContext('2d')!;
  function draw(t: number, dt: number) {
    happy = Math.max(0, happy - dt * 2);
    pen.clearRect(0, 0, 580, 610);
    puppy(pen, 285, 541, 2.37, who, trying[who], {
      time: state.calm ? 1 : t,
      pace: 0,
      phase: 0,
      joy: state.calm ? 0 : happy,
      face: 1,
      run: false,
    });
  }
  draw(1, 0);
  panel.animate((t, dt) => {
    if (!state.calm) draw(t, dt);
  });
  const favIndex = () => state.favorites.findIndex((style) => sameLook(style, trying[who]));

  function update(message?: string) {
    draw(1, 0);
    for (const d of dogIds) {
      portrait($<HTMLCanvasElement>('[data-face="' + d + '"]').getContext('2d')!, d, trying[d]);
      $('[data-dog="' + d + '"]').setAttribute('aria-pressed', String(who === d));
    }
    $('#dog-note').textContent = characters[who].mood;
    for (const key of [...slots, 'favorites'])
      $('[data-tab="' + key + '"]').setAttribute('aria-pressed', String(key === category));
    const box = $('#pieces');
    if (category === 'favorites') {
      box.innerHTML =
        state.favorites
          .map(
            (outfit, i) =>
              `<button data-set="${i}" aria-pressed="${sameLook(outfit, trying[who])}"><canvas width="195" height="240"></canvas><span>搭配 ${i + 1}</span></button>`,
          )
          .join('') ||
        '<div class="empty">' +
          sticker('shirt') +
          '<strong>还没有收藏的搭配</strong>试好衣服，点下方的收藏就能放在这里。</div>';
      state.favorites.forEach((style, i) =>
        drawThumbnail($<HTMLCanvasElement>('[data-set="' + i + '"] canvas'), style),
      );
      click('[data-set]', (b) => {
        trying[who] = { ...state.favorites[Number(b.dataset.set)] };
        happy = 1;
        audio.ding();
        update();
      });
    } else {
      const shown = wardrobe.filter((i) => i.category === category);
      box.innerHTML = shown
        .map(
          (
            i,
          ) => `<button data-item="${i.id}" aria-pressed="${trying[who][i.category] === i.id}" class="${canWear.includes(i) ? '' : 'locked'}">
        <canvas width="210" height="180"></canvas><span>${i.label}</span>${!canWear.includes(i) ? '<small>' + i.stamps + ' 枚印章</small>' : ''}</button>`,
        )
        .join('');
      shown.forEach((i) =>
        swatch($<HTMLCanvasElement>('[data-item="' + i.id + '"] canvas').getContext('2d')!, i),
      );
      click('[data-item]', (b) => {
        const item = itemFor(b.dataset.item!);
        if (!canWear.includes(item)) {
          audio.no();
          $('#effect').textContent =
            '再去 ' + (item.stamps - state.stamps.length) + ' 个新地点玩，就能穿上' + item.label + '。';
          return;
        }
        trying[who][item.category] = item.id;
        happy = 1;
        audio.ding(slots.indexOf(item.category));
        update();
        $('[data-item="' + item.id + '"]').focus({ preventScroll: true });
      });
    }
    const saved = favIndex() >= 0;
    $('#saveLook').textContent = saved ? '♥ 已收藏' : '♡ 收藏整套';
    $('#saveLook').setAttribute('aria-pressed', String(saved));
    const item = category === 'favorites' ? null : itemFor(trying[who][category]);
    $('#effect').textContent =
      message ||
      (!item
        ? '收藏夹 ' + state.favorites.length + ' / 6  ·  两只小狗都能穿'
        : item.id === 'duck-boots' && !state.ducks
          ? '在散步设置中开启小鸭队，就能一起走啦'
          : item.effect);
  }
  click('[data-tab]', (b) => {
    category = b.dataset.tab as typeof category;
    $('.wear-scroll').scrollTop = 0;
    audio.tap();
    update();
  });
  click('[data-dog]', (b) => {
    who = b.dataset.dog as CharacterId;
    happy = 1;
    audio.bark();
    $('#dog-note').hidden = false;
    update();
  });
  click('#shuffle', () => {
    for (const key of slots) {
      const choices = canWear.filter((i) => i.category === key && trying[who][key] !== i.id);
      trying[who][key] = choices[Math.floor(Math.random() * choices.length)].id;
    }
    happy = 1;
    audio.ding();
    if (category === 'favorites') category = 'hat';
    update();
  });
  click('#saveLook', () => {
    const i = favIndex();
    if (i >= 0) state.favorites.splice(i, 1);
    else if (state.favorites.length < 6) state.favorites.push({ ...trying[who] });
    else {
      update('收藏夹满了，先在收藏中选一套取消收藏吧。');
      return;
    }
    audio.tap();
    app.save();
    update(i >= 0 ? '已移出收藏夹' : '这一套已经收藏啦。');
  });
  click('#wear', () => {
    const changed = who !== state.character || !sameLook(currentLook(state), trying[who]);
    state.character = who;
    state.looks[who] = trying[who];
    app.save();
    panel.close();
    audio.ding();
    if (changed) {
      app.world.playJoy();
      app.notice('穿好啦，和' + characters[who].name + '出发！');
    }
  });
  $('#dog-note').hidden = !profile;
  update();
}
