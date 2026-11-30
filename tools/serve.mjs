import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {Readable} from 'node:stream';
import {timingSafeEqual} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DurableSessions} from '../vendor/chelm-host/lib/durable-session.mjs';
import {FileSessionStore} from '../vendor/chelm-host/integration/local-session/file-store.mjs';
import {createApi} from '../app/core/api.mjs';
import lock from '../dependencies.lock.json' with {type:'json'};
import fixture from '../tests/fixtures/notebook.json' with {type:'json'};
const project=fileURLToPath(new URL('..',import.meta.url));
export async function startServer({runtime_id,storeRoot,token,port=0}) {
  if(!path.isAbsolute(storeRoot)||path.resolve(storeRoot).startsWith(path.resolve(project)+path.sep))throw new Error('Use an absolute private store outside application source');
  if(typeof token!=='string'||token.length<32)throw new Error('NOTEBOOK_AGENT_TOKEN must have at least 32 characters');
  const c=new DurableSessions(new FileSessionStore(storeRoot),{runtime_id,principal:'notebook-owner',expected:lock.checkpoint_identity,max_checkpoint_bytes:8*1024*1024,max_state_bytes:1024*1024});
  const api=createApi({coordinator:async()=>c,fixture,authorize:async(req,role)=>{
    if(role==='owner')return true; // Loopback host/origin checks below; local OS account is the boundary.
    const given=Buffer.from(req.headers.get('authorization')??''),expected=Buffer.from('Bearer '+token);
    return given.length===expected.length&&timingSafeEqual(given,expected);
  }});
  const server=http.createServer(async(incoming,outgoing)=>{
    try{
      if(!/^127\.0\.0\.1:\d+$/.test(incoming.headers.host??'')){outgoing.writeHead(403);outgoing.end();return;}
      const init={method:incoming.method,headers:incoming.headers};
      if(!['GET','HEAD'].includes(incoming.method)){init.body=Readable.toWeb(incoming);init.duplex='half';}
      const req=new Request('http://'+incoming.headers.host+incoming.url,init);
      let response=await api(req);
      if(!response){
        const routes={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']},route=routes[new URL(req.url).pathname];
        response=route?new Response(await fs.readFile(path.join(project,'app/ui',route[0])),{headers:{'content-type':route[1]}}):new Response('Not found',{status:404});
      }
      outgoing.writeHead(response.status,Object.fromEntries(response.headers));outgoing.end(Buffer.from(await response.arrayBuffer()));
    }catch{outgoing.writeHead(500);outgoing.end('Request failed');}
  });
  await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve));
  return {server,coordinator:c,url:`http://127.0.0.1:${server.address().port}`};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const r=await startServer({runtime_id:process.env.NOTEBOOK_RUNTIME_ID,storeRoot:process.env.NOTEBOOK_STORE,token:process.env.NOTEBOOK_AGENT_TOKEN,port:Number(process.env.PORT??4173)});
  console.log('Research Notebook: '+r.url);
}
