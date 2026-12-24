// 单位沿用建模单位：箱体总宽约 12.7，前后总深约 10，高约 9.6。
// x 左右，y 上下，z 前后；z 越大越靠近观众。修改后刷新网页。
export const lightingConfig = {
  deskLamp:{
    color:'#ffcf81',dayIntensity:2.1,nightIntensity:4.2,
    distance:3.4, // 书桌宽约 2 个局部单位；光照不会在桌面边缘突然截断
    angle:1.24,penumbra:.95,decay:2,
    target:[.42,-.02,.15] // 相对台灯，向书桌中央偏右照射
  },
  exterior: {
    background: '#fff4dd', // 明亮淡黄色页面背景，不照亮室内。
    fillIntensity: 1.7,   // 只照皮箱外壳的柔光强度。
  },
  studyAreaLight: {
    color: '#ffd68b', // 光的颜色：越接近白色越中性，偏橙色更暖。
    intensity: 2,   // 亮度：调大更亮，建议 0.8–2.5。
    width: 12,       // 希望照亮的区域宽度；现在是柔边光束，不会投出矩形边框。
    height: 10,      // 希望照亮的区域深度；与 width 中较大者决定光束张角。
    position: [0, 6.1, 1.3], // [左右 x, 高度 y, 前后 z]；须高于上层地板 y≈3.1。
  },
  frontAreaLight: {
    color: '#ffe4c6', // 正前方暖光颜色。
    intensity: 1.1, // 亮度；0 为关灯，建议 0.5–1.8。
    width: 12, // 希望照亮的区域宽度；箱体宽约 12.7。
    height: 5, // 希望照亮的区域深度；与 width 中较大者决定光束张角。
    position: [0, 7.7, 7.6], // 光源位置 [x,y,z]：在箱子前上方。
    target: [0, 3.1, 0], // 朝向上层地板中心，光线向箱内且向下。
  },
  lowerFloorAreaLight: {
    color: '#ffe7c8', // 下层地板上方暖光颜色。
    intensity: 1.05, // 建议 0.5–1.8。
    width: 12, // 希望照亮的区域宽度；下层箱体宽约 12.7。
    height: 5.6, // 希望照亮的区域深度；下层箱体前后内深约 5.6。
    position: [0, 2.65, 4.3], // 位于下层地板 y≈0.69 和上层地板 y≈3.08 之间。
    target: [0, 0.69, 4.3], // 正对下层地板，绝不朝向观众。
  },
  // 四个红框各一盏柔边局部补光。
  // width/height 是希望覆盖的区域尺寸；增大较大的那个值，光照范围更广。
  zoneAreaLights: {
    sofa: {
      color: '#ffe188', intensity: 2.5, width: 8, height: 3,
      position: [-3.35, 7, 1.1], target: [-3.35, 3.7, .45],
    },
    treeStudy: {
      color: '#ffe188', intensity: 2.5, width: 7, height: 3,
      position: [1.9, 7, 1.05], target: [1.9, 4.0, -.15],
    },
    dining: {
      color: '#ffe188', intensity: 2.5, width: 7, height: 4,
      position: [-3.3, 4, 4.45], target: [-3.3, 1.38, 4.55],
    },
    lounge: {
      color: '#ffe188', intensity: 2.5, width: 7, height: 3.5,
      position: [3.8, 4, 4.9], target: [3.8, .78, 4.9],
    },
  },
  // 两盏只照上半箱体米色墙面的柔边暖光，不会叠加照亮家具。
  // width/height 中较大的值决定光束范围；intensity 决定墙面亮度。
  wallWashLights: {
    left: {
      color: '#ffe188', intensity: 5, width: 7.5, height: 6.0,
      position: [-2.8, 7.1, .8], target: [-5.74, 5.7, -.2],
    },
    right: {
      color: '#ffe188', intensity: 5, width: 7.5, height: 6.0,
      // 书桌、书架和毛毡板所在的是 x≈5.77 的右侧壁，不是 z≈-2 的后墙。
      position: [2.8, 7.1, .8], target: [5.74, 5.7, -.2],
    },
  },
  // 两处地板局部暖光：圣诞树根部、楼梯下端。各自朝向地板。
  floorAccentLights: {
    treeBase: {
      color: '#ffe188', intensity: 2.5, width: 2.4, height: 2.0,
      position: [1.65, 5.35, .72], target: [1.65, 3.12, -.15],
    },
    stairsFoot: {
      color: '#ffe188', intensity: 2.5, width: 2.5, height: 2.2,
      position: [0, 2.48, 5.0], target: [0, .72, 5.0],
    },
  },
  // 轻微全屋反弹光，以及上下箱体接缝内的暖光。强度可以分别调整。
  interiorBounce: {
    skyColor: '#fff2df', groundColor: '#8c6d53', intensity: .24,
    gapColor: '#ffe1b9', gapIntensity: 1.6, gapDistance: 4.5,
  },
};
