import fs from 'node:fs/promises';
import {build} from 'esbuild';
await fs.mkdir('dist/server',{recursive:true});
const assets={};
for(const [file,type,url] of [['index.html','text/html; charset=utf-8','/'],['app.js','text/javascript; charset=utf-8','/app.js'],['style.css','text/css; charset=utf-8','/style.css']])
  assets[url]={body:await fs.readFile('app/ui/'+file,'utf8'),type};
await fs.writeFile('dist/assets.mjs','export const assets='+JSON.stringify(assets)+';\n');
await build({entryPoints:['sites/worker.mjs'],bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js',minify:false});
console.log('Built Worker and embedded UI; runtime data and credentials excluded.');
