import {request as parseRequest, capture, verifyProjection, continueBudget, requireValue, exact} from './contracts.mjs';
import {report} from './reports.mjs';
import {boundedBody, sessionRpc} from '../../vendor/chelm-host/integration/local-session/transport.mjs';
const json = (value, status=200) => Response.json(value,{status,headers:{'cache-control':'no-store'}});
export function createApi({coordinator, authorize, fixture}) {
  return async function api(req) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/') && url.pathname !== '/chelm-session') return null;
    try {
      const agent = url.pathname === '/chelm-session';
      requireValue(await authorize(req, agent ? 'agent' : 'owner'), 'authorization', 'Owner access required');
      if (req.method === 'POST' && req.headers.has('origin'))
        requireValue(req.headers.get('origin') === url.origin, 'authorization', 'Cross-origin writes refused');
      const c = await coordinator();
      if (req.method === 'GET' && url.pathname === '/api/status') {
        const state = await c.store.readState(c.runtime_id);
        if (!state) return json({initialized:false,generation:1,revision:0,head:null,pending:[],agent:null});
        const s = await c.status();
        return json({initialized:true,generation:s.generation,revision:s.revision,head:s.head,
          pending:s.pending,agent:s.session ? {connected:s.session.expires_at>Date.now(),expires_at:s.session.expires_at} : null,
          cleanup_pending:s.cleanup_pending,local_copies:s.local_copies});
      }
      if (req.method === 'GET' && url.pathname === '/api/fixture') return json(fixture);
      if (req.method === 'GET' && url.pathname === '/api/export') {
        const s = await c.status();
        requireValue(s.head?.projection, 'no_report', 'No durably saved study to export');
        const format = url.searchParams.get('format') ?? 'md';
        requireValue(['json','md','html'].includes(format),'invalid_input','Unknown format');
        const r = report(s.head.projection,format);
        return new Response(r.body,{headers:{'content-type':r.type,'content-disposition':`attachment; filename="research-notebook.${format}"`,'cache-control':'no-store','x-content-type-options':'nosniff'}});
      }
      requireValue(req.method === 'POST', 'method', 'POST required');
      const bytes = await boundedBody(req, agent ? 12*1024*1024 : 262144);
      const input = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if (agent) {
        exact(input,['operation','args']);
        // Reset is exclusively an explicit owner action; an inference result cannot authorize it.
        if (input.operation === 'reset') {
          const current = await c.store.readState(c.runtime_id);
          requireValue(current?.last_reset?.reset_id === input.args?.reset_id && current.last_reset.from === input.args?.generation, 'authorization', 'Reset requires prior owner confirmation');
        }
        if (input.operation === 'publish') {
          const candidate = input.args?.publication?.projection;
          await verifyProjection(candidate);
          requireValue(candidate.mode === 'live','invalid_projection','Fixtures cannot be published as live results');
          const current = await c.status();
          continueBudget(current.head?.projection,candidate);
          const acknowledged = new Set(input.args.publication.request_ids);
          for (const requestId of acknowledged) requireValue(candidate.studies.some(s => s.cycles.some(cycle => (cycle.request_ids??[cycle.request_id]).includes(requestId))), 'invalid_projection', 'Acknowledged requests require a retained cycle');
          for (const study of candidate.studies) {
            const previous = current.head?.projection?.studies.find(s => s.id === study.id);
            const freshCycles = study.cycles.filter(cycle => !previous?.cycles.some(old => old.request_id === cycle.request_id));
            for (const cycle of freshCycles) {
              for (const requestId of cycle.request_ids??[cycle.request_id]) {
                const pending = current.pending.find(p => p.request_id === requestId);
                requireValue(pending?.payload.study_id === study.id && acknowledged.has(requestId),'invalid_projection','New cycles must acknowledge their pending study requests');
              }
            }
          }
        }
        return json({ok:true,value:await sessionRpc(c,input.operation,input.args)});
      }
      if (url.pathname === '/api/requests') {
        const parsed = parseRequest(input);
        if (parsed.capture) parsed.capture = await capture(parsed.capture);
        // Explicit first input may create a coordinator, never silently restore or seed knowledge.
        await c.transaction(s => {requireValue(s.generation === parsed.generation,'generation_changed','Notebook changed; refresh');return null;});
        const s = await c.status();
        const studies = s.head?.projection?.studies ?? [];
        const pendingRoot = s.pending.some(p => p.payload.study_id === parsed.study_id && p.payload.kind === 'research');
        const exists = studies.some(study => study.id === parsed.study_id) || pendingRoot;
        requireValue(parsed.kind === 'research' ? (!exists || s.pending.some(p => p.request_id === parsed.request_id)) : exists,'study_unknown','Create a study before requesting follow-up work');
        if (parsed.kind === 'research') requireValue(studies.length + s.pending.filter(p => p.payload.kind === 'research').length < 20 || s.pending.some(p=>p.request_id===parsed.request_id),'capacity_exceeded','Notebook study limit reached');
        if (parsed.kind !== 'research' && parsed.kind !== 'cancel') {
          const study=studies.find(study=>study.id===parsed.study_id);
          requireValue(!study || study.used.rounds < study.budget.rounds,'budget_exceeded','Study round budget is exhausted');
        }
        const {request_id,generation,...payload} = parsed;
        return json({ok:true,value:await c.intake({request_id,generation,payload})});
      }
      if (url.pathname === '/api/reset') {
        exact(input,['generation','reset_id','confirmation']);
        requireValue(input.confirmation === 'RESET NOTEBOOK','confirmation_required','Type RESET NOTEBOOK to confirm');
        const receipt = await c.reset({generation:input.generation,reset_id:input.reset_id});
        const s = await c.sweep();
        return json({ok:true,receipt,cleanup_pending:s.cleanup_pending,local_copies:s.local_copies});
      }
      if (url.pathname === '/api/reset/retry') {
        exact(input,['generation']);
        const current = await c.status();
        requireValue(current.generation === input.generation,'generation_changed','Refresh before retrying purge');
        const s=await c.sweep();
        return json({ok:true,cleanup_pending:s.cleanup_pending,local_copies:s.local_copies});
      }
      return json({error:{code:'not_found',message:'Unknown operation'}},404);
    } catch (e) {
      return json({ok:false,error:{code:e.code ?? 'invalid_input',message:e.code ? e.message : 'Request failed; retain the same request ID and inspect status before retrying'}},e.code === 'authorization' ? 401 : 409);
    }
  };
}
