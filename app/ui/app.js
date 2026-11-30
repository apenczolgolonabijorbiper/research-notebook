const $=s=>document.querySelector(s);
let state={generation:1,revision:0,pending:[],head:null},sample=null,selected=null,busy=false;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const studyDrafts=new Map();
const notebook=()=>sample??state.head?.projection??{mode:'live',studies:[]};
const id=()=>crypto.randomUUID();
function notice(message){$('#notice').textContent=message;$('#notice').hidden=!message;}
async function api(path,body){const r=await fetch(path,{method:body?'POST':'GET',headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});const value=await r.json();if(!r.ok||value.ok===false)throw new Error(value.error?.message??'Request failed');return value;}
async function refresh(){
  try{const next=await api('/api/status');if(next.generation!==state.generation){sample=null;selected=null;retryRequest=null;studyDrafts.clear();$('#question').value='';$('#evidence').close();notice('The notebook generation changed. Old local drafts were cleared.');}state=next;render();}
  catch(e){notice(e.message);$('#connection-label').textContent='Connection unavailable';$('#connection-detail').textContent='Saved state could not be verified';}
}
function render(){
  const previousId=$('#study-view').dataset.studyId;
  if(previousId){
    const form=$('#evidence-form');
    studyDrafts.set(previousId,{followup:$('#followup')?.value??'',evidence:form?Object.fromEntries(new FormData(form)):{}});
  }
  const n=notebook();$('#connection-label').textContent=sample?'Synthetic sample':state.agent?.connected?'Agent connected':'Agent not connected';
  $('#connection-detail').textContent=sample?'Illustrative evidence; no live cognition':state.head?`Durably saved · revision ${state.revision}`:'Requests remain queued until an agent runs';
  $('#leave-sample').hidden=!sample;$('#sample').hidden=!!sample;
  $('#studies').innerHTML=n.studies.length?n.studies.map(s=>`<button data-study="${esc(s.id)}" class="${selected===s.id?'active':''}">${esc(s.question)}</button>`).join(''):'<p class="empty">Your studies will appear here.</p>';
  const s=n.studies.find(s=>s.id===selected);
  $('#compose').hidden=!!s;$('#study-view').hidden=!s;$('#study-view').dataset.studyId=s?.id??'';
  $('#research-form').querySelector('button').disabled=!!sample||busy;
  if(s){
    const exhausted=s.used.rounds>=s.budget.rounds;
    $('#study-view').innerHTML=`<p class="eyebrow">${sample?'Synthetic sample':'Saved study'}</p><h2 class="study-heading">${esc(s.question)}</h2><p class="summary">${esc(s.summary)}</p><ul class="topics">${s.topics.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><div class="toolbar">${sample?'<span class="hint">Sample exports are available after returning to a saved live notebook.</span>':['md','html','json'].map(f=>`<a href="/api/export?format=${f}">Export ${f.toUpperCase()}</a>`).join('')}</div><h3>What the evidence supports</h3>${s.findings.map(f=>`<article class="finding"><span class="tag ${esc(f.kind)}">${esc(f.kind)}</span><p>${esc(f.text)}</p><p class="uncertainty">${esc(f.uncertainty||'Uncertainty not reported')}</p><div class="citations">${f.citations.map((c,i)=>`<button data-finding="${esc(f.id)}" data-citation="${i}">Inspect ${esc(s.sources.find(source=>source.source_id===c.source_id)?.title??'source')}</button>`).join('')}</div></article>`).join('')}<h3>Questions worth pursuing</h3><ul class="questions">${s.questions.map(q=>`<li>${esc(q)}</li>`).join('')}</ul><section class="followup"><h3>Choose the next step</h3><label for="followup">Question or direction</label><textarea id="followup" maxlength="4000" rows="2" placeholder="What evidence would change this conclusion?"></textarea><div class="actions">${['deepen','challenge','verify'].map(kind=>`<button data-action="${kind}" ${sample||exhausted?'disabled':''}>${kind[0].toUpperCase()+kind.slice(1)}</button>`).join('')}<button data-action="cancel" ${sample?'disabled':''}>Request cancellation</button></div><p class="hint">${s.used.rounds} of ${s.budget.rounds} rounds used · ${s.used.captures} of ${s.budget.captures} captures${exhausted?' · Round budget exhausted':''}</p></section><details><summary>Add inspected evidence</summary><form id="evidence-form"><label>Source URL<input name="url" type="url" required></label><label>Title<input name="title" maxlength="500" required></label><label>Captured text<textarea name="body" maxlength="120000" rows="5" required></textarea></label><button ${sample||exhausted?'disabled':''}>Queue evidence</button></form></details><details><summary>Execution and provenance</summary><pre>${esc(JSON.stringify({cycles:s.cycles,usage:s.usage,budget:s.budget,used:s.used},null,2))}</pre></details>`;
  }
  if(s){const draft=studyDrafts.get(s.id);if(draft){$('#followup').value=draft.followup;for(const [name,value] of Object.entries(draft.evidence)){$('#evidence-form').elements.namedItem(name).value=value;}}}
  $('#pending-section').hidden=!!sample||!state.pending.length;
  $('#pending').innerHTML=state.pending.map(p=>`<div class="pending-item">${esc(p.payload.kind)} · ${esc(p.payload.question)}<span class="pending-state">${esc(p.state)} · Request ${esc(p.request_id)}</span></div>`).join('');
  const copies=Object.values(state.local_copies??{}).filter(c=>c.cleanup!=='confirmed').length;
  $('#cleanup').textContent=`Generation ${state.generation}. Durable purge ${state.cleanup_pending?'pending':'has no pending objects'}. ${copies} registered local ${copies===1?'copy requires':'copies require'} agent cleanup verification.`;
}
$('#studies').addEventListener('click',e=>{const b=e.target.closest('[data-study]');if(b){selected=b.dataset.study;render();}});
$('#new-study').onclick=()=>{selected=null;render();$('#question').focus();};
$('#sample').onclick=async()=>{try{sample=await api('/api/fixture');selected=sample.studies[0]?.id;render();notice('This sample is synthetic. It is never added to your notebook or sent to the runtime.');}catch(e){notice(e.message);}};
$('#leave-sample').onclick=()=>{sample=null;selected=null;notice('');render();};
// Keep failed/uncertain payloads in memory for exact same-ID retry; never regenerate an ID on retry.
let retryRequest=null;
async function queue(payload){
  busy=true;render();
  try{await api('/api/requests',payload);retryRequest=null;await refresh();notice('Request queued. An authorized agent must connect and process it before a result is saved.');}
  catch(e){retryRequest=payload;notice(e.message+' Retry the same action to reuse this request ID.');}
  finally{busy=false;render();}
}
$('#research-form').onsubmit=async e=>{e.preventDefault();if(sample||busy)return;const question=$('#question').value;const payload={request_id:id(),generation:state.generation,kind:'research',study_id:id(),question,language:$('#language').value,as_of:$('#as-of').value||null};await queue(retryRequest?.kind==='research'&&retryRequest.question===question&&retryRequest.generation===state.generation?retryRequest:payload);};
$('#study-view').addEventListener('click',async e=>{
  const s=notebook().studies.find(s=>s.id===selected);if(!s)return;
  const citation=e.target.closest('[data-citation]');
  if(citation){
    const c=s.findings.find(f=>f.id===citation.dataset.finding).citations[Number(citation.dataset.citation)];const source=s.sources.find(source=>source.source_id===c.source_id);
    $('#evidence-content').innerHTML=`<h3>${esc(source.title)}</h3><p><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">Open original source</a></p><p class="hint">Accessed ${esc(source.accessed_at)} · Published ${esc(source.published_at??'unknown')} · ${source.truncated?'Truncated capture':'Complete supplied capture'}</p><blockquote>${esc(c.quote)}</blockquote><details><summary>Capture identity and host binding</summary><pre>${esc(JSON.stringify({sha256:source.sha256,method:source.method,host:c.host??null},null,2))}</pre></details><h3>Retained capture</h3><div class="source-body">${esc(source.body)}</div>`;
    $('#evidence').showModal();return;
  }
  const action=e.target.closest('[data-action]');if(!action||sample||busy)return;
  const question=$('#followup').value.trim()||`${action.dataset.action} this study`;
  const payload={request_id:id(),generation:state.generation,study_id:s.id,kind:action.dataset.action,question};
  await queue(retryRequest?.kind===payload.kind&&retryRequest.study_id===s.id&&retryRequest.question===question&&retryRequest.generation===state.generation?retryRequest:payload);
});
$('#study-view').addEventListener('submit',async e=>{
  if(e.target.id!=='evidence-form')return;e.preventDefault();if(sample||busy)return;
  const s=notebook().studies.find(s=>s.id===selected),data=new FormData(e.target);
  const payload={request_id:id(),generation:state.generation,study_id:s.id,kind:'evidence',question:'Analyze added evidence',capture:{source_id:id(),url:data.get('url'),title:data.get('title'),body:data.get('body'),method:'user-paste',truncated:false,published_at:null,accessed_at:new Date().toISOString()}};
  await queue(retryRequest?.kind==='evidence'&&retryRequest.study_id===s.id&&retryRequest.capture.body===payload.capture.body&&retryRequest.capture.url===payload.capture.url&&retryRequest.generation===state.generation?retryRequest:payload);
});
$('#close-evidence').onclick=()=>$('#evidence').close();
$('#admin-toggle').onclick=()=>{$('#admin').hidden=!$('#admin').hidden;if(!$('#admin').hidden)$('#admin').scrollIntoView({behavior:'smooth'});};
let resetRetry=null;
$('#reset-form').onsubmit=async e=>{e.preventDefault();if($('#confirmation').value!=='RESET NOTEBOOK'){notice('Type RESET NOTEBOOK to confirm.');return;}const payload=resetRetry??{generation:state.generation,reset_id:id(),confirmation:'RESET NOTEBOOK'};resetRetry=payload;try{const r=await api('/api/reset',payload);resetRetry=null;retryRequest=null;sample=null;selected=null;$('#confirmation').value='';$('#question').value='';await refresh();notice(r.cleanup_pending?'Reset fenced old sessions. Durable purge is pending; retry cleanup.':'Controlled durable content purged. Registered local copies still need agent cleanup verification.');}catch(e){notice(e.message+' Repeat reset to recover the same reset ID.');}};
$('#retry-purge').onclick=async()=>{try{await api('/api/reset/retry',{generation:state.generation});await refresh();notice('Cleanup status refreshed.');}catch(e){notice(e.message);}};
await refresh();setInterval(()=>{if(!busy&&!document.hidden)refresh();},15000);
