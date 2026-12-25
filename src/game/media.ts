import { type Icon, type Friend, type Region } from '../data/townMap';
import { type Flower } from '../data/content';

export const workshops = ['bakery', 'florist', 'post'] as const;
export type Workshop = (typeof workshops)[number];
export type Sticker =
  | Icon
  | Friend
  | Flower
  | 'dough'
  | 'flat'
  | 'slice'
  | 'rolling'
  | 'raw'
  | 'golden'
  | 'mitt'
  | 'seal'
  | 'ribbon'
  | 'wrap'
  | 'vase';
declare global {
  interface Window {
    puppyArt?: Record<string, string>;
  }
}
const source = (file: string) => window.puppyArt?.[file] ?? './assets/' + file + '.webp';
export const art = (key: Region | Workshop | 'atlas' | 'home' | 'festival') => source('town/' + key);
export const asset = (key: Sticker) => source('stickers/' + key);
export const sticker = (key: Sticker) =>
  '<img draggable="false" alt="" class="sticker" src="' + asset(key) + '">';
const loaded = new Map<string, HTMLImageElement>();

export function picture(path: string) {
  let image = loaded.get(path);
  if (!image) {
    image = new Image();
    image.src = path;
    image.onerror = () => loaded.delete(path);
    loaded.set(path, image);
  }
  return image;
}
export async function background(key: Region) {
  const scene = picture(art(key));
  await scene.decode();
  return scene;
}
