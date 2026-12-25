import './styles.css';
import { currentLook, letters } from './data/content';
import { places, point, spotsIn, town, regions, type PoiId, type Region } from './data/townMap';
import { loadGameState, saveGameState } from './state/save';
import { asset, background } from './game/media';
import { portrait } from './game/puppy';
import { World } from './game/world';
import { Sounds } from './game/audio';
import { play, reward } from './game/activities';
import { $, click, type App, type View, Panels } from './ui/shell';
import { atlas, mailBox, settings } from './ui/atlas';
import { wardrobeRoom } from './ui/closet';
import { camera, journal, photoDetail } from './ui/journal';
import { festival, festivalReady } from './ui/festival';
import { conversation } from './ui/neighbors';

const state = loadGameState();
const audio = new Sounds(state.sound, state.music, state.region);
const canvas = $<HTMLCanvasElement>('#town');
const toast = $('#toast'),
  curtain = $('#curtain');
let toastTimeout: number | undefined;
let busy = false,
  storageWarning = false;
function notice(message: string) {
  toast.classList.add('visible');
  toast.textContent = message;
  clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('visible'), 2700);
}
function save() {
  if (!saveGameState(state) && !storageWarning) {
    storageWarning = true;
    window.setTimeout(() => notice('浏览器未允许存档。当前散步仍可继续。'), 100);
  }
}
const world = new World(canvas, $('#markers'), state, audio, {
  activity: (id) => (id === 'puddle' ? reward(app, id) : play(app, id)),
  chat: (id) => conversation(app, id),
  travel: (to) => visit(to, undefined, true),
  clover: () => {
    if (state.clovers.includes(state.region)) return;
    state.clovers.push(state.region);
    save();
    world.playJoy();
    audio.win();
    notice(
      state.clovers.length === regions.length
        ? '四叶草集齐啦！打开日记，去参加小镇灯会。'
        : '找到了四叶草！  ' + state.clovers.length + ' / ' + regions.length,
    );
  },
  change: hud,
  tip: notice,
});
const panel = new Panels(
  () => {
    world.stop();
    resetStick();
    dismissHint();
  },
  () => world.resume(),
);
const app: App = {
  state,
  world,
  audio,
  panel,
  notice,
  save,
  visit,
  open: openView,
  complete: (id) => reward(app, id),
};

function openView(view: View) {
  if (busy || world.jumping) return;
  switch (view) {
    case 'profile':
    case 'closet':
      wardrobeRoom(app, view === 'profile');
      break;
    case 'diary':
      journal(app);
      break;
    case 'album':
      journal(app, 'album');
      break;
    case 'map':
      atlas(app);
      break;
    case 'mail':
      mailBox(app);
      break;
    case 'settings':
      settings(app);
      break;
    case 'photo':
      camera(app);
      break;
    case 'festival':
      if (festivalReady(state)) festival(app, (photo, saved) => photoDetail(app, photo, true, saved));
      break;
  }
}

let initialized = false;
async function visit(region: Region, spot?: PoiId, viaGate = false) {
  if (busy) return;
  if (panel.active) panel.close();
  if (initialized && region === state.region) {
    world.clearInput();
    if (spot) world.goPlace(spot);
    return;
  }
  busy = true;
  world.stop();
  resetStick();
  dismissHint();
  const previous = state.region;
  curtain.classList.remove('clear');
  $('b', curtain).textContent = initialized ? '前往' + town[region].name + '…' : '正在穿雨靴…';
  try {
    const [image] = await Promise.all([
      background(region),
      new Promise((r) => setTimeout(r, state.calm ? 0 : initialized ? 245 : 80)),
    ]);
    state.region = region;
    audio.setRegion(region);
    if (!state.visited.includes(region)) state.visited.push(region);
    world.enter(image, viaGate ? previous : undefined);
    world.resume();
    save();
    if (!initialized && !state.stamps.length && state.region === 'rain') {
      const hint = $('#hint');
      hint.textContent = innerWidth < innerHeight ? '拖动看街景，点地面散步' : '点星星互动，沿箭头逛七个街区';
      hint.hidden = false;
      window.setTimeout(dismissHint, 6200);
    }
    initialized = true;
    curtain.classList.add('clear');
    if (spot) world.goPlace(spot);
    if (viaGate) audio.ding(1);
    document.title = town[region].name + ' · 小狗穿搭日记';
  } catch (error) {
    console.warn('场景加载失败', error);
    state.region = previous;
    if (initialized) {
      curtain.classList.add('clear');
      world.resume();
      notice('前面的路暂时没打开，请稍后再试。');
    } else {
      $('b', curtain).innerHTML = '<button class="primary">重新加载小镇</button>';
      click('#curtain button', () => void visit(region));
    }
  } finally {
    busy = false;
  }
}

