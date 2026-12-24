import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {catVideoConfig} from '../config/catVideoConfig.js';
const ffmpeg=process.argv[2]||'ffmpeg';
fs.mkdirSync('public/images/cat-posters',{recursive:true});
for(const clip of catVideoConfig){
  const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i','public'+clip.file,'-frames:v','1','-vf','scale=640:-1','public'+clip.poster],{encoding:'utf8',windowsHide:true});
  if(result.error)throw result.error;if(result.status!==0)throw Error(result.stderr);
  console.log(clip.poster);
}
