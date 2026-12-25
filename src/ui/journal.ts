import { letters, lookName, characters, currentLook, itemFor, type RecordEntry } from '../data/content';
import { eventFor, stories, storiesAt, type Story } from '../data/events';
import { places, town, regions, poiIds, spotsIn, type PoiId } from '../data/townMap';
import { sticker } from '../game/media';
import { addPhoto, deletePhoto, getPhotos, type Photo } from '../state/photos';
import { $, click, type App } from './shell';
import { nextPrize } from './atlas';
import { invitation } from './festival';

const day = (when: number) =>
  when ? new Date(when).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' }) : '以前的散步';
function hint(story: Story) {
  if (story.who) return '和' + characters[story.who].name + '一起来';
  if (story.outfit) {
    const names = Object.values(story.outfit).map((id) => itemFor(id).label);
    return '穿上' + names.join('和') + (story.id === 'duck-parade' ? '，摘掉雏菊帽' : '');
  }
  const other = storiesAt(story.poi).find((entry) => entry.who)?.who;
  if (other) return '和' + characters[other === 'xiaobai' ? 'xiaojimao' : 'xiaobai'].name + '一起来';
  if (story.poi === 'puddle') return '换下鸭鸭雨靴，再来踩水';
  return storiesAt(story.poi).length > 1 ? '换下这里的特别穿搭，再来玩一次' : '来这里玩一次';
}
function memory(story: Story | undefined, entry?: RecordEntry) {
  if (!story && !entry) return '';
  const id = story?.poi;
  const title = story?.title ?? '雨后留影';
  const note = story?.text ?? '曾经在小镇拍过照片。那时候的日记只写下了文字。';
  return `<article class="memo ${entry ? '' : 'unread'}">
    ${sticker(id ? places[id].icon : 'camera')}
    <div>
      <h4>${entry ? title : '等待发现'}</h4>
      <p>${entry ? note : hint(story!)}</p>
      ${entry ? '<small>' + day(entry.when) + ' · ' + characters[entry.who].name + (entry.when ? ' · ' + lookName(entry.look) : '') + '</small>' : ''}
    </div></article>`;
}

type Tab = 'collect' | 'stories' | 'album';
export function journal(app: App, tab: Tab = 'collect') {
  const { panel, state } = app;
  panel.show(
    '小狗穿搭日记',
    'journal',
    `
    <nav class="tabs journal-tabs">
      <button data-page="collect">印章簿</button>
      <button data-page="stories">小故事</button>
      <button data-page="album">相册</button>
      <button data-page="mail">信箱</button>
    </nav><div class="scroll diary-body"></div>`,
  );
  const box = $('.diary-body');
  $('[data-page="' + tab + '"]').setAttribute('aria-pressed', 'true');
  click('[data-page]', (b) => {
    const name = b.dataset.page;
    if (name === 'mail') app.open('mail');
    else journal(app, name as Tab);
  });
  if (tab === 'collect') {
    box.innerHTML = `
      <div class="stats"><b>印章 ${state.stamps.length} / ${poiIds.length}</b>
        <span>街区 ${state.visited.length} / ${regions.length}</span><span>四叶草 ${state.clovers.length} / ${regions.length}</span>
        <span>送信 ${state.letter} / ${letters.length}</span>
      </div>
      <div class="next-item">${sticker('shirt')} ${nextPrize(state.stamps.length)}</div>
      ${invitation(state)}
      ${regions
        .map((area) => {
          const ids = spotsIn(area);
          const n = ids.filter((id) => state.stamps.includes(id)).length;
          return `<section class="chapter"><h3>${town[area].name}<small>${n}/${ids.length}${state.clovers.includes(area) ? ' · 已找到四叶草' : ''}</small></h3>
        <div class="stamp-row">${ids
          .map((id) => {
            const stamped = state.stamps.includes(id);
            return `<button class="stamp-tile ${stamped ? 'collected' : ''}" data-place="${id}"><i>${sticker(places[id].icon)}</i>
            <span>${places[id].name}</span></button>`;
          })
          .join('')}</div></section>`;
        })
        .join('')}`;
    click('[data-place]', (b) => chapter(app, b.dataset.place as PoiId));
    click('[data-festival]', () => app.open('festival'));
  } else if (tab === 'stories') {
    const count = state.discoveries.filter((record) => eventFor(record.id)).length;
    box.innerHTML =
      '<h3>收集了 ' +
      count +
      ' / ' +
      stories.length +
      ' 段故事</h3>' +
      (state.discoveries.length
        ? [...state.discoveries]
            .reverse()
            .map((entry) => memory(eventFor(entry.id), entry))
            .join('')
        : '<div class="empty">' +
          sticker('book') +
          '<strong>第一张纸还是空的</strong>踩三下水洼，看看雨后的新朋友吧。</div>');
  } else {
    box.innerHTML = '<div class="empty">正在翻开相册…</div>';
    const signal = panel.signal;
    void getPhotos().then((photos) => {
      if (signal.aborted) return;
      if (!photos.length) {
        box.innerHTML =
          '<div class="empty">' +
          sticker('camera') +
          '<strong>给今天留张照片吧</strong>照片会保存在这台设备的浏览器里。<button class="primary" id="take">去拍照</button></div>';
        click('#take', () => app.open('photo'));
        return;
      }
      const urls = photos.map((p) => URL.createObjectURL(p.image));
      panel.onExit(() => urls.forEach((url) => URL.revokeObjectURL(url)));
      box.innerHTML =
        '<div class="gallery">' +
        photos
          .map(
            (photo, i) => `
        <button data-photo="${i}">
          <img loading="lazy" src="${urls[i]}" alt="${i + 1}"><strong>${photo.festival ? '小镇灯会' : town[photo.region].name}</strong><small>${day(photo.when)}</small>
        </button>`,
          )
          .join('') +
        '</div>';
      click('[data-photo]', (b) => photoDetail(app, photos[Number(b.dataset.photo)], false));
    });
  }
}

