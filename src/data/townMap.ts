/** Positions refer to the original illustrations. All navigation uses paw positions. */
export const WIDTH = 1672;
export const HEIGHT = 941;
export type Point = { x: number; y: number };
export const point = (x: number, y: number): Point => ({ x, y });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const regions = ['rain', 'creek', 'forest', 'plaza', 'harbor', 'hill', 'orchard'] as const;
export type Region = (typeof regions)[number];
export type Icon =
  | 'map'
  | 'shirt'
  | 'book'
  | 'camera'
  | 'settings'
  | 'boot'
  | 'butterfly'
  | 'letter'
  | 'bread'
  | 'flower'
  | 'berry'
  | 'apple'
  | 'shell'
  | 'fish'
  | 'ice'
  | 'star'
  | 'balloon';
export const residents = {
  bear: '面包师胖丁',
  bunny: '花匠兔米米',
  cat: '邮差阿橘',
  otter: '水獭阿圆',
  fox: '果农小栗',
  gull: '海鸥船长',
  squirrel: '松鼠灯灯',
  sheep: '画家卷卷',
  duck: '鸭鸭队长',
};
export type Friend = keyof typeof residents;

export type Game =
  | 'splash'
  | 'timing'
  | 'order'
  | 'echo'
  | 'match'
  | 'wires'
  | 'catch'
  | 'fish'
  | 'mail'
  | 'paint'
  | 'hunt'
  | 'balance'
  | 'bakery'
  | 'bouquet';
function place<const R extends Region, const G extends Game>(
  region: R,
  name: string,
  verb: string,
  game: G,
  friend: Friend,
  icon: Icon,
  x: number,
  y: number,
  pinX: number,
  pinY: number,
  rx: number,
  ry: number,
  greeting: string,
) {
  return { region, name, verb, game, friend, icon, at: point(x, y), pin: point(pinX, pinY), rx, ry, greeting };
}

