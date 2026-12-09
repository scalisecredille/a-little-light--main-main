import {mkdir,cp,rm,readdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));process.chdir(root);
await mkdir('vendor/hands',{recursive:true});
await cp('node_modules/@mediapipe/hands','vendor/hands',{recursive:true});
await rm('dist',{recursive:true,force:true});await mkdir('dist');
for(const name of ['index.html','css','js','vendor','assets','_headers','LICENSES.md'])await cp(name,'dist/'+name,{recursive:true,filter:src=>!src.includes('assets/reference')});
async function sizes(dir){for(const name of await readdir(dir)){const p=path.join(dir,name),s=await stat(p);if(s.isDirectory())await sizes(p);else if(s.size>25*1024*1024)throw new Error('Cloudflare 单文件超过 25 MiB: '+p);}}
await sizes('dist');console.log('Built dist/ — ready for Cloudflare Pages. All files < 25 MiB.');
