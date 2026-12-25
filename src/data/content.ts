import type { PoiId, Region } from './townMap';

export const characters = {
  xiaobai: { name: '小白', mood: '喜欢踩水，遇事总要冲在前面。' },
  xiaojimao: { name: '小鸡毛', mood: '走得慢一点，能发现藏起来的小花。' },
};
export type CharacterId = keyof typeof characters;
export const categories = { hat: '头饰', top: '上衣', shoes: '鞋子' };
export type Category = keyof typeof categories;
export const slots = Object.keys(categories) as Category[];
export type WardrobeItem = { id: string; category: Category; label: string; effect: string; stamps: number };
export type Outfit = Record<Category, string>;

export const wardrobe: WardrobeItem[] = [
  { id: 'daisy', category: 'hat', label: '小雏菊帽', effect: '在花店会遇见蝴蝶', stamps: 0 },
  { id: 'berry', category: 'hat', label: '草莓帽', effect: '果酱摊主的最爱', stamps: 0 },
  { id: 'none', category: 'hat', label: '摘下帽子', effect: '让风吹吹耳朵', stamps: 0 },
  { id: 'straw', category: 'hat', label: '麦穗草帽', effect: '苹果树下的好帮手', stamps: 3 },
  { id: 'beret', category: 'hat', label: '画家贝雷帽', effect: '画架上的小秘密', stamps: 10 },
  { id: 'crown', category: 'hat', label: '星光花冠', effect: '去搭乘热气球吧', stamps: 21 },

  { id: 'raincoat', category: 'top', label: '黄色雨衣', effect: '让小桥闪闪发亮', stamps: 0 },
  { id: 'tee', category: 'top', label: '海盐条纹衫', effect: '冰淇淋多加一球', stamps: 0 },
  { id: 'apron', category: 'top', label: '面包围裙', effect: '面包师正在招帮手', stamps: 0 },
  { id: 'sailor', category: 'top', label: '水手服', effect: '小鱼会来打招呼', stamps: 5 },
  { id: 'cape', category: 'top', label: '松果斗篷', effect: '在森林点亮萤火', stamps: 13 },

  { id: 'duck-boots', category: 'shoes', label: '鸭鸭雨靴', effect: '水洼边的小鸭会跟着你', stamps: 0 },
  { id: 'cloth', category: 'shoes', label: '小布鞋', effect: '轻轻走进风铃书屋', stamps: 0 },
  { id: 'berry-boots', category: 'shoes', label: '莓莓雨鞋', effect: '野餐时留下红脚印', stamps: 0 },
  { id: 'sea-boots', category: 'shoes', label: '海浪靴', effect: '浅滩藏着蓝色贝壳', stamps: 7 },
  { id: 'moon-boots', category: 'shoes', label: '月光鞋', effect: '喷泉的星光伴奏', stamps: 16 },
];
export const defaultOutfit = (): Outfit => ({ hat: 'daisy', top: 'raincoat', shoes: 'duck-boots' });
export const itemFor = (id: string) => wardrobe.find((item) => item.id === id)!;
export const lookName = (look: Outfit) => slots.map((k) => itemFor(look[k]).label).join('、');
export const sameLook = (a: Outfit, b: Outfit) => slots.every((k) => a[k] === b[k]);

export type RecordEntry = { id: string; who: CharacterId; look: Outfit; when: number };
export const flowers = { daisy: '雏菊', tulip: '郁金香', hydrangea: '绣球', sunflower: '向日葵' };
export type Flower = keyof typeof flowers;
export const stems = Object.keys(flowers) as Flower[];
export const ribbons = ['珊瑚红', '薄荷绿', '晴空蓝'];
export type Bouquet = { flowers: Flower[]; ribbon: number };
export const stampDesigns = ['flower', 'star', 'boot'] as const;
export type Postage = (typeof stampDesigns)[number];
export type GameState = {
  character: CharacterId;
  looks: Record<CharacterId, Outfit>;
  favorites: Outfit[];
  discoveries: RecordEntry[];
  stamps: PoiId[];
  region: Region;
  visited: Region[];
  clovers: Region[];
  painting: string[];
  bouquet?: Bouquet;
  postage: Postage[];
  letter: number;
  carrying: boolean;
  sound: boolean;
  music: boolean;
  calm: boolean;
  signs: boolean;
  butterfly: boolean;
  ducks: boolean;
  zoom: number;
};
export const initialState = (): GameState => ({
  character: 'xiaobai',
  looks: { xiaobai: defaultOutfit(), xiaojimao: { hat: 'berry', top: 'tee', shoes: 'berry-boots' } },
  favorites: [],
  discoveries: [],
  stamps: [],
  region: 'rain',
  visited: ['rain'],
  clovers: [],
  letter: 0,
  carrying: false,
  painting: [],
  postage: [],
  sound: true,
  music: true,
  calm: false,
  signs: true,
  butterfly: true,
  ducks: true,
  zoom: 1,
});
export const currentLook = (state: GameState) => state.looks[state.character];

/** Postmarks only count when the requested activity has been completed with a letter in hand. */
export const letters: { target: PoiId; body: string; reply: string }[] = [
  {
    target: 'bakery',
    body: '胖丁，明天野餐的牛角包，要留一只像月牙的。',
    reply: '我烤了两个，一个留给送信的小狗。',
  },
  {
    target: 'pier',
    body: '阿圆，听说你钓到了一颗星星，可以借我看看吗？',
    reply: '是月亮的倒影呀。你带回去一片亮晶晶的鱼鳞吧！',
  },
  {
    target: 'tree',
    body: '灯灯，今晚能不能留一盏小灯？有人要走夜路。',
    reply: '我把整棵树都点亮啦！路过记得敲门。',
  },
  {
    target: 'stall',
    body: '小栗，能把第一颗草莓做成果酱吗？我想留住这个夏天。',
    reply: '尝尝这瓶，里头还有一滴晴天的味道。',
  },
  { target: 'beach', body: '船长，海边有没有一只会唱歌的贝壳？', reply: '凑在耳边，它会把浪花的歌唱给你听。' },
  {
    target: 'easel',
    body: '卷卷，请把一路送信的朋友，画在最美的地方。',
    reply: '画里有风，有花，还有一只跑遍全镇的小狗。',
  },
];