/** at = where to stand, pin = the actual object on the painting, rx/ry = hit ellipse. */
export const places = {
  puddle: place(
    'rain',
    '跳跳水洼',
    '踩水洼',
    'splash',
    'duck',
    'boot',
    857,
    710,
    510,
    710,
    110,
    54,
    '小鸭子们在等一场水花游行。',
  ),
  bakery: place(
    'rain',
    '麦香面包店',
    '烤面包',
    'bakery',
    'bear',
    'bread',
    727,
    471,
    650,
    280,
    206,
    180,
    '最后一盘牛角包就交给你了，外皮金黄时最香！',
  ),
  florist: place(
    'rain',
    '雏菊花店',
    '扎花束',
    'bouquet',
    'bunny',
    'flower',
    1220,
    566,
    1324,
    353,
    220,
    177,
    '前三枝照花笺来，第四枝和丝带就听你的啦。',
  ),
  bridge: place(
    'rain',
    '月牙小桥',
    '敲桥铃',
    'echo',
    'duck',
    'star',
    260,
    378,
    224,
    352,
    167,
    82,
    '桥下有回声，跟着水滴唱一遍听听？',
  ),

  mill: place(
    'creek',
    '水车小屋',
    '接水渠',
    'wires',
    'otter',
    'star',
    331,
    647,
    186,
    278,
    236,
    166,
    '水车停了，帮我把溪水引到下游的小花田。',
  ),
  pier: place(
    'creek',
    '垂钓栈桥',
    '钓小鱼',
    'fish',
    'otter',
    'fish',
    1100,
    480,
    1075,
    362,
    134,
    118,
    '今天的鱼儿喜欢试探。先看浮漂，沉下去才咬钩哦。',
  ),
  boat: place(
    'creek',
    '小木船',
    '装船',
    'balance',
    'otter',
    'apple',
    883,
    585,
    773,
    409,
    115,
    76,
    '给船头配点货物，别让小船翘起来了。',
  ),

  tree: place(
    'forest',
    '松果树屋',
    '找对子',
    'match',
    'squirrel',
    'book',
    531,
    547,
    434,
    323,
    189,
    175,
    '树洞里藏着两份一模一样的宝贝，帮我把它们配好对。',
  ),
  lights: place(
    'forest',
    '萤火池',
    '点亮萤火',
    'hunt',
    'squirrel',
    'star',
    574,
    679,
    295,
    773,
    209,
    95,
    '你看，池塘边藏着几盏会飞的小灯。',
  ),
  camp: place(
    'forest',
    '星光营地',
    '烤苹果',
    'timing',
    'squirrel',
    'apple',
    1306,
    430,
    1340,
    282,
    161,
    112,
    '木柴在噼啪唱歌。别让果皮烤焦啦。',
  ),

  post: place(
    'plaza',
    '钟楼邮局',
    '寄明信片',
    'mail',
    'cat',
    'letter',
    1230,
    584,
    1254,
    377,
    192,
    163,
    '每一封信都会带来一段旅行。选一张邮票，盖好戳再出发吧。',
  ),
  books: place(
    'plaza',
    '风铃书屋',
    '翻画册',
    'match',
    'cat',
    'book',
    379,
    464,
    495,
    259,
    207,
    122,
    '有几页插画掉出来了，你能记住它们的位置吗？',
  ),
  fountain: place(
    'plaza',
    '郁金香喷泉',
    '奏水琴',
    'echo',
    'bunny',
    'flower',
    903,
    644,
    551,
    565,
    256,
    154,
    '水珠落在不同的花瓣上，会唱出不同的音符。',
  ),

  cart: place(
    'harbor',
    '冰淇淋车',
    '叠冰淇淋',
    'order',
    'gull',
    'ice',
    375,
    486,
    282,
    268,
    158,
    137,
    '这是去灯塔的船票？哦，是冰淇淋的订单呀。',
  ),
  beacon: place(
    'harbor',
    '白帆灯塔',
    '接通灯光',
    'wires',
    'gull',
    'star',
    1101,
    493,
    1336,
    313,
    197,
    158,
    '潮水要涨了，接好灯塔的线路，让小船看见回家的路。',
  ),
  beach: place(
    'harbor',
    '贝壳浅滩',
    '拾贝壳',
    'hunt',
    'gull',
    'shell',
    1149,
    728,
    1232,
    777,
    157,
    79,
    '潮水把礼物藏在细沙里了，留意那些闪闪的贝壳。',
  ),

  windmill: place(
    'hill',
    '小麦风车',
    '称麦子',
    'balance',
    'sheep',
    'bread',
    453,
    596,
    368,
    310,
    181,
    186,
    '给胖丁送一袋小麦吧。天平平了，分量就刚好。',
  ),
  easel: place(
    'hill',
    '向日葵画架',
    '涂颜色',
    'paint',
    'sheep',
    'flower',
    1179,
    695,
    1451,
    710,
    132,
    150,
    '我画了线稿，剩下的颜色就交给你！',
  ),
  balloon: place(
    'hill',
    '彩虹热气球',
    '放飞气球',
    'timing',
    'sheep',
    'balloon',
    1271,
    543,
    1406,
    294,
    166,
    159,
    '风停的一瞬间拉三下绳子，我们去另一片街区兜风。',
  ),

  stall: place(
    'orchard',
    '莓果小摊',
    '调果酱',
    'order',
    'fox',
    'berry',
    570,
    557,
    487,
    319,
    239,
    146,
    '把果子按顺序放进锅里，熬一瓶雨后的甜味。',
  ),
  apple: place(
    'orchard',
    '苹果树',
    '接苹果',
    'catch',
    'fox',
    'apple',
    1136,
    518,
    1310,
    262,
    246,
    169,
    '起风啦，拿好篮子，别让熟透的苹果砸在头上！',
  ),
  picnic: place(
    'orchard',
    '野餐草坪',
    '摆野餐篮',
    'balance',
    'bunny',
    'bread',
    400,
    683,
    247,
    812,
    183,
    88,
    '大家要去野餐。两边的篮子装得一样重，挑起来才轻松。',
  ),
} as const;
export type PoiId = keyof typeof places;
export const poiIds = Object.keys(places) as PoiId[];
export const spotsIn = (region: Region) => poiIds.filter((id) => places[id].region === region);

/** Standing position and activity each neighbor is watching. Keep their feet off the player's target. */
export const hosts: Record<Region, [PoiId, number, number]> = {
  rain: ['bakery', 581, 517],
  forest: ['tree', 670, 523],
  creek: ['pier', 991, 555],
  plaza: ['post', 1367, 597],
  harbor: ['cart', 505, 417],
  orchard: ['stall', 723, 490],
  hill: ['easel', 1309, 728],
};

