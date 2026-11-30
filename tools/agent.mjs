// Narrow local handoff. Inference uses the vendor worker contracts; no automatic model calls.
import fs from 'node:fs/promises';
import {chelm,intakeCapture} from '../app/adapters/chelm.mjs';
import {verifyProjection,capture} from '../app/core/contracts.mjs';
const [op,inputFile]=process.argv.slice(2),runtime=process.env.NOTEBOOK_RUNTIME;
if(!runtime)throw new Error('Set NOTEBOOK_RUNTIME to an absolute private runtime path');
let result;
if(op==='status')result=await chelm(runtime,'session','status');
else if(op==='intake'){
  const input=JSON.parse(await fs.readFile(inputFile,'utf8'));
  result=await intakeCapture(runtime,input.study_id,await capture(input.capture));
}else if(op==='save'){
  const input=JSON.parse(await fs.readFile(inputFile,'utf8'));await verifyProjection(input.projection);
  result=await chelm(runtime,'session','save',input);
}else throw new Error('Usage: node tools/agent.mjs status|intake|save [input.json]');
console.log(JSON.stringify(result,null,2));
