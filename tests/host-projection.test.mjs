import test from 'node:test';import assert from 'node:assert/strict';
import fixture from './fixtures/notebook.json' with {type:'json'};
import {verifyHostProjection} from '../app/adapters/host-projection.mjs';
function live(){const p=structuredClone(fixture);p.mode='live';const s=p.studies[0];s.cycles=[{request_id:'request-1',task_id:'task-1',receipt_id:'receipt-1',stop_reason:'complete'}];for(const f of s.findings)for(const c of f.citations)c.host={task_id:'task-1',work_id:'work-1',snapshot_id:'snapshot-1',source_id:'original-1'};return p;}
const task={receipt:{status:'committed',submission_id:'receipt-1'},history:[{work_id:'work-1',result:{binding:{snapshot_id:'snapshot-1'}}}]};
const good=async(_runtime,_command,op)=>op==='get'?{task}:({binding:{snapshot_id:'snapshot-1'},text:fixture.studies[0].sources[0].body,truncated:false});
test('agent saves verify actual retained host receipts, snapshots and source bytes',async()=>{await verifyHostProjection('/private/runtime',live(),good);});
test('forged receipt and mismatched retained source refuse before save',async()=>{await assert.rejects(verifyHostProjection('/private/runtime',live(),async()=>({task:{receipt:null}})),{code:'host_receipt_missing'});await assert.rejects(verifyHostProjection('/private/runtime',live(),async(...args)=>args[2]==='get'?{task}:({binding:{snapshot_id:'snapshot-1'},text:'forged bytes',truncated:false})),{code:'host_source_mismatch'});});
test('historical receipts remain usable after continuation or cancellation',async()=>{const prior=structuredClone(task);prior.receipt=null;prior.attempts=[{receipt:{status:'committed',submission_id:'receipt-1'}}];await verifyHostProjection('/private/runtime',live(),async(...args)=>args[2]==='get'?{task:prior}:good(...args));});
