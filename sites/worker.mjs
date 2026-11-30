import {DurableSessions} from '../vendor/chelm-host/lib/durable-session.mjs';
import {D1R2SessionStore} from '../vendor/chelm-host/integration/local-session/d1-r2-store.mjs';
import {createApi} from '../app/core/api.mjs';
import lock from '../dependencies.lock.json' with {type:'json'};
import fixture from '../tests/fixtures/notebook.json' with {type:'json'};
import {assets} from '../dist/assets.mjs';
const secureHeaders = {
  'x-content-type-options':'nosniff','referrer-policy':'no-referrer',
  'content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com",
  'cache-control':'no-store'
};
async function constantEqual(a,b) {
  if (!a || !b) return false;
  const digest=async v=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
  const [x,y]=await Promise.all([digest(a),digest(b)]);let difference=0;
  for(let i=0;i<x.length;i++) difference|=x[i]^y[i];return difference===0;
}
export default {async fetch(req,env) {
  const api=createApi({
    coordinator:async()=>new DurableSessions(new D1R2SessionStore(env.DB,env.BUCKET),{
      runtime_id:env.NOTEBOOK_RUNTIME_ID,principal:'notebook-owner',expected:lock.checkpoint_identity,
      max_checkpoint_bytes:8*1024*1024,max_state_bytes:1024*1024
    }),
    authorize:async(r,role)=>{
      if(role==='agent') return env.NOTEBOOK_AGENT_TOKEN?.length>=32 && await constantEqual(r.headers.get('authorization'),'Bearer '+env.NOTEBOOK_AGENT_TOKEN);
      const id=r.headers.get('oai-authenticated-user-id');
      // Private deployment boundary must be preserved. An explicit owner binding also supports shared deployments.
      return !!id && (env.NOTEBOOK_OWNER_ID ? id===env.NOTEBOOK_OWNER_ID : env.NOTEBOOK_OWNER_PRIVATE==='true');
    },fixture
  });
  const result=await api(req); if(result) return result;
  const p=new URL(req.url).pathname;
  if(req.method!=='GET'||!Object.hasOwn(assets,p))return new Response('Not found',{status:404});
  const a=assets[p];return new Response(a.body,{headers:{...secureHeaders,'content-type':a.type}});
}};
