import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';

const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: 'custom',
});
try {
  const { town, regions, places, spotsIn, distance, point, poiIds, residents } =
    await vite.ssrLoadModule('/src/data/townMap.ts');
  const { walkable, route, clearWay } = await vite.ssrLoadModule('/src/game/navigation.ts');
  let paths = 0;
  const failures = [];
  for (const area of regions) {
    const district = town[area];
    const spots = spotsIn(area);
    const targets = [district.entry, ...spots.map((id) => places[id].at), ...district.gates.map((g) => g.at)];
    if (area === 'rain') targets.push(...district.puddles.map(([x, y]) => point(x, y)));
    for (const gate of district.gates) {
      assert(
        town[gate.to].gates.some((g) => g.to === area),
        'unpaired gate ' + area + '-' + gate.to,
      );
    }
    for (const t of targets) if (!walkable(area, t)) failures.push([area, 'blocked', t]);
    for (const t of targets)
      for (const s of targets) {
        if (s === t || !walkable(area, t) || !walkable(area, s)) continue;
        const steps = route(area, s, t);
        let p = s;
        for (const q of steps) {
          if (!clearWay(area, p, q)) failures.push([area, 'crosses wall', p, q]);
          p = q;
        }
        if (distance(t, p) > 0.1) failures.push([area, 'unreachable', s, t]);
        paths++;
      }
  }
  console.log(paths, 'walks tested,', failures.length, 'failures');
  const { puppyFoot, stepLength, walkPose } = await vite.ssrLoadModule('/src/game/gait.ts');
  for (const vertical of [-1, -0.6, 0, 0.6, 1]) {
    const horizontal = Math.sqrt(1 - vertical ** 2);
    for (let i = 0; i < 200; i++) {
      const phase = i / 100;
      const side = phase < 1 ? 1 : -1;
      const stance = puppyFoot(phase, side, vertical, 1);
      const start = puppyFoot(Math.floor(phase), side, vertical, 1);
      const travel = (phase % 1) * stepLength(vertical);
      assert.equal(stance.lift, 0);
      assert.equal(stance.tilt, 0);
      assert(Math.abs(stance.x + travel * horizontal - start.x) < 1e-6);
      assert(Math.abs(stance.ground + travel * vertical - start.ground) < 1e-6);
      if (i % 100) assert(puppyFoot(phase, -side, vertical, 1).lift > 0);
    }
  }
  // Check the drawn joints as well as the contact points. The hip must remain
  // under the coat while the boots trade places without stretching a leg.
  for (const vertical of [-1, -0.98, -0.7, -0.56, -0.35, 0, 0.35, 0.56, 0.7, 0.98, 1]) {
    const away = vertical < -0.55;
    for (const calm of [false, true]) {
      const poses = Array.from({ length: 120 }, (_, i) => ({
        phase: i / 60, time: i / 12, pace: 1, vertical, away, calm, face: 1, run: false, joy: 0,
      }));
      const frames = poses.map(walkPose);
      for (const { legs, sway, coatY, angle } of frames) {
        for (const leg of legs) {
          const localY = (leg.hipY - coatY) * Math.cos(angle) - (leg.hipX - sway) * Math.sin(angle);
          assert(Math.abs(localY - 15) < 1e-6);
          assert(leg.ankleY > leg.hipY && leg.ankleY - leg.hipY < 45);
          assert(leg.bootY >= -25 && leg.bootY <= 10);
        }
        if (Math.abs(vertical) >= 0.55) assert(legs[0].bootX - legs[1].bootX >= 23);
      }
      if (away) {
        for (const side of [0, 1]) {
          const heights = frames.map(({ legs }) => legs[side].bootY - legs[1 - side].bootY);
          assert(Math.max(...heights) > 16 && Math.min(...heights) < -16);
        }
      }
      const [left, right] = walkPose({ ...poses[45], pace: 0 }).legs;
      assert.equal(left.bootY, right.bootY);
      assert.equal(left.tilt, 0);
    }
  }
  console.log('Foot contact, hip attachment, rear stride and stopping passed');
  if (failures.length) {
    console.error(failures.slice(0, 20));
    process.exitCode = 1;
  }
  assert(!walkable('rain', point(198, 560))); // water
  assert(!walkable('rain', point(650, 350))); // shop
  assert(!walkable('plaza', point(539, 586))); // fountain
  const seen = new Set(['rain']);
  for (const district of seen) for (const edge of town[district].gates) seen.add(edge.to);
  assert.equal(seen.size, regions.length);
  const { workshops } = await vite.ssrLoadModule('/src/game/media.ts');
  for (const key of [...regions, 'atlas', 'home', 'festival', ...workshops])
    await access('public/assets/town/' + key + '.webp');
  const props = [
    'dough',
    'flat',
    'slice',
    'rolling',
    'raw',
    'golden',
    'mitt',
    'seal',
    'daisy',
    'tulip',
    'hydrangea',
    'sunflower',
    'ribbon',
    'wrap',
    'balloon',
    'vase',
  ];
  const stickers = new Set([
    ...Object.keys(residents),
    ...poiIds.map((i) => places[i].icon),
    ...props,
    'map',
    'shirt',
    'camera',
    'settings',
    'butterfly',
  ]);
  for (const key of stickers) await access('public/assets/stickers/' + key + '.webp');
  console.log(
    new Set(poiIds.map((id) => places[id].game)).size,
    'activity types,',
    stickers.size,
    'stickers and',
    workshops.length,
    'workshops',
  );

  const { wardrobe, characters, defaultOutfit, letters, initialState } =
    await vite.ssrLoadModule('/src/data/content.ts');
  const { stories, resolveEvent } = await vite.ssrLoadModule('/src/data/events.ts');
  const options = (key) => wardrobe.filter((item) => item.category === key).map((item) => item.id);
  const earned = new Set();
  let cases = 0;
  for (const who of Object.keys(characters))
    for (const hat of options('hat'))
      for (const top of options('top'))
        for (const shoes of options('shoes'))
          for (const poi of poiIds) {
            const event = resolveEvent(poi, { hat, top, shoes }, who);
            assert(event?.id && event.poi === poi && event.text && event.title);
            earned.add(event.id);
            cases++;
          }
  assert.equal(earned.size, stories.length, 'unreachable or repeated story IDs');
  for (const item of wardrobe) assert(item.stamps <= poiIds.length);
  assert.equal(resolveEvent('puddle', defaultOutfit(), 'xiaobai').id, 'duck-flower');
  assert.equal(resolveEvent('puddle', { ...defaultOutfit(), hat: 'none' }, 'xiaobai').id, 'duck-parade');
  assert.equal(resolveEvent('bakery', { ...defaultOutfit(), top: 'apron' }, 'xiaobai').id, 'bread-helper');
  assert.equal(new Set(letters.map((l) => places[l.target].friend)).size, letters.length);
  console.log(cases, 'activity and outfit combinations,', earned.size, 'reachable stories');

  const { normalizeGameState, remember, saveGameState, loadGameState, SAVE_KEY } =
    await vite.ssrLoadModule('/src/state/save.ts');
  const corrupt = normalizeGameState({
    character: 'unknown',
    letter: -400,
    region: 'other',
    looks: { xiaobai: { hat: 'crown', top: 'duck-boots' } },
    discoveries: [null, 'bad', 'puddle-reflection', 'puddle-reflection', 'photo-9', 'photo-11'],
    clovers: [0, 'creek', 'creek'],
    painting: ['red'],
  });
  assert.deepEqual(corrupt.looks.xiaobai, defaultOutfit());
  assert.deepEqual(corrupt.clovers, ['creek']);
  assert.equal(corrupt.letter, 0);
  assert.deepEqual(corrupt.painting, []);
  assert.equal(corrupt.discoveries.length, 2);
  assert.equal(remember(corrupt, 'puddle-reflection'), false);
  assert.equal(remember(corrupt, 'duck-flower'), true);
  assert.deepEqual(normalizeGameState(corrupt), corrupt);
  const bouquet = { flowers: ['daisy', 'hydrangea', 'tulip', 'tulip'], ribbon: 1 };
  const keepsakes = normalizeGameState({
    bouquet,
    letter: 2,
    carrying: true,
    postage: ['boot', 'star', 'flower', 'unknown'],
  });
  assert.deepEqual(keepsakes.bouquet, bouquet);
  assert.deepEqual(keepsakes.postage, ['boot', 'star', 'flower']);
  assert.deepEqual(normalizeGameState(keepsakes), keepsakes);
  assert.equal(normalizeGameState({ bouquet: { ...bouquet, ribbon: 4 } }).bouquet, undefined);
  assert.equal(
    normalizeGameState({ bouquet: { ...bouquet, flowers: ['tulip', 'tulip', 'tulip', 'rose'] } }).bouquet,
    undefined,
  );
  assert.equal(normalizeGameState({ letter: letters.length, carrying: true }).carrying, false);
  const store = new Map();
  globalThis.window = {
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  };
  store.set(SAVE_KEY, '{broken');
  store.set(
    'puppy-dress-up-save-v1',
    JSON.stringify({
      version: 1,
      state: { character: 'xiaojimao', outfit: { top: 'apron' }, discoveries: ['bread-helper'] },
    }),
  );
  const migrated = loadGameState();
  assert.deepEqual(migrated.stamps, ['bakery']);
  assert.equal(migrated.looks.xiaojimao.top, 'apron');
  assert.equal(migrated.butterfly, true);
  assert.equal(migrated.ducks, true);
  for (const butterfly of [true, false])
    for (const ducks of [true, false]) {
      const state = { ...migrated, butterfly, ducks };
      assert(saveGameState(state));
      assert.deepEqual(loadGameState(), state);
    }
  assert.equal(normalizeGameState({ butterfly: 0, ducks: 'false' }).ducks, true);
  assert.equal(normalizeGameState({ butterfly: 0, ducks: 'false' }).butterfly, true);
  assert.equal(JSON.parse(store.get(SAVE_KEY)).version, 3);
  Object.defineProperty(window, 'localStorage', {
    get() {
      throw new Error('Denied');
    },
  });
  assert.equal(saveGameState(migrated), false);
  assert.deepEqual(loadGameState(), initialState());
  delete globalThis.window;
  const { pipeDone, rotatePipe } = await vite.ssrLoadModule('/src/game/puzzles.ts');
  for (const solution of [
    [12, 6, 12, 5, 3, 9, 3, 10, 10],
    [10, 12, 5, 6, 9, 3, 3, 10, 10],
  ]) {
    assert(pipeDone(solution));
    solution[0] = rotatePipe(solution[0]);
    assert(!pipeDone(solution));
  }
  console.log('Assets, migration, validation, unavailable storage and connection puzzles passed');
} finally {
  await vite.close();
}
