import {drinkConfig,drinkOption,readDrink,saveDrink,randomDrink,describeDrink} from '../config/drinkConfig.js';
import {drinkPreviewSvg,drinkLayers} from './drinkPreview.js';

export function mountDrinkPanel(container,{onPreview,onServed,onStorageError=()=>{}}){
  let committed=readDrink(),draft={...committed};
  container.innerHTML=`<div class="drink-workshop"><section class="drink-preview" aria-label="热饮成品预览"><div class="drink-preview-halo"></div><div id="drink-art-container">${drinkPreviewSvg(draft)}</div><p class="drink-preview-caption">一点甜，一点暖，调一杯你的圣诞。</p><div id="drink-result" class="drink-coaster" aria-live="polite" hidden></div></section><section class="drink-options" aria-label="自由组合热饮">${drinkConfig.groups.map((g,i)=>`<fieldset class="drink-option-group"><legend><span>0${i+1}</span> ${g.label}</legend><div class="drink-option-list">${g.options.map(o=>`<button type="button" class="drink-option" data-group="${g.key}" data-option="${o.id}" aria-pressed="${draft[g.key]===o.id}">${o.color?`<i style="--swatch:${o.color}" aria-hidden="true"></i>`:''}${o.label}</button>`).join('')}</div></fieldset>`).join('')}</section></div><div class="drink-bottom"><span>杯中的小小仪式感</span><div><button type="button" class="choice" id="drink-random">随机特调</button><button type="button" class="action" id="drink-serve">端上茶几</button></div></div>`;
  const result=container.querySelector('#drink-result');
  function update(key){
    container.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(draft[b.dataset.group]===b.dataset.option)));
    const layers=drinkLayers(draft),changed=key==='cup'?[0,2]:key==='base'?[0]:key==='topping'?[1]:key==='garnish'?[3]:[0,1,2,3];
    for(const index of changed){const layer=container.querySelector(`[data-drink-layer="${index+1}"]`);layer.innerHTML=layers[index];if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)layer.animate([{transform:'scale(.94)'},{transform:'scale(1.035)'},{transform:'scale(1)'}],{duration:360,easing:'cubic-bezier(.2,.7,.3,1)'})}
    result.hidden=true;onPreview({...draft});
  }
  container.querySelectorAll('[data-group]').forEach(button=>button.addEventListener('click',()=>{draft[button.dataset.group]=button.dataset.option;update(button.dataset.group)}));
  container.querySelector('#drink-random').onclick=()=>{draft=randomDrink();update()};
  container.querySelector('#drink-serve').onclick=()=>{
    committed={...draft};const {name,fortune}=describeDrink(draft);
    result.replaceChildren();
    const label=document.createElement('small');label.textContent='你的圣诞专属特调';const title=document.createElement('h3');title.textContent=name;const note=document.createElement('p');note.textContent=fortune;result.append(label,title,note);result.hidden=false;
    if(!saveDrink(committed))onStorageError();onPreview({...committed});onServed?.({...committed});
    result.scrollIntoView({block:'nearest',behavior:'smooth'});
  };
  onPreview({...draft});
  return ()=>onPreview({...committed});
}
