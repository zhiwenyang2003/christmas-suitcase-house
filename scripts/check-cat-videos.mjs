import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catVideoConfig} from '../config/catVideoConfig.js';
import {mountCatVideoPanel} from '../src/catVideoPanel.js';

const videos=[];
class FakeElement{
  constructor(){this.events=new Map();this.attributes={};this.hidden=false;this.textContent=''}
  addEventListener(type,listener){this.events.set(type,listener)}
  removeEventListener(type){this.events.delete(type)}
  setAttribute(key,value){this.attributes[key]=value}
  removeAttribute(key){delete this.attributes[key];if(key==='src')this.src=''}
  emit(type){this.events.get(type)?.()}
  append(child){this.child=child}
  pause(){this.paused=true}
  load(){this.loadCount=(this.loadCount||0)+1}
  play(){this.playCount=(this.playCount||0)+1;return Promise.resolve()}
  remove(){this.removed=true}
}
globalThis.document={createElement(tag){assert.equal(tag,'video');const node=new FakeElement();videos.push(node);return node}};
const cover=new FakeElement(),screen=new FakeElement(),status=new FakeElement(),poster=new FakeElement();
const buttons=catVideoConfig.map(clip=>Object.assign(new FakeElement(),{dataset:{catVideo:clip.id}}));
const container={innerHTML:'',querySelector(selector){return {'.cat-video-cover':cover,'.cat-video-screen':screen,'.cat-video-status':status,'.cat-current-poster':poster}[selector]},querySelectorAll(){return buttons}};
for(const clip of catVideoConfig){assert.ok(fs.existsSync('public'+clip.file));assert.ok(fs.existsSync('public'+clip.poster))}
const cleanup=mountCatVideoPanel(container);
assert.equal(videos.length,0,'opening a card must not create or fetch a video');
for(let i=0;i<buttons.length;i++){
  const previous=videos.at(-1);buttons[i].emit('click');
  const video=videos.at(-1);assert.equal(video.src,catVideoConfig[i].file);
  assert.equal(video.poster,catVideoConfig[i].poster);assert.equal(poster.src,catVideoConfig[i].poster);
  assert.equal(video.autoplay,false);assert.equal(video.preload,'none');assert.equal(video.loop,false);assert.equal(video.playCount,1);
  if(previous){assert.equal(previous.paused,true);assert.equal(previous.removed,true);assert.equal(previous.src,'')}
  video.emit('playing');assert.equal(cover.hidden,true);assert.ok(status.textContent.includes(catVideoConfig[i].label));
  video.emit('ended');assert.ok(status.textContent.includes('重看'));
}
const last=videos.at(-1);cleanup();assert.equal(last.paused,true);assert.equal(last.src,'');assert.equal(last.removed,true);
const before=videos.length;buttons[0].emit('click');assert.equal(videos.length,before,'disposed cards must not keep button listeners');
console.log(`Verified ${buttons.length} cat clips: no initial media load, click-only playback, switch cleanup, end state and disposal.`);
