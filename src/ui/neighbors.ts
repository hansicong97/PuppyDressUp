import { characters, currentLook, itemFor, letters } from '../data/content';
import { resolveEvent, storiesAt } from '../data/events';
import { localTips, places, residents, spotsIn, town, type PoiId } from '../data/townMap';
import { sticker } from '../game/media';
import { $, click, type App } from './shell';

export function conversation(app: App, place: PoiId) {
  const { state, panel, audio } = app;
  const { friend, region } = places[place];
  const tips = localTips[region];
  const target = state.carrying && letters[state.letter].target;
  const hasLetter = target && places[target].friend === friend;
  const greeting = hasLetter
    ? '咦，是给我的明信片！一起去' + places[target].name + '吧，我想在那里读这封信。'
    : state.stamps.includes(place)
      ? tips.after
      : tips.greeting;
  const encounter = target && hasLetter ? target : place;
  panel.show(
    residents[friend],
    'talk',
    `
    <div class="scroll">
      <div class="talk-line">${sticker(friend)}<p id="speech" aria-live="polite"></p></div>
      <div class="responses">
        <button data-ask="clue">附近有什么秘密？</button>
        <button data-ask="outfit">穿什么来玩？</button>
        <button data-ask="guide">下一站去哪儿？</button>
      </div>
    </div>
    <footer class="choices"><button class="secondary" data-close>下次见</button><button id="goTogether" class="primary"></button></footer>`,
  );
  const say = (message: string, poi: PoiId, label?: string) => {
    $('#speech').textContent = message;
    const go = $('#goTogether');
    go.textContent = label ?? places[poi].verb;
    go.onclick = () => app.visit(places[poi].region, poi);
  };
  say(characters[state.character].name + '，' + greeting, encounter, hasLetter ? '送明信片' : undefined);
  click('[data-ask]', (button) => {
    audio.ding(1);
    if (button.dataset.ask === 'clue') {
      if (state.clovers.includes(region)) {
        say('这里的四叶草已经被你找到了。听说找齐七株，就能收到钟楼广场的灯会邀请。', 'post', '去广场');
      } else {
        say(tips.clue, place, '去找找');
        $('#goTogether').onclick = () => panel.close();
      }
    } else if (button.dataset.ask === 'outfit') {
      const stories = spotsIn(region)
        .flatMap((id) => storiesAt(id))
        .filter((s) => s.outfit);
      const story = stories.find((s) => !state.discoveries.some((d) => d.id === s.id)) ?? stories[0];
      const pieces = Object.values(story.outfit!).map((name) => itemFor(name));
      const text = pieces.map((p) => p.label).join('和');
      const need = Math.max(...pieces.map((p) => p.stamps)) - state.stamps.length;
      const wearing = resolveEvent(story.poi, currentLook(state), state.character).id === story.id;
      say(
        '穿上' +
          text +
          '去' +
          places[story.poi].name +
          '，会有特别的事发生。' +
          (need > 0 ? '再拿 ' + need + ' 枚新印章就可以试试了。' : wearing ? '你现在穿的正好合适！' : ''),
        story.poi,
        !wearing && need <= 0 ? '回家换装' : undefined,
      );
      if (!wearing && need <= 0) $('#goTogether').onclick = () => app.open('closet');
    } else {
      const fresh = spotsIn(region).find((id) => !state.stamps.includes(id));
      const next = target || fresh || 'post';
      const p = places[next];
      say(
        (target ? '别忘了包里的信。' : fresh ? '离这儿不远就有新鲜事。' : '这一带都逛遍啦！') +
          '去' +
          town[p.region].name +
          '的' +
          p.name +
          '看看吧。',
        next,
        '带我去',
      );
    }
  });
}
