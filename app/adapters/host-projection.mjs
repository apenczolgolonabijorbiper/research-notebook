import {chelm} from './chelm.mjs';
import {verifyProjection,requireValue} from '../core/contracts.mjs';
// Verify projections against committed public host records before a local agent saves them.
// This proves retained identity/bytes, not semantic entailment or source independence.
export async function verifyHostProjection(runtime,projection,call=chelm) {
  await verifyProjection(projection);
  requireValue(projection.mode==='live','invalid_projection','Agent save requires live host results');
  const tasks=new Map();
  for(const study of projection.studies){
    for(const cycle of study.cycles){
      const {task}=await call(runtime,'task','get',{task_id:cycle.task_id});
      const receipts=[task?.receipt,...(task?.attempts??[]).map(a=>a.receipt)];
      requireValue(receipts.some(r=>r?.status==='committed' && r.submission_id===cycle.receipt_id),'host_receipt_missing','Cycle must reference a committed host receipt');
      tasks.set(cycle.task_id,task);
    }
    for(const finding of study.findings)for(const citation of finding.citations){
      const binding=citation.host,task=tasks.get(binding.task_id);
      const retained=task?.history?.find(h=>h.work_id===binding.work_id);
      requireValue(retained?.result?.binding?.snapshot_id===binding.snapshot_id,'host_binding_mismatch','Citation must refer to a retained task result snapshot');
      const source=study.sources.find(s=>s.source_id===citation.source_id);
      let start=0,body='';
      for(let page=0;page<9;page++){
        const evidence=await call(runtime,'task','evidence',{task_id:binding.task_id,work_id:binding.work_id,source_id:binding.source_id,start,length:16000});
        requireValue(evidence.binding?.snapshot_id===binding.snapshot_id,'host_binding_mismatch','Retained evidence snapshot differs');
        body+=evidence.text;start+=evidence.text.length;
        if(!evidence.truncated)break;
        requireValue(evidence.text.length>0&&page<8,'capacity_exceeded','Retained source exceeds application bound');
      }
      requireValue(body.trim()===source.body.trim()&&body.includes(citation.quote),'host_source_mismatch','Capture and quote must match retained host evidence');
    }
  }
  return projection;
}
