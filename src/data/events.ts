import type { CharacterId, Outfit } from './content';
import { places, type PoiId } from './townMap';

export type Story = {
  id: string;
  poi: PoiId;
  title: string;
  text: string;
  outfit?: Partial<Outfit>;
  who?: CharacterId;
};

const defaults: Record<PoiId, [string, string, string]> = {
  puddle: ['puddle-reflection', '雨后的水洼', '踩碎了一片蓝天，等了一会儿，云又自己拼好了。'],
  bakery: ['bread-smell', '刚出炉的香味', '牛角包在烤盘上轻轻地咔哒一声，像打了个哈欠。'],
  florist: ['flower-shop', '花店门口的小花', '米米替花束系了蝴蝶结。回家的路上，一直有花香跟着。'],
  bridge: ['bridge-echo', '小桥边的回声', '桥下的水把脚步声变成了另一种声音，像有人在很远的地方打招呼。'],
  mill: ['mill-flow', '水车又转了', '最后一段水渠接上的时候，花田里的小叶子全都抬起了头。'],
  pier: ['first-fish', '尾巴上的小彩虹', '小鱼在水面上甩了一下尾巴。我松开爪子，把彩虹还给了溪水。'],
  boat: ['steady', '稳稳当当', '小船不再左摇右摆。阿圆让我们坐在船头，数水里路过的云。'],
  tree: ['walnuts', '两颗松果', '树洞里什么都有两份。灯灯说，另一份是给来敲门的朋友的。'],
  lights: ['glow', '一闪一闪', '我跟着萤火虫走过小池塘。原来星星也会在草叶上休息。'],
  camp: ['fireside', '夜色里的烤苹果', '咬开微微发皱的果皮，甜味一直暖到尾巴尖。'],
  post: ['postmark', '一枚爪印邮戳', '阿橘把我的爪印盖在邮票旁边，说这是小镇新来的小邮差。'],
  books: ['little-book', '散步的书页', '把散开的插画一页页配好，书里的冒险终于有了结尾。'],
  fountain: ['tulip', '喷泉小合奏', '敲完最后一个音符，郁金香喷出一朵透明的小花。'],
  cart: ['ice-cream', '夏天叠得高高的', '小心翼翼叠了一个冰淇淋塔。要在它融化前吃掉夏天。'],
  beacon: ['harbor-light', '归家的光', '灯亮起来了。远处有一面小小的帆，朝我们慢慢靠近。'],
  beach: ['shells', '听见了海', '捡了一口袋贝壳，走一步口袋里就响起一阵小小的潮声。'],
  windmill: ['flour', '风里的麦香', '卷卷把面粉分成两袋。风吹过来，鼻头上也落了一点白。'],
  easel: ['sunflowers', '我的向日葵', '画完最后一片花瓣，田里的向日葵好像也转过来看我了。'],
  balloon: ['balloon-trip', '云上的小镇', '气球升起来，房子变成了积木，小溪细得像一条亮丝带。'],
  stall: ['jam', '果酱里的午后', '果酱装瓶，拧上盖子。把今天的太阳也一起收藏了。'],
  apple: ['harvest', '风把苹果吹落了', '篮子里装满了红苹果，最大的一颗留给树下等了很久的朋友。'],
  picnic: ['picnic-mat', '小小野餐会', '两个篮子刚刚一样重。我们坐在树荫下，吃了好多三明治。'],
};
const special: Story[] = [
  {
    id: 'duck-flower',
    poi: 'puddle',
    outfit: { hat: 'daisy', shoes: 'duck-boots' },
    title: '小鸭子头上的花瓣',
    text: '雏菊帽引来一只蝴蝶，小鸭子们排成了一朵会走路的小花。',
  },
  {
    id: 'duck-parade',
    poi: 'puddle',
    outfit: { shoes: 'duck-boots' },
    title: '鞋子交到了朋友',
    text: '鸭鸭雨靴踩出三声嘎嘎，身后立刻多了三双橘色的小脚丫。',
  },
  {
    id: 'butterfly-guest',
    poi: 'florist',
    outfit: { hat: 'daisy' },
    title: '蝴蝶来做客',
    text: '蝴蝶在帽檐上停了一会儿，米米说这是今天最轻的客人。',
  },
  {
    id: 'bread-helper',
    poi: 'bakery',
    outfit: { top: 'apron' },
    title: '今天是面包小帮手',
    text: '穿着围裙，给第一个牛角包盖下了圆圆的爪印。胖丁说，这就是今天的招牌。',
  },
  {
    id: 'shining-bridge',
    poi: 'bridge',
    outfit: { top: 'raincoat' },
    title: '小桥上的亮晶晶',
    text: '雨衣上的水珠亮了一下，小桥下面也亮了一下。是河里的小狗在跟我打招呼。',
  },
  {
    id: 'read-soft',
    poi: 'books',
    outfit: { shoes: 'cloth' },
    title: '没有脚步声的客人',
    text: '布鞋轻轻踏过木地板，躺在书页上的一只小飞蛾还在睡觉。',
  },
  {
    id: 'picnic-prints',
    poi: 'picnic',
    outfit: { shoes: 'berry-boots' },
    title: '会走路的草莓',
    text: '莓莓雨鞋在草地上印出一串红脚印。米米差点把它们收进了果篮。',
  },
  {
    id: 'double-berry',
    poi: 'stall',
    outfit: { hat: 'berry' },
    title: '最大的那颗草莓',
    text: '小栗指着我的草莓帽笑起来，还给它系了一条果酱瓶的丝带。',
  },
  {
    id: 'extra-scoop',
    poi: 'cart',
    outfit: { top: 'tee' },
    title: '海盐味的条纹',
    text: '船长看了看我的蓝白条纹衫，多加了一球咸咸的海盐冰淇淋。',
  },
  {
    id: 'hat-basket',
    poi: 'apple',
    outfit: { hat: 'straw' },
    title: '草帽小篮子',
    text: '有一颗苹果没接住，正好掉进了翻过来的草帽。',
  },
  {
    id: 'friend-fish',
    poi: 'pier',
    outfit: { top: 'sailor' },
    title: '小小领航员',
    text: '看到水手领，小鱼一路摇着尾巴，把我们送回了栈桥。',
  },
  {
    id: 'sea-gem',
    poi: 'beach',
    outfit: { shoes: 'sea-boots' },
    title: '潮水的回礼',
    text: '海浪退下以后，靴子边上留下了一枚蓝色的贝壳。',
  },
  {
    id: 'portrait',
    poi: 'easel',
    outfit: { hat: 'beret' },
    title: '画家与模特',
    text: '我画向日葵，卷卷画戴着贝雷帽的我。两张画都很像太阳。',
  },
  {
    id: 'forest-lights',
    poi: 'lights',
    outfit: { top: 'cape' },
    title: '会发光的斗篷',
    text: '萤火虫沿着斗篷缝了一圈闪烁的金边。',
  },
  {
    id: 'moon-dance',
    poi: 'fountain',
    outfit: { shoes: 'moon-boots' },
    title: '月亮也来跳舞',
    text: '月光鞋跟着喷泉踩出一串银亮的星星。',
  },
  {
    id: 'crown-town',
    poi: 'balloon',
    outfit: { hat: 'crown' },
    title: '送给全镇的星光',
    text: '气球飞过七个街区，我摘下一颗帽子上的星，向每位老朋友挥了挥手。',
  },
  {
    id: 'loud-camp',
    poi: 'camp',
    who: 'xiaobai',
    title: '噼啪一声',
    text: '小白凑近篝火听苹果唱歌，被火星吓了一跳，尾巴却还在摇。',
  },
  {
    id: 'gentle-boat',
    poi: 'boat',
    who: 'xiaojimao',
    title: '留一个小座位',
    text: '小鸡毛在船上特意留了一个位置，等那只走得最慢的小鸭。',
  },
];
export const stories: Story[] = [
  ...special,
  ...Object.entries(defaults).map(([key, [id, title, text]]) => ({
    poi: key as PoiId,
    id,
    title,
    text,
  })),
];
export const eventFor = (id: string) => stories.find((event) => event.id === id);
export const storiesAt = (poi: PoiId) => stories.filter((event) => event.poi === poi);

export function resolveEvent(poi: PoiId, outfit: Outfit, who: CharacterId): Story {
  // The first match wins. Multi-item outfits precede individual items.
  return storiesAt(poi).find(
    (event) =>
      (!event.who || event.who === who) &&
      Object.entries(event.outfit ?? {}).every(([key, value]) => outfit[key as keyof Outfit] === value),
  )!;
}

export function activityHint(id: PoiId, look: Outfit, who: CharacterId) {
  const event = resolveEvent(id, look, who);
  return event.outfit ? '这身穿搭会触发特别故事' : event.who ? '有一段专属回忆' : places[id].name;
}
