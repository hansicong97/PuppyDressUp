import type { GameState } from '../data/content';
import type { PoiId, Region } from '../data/townMap';
import type { World } from '../game/world';
import type { Sounds } from '../game/audio';

export const $ = <E extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<E>(selector)!;
export const all = <E extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<E>(selector));
export function click(selector: string, fn: (button: HTMLButtonElement) => void, root: ParentNode = document) {
  for (const button of all<HTMLButtonElement>(selector, root)) button.onclick = () => fn(button);
}

export interface App {
  state: GameState;
  world: World;
  audio: Sounds;
  panel: Panels;
  save: () => void;
  notice: (text: string) => void;
  visit: (region: Region, spot?: PoiId, viaGate?: boolean) => void;
  open: (view: View) => void;
  complete: (poi: PoiId) => void;
}
export type View =
  'closet' | 'map' | 'diary' | 'settings' | 'photo' | 'album' | 'mail' | 'profile' | 'festival';

export class Panels {
  readonly sheet = $<HTMLDialogElement>('#sheet');
  private life = new AbortController();
  private back?: () => void;
  private previous: HTMLElement | null = null;
  get active() {
    return this.sheet.open;
  }
  get signal() {
    return this.life.signal;
  }
  get toast() {
    return $('#toast');
  }
  constructor(
    private pause: () => void,
    private resume: () => void,
  ) {
    this.sheet.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.leave();
    });
    this.sheet.addEventListener('click', (e) => {
      if (e.target === this.sheet || (e.target as HTMLElement).closest('[data-close]')) this.leave();
    });
  }
  show(title: string, style: string, body: string, back?: () => void) {
    this.life.abort();
    this.life = new AbortController();
    this.back = back;
    if (!this.active) {
      this.previous = document.activeElement as HTMLElement;
      this.pause();
    }
    const toast = this.toast;
    toast.classList.remove('visible');
    this.sheet.className = style;
    this.sheet.innerHTML =
      '<section class="page"><header class="page-title"><h2 id="sheet-title"></h2><button class="close" aria-label="关闭" data-close>×</button></header>' +
      body +
      '</section>';
    this.sheet.append(toast);
    $('#sheet-title').textContent = title;
    if (!this.active) this.sheet.showModal();
    this.sheet.scrollTop = 0;
    $('.close', this.sheet).focus({ preventScroll: true });
    return this.life.signal;
  }
  leave() {
    if (this.back) this.back();
    else this.close();
  }
  close() {
    if (!this.active) return;
    this.life.abort();
    this.back = undefined;
    document.body.append(this.toast);
    this.sheet.close();
    this.sheet.replaceChildren();
    this.resume();
    if (this.previous?.isConnected) this.previous.focus({ preventScroll: true });
    else $('#town').focus({ preventScroll: true });
  }
  onExit(fn: () => void) {
    this.life.signal.addEventListener('abort', fn, { once: true });
  }
  delay(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    this.onExit(() => clearTimeout(id));
  }
  animate(fn: (time: number, dt: number) => void) {
    let last = performance.now();
    const signal = this.signal;
    const tick = (time: number) => {
      if (signal.aborted) return;
      fn(time / 1000, Math.min(0.06, Math.max(0, (time - last) / 1000)));
      last = time;
      if (!signal.aborted) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