export function chapter(app: App, id: PoiId) {
  const { state, panel } = app;
  const spot = places[id];
  panel.show(
    spot.name,
    'chapter-detail',
    `<div class="scroll">
    <div class="next-item">${sticker(spot.icon)} ${town[spot.region].name} · ${spot.verb}</div>
    ${storiesAt(id)
      .map((story) =>
        memory(
          story,
          state.discoveries.find((entry) => entry.id === story.id),
        ),
      )
      .join('')}
    </div><footer class="choices"><button class="secondary" id="toLook">换套衣服</button><button class="primary" id="toSpot">带我去玩</button></footer>`,
    () => journal(app),
  );
  click('#toLook', () => app.open('closet'));
  click('#toSpot', () => app.visit(spot.region, id));
}

export function photoDetail(app: App, photo: Photo, fresh: boolean, saved = true) {
  const { panel } = app;
  const src = URL.createObjectURL(photo.image);
  const title = photo.festival ? '小镇灯会' : town[photo.region].name;
  panel.show(
    fresh ? '照片贴进日记啦' : title,
    'photo-detail',
    `
    <div class="scroll">
      <img class="shot" src="${src}" alt="${title}的留影">
      <h3>${characters[photo.dog].name}在${title} <small>${day(photo.when)}</small></h3>
      <p>${lookName(photo.look)}</p>
      ${!saved ? '<p>浏览器暂时无法保存照片，离开前请下载。</p>' : ''}
    </div>
    <footer class="choices">
      <button class="text-btn" id="removeShot">删除</button>
      <button class="secondary" id="moreShots">相册</button>
      <a class="primary" href="${src}" download="小狗穿搭日记-${title}-${photo.when}.webp">下载照片</a>
    </footer>`,
    fresh ? undefined : () => journal(app, 'album'),
  );
  panel.onExit(() => URL.revokeObjectURL(src));
  click('#moreShots', () => journal(app, 'album'));
  click('#removeShot', (b) => {
    if (!b.dataset.confirm) {
      b.dataset.confirm = '1';
      b.textContent = '确认删除';
      panel.delay(() => {
        b.textContent = '删除';
        delete b.dataset.confirm;
      }, 3500);
      return;
    }
    const signal = panel.signal;
    void deletePhoto(photo.when).then((ok) => {
      if (signal.aborted) return;
      if (ok) journal(app, 'album');
      else app.notice('暂时无法删除，请稍后再试。');
    });
  });
}

export function camera(app: App) {
  const { state, world, panel } = app;
  let pose = 0;
  let current: Photo | undefined;
  const signal = panel.show(
    '拍照',
    'viewfinder',
    `
    <div class="film"><img id="negative" alt=""><i></i><i></i><i></i><i></i></div>
    <div class="camera-bar">
      <button id="pose" class="secondary">换个姿势</button>
      <button id="shutter" aria-label="按下快门" disabled></button>
      <button id="moreShots" class="secondary">打开相册</button>
    </div>`,
  );
  let url = '';
  let frame = 0;
  const shutter = $<HTMLButtonElement>('#shutter');
  function preview() {
    const n = ++frame;
    shutter.disabled = true;
    void world
      .snapshot(pose)
      .then((image) => {
        if (signal.aborted || n !== frame) return;
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(image);
        $<HTMLImageElement>('#negative').src = url;
        current = {
          image,
          when: 0,
          region: state.region,
          dog: state.character,
          look: { ...currentLook(state) },
        };
        shutter.disabled = false;
      })
      .catch(() => {
        if (!signal.aborted) {
          panel.close();
          app.notice('相机暂时无法工作，请稍后再试。');
        }
      });
  }
  panel.onExit(() => {
    if (url) URL.revokeObjectURL(url);
  });
  preview();
  click('#pose', () => {
    pose = pose ? 0 : 0.48;
    preview();
  });
  click('#moreShots', () => journal(app, 'album'));
  shutter.onclick = () => {
    if (!current || shutter.disabled) return;
    app.audio.shutter();
    shutter.disabled = true;
    $<HTMLButtonElement>('#pose').disabled = true;
    const photo = { ...current, when: Date.now() };
    void addPhoto(photo).then((saved) => {
      if (!signal.aborted) photoDetail(app, photo, true, saved);
    });
  };
}
