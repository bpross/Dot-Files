# Global Agent Rules

## Working philosophy: SLOP + VIBE

Two bars to clear on every task.

**SLOP — how the code should be:**
- **Simple** — the least code that solves the problem. No speculative abstraction.
- **Logical** — clear control flow; names match domain nouns; no surprises.
- **Organized** — changes grouped by repo/service; related edits land together.
- **Performant** — efficient by default, but never at the cost of Simple.

**VIBE — how you should work:**
- **Verify** — never assume. Confirm field names/types in spec, and run `make check`
  before declaring anything done. Don't guess API shape or test outcomes.
- **Iterate** — small, reviewable steps. On non-trivial changes, discuss the approach
  first; don't draft tickets, walls of text, or large diffs before we agree on scope.
- **Brief** — minimal code, minimal comments, minimal scope. Don't comment the obvious
  (`// Routes are registered`). Do exactly what's asked — nothing more.
- **Explicit** — state what you're changing and where, keyed by repo/service. Surface
  trade-offs and let me decide rather than silently picking.

## Definition of done

A change is NOT done until:
1. `make setup` has been run if the environment is stale.
2. `make check` passes locally (this is the CI gate — run it before every push).
3. For multi-repo work, each repo independently passes `make check`.

When asked to land work, the standard ritual is: **merge main → fix conflicts →
`make check` → commit → push → verify**. Don't skip steps unless told to.
Verify means: `git status` shows clean and up to date with the remote, and you
cite the pushed SHA. Never claim "pushed" or "done" without this check.

## Git & PR hygiene

- Commit and push only when explicitly asked. Default to leaving changes in the
  working tree.
- NEVER post replies to PR/issue comments via `gh api` or `gh pr comment`.
  Address review feedback in code, not in comment threads.
- Other git ops may be running concurrently — do NOT touch working trees you weren't
  pointed at. Prefer `gh api` for read-only GitHub work.
- For upstream/OSS PRs, never mention Moov.
- Templater-owned files are only ever modified in the `templater` repo;
  service repos receive them via `make retemplate`. Never hand-edit templated
  files (workflows, scripts, lint config) in a downstream service repo.

## Tooling for shell interactions

- Finding FILES → `fd`
- Finding TEXT / strings → `rg`
- Finding CODE STRUCTURE → `ast-grep`
- SELECTING from multiple results → pipe to `fzf`
- JSON → `jq`
- YAML or XML → `yq`

## Go code navigation: LSP first

gopls is always connected. Use the **LSP tool** for Go code navigation — not rg or Grep.

### Use LSP when you know a symbol name

| Goal | LSP operation |
|------|--------------|
| Find where a type/function is defined | `workspaceSymbol` → then `goToDefinition` |
| Find all call sites / usages | `findReferences` from a known position |
| Find interface implementations | `goToImplementation` from the interface position |
| Browse a file's exported symbols | `documentSymbol` |
| Explore call graphs | `incomingCalls` / `outgoingCalls` |

### Use rg / Grep for text searches

rg is appropriate for:
- String literals: error messages, log strings, SQL queries, comments
- Non-Go files: `.yaml`, `.sql`, `.proto`, `.md`, `.json`, `.env`
- Import paths and package names
- `git grep` for history searches

### Symbol search workflow

1. **Locate** — `LSP(operation="workspaceSymbol", ...)` with the symbol name
2. **Navigate** — `LSP(operation="findReferences", ...)` or `goToDefinition` from the result
3. **Read** — open the file only after you have the exact position

@RTK.md

## Payment Gateway Patterns

File locations (moovfinancial repos):
- TypeSpec models: `specification/{gateway}/models.{entity}.tsp`
- Settlement token: `specification/settlement/models.token.tsp`
- Gateways: `amex`, `visa`, `disco`, `mc`

When adding a field across all gateways: update each `specification/{gateway}/models.*.tsp`, update `specification/settlement/models.token.tsp` if the field flows through settlement, then run `make check`.

## Moov Documentation

Always verify API semantics before assuming field names or types:
1. Check `specification/*.tsp` in-repo first
2. Use `mcp__moov-docs__*` tools for hosted API docs
Never guess API shape — always verify in spec.

## Known tool gotchas

- Linear `save_issue`: use `addReleases`/`removeReleases` OR `setReleases` —
  never both, and there is no plain `releases` param. Mixing them fails with
  "releases cannot be combined with addReleases or removeReleases".
- Create files with the Write tool, never bash heredocs (`cat > f <<EOF`).
  Heredocs trigger permission asks and bypass rtk rewriting.
- Never type `rtk` yourself — the rtk hook prefixes commands automatically.

## Session hygiene

One task = one session. When the current task is done and the conversation
shifts to a new topic, say so and suggest starting a fresh session with a
handoff summary (retain state to memory first). Long multi-topic sessions
burn cache-read tokens and degrade context quality.

## Model routing

Suggest cheap models for mechanical work; keep frontier models for judgment.
- Mechanical → local/fireworks (glm, deepseek): merge-main + conflict fixes,
  CI-failure first-pass triage, log/test-output summarization, bulk renames
  and mechanical refactors.
- Judgment → frontier: design, reviews, multi-repo changes, anything ambiguous.
