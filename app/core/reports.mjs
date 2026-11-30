export const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function markdown(notebook) {
  const lines = ['# Research Notebook', '', `Mode: ${notebook.mode}. App projection export; not a runtime checkpoint.`, ''];
  for (const s of notebook.studies) {
    lines.push(`## ${s.question}`, '', s.summary, '', '### Findings', '');
    for (const f of s.findings) {
      lines.push(`- **${f.kind}**: ${f.text}`, `  Uncertainty: ${f.uncertainty || 'Not reported'}`);
      for (const c of f.citations) lines.push(`  Source ${c.source_id}: ${c.quote}`);
    }
    lines.push('', '### Open questions', '', ...s.questions.map(q => `- ${q}`), '', '### Sources', '');
    for (const source of s.sources) lines.push(`- ${source.title}: ${source.url}`, `  Capture SHA-256: ${source.sha256}; accessed ${source.accessed_at}; published ${source.published_at ?? 'unknown'}; truncated ${source.truncated}`, '', source.body, '');
    lines.push('### Execution', '', '```json', JSON.stringify({cycles:s.cycles,usage:s.usage,budget:s.budget,used:s.used}, null, 2), '```', '');
  }
  return lines.join('\n');
}
export function report(notebook, format) {
  if (format === 'json') return {type:'application/json',body:JSON.stringify({export_kind:'app-projection',...notebook},null,2)};
  const md = markdown(notebook);
  if (format === 'md') return {type:'text/markdown; charset=utf-8',body:md};
  if (format === 'html') return {type:'text/html; charset=utf-8',body:`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Research Notebook report</title><style>body{max-width:900px;margin:3rem auto;padding:1rem;font:17px/1.6 system-ui}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style><body><pre>${escapeHtml(md)}</pre></body></html>`};
  throw new Error('Unsupported export format');
}
