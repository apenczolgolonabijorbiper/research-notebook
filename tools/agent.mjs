// Narrow local handoff. Inference uses the vendor worker contracts; no automatic model calls.
import fs from 'node:fs/promises';
import {chelm,intakeCapture} from '../app/adapters/chelm.mjs';
import {capture,request} from '../app/core/contracts.mjs';
import {verifyHostProjection} from '../app/adapters/host-projection.mjs';
const [op,inputFile]=process.argv.slice(2),runtime=process.env.NOTEBOOK_RUNTIME;
if(!runtime)throw new Error('Set NOTEBOOK_RUNTIME to an absolute private runtime path');
let result;
if(op==='status')result=await chelm(runtime,'session','status');
else if(op==='intake'){
  const input=JSON.parse(await fs.readFile(inputFile,'utf8'));
  const source=await capture(input.capture);
  if(process.env.CHELM_SESSION_URL){
    const parsed=request({request_id:input.request_id,generation:input.generation,study_id:input.study_id,kind:'evidence',question:input.question??'Analyze added evidence',capture:source});
    const {request_id,generation,...payload}=parsed;
    await chelm(runtime,'session','intake',{request_id,generation,payload});
  }
  result=await intakeCapture(runtime,input.study_id,source);
}else if(op==='save'){
  const input=JSON.parse(await fs.readFile(inputFile,'utf8'));await verifyHostProjection(runtime,input.projection);
  result=await chelm(runtime,'session','save',input);
}else throw new Error('Usage: node tools/agent.mjs status|intake|save [input.json]');
console.log(JSON.stringify(result,null,2));
