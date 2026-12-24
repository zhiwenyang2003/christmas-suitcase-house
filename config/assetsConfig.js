// 后续所有个性化素材都在这里替换。路径相对于 public/，例如 /models/cat.glb。
import {publicAsset} from './publicAsset.js';
function pbr(name, tileSize, color = '#ffffff') {
  const folder = publicAsset(`/materials/${name}`);
  return { color: `${folder}/color.jpg`, normal: `${folder}/normal.png`, arm: `${folder}/arm.jpg`, tileSize, tint: color };
}

export const assetsConfig = {
  wallPaintColor: '#ffe7B7', // 上半箱体米色墙面；改这里的颜色后刷新网页。
  // 可选室内 HDRI：把 .hdr 放在 public/images/，填 /images/xxx.hdr；留空时使用内置摄影棚 IBL。
  environmentHDRI: null,
  // 可选 PBR 贴图组：文件放 public/materials/，路径从 /materials/ 开始。
  // color = Base Color/Albedo；normal = Normal(OpenGL)；roughness = Roughness；metalness = Metalness。
  // 填 null 时使用现有程序化材质。真实照片级皮革、木纹和布纹建议提供这些贴图。
  materials: {
    leather: { ...pbr('brown_leather', [.94, .94]), albedoLift: 1.22 }, // 皮革亮度：1 为原贴图；调大更浅。
    wood: { color: null, normal: null, roughness: null },
    fabric: pbr('rough_linen', [.64, .64], '#6e9faf'),
    armchair: pbr('rough_linen', [.64, .64], '#6e9faf'),
    floor: { color:publicAsset('/materials/wood_floor/color.jpg'), arm:publicAsset('/materials/wood_floor/arm.jpg'), tileSize:[4.35,4.35] },
    study: pbr('oak_wood_planks',[2,2]),
    dining: { color:publicAsset('/materials/wood_table_worn/color.jpg'), arm:publicAsset('/materials/wood_table_worn/arm.jpg'), tileSize:[2,2] },
    pine: pbr('coated_pine', [2.5, 2.5]),
    teak: pbr('teak_veneer', [1.9, 1.9]),
    stairs: pbr('rosewood_veneer1', [2.2, 2.2]),
    brick: { color:publicAsset('/materials/brick_wall_09/color.jpg'), arm:publicAsset('/materials/brick_wall_09/arm.jpg'), tileSize:[4.8,4.2] },
    brass: { color: null, normal: null, roughness: null, metalness: null }
  },
  models: {
    blackCat: publicAsset('/models/black-cat.glb'),
    pillows: publicAsset('/models/pillows.glb'),
    christmasTree: publicAsset('/models/christmas-tree.glb'),
    fireplace: publicAsset('/models/fireplace.glb'),
    coffeeTable: publicAsset('/models/coffee-table.glb'),
    books: publicAsset('/models/books.glb'),
    diningSet: publicAsset('/models/dining-set.glb'),
    evergreen: publicAsset('/models/evergreen.glb'),
    guitar: null, // 替换为 /models/guitar.glb
    glowingDecor: [null, null, null, null] // 可依次放 4 个 /models/*.glb
  },
  photos: Array.from({length:7},(_,i)=>publicAsset(`/images/photo-${i+1}.jpg`)),
  photoHeaderNote: '心里想起来点幸福的事，原来瞬间即永恒呀。\n摘自番茄2026年9月2日嗖嗖空间',
  dishes: Array.from({length:9},(_,i)=>({color:'#bd6b3c',image:publicAsset(`/images/dish-${i+1}.png`)})),
  foodBlessing: '和食物建立更稳定更健康的关系！',
  gift: {
    message: '如果不能一起过圣诞节，那希望我们都要幸福。\n摘自番茄2025年11月28日嗖嗖空间',
    image: publicAsset('/images/gift.jpg')
  },
  audio: { catPurr: null }, // 替换为 /audio/purr.mp3
  winterWindow: publicAsset('/images/winter-window.png') // 雪景参考图；也可替换成你喜欢的窗外照片
};
