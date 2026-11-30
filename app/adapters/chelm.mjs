// Local-only public CLI adapter. Never imported into the Worker bundle.
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../../vendor/chelm-host/bin/chelm.mjs',import.meta.url));
const allowed={task:['create','get','list','cancel','continue','evidence'],session:['status','initialize','connect','renew','save','stop','intake','reset'], 'memory-worker':['next','list','status','artifact','source','context','read','stage','validate','submit','renew','abandon','rebase'], 'cognitive-worker':['next','status','artifacts','artifact','read','stage','validate','submit','renew','abandon'],memory:['status','upgrade'],checkpoint:['create','inspect','restore'],submit:[undefined],status:[undefined],verify:[undefined],refresh:[undefined]};
export function chelm(runtime,command,operation,input={},options=[]) {
  if(!path.isAbsolute(runtime)||!Object.hasOwn(allowed,command)||!allowed[command].includes(operation))throw new Error('Unsupported local host operation');
  const args=[cli,command,...(operation?[operation]:[]),'--runtime',runtime,'--input','-',...options];
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,args,{stdio:['pipe','pipe','pipe'],shell:false});let output='',err='',size=0;
    const timer=setTimeout(()=>{child.kill();reject(new Error('Host deadline exceeded; inspect status before retrying the same ID'));},60000);
    child.stdout.on('data',chunk=>{size+=chunk.length;if(size>16*1024*1024){child.kill();reject(new Error('Host response exceeds budget'));}else output+=chunk;});
    child.stderr.on('data',chunk=>{if(err.length<4000)err+=chunk;});
    child.on('error',e=>{clearTimeout(timer);reject(e);});
    child.on('close',code=>{clearTimeout(timer);try{const value=JSON.parse(output);if(code||!value.ok){const e=new Error(value.error?.message??err);e.code=value.error?.code;reject(e);}else resolve(value);}catch(e){reject(e);}});
    child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(input));
  });
}
export function intakeCapture(runtime,studyId,source) {
  return chelm(runtime,'submit',undefined,{subject_id:studyId,groups:[{kind:'research_capture',chunks:[source.body],oversize:'refuse',max_chars:120000,extra_headers:{origin_ref:source.url,capture_sha:source.sha256,source_revision:source.source_id,accessed_at:source.accessed_at},receipt:{namespace:'research-notebook',record:source.source_id,revision:source.sha256}}]});
}
