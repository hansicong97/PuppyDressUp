import { letters, wardrobe } from '../data/content';
import { places, regions, residents, spotsIn, town, type PoiId, type Region } from '../data/townMap';
import { art, sticker } from '../game/media';
import { $, click, type App } from './shell';

export function atlas(app: App, selected: Region = app.state.region, flight = false) {
  const { panel, state, audio } = app;
  panel.show(
    flight ? '想飞到哪里？' : '小镇地图',
    'atlas',
    `
    <div class="atlas-body">
      <div class="map-pad">
        <div class="map-paper"><img alt="七个街区的小镇全景" src="${art('atlas')}">
          ${regions
            .map((key) => {
              const area = town[key];
              const icons = spotsIn(key);
              const count = icons.filter((i) => state.stamps.includes(i)).length;
              const mail = state.carrying && places[letters[state.letter].target].region === key;
              return `<button data-region="${key}" class="map-name" style="left:${area.map.x}%;top:${area.map.y}%">
              ${mail ? sticker('letter') : state.region === key ? '<i>在这里</i>' : ''}
              ${area.name}<small>${count}/${icons.length}</small></button>`;
            })
            .join('')}
        </div>
      </div>
      <div id="guide"></div>
    </div>`,
  );
  function showGuide(area: Region) {
    selected = area;
    for (const key of regions)
      $('[data-region="' + key + '"]').setAttribute('aria-pressed', String(key === area));
    const complete = state.clovers.includes(area);
    $('#guide').innerHTML = `
      <header><h3>${town[area].name}</h3><small>${complete ? '已找到四叶草' : '藏着一株四叶草'}</small></header>
      <div class="spot-links">${spotsIn(area)
        .map((id) => {
          const p = places[id];
          const done = state.stamps.includes(id);
          const mail = state.carrying && letters[state.letter].target === id;
          return `<button class="spot-link" data-spot="${id}">
          ${sticker(mail ? 'letter' : p.icon)}
          <span><strong>${p.name}</strong><small>${mail ? '有信要送 · ' : ''}${p.verb}</small></span>
          <i>${done ? '✓' : '›'}</i></button>`;
        })
        .join('')}</div>
      <button class="primary" id="visit">${flight ? '在这里降落' : area === state.region ? '继续散步' : '前往' + town[area].name}</button>`;
    click('[data-spot]', (b) => app.visit(selected, b.dataset.spot as PoiId));
    click('#visit', () => app.visit(selected));
  }
  showGuide(selected);
  click('[data-region]', (b) => {
    audio.tap();
    showGuide(b.dataset.region as Region);
  });
}

export function mailBox(app: App) {
  const { state, panel } = app;
  const delivered = letters.slice(0, state.letter);
  const letter = letters[state.letter];
  const dest = state.carrying ? letter.target : 'post';
  const stamp = state.carrying && state.postage[state.letter];
  const spot = places[dest];
  panel.show(
    '小镇邮路',
    'mail',
    `
    <div class="scroll mail-page">
      <div class="post-stamp">${sticker('cat')}<div><h3>邮差阿橘的委托</h3>
      <p>送达 ${state.letter} / ${letters.length} 封明信片</p></div></div>
      ${
        letter
          ? `<article class="postcard">
        ${stamp ? '<i class="kept-stamp">' + sticker(stamp) + '</i>' : ''}
        <h4>${state.carrying ? '致 ' + residents[spot.friend] : '下一封明信片'}</h4>
        <p>${state.carrying ? letter.body : '到钟楼邮局选一张邮票，盖好邮戳，就能带上寄给' + residents[places[letter.target].friend] + '的明信片。'}</p>
        <small>在${town[spot.region].name}的${spot.name}完成「${spot.verb}」${state.carrying ? '即可送达。' : '。'}</small>
      </article><button class="primary" id="mailTravel">去${spot.name}</button>`
          : '<div class="postcard"><h4>全镇最棒的小邮差</h4><p>六封信都送到了。打开下面的回信，看看大家写了什么。</p></div>'
      }
      ${delivered
        .map(
          (l, i) =>
            '<article class="reply">' +
            sticker(places[l.target].friend) +
            '<div><b>' +
            residents[places[l.target].friend] +
            '的回信</b><p>' +
            l.reply +
            '</p></div>' +
            (state.postage[i] ? '<i class="kept-stamp">' + sticker(state.postage[i]) + '</i>' : '') +
            '</article>',
        )
        .reverse()
        .join('')}
    </div>`,
  );
  click('#mailTravel', () => app.visit(spot.region, dest));
}

export function settings(app: App) {
  const { state, panel, audio } = app;
  const options = {
    sound: '游戏音效',
    music: '散步配乐',
    signs: '星星和路标',
    butterfly: '领路的蝴蝶',
    ducks: '跟随的小鸭队',
    calm: '减少动态效果',
  };
  panel.show(
    '散步设置',
    'settings',
    `
    <div class="scroll preferences">
      ${Object.entries(options)
        .map(
          ([id, name]) =>
            '<button class="switch" role="switch" aria-checked="' +
            state[id as keyof typeof options] +
            '" data-pref="' +
            id +
            '">' +
            name +
            '<i></i></button>',
        )
        .join('')}
      <label class="zoom">镜头距离<input id="scale" type="range" min="1" max="1.65" step="0.05" value="${state.zoom}"><output>${Math.round(state.zoom * 100)}%</output></label>
      <div class="manual">
        <h3>散步小贴士</h3>
        <p>点路面自动行走，拖动爪印或按方向键、WASD 移动。点星星、建筑或者靠近按 E 互动。</p>
        <p>拖动画面能看远处。点路口换街区，或在地图上选地点带路。每区藏有一株四叶草，点它就能收下。</p>
        <p>戴雏菊帽或去风车花坡能遇见蝴蝶。穿上鸭鸭雨靴，小鸭就会跟来。关闭它们不影响收集故事。</p>
        <p>空格四脚快跑，C 换装，M 地图，J 日记，P 拍照，Esc 返回。</p>
        <p>每个地点首次完成可得印章。攒印章能解锁新衣服，换装回访还能发现别的故事。</p>
        <p>进度和照片保存在当前浏览器。喜欢的照片记得下载。</p>
      </div>
      <div class="next-item">${sticker('shirt')}<span>${nextPrize(state.stamps.length)}</span></div>
    </div>`,
  );
  click('[data-pref]', (b) => {
    const name = b.dataset.pref as keyof typeof options;
    state[name] = !state[name];
    b.setAttribute('aria-checked', String(state[name]));
    if (name === 'sound') audio.set(state.sound);
    if (name === 'music') audio.setMusic(state.music);
    document.body.classList.toggle('calm', state.calm);
    app.save();
    audio.tap();
    app.world.refresh();
  });
  const slider = $<HTMLInputElement>('#scale');
  slider.oninput = () => {
    app.world.recenter();
    state.zoom = Number(slider.value);
    $('output').textContent = Math.round(state.zoom * 100) + '%';
    app.world.refresh();
  };
  slider.onchange = app.save;
}

export function nextPrize(n: number) {
  const item = wardrobe.filter((item) => item.stamps > n).sort((a, b) => a.stamps - b.stamps)[0];
  return item ? '再收集 ' + (item.stamps - n) + ' 枚印章，解锁' + item.label : '整间衣橱都打开啦！';
}
