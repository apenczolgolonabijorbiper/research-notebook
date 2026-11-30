import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {startServer} from '../tools/serve.mjs';
const run=promisify(execFile),cli=path.resolve('vendor/chelm-host/bin/chelm.mjs'),harness=path.resolve('vendor/golem-harness');
test('official packages: durable save, lost response recovery, fresh restore, intake replay and reset fencing', {timeout:60000},async()=>{
 const root=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'rn-sandbox-')),runtime=path.join(root,'sandbox','runtime'),restored=path.join(root,'sandbox','restored');
 let server;const token=crypto.randomUUID()+crypto.randomUUID();let env={...process.env,CHELM_SESSION_TOKEN:token};
 const host=async(dir,words,input={})=>{
   const inputPath=path.join(root,'input-'+crypto.randomUUID()+'.json');await fs.writeFile(inputPath,JSON.stringify(input));
   try{const r=await run(process.execPath,[cli,...words,'--runtime',dir,'--input',inputPath],{env,maxBuffer:16*1024*1024,timeout:30000});return JSON.parse(r.stdout);}finally{await fs.rm(inputPath);}
 };
 try{
  const initialized=await host(runtime,['init','--harness',harness,'--sandbox']);
  const started=await startServer({runtime_id:initialized.runtime_id,storeRoot:path.join(root,'store'),token});server=started.server;env.CHELM_SESSION_URL=started.url+'/chelm-session';
  await host(runtime,['session','initialize']);
  await host(runtime,['session','connect'],{session_id:'original'});
  const enqueue=body=>fetch(started.url+'/api/requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  // Empty settled runtime tests transport mechanics; no research or inference is fabricated.
  const saved=await host(runtime,['session','save'],{submission_id:'save-1',request_ids:[],projection:{schema_version:1,mode:'live',studies:[]}});
  assert.equal(saved.state,'durably-saved');
  const recovered=await host(runtime,['session','recover'],{generation:1,submission_id:'save-1'});assert.equal(recovered.sha256,saved.receipt.sha256);
  await host(runtime,['session','stop']);
  await fs.rm(runtime,{recursive:true,force:true}); // Prove restoration cannot use the original disk.
  await host(restored,['session','connect','--apply','--harness',harness],{session_id:'fresh'});
  const status=await host(restored,['status']);assert.equal(status.runtime_id,initialized.runtime_id);
  assert.equal((await enqueue({request_id:'new-input',generation:1,study_id:'study-2',kind:'research',question:'Arrived after publication'})).status,200);
  const durable=await host(restored,['session','status']);assert.equal(durable.pending.length,1);assert.equal(durable.pending[0].request_id,'new-input');
  const reset={generation:1,reset_id:'test-reset',confirmation:'RESET NOTEBOOK'};
  assert.equal((await fetch(started.url+'/api/reset',{method:'POST',body:JSON.stringify(reset)})).status,200);
  await assert.rejects(host(restored,['session','renew']));
  const old=await host(restored,['session','reset','--apply'],{reset_id:'test-reset'});assert.equal(old.local_cleanup,'confirmed');
  const after=await host(restored,['session','status']);assert.equal(after.generation,2);assert.equal(after.head,null);assert.equal(after.pending.length,0);assert.equal(after.cleanup_pending,false);
 }finally{if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}await fs.rm(root,{recursive:true,force:true});}
});
