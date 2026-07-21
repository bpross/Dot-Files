---
name: writing-adrs
description: Write or review ADRs in docs/adr/ with full design-doc rigor — named invariants, system-of-record ownership, inline rationale with rejected alternatives, per-boundary failure analysis, and amendment-style decision logs. Use when drafting a new ADR, revising one after a design review, or reviewing an ADR for completeness.
---

# Writing ADRs

ADRs in this repo are working design documents, not lightweight decision stubs.
`docs/adr/001-aml-and-device-risk.md` and `docs/adr/002-funds-flow.md` are the
reference examples for voice and depth. This skill sets the structural bar.

## Canonical structure

H1 title, then these sections in order, all at `##`:

1. **Status** — `Draft` | `Proposed` | `Accepted` | `Superseded by NNN`.
   Never omit. If this ADR supersedes another, say so on the first line under
   the title.
2. **Scope** — what this covers AND what it explicitly does not. Every
   exclusion names the doc that owns it ("this is not the SDK spec; SDK-side
   behavior lives in SDK §14b").
3. **Why** — the product/PRD driver and what today's code lacks. Link the PRD.
4. **Background** — current code state, with repo-relative file references.
   Facts only; no proposals here.
5. **Alternatives considered** — at least one real alternative with the
   concrete reasons it loses (see 002 §Alternative Approach). If no
   alternative was seriously considered, say why the space is that
   constrained. "We didn't think of one" is not an entry.
6. **Suggested approach** — the design. Apply the rigor rules below.
7. **Changes required** — grouped by repo, then package. Each line names the
   file/package and the specific change, not a vague area.
8. **Interactions with other ADRs** — required whenever any proposed/accepted
   ADR touches the same domain. Name the conflict and resolve it explicitly
   (004 §"Interaction with ADR 001" is the shape: quote the other ADR's
   invariant, then state whether you comply, extend, or supersede it).
9. **Open questions** — each marked **blocking** or **non-blocking**, with an
   owner. A blocking question means the implementing PR cannot start on that
   piece.
10. **Decision log** — amendments appended after each review (rule below).
11. **Tickets rough draft** — or omit the section entirely. Never an empty
    placeholder.
12. **Useful links**

Filename: `NNN-kebab-title.md`, next sequential number.

## Rigor rules

### Name invariants once; cite them thereafter

If the design rests on a rule — "Kafka is the system of record; Spanner is a
projection", "hold-state is derived, never stored" — state it once as a named
invariant near the top of the approach, then cite it by name everywhere it
does work. If the invariant already exists in a prior ADR, cite that ADR
instead of restating it; restating invites drift.

A feature that needs a **new** cross-cutting invariant is a design smell —
flag it explicitly and justify it, don't slip it in.

### Every piece of state has exactly one system of record

For each entity the design introduces or touches: who owns it, who merely
projects or caches it, and the consistency tolerance of every read of the
projection. "Eventually consistent" is only acceptable with the concrete
window and why that window is tolerable (001 §"Projection lag and the hold
gate" is the model — it names the race, the reason it's safe, and the future
fix if it stops being safe).

### Rationale rides with the decision

Every non-obvious choice carries its "why" and the rejected shape inline:
"two tables, redemptions interleaved for transaction locality"; "HS256 over
ES256 because we need signing, not encryption, and HMAC keeps the provider
integration to one library call." A reader should never have to ask "why not
the obvious simpler thing" — the doc pre-answers it at the point of decision.

### Every boundary gets failure analysis

For each hop (HTTP call, Kafka produce/consume, vendor API, DB write), answer:

- **What retries, and what makes the retry safe** — name the idempotency
  guard (deterministic ID, unique constraint, upsert), don't just assert
  safety.
- **Crash-between** — write-then-emit or emit-then-write; pick one and defend
  it, including what the orphan looks like and how it heals (002's "Failure
  shape worth calling out" is the model).
- **Vendor outage** — fail-open or fail-closed, configurable or fixed, and
  who decided.
- **The race you thought about** — state it, then either close it or accept
  it with the reason.

Long failure analysis goes in `<details>` blocks so the main flow stays
readable (001 does this well).

### Deferred work is pre-shaped

When you defer something (per-FI config, enforcement, disputes), record the
shape it must come back as and show the current design leaves that slot open:
"if per-FI tuning becomes a real ask, it layers on top without changing the
pipeline shape." Deferral without a reserved path is just hoping. If the
deferred design was already worked out and then cut, note where it's preserved
(git history, a prior revision) so it isn't re-derived from scratch.

### Reviews append amendments; never rewrite silently

After a design review, update the body to the agreed design **and** append a
decision-log table recording what moved:

```markdown
## Decision log

### Amendments (review YYYY-MM-DD)

| Area | As reviewed | Amendment |
|---|---|---|
| Persistence | sync Spanner write on send path | Kafka system of record; consumer projects (JJ) |
```

Attribute decisions to the people who made them, as 001's "Resolved by
review" list does. The log is what lets a reader reconstruct *why the doc
says what it says* without re-running the review.

## Mechanical rules

- **Repo-relative links only** (`../../internal/payout/service_payout.go`).
  Never `file:///Users/...` absolute paths — they're broken for everyone but
  the author.
- File references with line numbers use `path:line`.
- Mermaid for flows and sequences; SQL DDL verbatim for schemas; JSON
  examples for wire shapes. Show the real contract, not prose about it.
- Config blocks are the literal YAML destined for `configs/config.default.yml`,
  with defaults, units, and a comment per key.
- Consequences are honest: list the costs (new public surface, widened
  validation, latency added to a hot path), not just the benefits.

## Review checklist

Before calling an ADR ready for review:

- [ ] Status present and accurate
- [ ] Scope names every exclusion and where it lives
- [ ] At least one alternative with concrete losing reasons
- [ ] Every invariant named once; prior-ADR invariants cited, not restated
- [ ] Every state entity has a declared system of record
- [ ] Every boundary has retry-guard / crash-between / outage analysis
- [ ] Every deferral has its return shape recorded
- [ ] Open questions marked blocking/non-blocking with owners
- [ ] Interactions with overlapping ADRs addressed
- [ ] No absolute filesystem links; no empty placeholder sections
