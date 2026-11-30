// Application contracts only. Canonical memory and validation belong to Chelm/Harness.
export const DEFAULT_BUDGET = Object.freeze({captures: 8, rounds: 2, source_bytes: 262144});
export class NotebookError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
export function requireValue(test, code, message) { if (!test) throw new NotebookError(code, message); }
export function text(value, name, max = 4000) {
  requireValue(typeof value === 'string' && value.trim().length > 0 && value.length <= max,
    'invalid_input', `${name} must contain 1–${max} characters`);
  return value.trim();
}
export function exact(value, keys) {
  requireValue(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(k => keys.includes(k)), 'invalid_input', 'Unsupported fields');
}
export function stableId(value) {
  requireValue(typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(value) &&
    !['constructor', 'prototype', '__proto__'].includes(value), 'invalid_input', 'Invalid stable ID');
  return value;
}
export function webUrl(value) {
  const u = new URL(text(value, 'URL', 4000));
  requireValue(['http:', 'https:'].includes(u.protocol) && !u.username && !u.password,
    'invalid_url', 'Use an HTTP(S) URL without credentials');
  u.hash = ''; return u.href;
}
export async function sha256(value) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(v => v.toString(16).padStart(2, '0')).join('');
}
export function request(input) {
  exact(input, ['request_id', 'generation', 'kind', 'study_id', 'question', 'language', 'as_of', 'target_id', 'capture']);
  stableId(input.request_id); stableId(input.study_id);
  requireValue(Number.isSafeInteger(input.generation) && input.generation > 0, 'invalid_input', 'Generation required');
  requireValue(['research', 'deepen', 'challenge', 'verify', 'evidence', 'cancel'].includes(input.kind), 'invalid_input', 'Unknown request kind');
  const result = {...input, question: text(input.question, 'Question'), language: input.language ? text(input.language, 'Language', 40) : 'en'};
  if (input.as_of != null) requireValue(/^\d{4}-\d{2}-\d{2}$/.test(input.as_of) && !Number.isNaN(Date.parse(input.as_of)), 'invalid_input', 'Invalid as-of date');
  if (input.target_id != null) stableId(input.target_id);
  if (input.kind === 'research') result.budget = {...DEFAULT_BUDGET};
  if (input.capture != null) requireValue(input.kind === 'evidence', 'invalid_input', 'Capture requires evidence request');
  return result;
}
export async function capture(input) {
  exact(input, ['sha256', 'source_id', 'url', 'title', 'publisher', 'published_at', 'accessed_at', 'body', 'method', 'truncated', 'failure']);
  stableId(input.source_id);
  const body = typeof input.body === 'string' ? input.body : '';
  requireValue(new TextEncoder().encode(body).length <= 120000, 'capacity_exceeded', 'Capture exceeds 120 KB');
  requireValue(body.length > 0 || typeof input.failure === 'string', 'invalid_input', 'Capture requires text or explicit failure');
  requireValue(['browser', 'user-paste', 'agent-tool'].includes(input.method), 'invalid_input', 'Capture method required');
  requireValue(typeof input.truncated === 'boolean', 'invalid_input', 'Truncation must be explicit');
  requireValue(typeof input.accessed_at === 'string' && !Number.isNaN(Date.parse(input.accessed_at)), 'invalid_input', 'Access time required');
  requireValue(input.published_at == null || (typeof input.published_at === 'string' && !Number.isNaN(Date.parse(input.published_at))), 'invalid_input', 'Publication time must be known or null');
  if(input.sha256!=null) requireValue(input.sha256===await sha256(body),'hash_mismatch','Capture hash differs');
  return {...input, url: webUrl(input.url), title: text(input.title, 'Title', 500), body, published_at: input.published_at ?? null, sha256: await sha256(body)};
}
export function projection(value) {
  exact(value, ['schema_version', 'mode', 'studies']);
  requireValue(value.schema_version === 1 && ['live', 'fixture'].includes(value.mode) && Array.isArray(value.studies) && value.studies.length <= 20, 'invalid_projection', 'Invalid notebook projection');
  requireValue(new TextEncoder().encode(JSON.stringify(value)).length <= 240000, 'capacity_exceeded', 'Projection exceeds 240 KB');
  for (const study of value.studies) {
    exact(study, ['id', 'question', 'summary', 'topics', 'sources', 'findings', 'questions', 'cycles', 'usage', 'budget', 'used']);
    stableId(study.id); text(study.question, 'Question'); text(study.summary, 'Summary', 16000);
    requireValue(Array.isArray(study.topics) && study.topics.length <= 12 && study.topics.every(t => typeof t === 'string' && t.length <= 300), 'invalid_projection', 'Bounded topics required');
    requireValue(Array.isArray(study.sources) && study.sources.length <= 8 && Array.isArray(study.findings) && study.findings.length <= 40 && Array.isArray(study.questions) && study.questions.length <= 20 && study.questions.every(q => typeof q === 'string' && q.length <= 4000), 'invalid_projection', 'Bounded sources/findings/questions required');
    const sourceIds = new Set();
    for (const s of study.sources) {
      stableId(s.source_id); requireValue(!sourceIds.has(s.source_id), 'invalid_projection', 'Duplicate source ID'); sourceIds.add(s.source_id);
      webUrl(s.url); text(s.title, 'Source title', 500);
      requireValue(typeof s.body === 'string' && /^[a-f0-9]{64}$/.test(s.sha256) && typeof s.truncated === 'boolean' && typeof s.accessed_at === 'string' && !Number.isNaN(Date.parse(s.accessed_at)), 'invalid_projection', 'Capture provenance required');
    }
    for (const f of study.findings) {
      stableId(f.id); text(f.text, 'Finding', 8000);
      requireValue(['finding', 'hypothesis', 'conflict', 'gap'].includes(f.kind) && typeof f.uncertainty === 'string' && f.uncertainty.length <= 4000, 'invalid_projection', 'Finding kind and uncertainty required');
      requireValue(Array.isArray(f.citations) && f.citations.length <= 20 && (f.kind === 'gap' || f.citations.length > 0), 'invalid_projection', 'Finding requires citations');
      for (const c of f.citations) {
        const s = study.sources.find(s => s.source_id === c.source_id);
        requireValue(s && typeof c.quote === 'string' && c.quote.length > 0 && s.body.includes(c.quote), 'invalid_citation', 'Quote must match retained capture exactly');
        if (value.mode === 'live') requireValue(c.host && ['task_id', 'work_id', 'snapshot_id', 'source_id'].every(k => typeof c.host[k] === 'string' && c.host[k]), 'invalid_citation', 'Live citations require host bindings');
      }
    }
    requireValue(study.budget && study.used && Object.keys(DEFAULT_BUDGET).every(k => Number.isSafeInteger(study.budget[k]) && study.budget[k] > 0 && study.budget[k] <= DEFAULT_BUDGET[k] && Number.isSafeInteger(study.used[k]) && study.used[k] >= 0 && study.used[k] <= study.budget[k]), 'budget_exceeded', 'Cumulative budget exceeded');
    requireValue(study.used.captures >= study.sources.length && study.used.source_bytes >= study.sources.reduce((n,s) => n + new TextEncoder().encode(s.body).length, 0), 'budget_exceeded', 'Usage cannot undercount retained evidence');
    requireValue(Array.isArray(study.cycles) && study.cycles.length <= study.budget.rounds && study.used.rounds >= study.cycles.length, 'budget_exceeded', 'Finite cycles required');
    for (const c of study.cycles) {
      requireValue(c && typeof c.request_id === 'string' && typeof c.stop_reason === 'string', 'invalid_projection', 'Cycle request and stop reason required');
      if(c.request_ids!=null) requireValue(Array.isArray(c.request_ids)&&c.request_ids.length>0&&c.request_ids.length<=100&&c.request_ids.includes(c.request_id)&&new Set(c.request_ids).size===c.request_ids.length&&c.request_ids.every(id=>typeof id==='string'), 'invalid_projection', 'Bounded cycle request IDs required');
      if (value.mode === 'live') requireValue(typeof c.task_id === 'string' && typeof c.receipt_id === 'string', 'invalid_projection', 'Live cycle requires task/receipt binding');
    }
    requireValue(study.usage && ['model', 'tokens', 'cost'].every(k => Object.hasOwn(study.usage,k)), 'invalid_projection', 'Explicit known/unknown usage required');
  }
  return value;
}
export async function verifyProjection(value) {
  projection(value);
  for (const study of value.studies) for (const s of study.sources)
    requireValue(await sha256(s.body) === s.sha256, 'hash_mismatch', 'Capture bytes do not match their hash');
  return value;
}
export function continueBudget(previous, next) {
  if (!previous) return;
  for (const study of next.studies) {
    const old = previous.studies.find(s => s.id === study.id);
    if (!old) continue;
    requireValue(Object.keys(DEFAULT_BUDGET).every(k => study.budget[k] === old.budget[k] && study.used[k] >= old.used[k]), 'budget_exceeded', 'Continuation cannot replenish a study budget');
    for (const source of old.sources) requireValue(study.sources.some(s => s.source_id === source.source_id && s.sha256 === source.sha256), 'source_revision_lost', 'Preserve original captures when revising a study');
    for (const cycle of old.cycles) requireValue(study.cycles.some(c => JSON.stringify(c) === JSON.stringify(cycle)), 'cycle_history_lost', 'Preserve earlier cycles');
  }
  requireValue(previous.studies.every(old => next.studies.some(s => s.id === old.id)), 'study_history_lost', 'Only full reset removes studies');
}
