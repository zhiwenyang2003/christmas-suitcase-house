// 视频只会在用户点击对应按钮后读取。新增视频时，按同样格式在这里追加。
import {publicAsset} from './publicAsset.js';
export const catVideoConfig = [
  {id:'pet',label:'摸摸小猫',file:publicAsset('/videos/摸摸小猫.mp4'),poster:publicAsset('/images/cat-posters/pet.png')},
  {id:'stretch',label:'伸个懒腰',file:publicAsset('/videos/伸懒腰.mp4'),poster:publicAsset('/images/cat-posters/stretch.png')},
  {id:'feed',label:'吃猫粮啦',file:publicAsset('/videos/吃猫粮.mp4'),poster:publicAsset('/images/cat-posters/feed.png')},
  {id:'hat',label:'戴上圣诞帽',file:publicAsset('/videos/给小猫戴上圣诞帽.mp4'),poster:publicAsset('/images/cat-posters/hat.png')},
  {id:'rest',label:'休息一会儿',file:publicAsset('/videos/休息.mp4'),poster:publicAsset('/images/cat-posters/rest.png')}
];