export const localTips: Record<Region, { greeting: string; clue: string; after: string }> = {
  rain: {
    greeting: '我的鼻子能分出早晨和傍晚的面包，你呢？',
    clue: '花店的绿叶垂到屋檐下，有一簇叶子正闪着光。',
    after: '还记得我们烤的那盘牛角包吗？最后一只留给了小鸭子。',
  },
  creek: {
    greeting: '嘘，水底有个爱咬钩又爱松口的小家伙。',
    clue: '去看水车屋右边的绣球花，粉色花瓣旁边藏着几片特别的叶子。',
    after: '上回那条鱼又游来了。我认得它尾巴上的亮点。',
  },
  forest: {
    greeting: '我给星星留了一个树洞。天亮了，它们就钻进去睡觉。',
    clue: '从木桥往右看，蘑菇和小花的中间有一点绿光。',
    after: '我在树屋的门背后，悄悄给你量了身高。耳朵也算在里面。',
  },
  plaza: {
    greeting: '今天的信有面包味、海风味，还有一封闻起来像松果。',
    clue: '书店屋顶右边的那棵树，叶子间藏着一份小幸运。',
    after: '我正给下一封信挑邮票呢。每送完一封，记得回来找我。',
  },
  harbor: {
    greeting: '我去海上看了一圈。今天最蓝的浪花，已经停在岸边了。',
    clue: '找一找灯塔旁边的大铁锚。石缝里也能长出小惊喜。',
    after: '刚才那艘船说，多亏你来帮忙，它才赶上今天的晚饭。',
  },
  hill: {
    greeting: '风把我的颜料吹到了花田里，你看那一片黄！',
    clue: '风车门口放着花盆和浇水壶。找找它们之间的小叶子。',
    after: '画架上那朵向日葵是你画的。想换颜色，随时都可以。',
  },
  orchard: {
    greeting: '今天的苹果是脆的，草莓是软的。你猜我最爱哪一个？',
    clue: '看右手边的草莓田，红果子里藏着一枚绿色的小印章。',
    after: '果酱瓶子昨天排成了一条长队，大家都想尝尝你做的那瓶。',
  },
};

export type Gate = { to: Region; at: Point; arrow: 'left' | 'right' | 'up' | 'down' };
const gate = (to: Region, x: number, y: number, arrow: Gate['arrow']): Gate => ({ to, at: point(x, y), arrow });
type Shape = number[];
type District = {
  name: string;
  entry: Point;
  map: Point;
  clover: Point;
  gates: Gate[];
  walk: Shape[];
  holes?: Shape[];
  glints: number[][];
  puddles: number[][];
};

