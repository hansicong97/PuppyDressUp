import { currentLook, type GameState } from '../data/content';
import {
  WIDTH,
  HEIGHT,
  places,
  point,
  spotsIn,
  town,
  distance,
  hosts,
  residents,
  type Gate,
  type Point,
  type Region,
  type PoiId,
} from '../data/townMap';
import { route, step } from './navigation';
import { duckStepLength, stepLength } from './gait';
import { puppy } from './puppy';
import { landmarks } from './landmarks';
import { duck, butterfly, flash, pollen, splash, surface } from './nature';
import { clover, oval, shape, turn, type Pen } from './ink';
import { asset, picture } from './media';
import { Sounds } from './audio';

export type Target =
  | { place: PoiId }
  | { gate: Gate }
  | { leaf: true }
  | { water: number }
  | { chat: PoiId }
  | { duck: number }
  | { butterfly: true };
type WorldHooks = {
  activity: (id: PoiId) => void;
  chat: (id: PoiId) => void;
  travel: (to: Region) => void;
  clover: () => void;
  change: () => void;
  tip: (text: string) => void;
};
type Mark = { element: HTMLButtonElement; at: Point; target: Target };
type Print = Point & { angle: number; age: number };
type Water = Point & { age: number };
type Trail = Point & { face: number };

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const waterOrder = [0, 2, 1];
const trailGap = 6;
const duckOffsets = [22, 40, 59];
const fence = new Path2D('M145 456 Q250 343 411 390 L422 441 Q278 397 128 517Z');
const fountain = new Path2D(
  'M252 608 Q326 489 464 503 L495 483 Q442 459 472 408 Q508 395 547 419 Q571 384 625 409 Q620 474 580 486 L601 504 Q807 485 866 635 L829 706 L519 778 L298 708Z',
);

export class World {
  private ctx: Pen;
  private scene?: HTMLImageElement;
  private w = 0;
  private h = 0;
  private ratio = 1;
  private scale = 1;
  private origin = point(0, 0);
  private aim = point(0, 0);
  private survey?: Point;
  private time = 0;
  private phase = 0.5;
  private pace = 0;
  private vertical = 0;
  private face = 1;
  private away = false;
  private idle = 0;
  private joy = 0;
  private dash = 0;
  private trail: Trail[] = [];
  private flock: (Trail & { phase: number; tap: number })[] = [];
  private duckPositions: (Point | undefined)[] = [];
  private butterflyPosition?: Point;
  private prints: Print[] = [];
  private splashes: Water[] = [];
  private next: Point[] = [];
  private task: Target | null = null;
  private nearGate: Gate | null = null;
  private marks: Mark[] = [];
  private lastWet = -1;
  private lastFrame = 0;
  private previousCamera = '';
  private gateBlock = 0;
  private splashGap = 0;
  private lastDirection = point(0, 0);
  private tapTime = 0;
  private shots = 0;
  paused = true;
  keys = new Set<string>();
  stick = point(0, 0);
  nearby: PoiId | null = null;
  jumping = false;
  splashed = 0;
  position = point(0, 0);

