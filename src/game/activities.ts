import { currentLook, letters, wardrobe } from '../data/content';
import { activityHint, resolveEvent } from '../data/events';
import { places, residents, town, type PoiId } from '../data/townMap';
import { remember } from '../state/save';
import { $, click, type App } from '../ui/shell';
import { atlas, nextPrize } from '../ui/atlas';
import { sticker } from './media';
import { echo, matching, pipes, recipe, weigh } from './puzzles';
import { catchApples, fishing, gather, paintFlower, showBackground, timing } from './skills';
import { workshop } from './workshops';

const games = {
  match: matching,
  timing,
  order: recipe,
  echo,
  wires: pipes,
  balance: weigh,
  catch: catchApples,
  fish: fishing,
  hunt: gather,
  paint: paintFlower,
};

export function play(app: App, id: PoiId) {
  const { panel, state } = app;
  if (id === 'puddle') {
    app.world.startWater();
    return;
  }
  if (id === 'post' && state.carrying) {
    app.open('mail');
    return;
  }
  if (id === 'bakery' || id === 'florist' || id === 'post') {
    workshop(app, id);
    return;
  }
  const spot = places[id];
  const signal = panel.show(
    spot.name,
    'activity activity-' + spot.game,
    `
    <div class="scroll play-body">
      <div class="host">${sticker(spot.friend)}
        <div><strong>${residents[spot.friend]}</strong><p>${
          id === 'mill' && state.stamps.includes(id)
            ? '水车转起来了！这一回，试试给另一块花田浇水吧。'
            : spot.greeting
        }</p></div>
      </div>
      <h3 class="goal"></h3><div id="field"></div>
      <p id="feedback" role="status"></p>
    </div>`,
  );
  const body = $('#field');
  const feedback = $('#feedback');
  showBackground(body, id);
  games[spot.game]({
    app,
    id,
    body,
    hint: (message, bad = false) => {
      feedback.textContent = message;
      feedback.classList.toggle('try-again', bad);
    },
    goal: (message) => {
      $('.goal').textContent = message;
    },
    win: () => {
      if (!signal.aborted) app.complete(id);
    },
  });
}

export function reward(app: App, id: PoiId) {
  const { state, panel, audio } = app;
  const story = resolveEvent(id, currentLook(state), state.character);
  const spot = places[id];
  const first = !state.stamps.includes(id);
  if (first) state.stamps.push(id);
  const fresh = remember(state, story.id);
  const prize = first && wardrobe.find((item) => item.stamps === state.stamps.length);
  const delivered = state.carrying && letters[state.letter]?.target === id;
  const received = id === 'post' && state.letter < letters.length;
  const letter = letters[state.letter];
  if (delivered) {
    state.carrying = false;
    state.letter++;
  }
  if (received) state.carrying = true;
  app.save();
  audio.win();
  const flight = id === 'balloon';
  const finale = delivered && state.letter === letters.length;
  const label = finale
    ? '参加灯会'
    : received
      ? '去送信'
      : flight
        ? '选降落点'
        : prize
          ? '试穿新衣'
          : delivered
            ? '查看回信'
            : '打开日记';
  const extra = received
    ? '把明信片带给' +
      town[places[letter.target].region].name +
      '的' +
      residents[places[letter.target].friend] +
      '，完成「' +
      places[letter.target].verb +
      '」即可送达。'
    : delivered
      ? '信送到了！' + letter.reply
      : prize
        ? '新衣服「' + prize.label + '」已放进衣橱。'
        : first
          ? nextPrize(state.stamps.length)
          : '再换一身衣服，去别的地方看看吧。';
  panel.show(
    first ? '盖上新印章' : fresh ? '新的小故事' : '重温小故事',
    'reward',
    `
    <div class="scroll reward-story">
      <div class="badge"><div class="sun-rays"></div>${sticker(spot.friend)}<b>${sticker(spot.icon)}</b></div>
      <h3>${story.title}</h3><p>${story.text}</p>
      <small>${activityHint(id, currentLook(state), state.character)} · ${fresh ? '已写进日记' : '日记里已有这段回忆'}</small>
      <div class="next-item">${sticker(received || delivered ? 'letter' : prize ? 'shirt' : flight ? 'map' : 'star')}<span>${extra}</span></div>
      ${prize && (received || delivered) ? '<b>同时解锁了' + prize.label + '</b>' : ''}
    </div>
    <footer class="choices"><button id="reward-extra" class="secondary">${label}</button>
      <button id="keep" class="primary">继续散步</button></footer>`,
  );
  $('#keep').focus({ preventScroll: true });
  click('#reward-extra', () => {
    if (finale) app.open('festival');
    else if (received) app.visit(places[letter.target].region, letter.target);
    else if (flight) atlas(app, state.region, true);
    else if (prize) app.open('closet');
    else app.open(delivered ? 'mail' : 'diary');
  });
  click('#keep', () => {
    panel.close();
    app.world.playJoy();
  });
}