export const town: Record<Region, District> = {
  rain: {
    name: '雨后花街',
    entry: point(871, 710),
    map: point(49, 56),
    clover: point(1484, 297),
    gates: [
      gate('creek', 103, 472, 'left'),
      gate('plaza', 1133, 214, 'up'),
      gate('harbor', 1556, 628, 'right'),
      gate('orchard', 317, 808, 'down'),
      gate('hill', 1063, 838, 'down'),
    ],
    walk: [
      [
        68, 462, 168, 373, 238, 334, 330, 328, 397, 354, 468, 447, 540, 514, 721, 445, 852, 380, 1096, 179,
        1183, 179, 1186, 238, 1062, 411, 1071, 446, 1157, 514, 1440, 651, 1600, 532, 1600, 653, 1418, 754, 1230,
        802, 1140, 861, 1024, 861, 763, 751, 696, 755, 407, 864, 221, 864, 189, 795, 357, 603, 423, 517, 435,
        470, 383, 419, 313, 401, 234, 413, 119, 503, 68, 523,
      ],
    ],
    glints: [
      [313, 110, 46, 85],
      [267, 583, 46, 52],
      [110, 703, 54, 50],
    ],
    puddles: [
      [511, 711, 77],
      [852, 711, 59],
      [1180, 659, 76],
      [1261, 739, 51],
      [690, 501, 51],
    ],
  },
  creek: {
    name: '柳溪河畔',
    entry: point(843, 689),
    map: point(16, 59),
    clover: point(563, 272),
    gates: [
      gate('rain', 1554, 439, 'right'),
      gate('forest', 112, 539, 'left'),
      gate('orchard', 352, 812, 'down'),
    ],
    walk: [
      [
        69, 479, 178, 568, 359, 606, 516, 606, 811, 551, 1039, 512, 1347, 469, 1506, 403, 1602, 307, 1602, 442,
        1500, 603, 1090, 791, 1017, 859, 934, 859, 739, 765, 579, 763, 458, 807, 394, 862, 280, 862, 305, 788,
        231, 724, 72, 638,
      ],
      [1016, 443, 1104, 418, 1226, 504, 1089, 561],
    ],
    glints: [
      [637, 349, 78, 97],
      [846, 202, 156, 84],
      [1312, 286, 112, 56],
      [357, 524, 76, 23],
      [853, 477, 117, 19],
    ],
    puddles: [],
  },
  forest: {
    name: '萤火森林',
    entry: point(875, 693),
    map: point(19, 27),
    clover: point(1083, 259),
    gates: [gate('creek', 1307, 830, 'down'), gate('plaza', 1551, 518, 'right')],
    walk: [
      [
        132, 559, 419, 552, 540, 505, 853, 506, 1193, 458, 1367, 381, 1425, 406, 1352, 518, 1599, 474, 1599,
        516, 1442, 595, 1360, 678, 1407, 738, 1570, 823, 1590, 859, 1077, 859, 909, 804, 593, 760, 488, 679,
        278, 625, 130, 604,
      ],
    ],
    glints: [
      [875, 226, 57, 35],
      [1006, 414, 48, 31],
      [299, 765, 134, 53],
    ],
    puddles: [
      [601, 551, 73],
      [850, 713, 57],
      [1210, 665, 85],
      [1280, 737, 54],
    ],
  },
  plaza: {
    name: '钟楼广场',
    entry: point(1022, 702),
    map: point(57, 30),
    clover: point(783, 223),
    gates: [
      gate('forest', 103, 520, 'left'),
      gate('harbor', 1546, 659, 'right'),
      gate('rain', 974, 833, 'down'),
    ],
    walk: [
      [
        69, 419, 226, 450, 504, 422, 751, 390, 858, 337, 966, 284, 1008, 327, 960, 457, 996, 504, 1338, 584,
        1599, 611, 1599, 663, 1327, 798, 1120, 860, 848, 860, 664, 830, 499, 849, 265, 861, 221, 757, 89, 635,
        69, 582,
      ],
    ],
    holes: [
      [
        202, 616, 264, 536, 409, 494, 511, 481, 676, 487, 800, 529, 870, 590, 897, 651, 862, 713, 746, 760, 530,
        784, 340, 750, 237, 690,
      ],
    ],
    glints: [
      [581, 578, 169, 18],
      [578, 525, 100, 37],
    ],
    puddles: [
      [262, 482, 46],
      [725, 424, 53],
      [1276, 598, 64],
      [1003, 737, 65],
    ],
  },
  harbor: {
    name: '海盐码头',
    entry: point(685, 610),
    map: point(83, 47),
    clover: point(1309, 437),
    gates: [gate('rain', 104, 528, 'left'), gate('plaza', 574, 362, 'up'), gate('hill', 1108, 839, 'down')],
    walk: [
      [
        65, 509, 177, 458, 393, 420, 482, 374, 504, 302, 704, 361, 842, 399, 938, 458, 1095, 487, 1172, 464,
        1124, 542, 1044, 637, 1027, 691, 1087, 785, 1250, 871, 944, 870, 786, 797, 486, 759, 246, 674, 98, 602,
      ],
      [924, 697, 1156, 646, 1210, 661, 1388, 801, 1514, 860, 1315, 870, 1016, 797],
    ],
    glints: [
      [908, 116, 163, 110],
      [617, 170, 71, 54],
      [1444, 669, 156, 83],
      [1554, 126, 74, 86],
    ],
    puddles: [
      [191, 480, 58],
      [391, 432, 55],
      [513, 691, 76],
      [973, 573, 74],
    ],
  },
  hill: {
    name: '风车花坡',
    entry: point(855, 670),
    map: point(73, 88),
    clover: point(491, 441),
    gates: [
      gate('rain', 1024, 251, 'up'),
      gate('orchard', 116, 609, 'left'),
      gate('harbor', 1480, 552, 'right'),
    ],
    walk: [
      [
        70, 553, 342, 603, 448, 564, 594, 494, 754, 429, 820, 363, 909, 322, 1039, 180, 1113, 180, 1045, 310,
        1019, 379, 1054, 421, 1250, 504, 1510, 529, 1492, 567, 1360, 561, 1218, 696, 1035, 810, 1109, 864, 977,
        864, 866, 811, 583, 751, 345, 739, 161, 680, 70, 646,
      ],
    ],
    glints: [],
    puddles: [
      [427, 715, 68],
      [823, 710, 71],
      [648, 517, 56],
      [1134, 661, 78],
    ],
  },
  orchard: {
    name: '莓果农庄',
    entry: point(856, 668),
    map: point(19, 87),
    clover: point(1387, 559),
    gates: [gate('rain', 921, 237, 'up'), gate('creek', 137, 428, 'left'), gate('hill', 1525, 439, 'right')],
    walk: [
      [
        69, 353, 228, 450, 356, 524, 448, 518, 644, 480, 791, 424, 859, 317, 882, 178, 963, 179, 982, 405, 1039,
        459, 1208, 480, 1426, 442, 1590, 376, 1591, 431, 1379, 505, 1305, 563, 1348, 624, 1505, 691, 1498, 736,
        1236, 758, 1022, 846, 926, 846, 733, 767, 522, 759, 304, 695, 307, 617, 164, 493, 69, 431,
      ],
    ],
    glints: [],
    puddles: [
      [500, 699, 74],
      [700, 505, 50],
      [854, 710, 55],
      [1166, 664, 85],
      [1272, 740, 60],
    ],
  },
};
