// Exercise the actual production UI. Tests create a temporary browser context for each run.
const { chromium } = require('playwright-core');
const { join, resolve } = require('node:path');
const { mkdirSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const served = process.argv.includes('--served');
const capture = process.argv.includes('--screenshots');
const shots = resolve('dist', 'checks');
const errors = [];
async function snap(p, name, delay = 300) {
  if (!capture) return;
  mkdirSync(shots, { recursive: true });
  await p.waitForTimeout(delay);
  await p.screenshot({ path: join(shots, name + '.png'), animations: 'disabled', timeout: 10000 });
}
async function createPage(browser, url, width, height, options = {}) {
  const page = await browser.newPage({ viewport: { width, height }, ...options });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) errors.push(m.text().slice(0, 300));
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 120));
  });
  if (url.startsWith('file:'))
    page.on('request', (r) => {
      if (r.url().startsWith('http')) errors.push(r.url());
    });
  page.setDefaultTimeout(11000);
  await page.goto(url);
  await page.waitForSelector('#curtain.clear', { state: 'attached' });
  await page.waitForTimeout(420);
  return page;
}
async function playAll(p) {
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('puppy-dress-up-save-v3')).state);
  const click = async (sel) => p.locator(sel).click({ timeout: 6000 });
  const visible = async (sel) => p.locator(sel).waitFor({ state: 'visible', timeout: 11000 });
  const text = (sel) => p.locator(sel).textContent();
  const drag = async (sel, target) => {
    const a = await p.locator(sel).boundingBox(),
      b = await p.locator(target).boundingBox();
    await p.mouse.move(a.x + a.width * 0.5, a.y + a.height * 0.5);
    await p.mouse.down();
    await p.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.5, { steps: 10 });
    await p.mouse.up();
  };
  const next = async (r, id) => {
    await click('[data-open="map"]');
    await click('[data-region="' + r + '"]');
    await click('[data-spot="' + id + '"]');
    await visible(id === 'puddle' ? '#waterQuest' : '#field');
    console.log('start', r, id);
    await p.waitForTimeout(210);
  };
  const win = async (id, save = false) => {
    await visible('#keep');
    const result = await state();
    assert(result.stamps.includes(id), id + ' did not earn a stamp');
    assert.equal(new Set(result.stamps).size, result.stamps.length);
    console.log('won', id, await text('.reward h3'), result.stamps.length);
    if (save) await snap(p, 'reward-' + id);
    await click('#keep');
  };
  async function bake() {
    for (let attempt = 0; attempt < 12; attempt++) {
      if (await p.locator('#keep').isVisible()) return;
      if (await p.locator('#bake:disabled').isVisible()) return;
      await p.waitForFunction(() => {
        const el = document.querySelector('.timing-bar b');
        if (!el) return true;
        const center = document.querySelector('.timing-bar i');
        const x = parseFloat(el.style.left),
          l = parseFloat(center.style.left),
          w = parseFloat(center.style.width);
        return x >= l + w * 0.24 && x <= l + w * 0.76;
      });
      if (await p.locator('#bake:enabled').isVisible()) await click('#bake');
      await p.waitForTimeout(250);
    }
  }
  async function bakery() {
    for (let n = 0; n < 2; n++) {
      await visible('[data-pastry="1"]:enabled');
      const area = await p.locator('[data-pastry="1"]').boundingBox();
      await p.mouse.move(area.x + area.width * 0.5, area.y + area.height * 0.72);
      await p.mouse.down();
      await p.mouse.move(area.x + area.width * 0.5, area.y + area.height * 0.15, { steps: 8 });
      await p.mouse.up();
      await visible('[data-pastry="1"]:disabled');
      await click('[data-pastry="3"]');
      await click('#prepare');
    }
    await visible('#bake');
    await snap(p, 'play-oven');
    await bake();
  }
  async function bouquet() {
    const order = (await p.locator('.flower-note small').allTextContents()).slice(0, 3);
    const pick = (name) => '[data-stem][aria-label="' + name + '"]';
    await click(pick(order[1]));
    assert.equal(await p.locator('.bloom').count(), 0);
    await drag(pick(order[0]), '#counter');
    assert.equal(await p.locator('.bloom').count(), 1);
    for (const name of order.slice(1)) await click(pick(name));
    await click('[data-stem=daisy]');
    await click('#undoStem');
    await click('[data-stem=tulip]');
    await click('button[data-tie="2"]');
    await snap(p, 'play-flowers');
    await click('#tie');
  }
  async function tune() {
    await click('#listen');
    await p.waitForFunction(() =>
      Array.from(document.querySelectorAll('.notes b')).every((b) => b.textContent !== '·'),
    );
    const seq = await p.locator('.notes b').allTextContents();
    await visible('#listen:enabled');
    for (const key of seq) await click('[data-note="' + (Number(key) - 1) + '"]');
  }
  async function weigh() {
    const target = parseInt(await text('.beam span:first-child'));
    for (let i = 5, t = target; i >= 1; i--)
      if (i <= t) {
        await click('[data-weight="' + i + '"]');
        t -= i;
      }
  }
  async function match() {
    const faces = await p
      .locator('[data-card] img')
      .evaluateAll((els) => els.map((el) => el.getAttribute('src')));
    for (const icon of new Set(faces)) {
      for (let i = 0; i < faces.length; i++) if (faces[i] === icon) await click('[data-card="' + i + '"]');
    }
  }
  async function order() {
    for (const label of await p.locator('.order-row small').allTextContents())
      await click('[data-pick][aria-label="' + label + '"]');
  }
  async function pipe() {
    for (let i = 0; i < 12; i++) {
      if ((await text('#feedback')).includes('亮起来') || (await text('#feedback')).includes('流过来了')) break;
      await click('#aide');
    }
  }
  async function hunt() {
    for (let i = 0; i < 5; i++) await click('[data-find="' + i + '"]');
  }
  async function fish() {
    await click('#cast');
    await visible('.fish-pond.bite');
    await click('#cast');
  }
  async function catchFive() {
    // Sample the apple and basket in one frame. A hidden fruit has an empty
    // rectangle, which would otherwise click the dialog backdrop at x=0.
    const field = p.locator('.apple-field');
    for (let i = 0; i < 12; i++) {
      const result = await p.waitForFunction(
        () => {
          const apple = document.querySelector('#falling'),
            basket = document.querySelector('#basket');
          if (!apple || apple.hidden || !basket) return 'done';
          const fruit = apple.getBoundingClientRect(),
            tray = basket.getBoundingClientRect();
          const center = fruit.left + fruit.width / 2;
          if (!fruit.width || Math.abs(center - tray.left - tray.width / 2) < tray.width * 0.46) return;
          const area = apple.parentElement.getBoundingClientRect();
          return { x: center - area.left, y: area.height / 2 };
        },
        null,
        { timeout: 30000 },
      );
      const position = await result.jsonValue();
      await result.dispose();
      if (position === 'done') return;
      await field.click({ position });
    }
    throw new Error('Apple basket did not finish');
  }
  async function paint() {
    for (let i = 0; i <= 8; i++) {
      const b = p.locator('[data-color]').nth(i % 6);
      await b.click();
      await click('[data-fill="' + i + '"]');
    }
    await click('#finishPaint');
  }
  async function post() {
    const destination = (await text('.letter-paper small')).split(' · ')[0];
    await drag('[data-mail=star]', '#counter');
    const addresses = await p.locator('[data-address]').allTextContents();
    await p
      .locator('[data-address]')
      .nth(addresses.findIndex((r) => r !== destination))
      .click();
    assert(await p.locator('#seal').isDisabled());
    await p.locator('[data-address]').nth(addresses.indexOf(destination)).click();
    if ((await state()).letter === 0) await snap(p, 'play-address');
    await click('#seal');
  }
  async function water() {
    for (let i = 0; i < 3; i++) {
      await visible('.next-puddle');
      await p.waitForTimeout(550);
      await click('#action');
      await p.waitForFunction(
        (n) =>
          document.querySelector('#keep') || parseInt(document.querySelector('#waterCount').textContent) > n,
        i,
        { timeout: 7000 },
      );
    }
  }
  const table = [
    ['rain', 'puddle', water],
    ['rain', 'florist', bouquet],
    ['rain', 'bridge', tune],
    ['plaza', 'post', post],
    ['rain', 'bakery', bakery],
    ['creek', 'mill', pipe],
    ['creek', 'pier', fish],
    ['creek', 'boat', weigh],
    ['forest', 'tree', match],
    ['forest', 'camp', bake],
    ['forest', 'lights', hunt],
    ['plaza', 'books', match],
    ['plaza', 'fountain', tune],
    ['harbor', 'cart', order],
    ['harbor', 'beach', hunt],
    ['harbor', 'beacon', pipe],
    ['orchard', 'stall', order],
    ['orchard', 'apple', catchFive],
    ['orchard', 'picnic', weigh],
    ['hill', 'easel', paint],
    ['hill', 'windmill', weigh],
    ['hill', 'balloon', bake],
  ];
  for (const [r, id, action] of table) {
    await next(r, id);
    if (
      [
        'mill',
        'tree',
        'camp',
        'easel',
        'fountain',
        'post',
        'apple',
        'beach',
        'florist',
        'pier',
        'puddle',
        'bakery',
      ].includes(id)
    )
      await snap(p, 'play-' + id);
    await action();
    await win(id, ['puddle', 'bridge', 'bakery'].includes(id));
  }
  const first = await state();
  assert.equal(first.stamps.length, 22);
  assert.equal(first.letter, 1);
  assert.equal(first.painting.length, 9);
  assert.equal(first.bouquet.flowers[3], 'tulip');
  assert.equal(first.bouquet.ribbon, 2);
  assert.deepEqual(first.postage, ['star']);
  assert.equal(first.visited.length, 7);
  await p.reload();
  await visible('#curtain.clear');
  const reloaded = await state();
  assert.deepEqual(reloaded.stamps, first.stamps);
  assert.deepEqual(reloaded.discoveries, first.discoveries);
  assert.deepEqual(reloaded.painting, first.painting);
  assert.deepEqual(reloaded.bouquet, first.bouquet);
  assert.deepEqual(reloaded.postage, first.postage);
  await click('[data-open=closet]');
  assert.equal(await p.locator('.in-vase .bloom').count(), 4);
  await snap(p, 'home-keepsake');
  await p.keyboard.press('Escape');
  for (const id of ['pier', 'tree', 'stall', 'beach', 'easel']) {
    const [r, spot, action] = table.find((t) => t[1] === id);
    await next('plaza', 'post');
    await post();
    await win('post');
    assert((await state()).carrying);
    await click('#task');
    await click('#mailTravel');
    await visible('#field');
    await p.waitForTimeout(300);
    await action();
    await win(spot);
    assert(!(await state()).carrying);
    assert.equal((await state()).region, r);
  }
  const final = await state();
  assert.equal(final.letter, 6);
  assert.deepEqual(final.postage, Array(6).fill('star'));
  assert.equal(final.stamps.length, 22);
  assert.equal(final.discoveries.length, 22);
  await click('[data-open=diary]');
  await snap(p, 'completed');
  await click('[data-page=mail]');
  await snap(p, 'letters');
  await p.keyboard.press('Escape');
  await p.locator('[data-open=diary]').click();
  await p.locator('[data-festival]:enabled').click();
  await p.locator('[data-lamp="0"]:enabled').waitFor();
  for (let i = 0; i < 6; i++) await p.locator('[data-lamp="' + i + '"]').click();
  await snap(p, 'festival', 800);
  await p.locator('#group-photo').click();
  await p.locator('.shot').waitFor();
  await snap(p, 'festival-picture');
  await p.locator('#moreShots').click();
  await p.locator('.gallery strong').first().waitFor();
  assert.equal(await p.locator('.gallery strong').first().textContent(), '小镇灯会');
  await p.keyboard.press('Escape');

  console.log(
    'TOTAL',
    final.stamps.length,
    'stamps',
    final.letter,
    'letters',
    final.discoveries.length,
    'memories',
  );
  if (!process.argv.includes('--all-stories')) return;

  // Revisit through the wardrobe and map, without granting any unlocks in storage.
  const revisit = async (who, hat, top, shoes, expected) => {
    await click('[data-open=closet]');
    await click('[data-dog="' + who + '"]');
    for (const [slot, item] of Object.entries({ hat, top, shoes })) {
      await click('[data-tab="' + slot + '"]');
      await click('[data-item="' + item + '"]');
    }
    await click('#wear');
    for (const [poi, story] of Object.entries(expected)) {
      const [r, id, action] = table.find((row) => row[1] === poi);
      await next(r, id);
      await action();
      await win(id);
      const current = await state();
      const last = current.discoveries.at(-1);
      assert.equal(last.id, story);
      assert.equal(last.who, who);
      assert.deepEqual(last.look, { hat, top, shoes });
      assert.equal(current.stamps.length, 22);
    }
  };
  await revisit('xiaobai', 'berry', 'tee', 'cloth', {
    puddle: 'puddle-reflection',
    florist: 'flower-shop',
    bridge: 'bridge-echo',
    books: 'read-soft',
    cart: 'extra-scoop',
    stall: 'double-berry',
  });
  await revisit('xiaobai', 'straw', 'apron', 'duck-boots', {
    puddle: 'duck-parade',
    bakery: 'bread-helper',
    apple: 'hat-basket',
  });
  await revisit('xiaojimao', 'beret', 'sailor', 'berry-boots', {
    camp: 'fireside',
    boat: 'gentle-boat',
    pier: 'friend-fish',
    picnic: 'picnic-prints',
    easel: 'portrait',
  });
  await revisit('xiaojimao', 'crown', 'cape', 'sea-boots', {
    beach: 'sea-gem',
    lights: 'forest-lights',
    balloon: 'crown-town',
  });
  await revisit('xiaojimao', 'crown', 'cape', 'moon-boots', { fountain: 'moon-dance' });
  await p.reload();
  await visible('#curtain.clear');
  const complete = await state();
  assert.equal(complete.discoveries.length, 40);
  assert.equal(new Set(complete.discoveries.map((entry) => entry.id)).size, 40);
  assert.equal(complete.stamps.length, 22);
  assert.equal(complete.letter, 6);
  await click('[data-open=diary]');
  await click('[data-page=stories]');
  assert.equal(await p.locator('.memo').count(), 40);
  assert.equal(await p.locator('.memo.unread').count(), 0);
  await snap(p, 'all-stories');
  console.log('ALL STORIES: 40 distinct entries, all read and retained after reload');
}
async function controls(browser, url) {
  const p = await createPage(browser, url, 1672, 941);
  const read = async (page) =>
    page.evaluate(() => JSON.parse(localStorage.getItem('puppy-dress-up-save-v3')).state);
  const click = async (sel) => p.locator(sel).click();
  const waitAction = (label) =>
    p.waitForFunction((v) => document.querySelector('#action span').textContent === v, label, {
      timeout: 4000,
    });
  // This circuit crosses actual painted gates and collects a clover in each region.
  const circuit = [
    ['雨后花街', 1484, 297, 'rain'],
    ['柳溪河畔', 563, 272, 'creek'],
    ['萤火森林', 1083, 259, 'forest'],
    ['钟楼广场', 783, 223, 'plaza'],
    ['海盐码头', 1309, 437, 'harbor'],
    ['风车花坡', 491, 441, 'hill'],
    ['莓果农庄', 1387, 559, 'orchard'],
    ['雨后花街'],
  ];
  // Extend the loop into a directed circuit that uses both ends of all eleven roads.
  if (process.argv.includes('--all-gates')) {
    const rest = [
      '莓果农庄',
      '风车花坡',
      '海盐码头',
      '钟楼广场',
      '萤火森林',
      '柳溪河畔',
      '莓果农庄',
      '柳溪河畔',
      '雨后花街',
      '钟楼广场',
      '雨后花街',
      '海盐码头',
      '雨后花街',
      '风车花坡',
      '雨后花街',
    ];
    circuit.push(...rest.map((name) => [name]));
    const turns = new Set(circuit.slice(1).map(([name], i) => circuit[i][0] + '→' + name));
    assert.equal(turns.size, 22);
    for (const turn of turns) assert(turns.has(turn.split('→').reverse().join('→')));
  }
  const signals = [];
  await p.exposeFunction('reportGateSignal', (value) => signals.push(value));
  await p.evaluate(() => {
    window.addEventListener('blur', () => window.reportGateSignal('window blurred'));
    document.addEventListener('visibilitychange', () => window.reportGateSignal(document.visibilityState));
    document.addEventListener(
      'click',
      (e) => {
        const marker = e.target.closest('.gate');
        if (marker) window.reportGateSignal('clicked ' + marker.getAttribute('aria-label'));
      },
      true,
    );
  });
  for (const [i, [label, x, y, name]] of circuit.entries()) {
    if (i) {
      const began = Date.now();
      signals.length = 0;
      await click('.gate[aria-label="' + label + '"]');
      // Losing focus releases controls but must not cancel a chosen destination.
      if (i === 1) {
        await p.waitForTimeout(250);
        await p.evaluate(() => window.dispatchEvent(new Event('blur')));
      }
      try {
        await p.waitForFunction((v) => document.querySelector('#district').textContent === v, label);
      } catch (error) {
        console.log(
          'Gate failed',
          label,
          signals,
          errors,
          await p.evaluate(() => ({
            location: document.querySelector('#district').textContent,
            tip: document.querySelector('#toast').textContent,
            loading: !document.querySelector('#curtain.clear'),
            action: document.querySelector('#action').textContent,
            dialog: document.querySelector('dialog')?.open,
            visible: document.visibilityState,
            focused: document.hasFocus(),
          })),
        );
        await snap(p, 'gate-failure');
        throw error;
      }
      console.log('Reached', label, Date.now() - began, 'ms', signals.join(', '));
      await p.waitForTimeout(450);
    }
    if (x) {
      await snap(p, 'walk-' + name);
      if (name === 'creek') {
        await p.mouse.click(991, 500);
        await click('[data-ask=outfit]');
        assert.match(await p.locator('#speech').textContent(), /水手服/);
        await click('[data-ask=guide]');
        assert.match(await p.locator('#speech').textContent(), /水车小屋/);
        await click('[data-ask=clue]');
        assert.match(await p.locator('#speech').textContent(), /绣球花/);
        await snap(p, 'talk');
        await click('#goTogether');
      }
      await p.mouse.click(x, y);
      assert.equal((await read(p)).clovers.length, i + 1, label + ' clover');
    }
  }
  await click('[data-open=diary]');
  await p.waitForSelector('[data-festival]:enabled');
  await p.keyboard.press('Escape');
  await click('[data-open=closet]');
  await click('[data-tab=top]');
  await click('[data-item=apron]');
  await click('#saveLook');
  await click('#wear');
  assert.equal((await read(p)).looks.xiaobai.top, 'apron');
  await click('#profile');
  await click('[data-dog=xiaojimao]');
  await click('[data-tab=shoes]');
  await click('[data-item=cloth]');
  await click('#wear');
  const changed = await read(p);
  assert.equal(changed.character, 'xiaojimao');
  assert.equal(changed.looks.xiaobai.top, 'apron');
  assert.equal(changed.looks.xiaojimao.shoes, 'cloth');
  assert.equal(changed.favorites.length, 1);
  await click('[data-open=closet]');
  await click('[data-tab=favorites]');
  await click('[data-set="0"]');
  await p.keyboard.press('Escape');
  assert.equal((await read(p)).looks.xiaojimao.shoes, 'cloth');
  await p.keyboard.press('c');
  await click('[data-dog=xiaobai]');
  await click('#wear');
  await p.reload();
  await p.waitForSelector('#curtain.clear', { state: 'attached' });
  await waitAction('踩水洼');
  await p.keyboard.down('a');
  await waitAction('找地点');
  await p.keyboard.up('a');
  await p.keyboard.down('ArrowRight');
  await waitAction('踩水洼');
  await p.keyboard.up('ArrowRight');
  const stick = await p.locator('#joystick').boundingBox();
  await p.mouse.move(stick.x + 0.5 * stick.width, stick.y + 0.5 * stick.height);
  await p.mouse.down();
  await p.mouse.move(stick.x + 0.5 * stick.width, stick.y + 0.08 * stick.height);
  await waitAction('找地点');
  await p.mouse.up();
  await p.keyboard.down('s');
  await waitAction('踩水洼');
  await p.keyboard.up('s');
  await p.keyboard.press('e');
  await p.waitForSelector('#waterQuest');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#waterQuest', { state: 'hidden' });
  await click('#dash');
  await p.waitForSelector('#dash.active');
  await p.waitForSelector('#dash:not(.active)', { timeout: 5500 });
  await click('[data-open=settings]');
  await click('[data-pref=sound]');
  await click('[data-pref=music]');
  await click('[data-pref=calm]');
  await click('[data-pref=signs]');
  await click('[data-pref=butterfly]');
  assert.equal(await p.locator('[data-pref=ducks]').getAttribute('aria-checked'), 'true');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.marker').count(), 0);
  await p.reload();
  await p.waitForSelector('#curtain.clear', { state: 'attached' });
  const restored = await read(p);
  assert.equal(restored.sound, false);
  assert.equal(restored.signs, false);
  assert.equal(restored.calm, true);
  assert.equal(restored.butterfly, false);
  assert.equal(restored.ducks, true);
  assert.equal(restored.music, false);
  assert.equal(restored.looks.xiaobai.top, 'apron');
  assert.equal(restored.clovers.length, 7);
  const hover = async (x, y) => {
    await p.mouse.move(x, y);
    return p.locator('#town').getAttribute('title');
  };
  // The default outfit is still equipped. In calm mode the butterfly would hover at a fixed point.
  assert.equal(await hover(726, 636), '和小鸭打招呼');
  assert.notEqual(await hover(1031, 537), '追蝴蝶');
  assert.equal(await p.locator('#dash b').textContent(), '快跑');
  await p.keyboard.press('Space');
  await p.waitForSelector('#dash.active');
  await click('[data-open=settings]');
  await click('[data-pref=ducks]');
  await p.keyboard.press('Escape');
  await p.reload();
  await p.waitForSelector('#curtain.clear', { state: 'attached' });
  assert.equal((await read(p)).ducks, false);
  assert.equal((await read(p)).butterfly, false);
  assert.notEqual(await hover(726, 636), '和小鸭打招呼');
  await click('[data-open=settings]');
  await click('[data-pref=butterfly]');
  await p.keyboard.press('Escape');
  assert.equal(await hover(1031, 537), '追蝴蝶');
  assert.notEqual(await hover(726, 636), '和小鸭打招呼');
  await p.mouse.click(1031, 537);
  await p.waitForSelector('#dash.active');
  console.log('Independent companion switches, hover targets, chase and free dash passed');
  await p.close();
  console.log(
    circuit.length - 1,
    'gates, 7 clovers, residents, wardrobe, favorites, keyboard, joystick, chase, settings and persistence passed',
  );

  const touch = await createPage(browser, url, 390, 844, { hasTouch: true, isMobile: true });
  const tap = async (sel) => touch.locator(sel).tap();
  const swipe = async (x1, x2, y) => {
    const session = await touch.context().newCDPSession(touch);
    const finger = (type, x) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    try {
      await finger('touchStart', x1);
      for (let n = 1; n <= 8; n++) await finger('touchMove', x1 + ((x2 - x1) * n) / 8);
      await finger('touchEnd');
    } finally {
      await session.detach();
    }
  };
  for (let i = 0; i < 3; i++) await swipe(54, 337, 472);
  await touch.waitForSelector('#recenter');
  await touch.waitForSelector('.gate[aria-label="柳溪河畔"]');
  assert.equal((await read(touch)).region, 'rain');
  await snap(touch, 'mobile-pan');
  await tap('#recenter');
  await touch.waitForSelector('#recenter', { state: 'hidden' });
  await touch.waitForTimeout(650);
  await snap(touch, 'mobile-rain');
  for (let i = 0; i < 3; i++) await swipe(54, 337, 472);
  await tap('.gate[aria-label="柳溪河畔"]');
  await touch.waitForFunction(() => document.querySelector('#district').textContent === '柳溪河畔');
  await tap('[data-open=map]');
  await tap('[data-region=rain]');
  await tap('#visit');
  await touch.waitForFunction(() => document.querySelector('#district').textContent === '雨后花街');
  await tap('#action');
  await touch.waitForSelector('.next-puddle');
  for (let i = 0; i < 3; i++) {
    await touch.waitForTimeout(500);
    await tap('.next-puddle');
    await touch.waitForFunction(
      (n) => document.querySelector('#keep') || parseInt(document.querySelector('#waterCount').textContent) > n,
      i,
      { timeout: 9500 },
    );
  }
  await tap('#keep');
  assert.equal((await read(touch)).discoveries[0].id, 'duck-flower');
  await tap('[data-open=map]');
  await tap('[data-region=rain]');
  await tap('[data-spot=florist]');
  await touch.waitForSelector('[data-stem]');
  const order = (await touch.locator('.flower-note small').allTextContents()).slice(0, 3);
  for (const stem of order) await tap('[data-stem][aria-label="' + stem + '"]');
  await tap('[data-stem=hydrangea]');
  await tap('button[data-tie="1"]');
  await snap(touch, 'mobile-florist');
  await tap('#tie');
  await tap('#keep');
  assert.equal((await read(touch)).bouquet.ribbon, 1);
  await tap('[data-open=map]');
  await tap('[data-region=creek]');
  await tap('[data-spot=pier]');
  await touch.waitForSelector('#cast');
  await tap('#cast');
  await tap('.close');
  await tap('[data-open=closet]');
  await tap('[data-tab=hat]');
  await tap('[data-item=berry]');
  await tap('#wear');
  await tap('[data-open=photo]');
  await tap('#pose');
  await tap('#shutter:enabled');
  await touch.waitForSelector('.shot');
  await tap('#moreShots');
  await touch.waitForSelector('.gallery img');
  await touch.reload();
  await touch.waitForSelector('#curtain.clear', { state: 'attached' });
  await tap('[data-open=diary]');
  await tap('[data-page=album]');
  await tap('[data-photo="0"]');
  await touch.waitForSelector('.shot');
  await tap('#removeShot');
  await tap('#removeShot');
  await touch.waitForSelector('#take');
  await touch.close();
  console.log(
    'Portrait touch, swipe camera, offscreen water, flower arranging, interrupted game and photo save/delete passed',
  );

  const legacy = await createPage(browser, url, 1024, 768);
  await legacy.evaluate(() => {
    localStorage.removeItem('puppy-dress-up-save-v3');
    localStorage.setItem(
      'puppy-dress-up-save-v2',
      JSON.stringify({
        version: 2,
        state: {
          character: 'xiaojimao',
          outfit: { hat: 'daisy', top: 'apron', shoes: 'invalid' },
          discoveries: ['bread-helper', 'bread-helper', 'town-photo'],
        },
      }),
    );
  });
  await legacy.reload();
  await legacy.waitForSelector('#curtain.clear', { state: 'attached' });
  const migrated = await read(legacy);
  assert.equal(migrated.character, 'xiaojimao');
  assert.equal(migrated.butterfly, true);
  assert.equal(migrated.ducks, true);
  assert.equal(migrated.looks.xiaojimao.top, 'apron');
  assert.equal(migrated.discoveries.length, 2);
  assert.deepEqual(migrated.stamps, ['bakery']);
  assert.notEqual(migrated.looks.xiaojimao.shoes, 'invalid');
  await legacy.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage denied');
      },
    });
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new Error('Storage denied');
      },
    });
  });
  await legacy.reload();
  await legacy.waitForSelector('#curtain.clear', { state: 'attached' });
  await legacy.locator('[data-open=photo]').click();
  await legacy.locator('#shutter:enabled').click();
  await legacy.waitForSelector('.shot');
  assert.match(await legacy.locator('.photo-detail').innerText(), /下载/);
  await legacy.close();
  console.log('Legacy migration, unavailable storage and session album passed');
}
async function main() {
  let server, browser;
  try {
    let url = pathToFileURL(resolve('dist', '小狗穿搭日记.html')).href;
    if (served) {
      const { preview } = await import('vite');
      server = await preview({ preview: { host: '127.0.0.1', port: 4280 } });
      url = server.resolvedUrls.local[0];
    }
    browser = await chromium.launch({ channel: process.env.PUPPY_BROWSER || 'chrome', headless: true });
    console.log('Testing', browser.version(), served ? 'Vite preview' : 'standalone');
    if (!process.argv.includes('--controls-only')) {
      const p = await createPage(browser, url, 1366, 768);
      try {
        await playAll(p);
      } catch (e) {
        await snap(p, 'failure');
        console.log(
          'Failure context',
          await p.evaluate(() => {
            const current = JSON.parse(localStorage.getItem('puppy-dress-up-save-v3'))?.state;
            return {
              activity: document.querySelector('dialog')?.className,
              open: document.querySelector('dialog')?.open,
              region: current?.region,
              stamps: current?.stamps,
              letters: current?.letter,
              text: document.querySelector('dialog')?.innerText,
            };
          }),
          errors,
        );
        throw e;
      }
      await p.close();
    }
    await controls(browser, url);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server?.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
