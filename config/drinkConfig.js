// 每项的 customImage 可填 /images/xxx.png；留空时使用内置 SVG 图层。
export const drinkConfig = {
  storageKey: 'christmas-house-drink-v1',
  default: {cup:'cream',base:'cocoa',topping:'marshmallow',garnish:'candyCane'},
  groups: [
    {key:'cup',label:'选杯子',options:[
      {id:'plaid',label:'圣诞红格纹',color:'#a73d41',customImage:null},
      {id:'cream',label:'奶油白胖胖杯',color:'#f3e6cf',customImage:null},
      {id:'glass',label:'透明玻璃杯',color:'#ddebe5',customImage:null}
    ]},
    {key:'base',label:'选热饮基底',options:[
      {id:'cocoa',label:'浓醇热可可',color:'#5C3317',customImage:null},
      {id:'mulledWine',label:'香料热红酒',color:'#8B1E2B',customImage:null},
      {id:'matcha',label:'暖冬抹茶拿铁',color:'#7E9F5E',customImage:null},
      {id:'caramel',label:'焦糖烤奶',color:'#C99663',customImage:null}
    ]},
    {key:'topping',label:'选顶层配料',options:[
      {id:'cream',label:'挤花奶油山',name:'云朵奶油',customImage:null},
      {id:'marshmallow',label:'胖胖棉花糖',name:'棉花糖',customImage:null},
      {id:'latteArt',label:'奶泡拉花',name:'心动奶泡',customImage:null},
      {id:'orange',label:'香橙切片',name:'暖阳香橙',customImage:null}
    ]},
    {key:'garnish',label:'选圣诞灵魂装饰',options:[
      {id:'candyCane',label:'红白拐杖糖',name:'拐杖糖的圣诞',customImage:null},
      {id:'gingerbread',label:'迷你姜饼人',name:'姜饼小屋',customImage:null},
      {id:'cinnamon',label:'肉桂棒与八角',name:'肉桂微醺',customImage:null},
      {id:'rosemary',label:'迷迭香与红莓',name:'森林迷迭香',customImage:null}
    ]}
  ],
  fortunes: [
    '今夜风雪很大，喝完这杯就别烦恼啦。',
    '热量归圣诞老人，快乐归你。',
    '愿你总有热饮可捧，也有人可想。',
    '今天的你，值得一朵额外的奶油。',
    '让烦恼在杯沿停一停，温暖正在路上。',
    '没有特别的理由，也可以好好宠爱自己。',
    '把冬天调甜一点，把心事放轻一点。',
    '愿那些小小的盼望，都慢慢长成好消息。',
    '今晚的好运，是一口温热和一个好梦。',
    '为每个认真生活的日子，干一杯热可可。'
  ]
};

export function normalizeDrink(value){
  return Object.fromEntries(drinkConfig.groups.map(g=>[g.key,g.options.some(o=>o.id===value?.[g.key])?value[g.key]:drinkConfig.default[g.key]]));
}
export function drinkOption(key,id){return drinkConfig.groups.find(g=>g.key===key).options.find(o=>o.id===id)}
export function randomDrink(random=Math.random){return Object.fromEntries(drinkConfig.groups.map(g=>[g.key,g.options[Math.floor(random()*g.options.length)].id]))}
export function describeDrink(value){
  const s=normalizeDrink(value);
  const hash=Object.values(s).join('|').split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0);
  return {name:`${drinkOption('garnish',s.garnish).name}·${drinkOption('topping',s.topping).name}·${drinkOption('base',s.base).label}`,fortune:drinkConfig.fortunes[hash%drinkConfig.fortunes.length]};
}
export function readDrink(storage=globalThis.localStorage){try{return normalizeDrink(JSON.parse(storage.getItem(drinkConfig.storageKey)))}catch{return {...drinkConfig.default}}}
export function saveDrink(value,storage=globalThis.localStorage){const s=normalizeDrink(value);try{storage.setItem(drinkConfig.storageKey,JSON.stringify(s));return true}catch{return false}}