function hud() {
  const ids = spotsIn(state.region);
  const n = ids.filter((id) => state.stamps.includes(id)).length;
  $('#district').textContent = town[state.region].name;
  $('#tally').textContent = n + ' / ' + ids.length;
  $('#petals').innerHTML = ids.map((_, i) => '<i class="' + (i < n ? 'found' : '') + '"></i>').join('');
  portrait($<HTMLCanvasElement>('#avatar').getContext('2d')!, state.character, currentLook(state));
  const task = $('#task');
  task.hidden = !state.carrying;
  if (state.carrying) $('span', task).textContent = '送到' + places[letters[state.letter].target].name;
  $('#game').classList.toggle('playing', world.jumping);
  $('#recenter').hidden = !world.lookingAround;
  $('#waterQuest').hidden = !world.jumping;
  $('#waterCount').textContent = world.splashed + ' / 3';
  const at = world.nearby && places[world.nearby];
  const gate = world.gate;
  const label = world.jumping ? '跳过去' : gate ? town[gate.to].name : at ? at.verb : '找地点';
  const icon = world.jumping ? 'boot' : gate ? 'map' : at ? at.icon : 'map';
  $('#action span').textContent = label;
  const item = $<HTMLImageElement>('#action img');
  if (item.getAttribute('src') !== asset(icon)) item.src = asset(icon);
  const dash = $('#dash');
  const dashLabel = world.activeDash ? '恢复站立' : state.butterfly ? '四脚追蝴蝶' : '四脚快跑';
  const dashIcon = $<HTMLImageElement>('img', dash);
  const src = asset(state.butterfly ? 'butterfly' : 'boot');
  if (dashIcon.getAttribute('src') !== src) dashIcon.src = src;
  $('b', dash).textContent = world.activeDash ? '站起' : state.butterfly ? '追蝶' : '快跑';
  dash.title = dashLabel + '  空格';
  dash.classList.toggle('active', world.activeDash);
  dash.setAttribute('aria-pressed', String(world.activeDash));
  dash.setAttribute('aria-label', dashLabel);
}
function action() {
  if (!world.jumping && !world.gate && !world.nearby) openView('map');
  else world.interact();
}
function dismissHint() {
  $('#hint').hidden = true;
}
const joystick = $('#joystick'),
  knob = $('#knob');
let pointer: number | null = null;
function resetStick() {
  world.stick = point(0, 0);
  knob.style.transform = '';
  pointer = null;
}
function handleStick(e: PointerEvent) {
  if (e.pointerId !== pointer) return;
  const r = joystick.getBoundingClientRect();
  const dx = e.clientX - r.left - r.width / 2,
    dy = e.clientY - r.top - r.height / 2;
  const range = r.width * 0.32,
    mag = Math.max(range, Math.hypot(dx, dy));
  world.stick = point(dx / mag, dy / mag);
  knob.style.transform = 'translate(' + (dx / mag) * range + 'px,' + (dy / mag) * range + 'px)';
}
joystick.onpointerdown = (e) => {
  if (world.paused || pointer !== null) return;
  pointer = e.pointerId;
  joystick.setPointerCapture(pointer);
  dismissHint();
  handleStick(e);
  const way = (e.target as HTMLElement).dataset.way;
  if (way) {
    world.keyDown('arrow' + way);
    world.keys.delete('arrow' + way);
  }
};
joystick.onpointermove = handleStick;
joystick.onpointerup =
  joystick.onpointercancel =
  joystick.onlostpointercapture =
    (e) => {
      if (e.pointerId === pointer) resetStick();
    };
click('[data-way]', (b) => {
  if (!world.paused) {
    const key = 'arrow' + b.dataset.way;
    world.keyDown(key);
    world.keys.delete(key);
  }
});

document.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  audio.unlock();
  if (panel.active || busy || world.paused) return;
  const key = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowright', 'arrowdown'].includes(key)) {
    e.preventDefault();
    dismissHint();
    world.keyDown(key);
    canvas.focus({ preventScroll: true });
    return;
  }
  if (e.repeat) return;
  const keyboardFocus = document.activeElement?.matches('button:focus-visible');
  if ((key === ' ' || key === 'enter') && keyboardFocus) return;
  if (key === 'escape' && world.jumping) {
    world.cancelWater();
    return;
  }
  if (key === 'escape' && world.lookingAround) {
    world.recenter();
    return;
  }
  if (key === 'e' || key === 'enter') {
    e.preventDefault();
    action();
    return;
  }
  if (key === ' ') {
    e.preventDefault();
    world.chase();
    return;
  }
  const shortcut: Record<string, View> = { m: 'map', j: 'diary', p: 'photo', c: 'closet' };
  if (Object.hasOwn(shortcut, key)) openView(shortcut[key]);
});
document.addEventListener('keyup', (e) => world.keys.delete(e.key.toLowerCase()));
function releaseControls() {
  world.releaseControls();
  resetStick();
}
window.addEventListener('blur', releaseControls);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseControls();
});
click('[data-open]', (b) => {
  audio.tap();
  openView(b.dataset.open as View);
});
click('#task', () => openView('mail'));
click('#profile', () => openView('profile'));
click('#location', () => openView('map'));
click('#action', () => {
  action();
  dismissHint();
});
click('#dash', () => {
  world.chase();
  dismissHint();
});
click('#recenter', () => world.recenter());
click('#waterQuest button', () => world.cancelWater());
canvas.addEventListener('pointerdown', dismissHint);

document.body.classList.toggle('calm', state.calm);
void visit(state.region);