  constructor(
    private canvas: HTMLCanvasElement,
    private layer: HTMLElement,
    private state: GameState,
    private sound: Sounds,
    private hooks: WorldHooks,
  ) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    // Swipe to inspect a cropped scene. A short tap still selects a spot.
    let pan: { id: number; x: number; y: number; at: Point } | undefined;
    let swiped = false;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      swiped = false;
      if (this.paused || this.jumping || this.manual || !this.cropped) return;
      canvas.setPointerCapture(e.pointerId);
      pan = { id: e.pointerId, x: e.clientX, y: e.clientY, at: { ...this.origin } };
    });
    canvas.addEventListener('lostpointercapture', (e) => {
      if (pan?.id === e.pointerId) {
        pan = undefined;
        canvas.style.cursor = '';
      }
    });
    // Cancel native flick scrolling on the scene itself. Otherwise Chrome
    // can consume the next tap to stop an inertial scroll after a swipe.
    canvas.addEventListener(
      'touchmove',
      (e) => {
        if ((pan || swiped) && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
    canvas.addEventListener(
      'touchend',
      (e) => {
        if (swiped && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
    canvas.addEventListener('click', (e) => {
      if (this.paused || swiped) return;
      const p = this.toScene(e.clientX, e.clientY);
      this.select(p);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (pan && pan.id === e.pointerId && !this.paused && !this.jumping && !this.manual) {
        const dx = pan.x - e.clientX,
          dy = pan.y - e.clientY;
        if (!swiped && Math.hypot(dx, dy) < 8) return;
        swiped = true;
        canvas.style.cursor = 'grabbing';
        const start = !this.survey;
        this.survey = point(pan.at.x + dx / this.scale, pan.at.y + dy / this.scale);
        if (start) {
          this.clearInput();
          this.dash = 0;
          this.hooks.change();
        }
        this.updateCamera(1);
        this.paint();
        return;
      }
      if (e.pointerType !== 'mouse') return;
      const p = this.toScene(e.clientX, e.clientY);
      const target = this.hit(p);
      canvas.style.cursor = target || this.onDog(p) ? 'pointer' : this.cropped ? 'grab' : 'default';
      canvas.title =
        target && 'place' in target
          ? places[target.place].verb
          : target && 'chat' in target
            ? '和' + residents[places[target.chat].friend] + '聊聊'
            : target && 'duck' in target
              ? '和小鸭打招呼'
              : target && 'butterfly' in target
                ? '追蝴蝶'
                : '';
    });
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    requestAnimationFrame(this.frame);
  }

  private get area() {
    return town[this.state.region];
  }
  private get cropped() {
    return WIDTH * this.scale > this.w + 3 || HEIGHT * this.scale > this.h + 3;
  }
  get lookingAround() {
    return !!this.survey;
  }
  recenter() {
    if (!this.survey) return;
    this.survey = undefined;
    this.hooks.change();
  }
  private get host() {
    const region = this.state.region;
    // Leave the opening vista as in the original. The baker comes out when the first stamp is earned.
    return region === 'rain' && !this.state.stamps.length ? null : hosts[region];
  }
  private get calm() {
    return this.state.calm;
  }
  private get follows() {
    return this.state.ducks && currentLook(this.state).shoes === 'duck-boots';
  }
  private get footScale() {
    return this.depth(this.position.y);
  }
  private depth(y: number) {
    return 0.72 + Math.min(y, 815) * 0.000397;
  }
  private toScene(x: number, y: number) {
    const box = this.canvas.getBoundingClientRect();
    return point((x - box.left) / this.scale + this.origin.x, (y - box.top) / this.scale + this.origin.y);
  }
  private resize() {
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    if (!this.w || !this.h) return;
    this.ratio = Math.min(devicePixelRatio || 1, 2, Math.max(1, 2350 / this.w));
    this.canvas.width = Math.round(this.w * this.ratio);
    this.canvas.height = Math.round(this.h * this.ratio);
    this.recenter();
    this.updateCamera(1);
    this.paint();
  }
  private updateCamera(factor: number) {
    const scale = Math.max(this.w / WIDTH, this.h / HEIGHT) * this.state.zoom;
    if (!scale) return;
    this.scale = scale;
    const vw = this.w / scale,
      vh = this.h / scale;
    this.aim.x = clamp(this.survey?.x ?? this.position.x - vw * 0.5, 0, WIDTH - vw);
    this.aim.y = clamp(this.survey?.y ?? this.position.y - vh * 0.65, 0, HEIGHT - vh);
    const apply = (old: number, goal: number) =>
      Math.abs(goal - old) < 0.17 ? goal : old + (goal - old) * factor;
    this.origin.x = clamp(apply(this.origin.x, this.aim.x), 0, WIDTH - vw);
    this.origin.y = clamp(apply(this.origin.y, this.aim.y), 0, HEIGHT - vh);
    const hash = [scale, this.origin.x, this.origin.y].join('/');
    if (hash === this.previousCamera) return;
    this.previousCamera = hash;
    for (const mark of this.marks) {
      const { x, y } = mark.at;
      let px = Math.round((x - this.origin.x) * scale),
        py = Math.round((y - this.origin.y) * scale);
      if ('water' in mark.target) {
        const off = px < 28 || py < 82 || px > this.w - 28 || py > this.h - 100;
        mark.element.classList.toggle('offscreen', off);
        if (off) {
          mark.element.style.setProperty('--direction', Math.atan2(py - this.h / 2, px - this.w / 2) + 'rad');
          px = clamp(px, 34, this.w - 34);
          py = clamp(py, 98, this.h - 117);
        }
      }
      mark.element.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0) translate(-50%,-50%)';
      mark.element.hidden = px < 0 || py < 0 || px > this.w || py > this.h;
    }
  }

  enter(image: HTMLImageElement, from?: Region) {
    this.scene = image;
    this.survey = undefined;
    this.jumping = false;
    this.splashed = 0;
    this.clearInput();
    const entry = this.area.entry;
    const back = this.area.gates.find((g) => g.to === from);
    this.position = { ...entry };
    if (back) {
      const path = route(this.state.region, back.at, entry);
      if (path.length) {
        const b = path[0];
        const a = back.at;
        const f = Math.min(1, 224 / Math.max(1, distance(a, b)));
        this.position = point(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
      }
    }
    this.face = this.position.x > 1100 ? -1 : 1;
    this.splashes = [];
    this.prints = [];
    this.lastWet = -1;
    this.gateBlock = 1;
    this.dash = this.pace = this.joy = this.idle = 0;
    this.phase = 0.5;
    this.vertical = 0;
    this.away = false;
    this.resetTrail(!back && this.state.region === 'rain', back?.at);
    this.refresh();
  }

  private resetTrail(initial = false, door?: Point) {
    this.trail = [];
    this.flock = [];
    this.duckPositions = [];
    if (!this.follows) return;
    const { x, y } = this.position;
    // On arrival, the ducks walk out of the same entrance. At a map stop, place
    // them on the nearest open stretch of road behind the player's feet.
    const end = door ?? point(x - this.face * 420, y - 48);
    const line = initial ? [] : route(this.state.region, this.position, end);
    let previous = this.position;
    for (let i = 0; i <= duckOffsets[duckOffsets.length - 1]; i++) {
      this.trail.push(initial ? { x: x - i * 6.6, y: y - i * 1.8, face: 1 } : { ...previous, face: this.face });
      if (!line.length) continue;
      const n = line[0],
        d = distance(previous, n);
      const gap = door ? 3.7 : trailGap;
      previous =
        d < gap
          ? line.shift()!
          : point(previous.x + ((n.x - previous.x) * gap) / d, previous.y + ((n.y - previous.y) * gap) / d);
    }
    this.flock = duckOffsets.map((offset, i) => ({ ...this.trail[offset], phase: i * 0.67, tap: 0 }));
  }
  refresh() {
    if (this.follows !== !!this.flock.length)
      this.resetTrail(this.state.region === 'rain' && distance(this.position, this.area.entry) < 1);
    this.canvas.title = '';
    this.canvas.style.cursor = '';
    this.markers();
    this.findNearest();
    this.updateCamera(1);
    this.hooks.change();
    this.paint();
  }
  // A blur may swallow keyup or pointerup. Keep a route the player has already chosen.
  releaseControls() {
    this.keys.clear();
    this.stick = point(0, 0);
    this.tapTime = 0;
  }
  clearInput() {
    this.releaseControls();
    this.next = [];
    this.task = null;
  }
  stop() {
    this.paused = true;
    this.clearInput();
    this.pace = this.dash = 0;
    this.away = false;
  }
  resume() {
    this.paused = false;
    this.lastFrame = performance.now();
    this.refresh();
  }
  keyDown(key: string) {
    this.keys.add(key);
    const direction = this.direction();
    if (direction.x || direction.y) {
      this.lastDirection = direction;
      this.tapTime = 0.07;
    }
  }
  get gate() {
    return this.nearGate;
  }
  get activeDash() {
    return this.dash > 0;
  }
  get water() {
    return this.area.puddles[waterOrder[this.splashed]];
  }
  private get manual() {
    return this.keys.size || this.stick.x || this.stick.y;
  }
  private direction() {
    const value = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b));
    return point(
      value('arrowright', 'd') - value('arrowleft', 'a') + this.stick.x,
      value('arrowdown', 's') - value('arrowup', 'w') + this.stick.y,
    );
  }
  playJoy() {
    this.away = false;
    this.joy = 1;
  }
  chase() {
    if (this.paused || this.jumping) return;
    this.recenter();
    if (this.dash > 0) {
      this.dash = 0;
      this.clearInput();
      this.hooks.change();
      return;
    }
    this.dash = 2.35;
    if (this.state.butterfly) this.sound.tone(596, 0.24, 0, 'sine', 1156);
    this.hooks.change();
    if (!this.manual && !this.task) {
      let goal = point(this.position.x + this.face * 489, this.position.y - 64);
      let path = route(this.state.region, this.position, goal);
      if (!path.length || distance(this.position, path[path.length - 1]) < 155) {
        goal = point(this.position.x - this.face * 467, this.position.y + 73);
        path = route(this.state.region, this.position, goal);
      }
      this.next = path;
    }
  }
  startWater() {
    this.clearInput();
    this.jumping = true;
    this.dash = 0;
    this.splashed = 0;
    this.splashGap = 0;
    this.refresh();
  }
  cancelWater() {
    this.jumping = false;
    this.splashed = 0;
    this.clearInput();
    this.refresh();
  }
  interact() {
    if (this.paused) return;
    if (this.jumping) {
      this.choose({ water: this.splashed });
      return;
    }
    if (this.nearGate) this.choose({ gate: this.nearGate });
    else if (this.nearby) this.choose({ place: this.nearby });
    else this.hooks.change();
  }
  goPlace(id: PoiId) {
    if (places[id].region === this.state.region) this.choose({ place: id });
  }

  private onDog(p: Point) {
    return (
      Math.abs(p.x - this.position.x) < 71 * this.footScale &&
      p.y <= this.position.y &&
      p.y > this.position.y - this.footScale * 207
    );
  }
  private hit(p: Point): Target | null {
    const area = this.area;
    if (this.jumping) {
      const [x, y] = this.water;
      if (Math.hypot((x - p.x) / 100, (y - p.y) / 76) < 1) return { water: this.splashed };
      return null;
    }
    if (!this.state.clovers.includes(this.state.region) && distance(p, area.clover) < 34) return { leaf: true };
    const neighbor = this.host;
    if (neighbor && Math.hypot((p.x - neighbor[1]) / 64, (p.y - neighbor[2] + 71) / 71) < 1)
      return { chat: neighbor[0] };
    if (this.butterflyPosition && distance(this.butterflyPosition, p) < 34) return { butterfly: true };
    const duck = this.duckPositions.findIndex((d) => d && distance(d, p) < 41);
    if (duck >= 0) return { duck };
    const gate = area.gates.find((g) => distance(g.at, p) < 61);
    if (gate) return { gate };
    for (const id of spotsIn(this.state.region)) {
      const spot = places[id];
      if (Math.hypot((p.x - spot.pin.x) / spot.rx, (p.y - spot.pin.y) / spot.ry) <= 1) return { place: id };
    }
    if (
      this.state.region === 'rain' &&
      area.puddles.some(([x, y, r]) => Math.hypot((p.x - x) / r, (p.y - y) / 36) < 1.1)
    )
      return { place: 'puddle' };
    return null;
  }
  private select(p: Point) {
    const hit = this.hit(p);
    if (hit) return this.choose(hit);
    if (this.onDog(p) && !this.jumping) {
      this.playJoy();
      this.sound.bark();
      return;
    }
    this.recenter();
    this.task = null;
    this.next = route(this.state.region, this.position, p);
    if (this.next.length && distance(this.position, this.next[this.next.length - 1]) < 4) this.next = [];
  }
  private choose(target: Target) {
    if (this.paused) return;
    if ('leaf' in target) {
      this.hooks.clover();
      return;
    }
    if ('duck' in target) {
      this.flock[target.duck].tap = 0.55;
      this.sound.quack(target.duck);
      return;
    }
    if ('butterfly' in target) {
      if (!this.activeDash) this.chase();
      return;
    }
    if ('water' in target && (!this.jumping || this.splashGap > 0)) return;
    this.recenter();
    const p =
      'water' in target
        ? point(this.water[0], this.water[1])
        : 'place' in target
          ? places[target.place].at
          : 'chat' in target
            ? places[target.chat].at
            : target.gate.at;
    this.tapTime = 0;
    this.task = target;
    this.next = route(this.state.region, this.position, p);
    if (!this.next.length) {
      this.task = null;
      this.hooks.tip('从另一边绕过去试试。');
      return;
    }
    this.sound.tap();
  }
  private markers() {
    this.marks = [];
    this.layer.replaceChildren();
    const pin = (p: Point, target: Target, kind: string, label: string, icon: string) => {
      const el = document.createElement('button');
      el.className = 'marker ' + kind;
      el.setAttribute('aria-label', label);
      el.innerHTML = '<i>' + icon + '</i><span>' + label + '</span>';
      el.addEventListener('click', () => this.choose(target));
      this.layer.append(el);
      this.marks.push({ element: el, at: p, target });
    };
    if (this.jumping) {
      const [x, y] = this.water;
      pin(point(x, y - 53), { water: this.splashed }, 'next-puddle', '跳到水洼', String(this.splashed + 1));
    } else if (this.state.signs) {
      for (const id of spotsIn(this.state.region)) {
        const spot = places[id];
        const done = this.state.stamps.includes(id);
        pin(spot.pin, { place: id }, 'spark' + (done ? ' stamped' : ''), spot.name, done ? '✓' : '✦');
      }
      for (const gate of this.area.gates) {
        pin(gate.at, { gate }, 'gate ' + gate.arrow, town[gate.to].name, '<b></b>');
      }
    }
    this.previousCamera = '';
  }
  private findNearest() {
    const old = this.nearby,
      oldGate = this.nearGate;
    this.nearGate = this.area.gates.find((g) => distance(g.at, this.position) < 92) ?? null;
    let closest = 162;
    this.nearby = null;
    for (const id of spotsIn(this.state.region)) {
      const d = distance(places[id].at, this.position);
      if (d < closest) {
        this.nearby = id;
        closest = d;
      }
    }
    if (
      this.state.region === 'rain' &&
      !this.nearby &&
      this.area.puddles.some(([x, y]) => Math.hypot(x - this.position.x, y - this.position.y) < 82)
    )
      this.nearby = 'puddle';
    for (const { at, element, target } of this.marks) {
      const hide =
        'place' in target &&
        Math.abs(this.position.x - at.x) < 75 &&
        this.position.y - at.y < 210 &&
        this.position.y > at.y - 23;
      element.classList.toggle('underfoot', hide);
      element.classList.toggle('close-by', 'gate' in target && target.gate === this.nearGate);
    }
    if (old !== this.nearby || oldGate !== this.nearGate) this.hooks.change();
  }

  private wet() {
    const wet = this.area.puddles.findIndex(
      ([x, y, r]) => Math.hypot((x - this.position.x) / r, (y - this.position.y) / 29) < 1,
    );
    if (wet >= 0 && wet !== this.lastWet) {
      this.splashes.push({ ...this.position, age: 0 });
      this.sound.water();
    }
    this.lastWet = wet;
  }
  private move(dt: number) {
    const direction = this.direction();
    this.tapTime = Math.max(0, this.tapTime - dt);
    const v = direction.x || direction.y || !this.tapTime ? direction : this.lastDirection;
    const speed = (this.dash > 0 ? 495 : this.next.length ? 370 : 321) * dt;
    const norm = Math.hypot(v.x, v.y);
    const p = this.position;
    if (norm) {
      this.recenter();
      this.next = [];
      this.task = null;
      this.position = step(
        this.state.region,
        p,
        (v.x * speed) / Math.max(norm, 1),
        (v.y * speed * 0.82) / Math.max(norm, 1),
      );
    } else if (this.next.length) {
      const n = this.next[0],
        d = distance(p, n);
      if (d <= speed) this.position = this.next.shift()!;
      else this.position = point(p.x + ((n.x - p.x) * speed) / d, p.y + ((n.y - p.y) * speed) / d);
    }
    const travelled = distance(p, this.position);
    this.pace = clamp(this.pace + (travelled ? dt * 13 : -dt * 8), 0, 1);
    if (travelled) {
      const dx = this.position.x - p.x,
        dy = this.position.y - p.y;
      this.vertical = dy / travelled;
      // Avoid flipping the entire drawing when a diagonal route grazes a corner.
      this.away = this.vertical < (this.away ? -0.55 : -0.60);
      this.idle = 0;
      if (Math.abs(dx) > travelled * 0.1) this.face = Math.sign(dx);
      const previous = this.phase;
      this.phase += travelled / (stepLength(this.activeDash ? 0 : this.vertical) * this.footScale);
      if (Math.floor(this.phase) !== Math.floor(previous)) {
        const leg = Math.floor(this.phase) % 2 ? -1 : 1;
        if (currentLook(this.state).shoes === 'berry-boots' || currentLook(this.state).shoes === 'moon-boots') {
          this.prints.push({
            x: p.x + (dy / travelled) * 11 * leg,
            y: p.y - (dx / travelled) * 11 * leg,
            angle: Math.atan2(dy, dx),
            age: 0,
          });
        }
        this.sound.step();
      }
      this.follow();
      this.wet();
      this.findNearest();
    } else {
      this.idle += dt;
      const onWater = this.state.region === 'rain' && distance(this.position, places.puddle.at) < 38;
      if (onWater && !this.pace && !this.jumping && !this.calm) this.away = false;
      const beat = this.idle % 6;
      if (onWater && !this.calm && !this.jumping && !this.joy && beat >= 0.34 && beat - dt < 0.34) {
        this.splashes.push({ x: this.position.x - this.face * 18, y: this.position.y - 1, age: 0 });
      }
    }
    if (this.jumping) {
      const [wx, wy] = this.water;
      if (!this.splashGap && Math.hypot(this.position.x - wx, this.position.y - wy) < 39) {
        this.clearInput();
        this.splashes.push({ ...this.position, age: 0 });
        this.playJoy();
        this.sound.ding(this.splashed);
        this.splashed++;
        this.splashGap = 0.33;
        if (this.splashed === waterOrder.length) {
          this.jumping = false;
          this.refresh();
          this.hooks.activity('puddle');
        } else {
          this.refresh();
        }
      }
      return;
    }
    if (!this.next.length && this.task) {
      const done = this.task;
      this.task = null;
      this.dash = 0;
      if ('place' in done) {
        if (done.place === 'puddle') this.startWater();
        else this.hooks.activity(done.place);
      } else if ('gate' in done) this.hooks.travel(done.gate.to);
      else if ('chat' in done) this.hooks.chat(done.chat);
    } else if (norm && this.nearGate && distance(this.nearGate.at, this.position) < 43 && this.gateBlock <= 0) {
      this.hooks.travel(this.nearGate.to);
    }
  }
  private follow() {
    if (!this.follows) return;
    let a = this.trail[0];
    let d = distance(a, this.position);
    while (d >= trailGap) {
      a = {
        x: a.x + ((this.position.x - a.x) * trailGap) / d,
        y: a.y + ((this.position.y - a.y) * trailGap) / d,
        face: this.face,
      };
      this.trail.unshift(a);
      this.trail.pop();
      d = distance(a, this.position);
    }
    // Interpolate between trail samples so even a slow joystick moves the ducks smoothly.
    const fraction = d / trailGap;
    for (const [i, bird] of this.flock.entries()) {
      const from = this.trail[duckOffsets[i]];
      const to = this.trail[duckOffsets[i] - 1];
      const x = from.x + (to.x - from.x) * fraction;
      const y = from.y + (to.y - from.y) * fraction;
      bird.phase += Math.hypot(x - bird.x, y - bird.y) / (duckStepLength * this.depth(y));
      bird.x = x;
      bird.y = y;
      bird.face = from.face;
    }
  }
  private update(dt: number) {
    this.time += dt;
    this.gateBlock = Math.max(0, this.gateBlock - dt);
    this.splashGap = Math.max(0, this.splashGap - dt);
    this.joy = Math.max(0, this.joy - dt * 1.55);
    for (const bird of this.flock) bird.tap = Math.max(0, bird.tap - dt);
    if (this.dash > 0) {
      this.dash = Math.max(0, this.dash - dt);
      if (!this.dash) this.hooks.change();
    }
    this.prints = this.prints.filter((v) => (v.age += dt) < 2.2);
    this.splashes = this.splashes.filter((v) => (v.age += dt) < 0.65);
    this.move(dt);
    this.updateCamera(this.calm ? 1 : 1 - Math.exp(-11 * dt));
  }

  private frame = (now: number) => {
    requestAnimationFrame(this.frame);
    if (this.paused || !this.scene || !this.h) {
      this.lastFrame = now;
      return;
    }
    const delta = now - this.lastFrame;
    if (delta < (this.calm && !this.manual && !this.next.length && !this.pace && !this.joy ? 65 : 14)) return;
    this.lastFrame = now;
    this.update(Math.min(delta / 1000, 0.06));
    this.paint();
  };

  private animals(c: Pen, t: number, capture: boolean) {
    const p = this.position;
    const pace = this.pace;
    const run = this.dash > 0;
    const look = currentLook(this.state);
    const actors: { y: number; draw: () => void }[] = [];
    const npc = this.host;
    if (npc) {
      const [id, x, y] = npc;
      const sprite = picture(asset(places[id].friend));
      if (sprite.naturalWidth)
        actors.push({
          y,
          draw: () => {
            oval(c, x, y - 2, 45, 11, '#703d2c3d');
            c.drawImage(sprite, x - 68, y - 135, 136, 136);
          },
        });
    }
    const cheer = capture ? this.shots : this.joy;
    const inWater = this.state.region === 'rain' && distance(p, places.puddle.at) < 38;
    const beat = this.idle % 6;
    const skip =
      !capture && !this.calm && !pace && !cheer && !this.jumping && inWater && beat < 1.55
        ? Math.min(1, Math.sin((beat * Math.PI) / 1.55) * 1.55)
        : 0;
    this.duckPositions = [];
    if (this.follows) {
      const visible: Point[] = [];
      for (const [index, at] of this.flock.entries()) {
        // A U-turn can bring any member of the line back across the puppy.
        if (distance(at, p) < 78 || visible.some((other) => distance(at, other) < 64)) continue;
        const scale = this.depth(at.y);
        const leap = this.calm ? 0 : Math.sin((at.tap * Math.PI) / 0.55);
        this.duckPositions[index] = point(at.x, at.y - scale * (35 + leap * 30));
        actors.push({
          y: at.y,
          draw: () => duck(c, at, scale, at.face, index, t, at.phase, pace, leap, this.calm),
        });
        visible.push(at);
      }
    }
    actors.push({
      y: p.y,
      draw: () =>
        puppy(c, p.x, p.y, this.footScale, this.state.character, look, {
          pace,
          phase: this.phase,
          vertical: this.vertical,
          calm: this.calm,
          joy: this.calm && !capture ? 0 : cheer,
          time: t,
          run,
          face: this.face,
          away: !capture && this.away,
          skip,
        }),
    });
    for (const actor of actors.sort((a, b) => a.y - b.y)) actor.draw();
    if (this.state.region === 'rain' && p.x < 443 && p.y < 490) {
      c.save();
      c.clip(fence);
      c.drawImage(this.scene!, 0, 0, WIDTH, HEIGHT);
      c.restore();
    }
    if (this.state.region === 'plaza' && p.y < 556) {
      c.save();
      c.clip(fountain);
      c.drawImage(this.scene!, 0, 0, WIDTH, HEIGHT);
      c.restore();
    }
    this.butterflyPosition = undefined;
    if (this.state.butterfly && (look.hat === 'daisy' || run || this.state.region === 'hill')) {
      const lead = 139 + 24 * Math.sin(t * 1.8) + 9 * Math.cos(t * 4.5);
      const x = clamp(p.x + this.face * lead, 30, WIDTH - 30);
      const y = p.y - (run ? 106 : 160) * this.footScale + 25 * Math.sin(t * 3.6) + 4 * Math.sin(t * 12);
      this.butterflyPosition = point(x, y);
      turn(c, x, y, 0, this.face, 1);
      // Reduced motion keeps the wings still at rest, with a small fold on each step.
      const flap = this.calm ? 0.82 + 0.18 * pace * Math.cos(this.phase * Math.PI) : 0.5 + 0.5 * Math.cos(t * 21);
      butterfly(c, t, flap);
      c.restore();
    }
    if (cheer > 0 && !this.calm) {
      for (let i = 0; i < 7; i++) {
        const a = i * 0.51 + 3.35;
        flash(
          c,
          p.x + Math.cos(a) * 127,
          p.y - 124 + Math.sin(a) * 132,
          Math.sin(cheer * Math.PI) * 1.45,
          '#ffcc39',
        );
      }
    }
  }

  private paint(capture = false) {
    if (!this.scene || !this.w || !this.h) return;
    const c = this.ctx,
      s = this.scale * this.ratio,
      t = this.calm ? 1 : this.time;
    c.setTransform(s, 0, 0, s, -this.origin.x * s, -this.origin.y * s);
    c.drawImage(this.scene, 0, 0, WIDTH, HEIGHT);
    landmarks(c, this.scene, this.state, this.calm ? 0 : this.time);
    if (!this.calm) surface(c, this.state.region, t);
    for (const trace of this.prints) {
      turn(c, trace.x, trace.y, trace.angle);
      c.globalAlpha = (1 - trace.age / 2.2) * 0.52;
      if (currentLook(this.state).shoes === 'moon-boots') flash(c, 0, 0, 1.5, '#b781cf');
      else {
        oval(c, 0, 0, 10, 7, '#d66352');
        oval(c, -14, 0, 3, 7, '#d66352');
      }
      c.restore();
    }
    if (!capture && !this.state.clovers.includes(this.state.region)) {
      const { x, y } = this.area.clover;
      clover(c, x, y, 1.37);
      flash(c, x + 14, y - 8, 0.69 + 0.46 * Math.sin(t * 4), '#fffcec');
    }
    if (!capture && this.next.length) this.path(c);
    if (this.jumping) {
      const [x, y, r] = this.water;
      oval(c, x, y, r + 13 + 5 * Math.sin(t * 6), 34, '#ffe45633', '#fffdf4', 6);
      oval(c, x, y, r + 17 + 5 * Math.sin(t * 6), 37, '', '#eda737', 3);
    }
    this.animals(c, t, capture);
    for (const water of this.splashes) splash(c, water, water.age / 0.65);
    if (!this.calm) pollen(c, this.state.region, t);
  }
  private path(c: Pen) {
    let prev = this.position;
    let offset = 16;
    for (const dest of this.next) {
      const d = distance(prev, dest);
      while (offset < d) {
        oval(
          c,
          prev.x + ((dest.x - prev.x) * offset) / d,
          prev.y + ((dest.y - prev.y) * offset) / d,
          4.6,
          3.7,
          '#fff9e8',
          '#98744892',
          1.4,
        );
        offset += 30;
      }
      offset -= d;
      prev = dest;
    }
    turn(c, prev.x, prev.y);
    oval(c, 0, 0, 24, 10, '#fffef280', '#fffef4', 4);
    shape(c, 'M-11 -26 L0 -13 L11 -26', '#ffc445', '#724421', 2);
    c.restore();
  }
  snapshot(pose: number): Promise<Blob> {
    this.shots = pose;
    this.paint(true);
    const still = document.createElement('canvas');
    still.width = Math.min(this.canvas.width, 1920);
    still.height = Math.round((this.canvas.height * still.width) / this.canvas.width);
    still.getContext('2d')!.drawImage(this.canvas, 0, 0, still.width, still.height);
    this.paint();
    return new Promise((resolve, reject) =>
      still.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('snapshot failed'))), 'image/webp', 0.94),
    );
  }
}
