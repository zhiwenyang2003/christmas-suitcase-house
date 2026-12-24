import {catVideoConfig} from '../config/catVideoConfig.js';

// No <video src>, <source> or preload request is created before the first click.
export function mountCatVideoPanel(container){
  container.innerHTML=`<div class="cat-video-stage"><div class="cat-video-cover"><img class="cat-current-poster" src="${catVideoConfig[0].poster}" alt="${catVideoConfig[0].label}视频首帧"><span>选一个小动作，陪小猫待一会儿。</span></div><div class="cat-video-screen" hidden></div></div><div class="cat-video-actions">${catVideoConfig.map(clip=>`<button type="button" class="choice" data-cat-video="${clip.id}" aria-pressed="false"><img src="${clip.poster}" alt="" loading="lazy"><span>${clip.label}</span></button>`).join('')}</div><p class="cat-video-status" role="status" aria-live="polite">点击下方封面或文字，小猫才会开始行动。</p>`;
  const cover=container.querySelector('.cat-video-cover');
  const screen=container.querySelector('.cat-video-screen');
  const status=container.querySelector('.cat-video-status');
  let current=null,disposed=false,request=0;
  function stopCurrent(){
    if(!current)return;
    current.pause();current.removeAttribute('src');current.load();current.remove();current=null;
  }
  const listeners=[];
  for(const button of container.querySelectorAll('[data-cat-video]')){
    const handler=()=>{
      if(disposed)return;
      const clip=catVideoConfig.find(item=>item.id===button.dataset.catVideo);
      const thisRequest=++request;
      stopCurrent();
      const poster=container.querySelector('.cat-current-poster');poster.src=clip.poster;poster.alt=`${clip.label}视频首帧`;cover.hidden=false;screen.hidden=true;
      container.querySelectorAll('[data-cat-video]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      const video=document.createElement('video');
      current=video;video.preload='none';video.controls=true;video.playsInline=true;video.loop=false;video.autoplay=false;
      video.poster=clip.poster;
      video.setAttribute('aria-label',clip.label);
      video.addEventListener('playing',()=>{if(!disposed&&thisRequest===request){status.textContent=`正在播放：${clip.label}`;cover.hidden=true;screen.hidden=false;}});
      video.addEventListener('waiting',()=>{if(!disposed&&thisRequest===request)status.textContent=`正在准备：${clip.label}…`});
      video.addEventListener('ended',()=>{if(!disposed&&thisRequest===request)status.textContent=`${clip.label}结束啦，再点同一个按钮可以重看。`});
      video.addEventListener('error',()=>{if(!disposed&&thisRequest===request){status.textContent=`这段视频暂时无法播放，请再点「${clip.label}」重试。`;cover.hidden=false;screen.hidden=true;}});
      screen.append(video);
      status.textContent=`正在准备：${clip.label}…`;
      // Source assignment and play happen synchronously inside the explicit button click.
      video.src=clip.file;
      video.load();
      const promise=video.play();
      promise?.catch(()=>{
        if(disposed||thisRequest!==request)return;
        if(video.error)return;
        cover.hidden=true;screen.hidden=false;
        status.textContent=`请点视频中的播放键，开始「${clip.label}」。`;
      });
    };
    button.addEventListener('click',handler);listeners.push([button,handler]);
  }
  return ()=>{disposed=true;request++;for(const [button,handler] of listeners)button.removeEventListener('click',handler);stopCurrent();};
}
