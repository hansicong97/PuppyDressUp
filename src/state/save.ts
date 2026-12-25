import {
  initialState,
  letters,
  slots,
  wardrobe,
  ribbons,
  stems,
  stampDesigns,
  type CharacterId,
  type Flower,
  type GameState,
  type Outfit,
  type Postage,
  type RecordEntry,
} from '../data/content';
import { eventFor } from '../data/events';
import { poiIds, regions, type PoiId, type Region } from '../data/townMap';

export const SAVE_VERSION = 3;
export const SAVE_KEY = 'puppy-dress-up-save-v3';
export const LEGACY_SAVE_KEYS = ['puppy-dress-up-save-v2', 'puppy-dress-up-save-v1'];

type Raw = Record<string, unknown>;
const obj = (x: unknown): Raw => (typeof x === 'object' && x !== null ? (x as Raw) : {});
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const dog = (x: unknown): CharacterId => (x === 'xiaojimao' ? 'xiaojimao' : 'xiaobai');
function valid<T extends string>(input: unknown, allowed: readonly T[]): T[] {
  return [...new Set(list(input).filter((v): v is T => allowed.includes(v as T)))];
}

function cleanLook(value: unknown, fallback: Outfit, stamps: number) {
  const input = obj(value);
  const result = { ...fallback };
  for (const slot of slots) {
    const item = wardrobe.find((i) => i.id === input[slot] && i.category === slot && i.stamps <= stamps);
    if (item) result[slot] = item.id;
  }
  return result;
}

export function normalizeGameState(value: unknown): GameState {
  const raw = obj(value);
  const state = initialState();
  state.character = dog(raw.character);
  state.stamps = valid<PoiId>(raw.stamps, poiIds);
  const previousLook = cleanLook(raw.outfit, state.looks[state.character], 0);
  const found = new Set<string>();
  for (const row of list(raw.discoveries)) {
    const legacy = typeof row === 'string';
    const entry = obj(row);
    const key = legacy ? row : entry.id;
    if (typeof key !== 'string') continue;
    const event = eventFor(key);
    // Old releases saved text-only photo tokens. Preserve the diary note without fabricating a photo.
    const id = event?.id ?? (/^(town-photo|photo-\d+|old-photo)$/.test(key) ? 'old-photo' : '');
    if (!id || found.has(id)) continue;
    found.add(id);
    if (legacy && event && !state.stamps.includes(event.poi)) state.stamps.push(event.poi);
    const who = legacy ? state.character : dog(entry.who);
    state.discoveries.push({
      id,
      who,
      look: legacy ? previousLook : cleanLook(entry.look, state.looks[who], poiIds.length),
      when: typeof entry.when === 'number' && entry.when >= 0 && entry.when < 8.64e15 ? entry.when : 0,
    });
  }
  for (const who of ['xiaobai', 'xiaojimao'] as const) {
    const look = obj(raw.looks)[who] ?? (who === state.character ? raw.outfit : undefined);
    state.looks[who] = cleanLook(look, state.looks[who], state.stamps.length);
  }
  state.favorites = list(raw.favorites)
    .filter((v) => !!v && typeof v === 'object')
    .slice(0, 6)
    .map((item) => cleanLook(item, state.looks[state.character], state.stamps.length));
  if (regions.includes(raw.region as Region)) state.region = raw.region as Region;
  state.visited = valid([...list(raw.visited), state.region], regions);
  state.clovers = valid(raw.clovers, regions);
  const colors = list(raw.painting).filter(
    (v): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v),
  );
  if (colors.length === 9) state.painting = colors;
  const bouquet = obj(raw.bouquet);
  const blooms = list(bouquet.flowers);
  if (
    blooms.length === 4 &&
    blooms.every((v): v is Flower => stems.includes(v as Flower)) &&
    typeof bouquet.ribbon === 'number' &&
    Number.isInteger(bouquet.ribbon) &&
    ribbons[bouquet.ribbon]
  ) {
    state.bouquet = { flowers: [...blooms], ribbon: bouquet.ribbon };
  }
  if (typeof raw.letter === 'number' && Number.isInteger(raw.letter)) {
    state.letter = Math.max(0, Math.min(raw.letter, letters.length));
  }
  state.carrying = raw.carrying === true && state.letter < letters.length;
  state.postage = list(raw.postage)
    .slice(0, state.letter + Number(state.carrying))
    .map((value) => (stampDesigns.includes(value as Postage) ? (value as Postage) : 'flower'));
  state.sound = raw.sound !== false;
  state.music = typeof raw.music === 'boolean' ? raw.music : state.sound;
  state.calm = raw.calm === true;
  state.signs = raw.signs !== false;
  state.butterfly = raw.butterfly !== false;
  state.ducks = raw.ducks !== false;
  state.zoom = typeof raw.zoom === 'number' && raw.zoom >= 1 && raw.zoom <= 1.65 ? raw.zoom : 1;
  return state;
}

export function loadGameState(): GameState {
  for (const key of [SAVE_KEY, ...LEGACY_SAVE_KEYS]) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (![1, 2, SAVE_VERSION].includes(parsed?.version) || !parsed.state) continue;
      const state = normalizeGameState(parsed.state);
      if (key !== SAVE_KEY) saveGameState(state);
      return state;
    } catch {
      /* A corrupt entry must not prevent trying an earlier save. */
    }
  }
  const state = initialState();
  state.calm =
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return state;
}

export function saveGameState(state: GameState) {
  try {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ version: SAVE_VERSION, savedAt: new Date().toISOString(), state }),
    );
    return true;
  } catch {
    return false;
  }
}

export function remember(state: GameState, id: string) {
  if (state.discoveries.some((e) => e.id === id)) return false;
  const record: RecordEntry = {
    id,
    who: state.character,
    look: { ...state.looks[state.character] },
    when: Date.now(),
  };
  state.discoveries.push(record);
  return true;
}
