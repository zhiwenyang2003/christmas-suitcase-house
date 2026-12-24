import {performanceConfig} from '../config/performanceConfig.js';

// Don't decode and build all large GLBs in the same task. Give the UI a frame
// before the next load, and keep parallel transfers bounded.
const queue=[];
let active=0,started=false,completed=0,requested=0;
const listeners=new Set();
function report(){for(const callback of listeners)callback({active,pending:queue.length,completed,requested})}
export function observeModelLoading(callback){listeners.add(callback);report();return ()=>listeners.delete(callback)}
function pump(){
  while(started&&active<performanceConfig.modelConcurrency&&queue.length){
    const item=queue.shift();active++;report();
    Promise.resolve().then(item.task).then(item.resolve,item.reject).finally(()=>{
      active--;completed++;report();setTimeout(pump,32);
    });
  }
}
export function scheduleModel(task){requested++;const promise=new Promise((resolve,reject)=>queue.push({task,resolve,reject}));report();pump();return promise}
export function startModelLoading(){started=true;pump()}
export function modelsAreSettled(){return started&&active===0&&queue.length===0}
