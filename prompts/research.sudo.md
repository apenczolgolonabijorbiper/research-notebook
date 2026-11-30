# Research Notebook finite workflow v1

ResearchNotebook {
  requires: Node >= 24; Git; exact packages in dependencies.lock.json
  canonical_writes: Chelm public CLI / negotiated worker tools only
  storage: application source != private runtime != private durable store

  preflight() {
    run("npm run preflight")
    demonstrate browsing, host access and authenticated session transport separately
    load profiles/research/purpose.md and installed Harness AGENTS.md
    preserve existing client rules; never replace them during setup
    on missing tool/credential/checkpoint: report blocked step; stop dependent work
    inference.model = actual known identifier or null
    inference.tokens = actual measured value or null
    inference.cost = actual measured value or null
  }

  connect() {
    read authoritative session status using the supplied HTTPS binding
    if selected_head exists: restore into nonexistent private root with --apply
    else: require explicit first-runtime initialization; never seed a missing checkpoint
    acquire one publishing session with unique workspace ID; retain returned binding
    renew before finite expiry; on lost authority stop publishing
  }

  execute(request) {
    verify request generation and study ID
    if request.kind == cancel: cancel the referenced active task through Chelm
    else {
      budget = study.original_budget - study.cumulative_usage
      collection = bounded by remaining captures/bytes/rounds
      for inspected source in collection {
        retain original URL/title/publisher, publication time or null, access time,
          exact text, method, failure, truncation, SHA256 and stable revision ID
        preserve earlier revisions; do not count copied sources as independent
        persist capture input before local execution; keep app payload <= 256 KiB
        use a stable request_id and generation with tools/agent.mjs intake
        submit via tools/agent.mjs intake with stable producer receipt
      }
      wait for host eligibility; never edit dates/lease state to force readiness
      follow vendor prompts/memory-worker-once.sudo.md completely
      read all protocol/guidance/source pages; stage semantic changes only
      validate and submit; retain original committed receipt before review
      create memory-backed read_only task with request ID as idempotency key
      follow vendor cognitive worker prompt; read exact context/source binding
      stage result; validate; submit same digest and stable submission ID
      retain original result before semantic review
      project topics/findings/hypotheses/conflicts/gaps with exact source quotations,
        host task/work/snapshot/source IDs, cycles, usage and stop reason
      review entailment/independence/alternatives separately from structural checks
      continuation: keep previous cycles/captures, consume remaining budget;
        add evidence normally and explicitly continue/rebind the task
    }
  }

  save() {
    settle all workers/publications; never modify protocol files to settle
    projection.mode = live only for actual committed host cognition
    node tools/agent.mjs save SAVE.json
    require authoritative state == durably-saved
    acknowledge only request IDs represented by retained completed cycles
    a cycle may cover request_ids[] for question plus captured evidence
    verify task receipts and exact retained source bytes through the local save helper
    on unknown outcome: recover identical submission; never allocate a replacement ID
    retain exact receipt and distinguish local commit from durable publication
  }

  disconnect() { session stop; retain private local copy; do not claim erased }
  reset() {
    require owner action in Admin with exact generation and reset ID
    only after owner fence: session reset --apply with SAME reset ID
    report durable purge and detached local cleanup separately
  }
}
