// PreToolUse bash → rewrite token-heavy commands through rtk.
// Vendored replacement for npm `openrtk` (github.com/martins/openrtk v0.1.0).
//
// Why vendored: openrtk's env-prefix regex used `[^ ]*`, which crosses
// newlines and `$(`, so commands like `H=/path\nrtk grep …` or
// `job_id=$(rtk gh api …)` had the model's own `rtk` swallowed into the
// "env prefix" and got re-prefixed → `rtk rtk …` (128 occurrences in the
// month before 2026-07-06). Fixes here:
//   1. ENV_PREFIX_RE excludes newline and `(` so assignments with command
//      substitution or multi-line commands are never treated as env prefixes.
//   2. After stripping the env prefix, the body is re-checked for `rtk` before
//      any rule is applied.

import type { Plugin } from "@opencode-ai/plugin";

// Env-var prefix pattern: `FOO=bar BAZ=qux ` — single line, no subshells.
const ENV_PREFIX_RE = /^([A-Za-z_][A-Za-z0-9_]*=[^ \n(]* +)+/;

const RTK_RE = /^(.*\/)?rtk\s/;

type Rule = [RegExp, (c: string) => string];

// First match wins. Matched against the first command in the pipeline.
const RULES: Rule[] = [
  // --- Git ---
  [/^git\s+status(\s|$)/, (c) => c.replace(/^git status/, "rtk git status")],
  [/^git\s+diff(\s|$)/, (c) => c.replace(/^git diff/, "rtk git diff")],
  [/^git\s+log(\s|$)/, (c) => c.replace(/^git log/, "rtk git log")],
  [/^git\s+add(\s|$)/, (c) => c.replace(/^git add/, "rtk git add")],
  [/^git\s+commit(\s|$)/, (c) => c.replace(/^git commit/, "rtk git commit")],
  [/^git\s+push(\s|$)/, (c) => c.replace(/^git push/, "rtk git push")],
  [/^git\s+pull(\s|$)/, (c) => c.replace(/^git pull/, "rtk git pull")],
  [/^git\s+branch(\s|$)/, (c) => c.replace(/^git branch/, "rtk git branch")],
  [/^git\s+fetch(\s|$)/, (c) => c.replace(/^git fetch/, "rtk git fetch")],
  [/^git\s+stash(\s|$)/, (c) => c.replace(/^git stash/, "rtk git stash")],
  [/^git\s+show(\s|$)/, (c) => c.replace(/^git show/, "rtk git show")],
  // --- GitHub CLI ---
  [/^gh\s+(pr|issue|run|api|release)(\s|$)/, (c) => c.replace(/^gh /, "rtk gh ")],
  // --- File operations ---
  [/^cat\s+/, (c) => c.replace(/^cat /, "rtk read ")],
  [/^(rg|grep)\s+/, (c) => c.replace(/^(rg|grep) /, "rtk grep ")],
  [/^ls(\s|$)/, (c) => c.replace(/^ls/, "rtk ls")],
  [/^tree(\s|$)/, (c) => c.replace(/^tree/, "rtk tree")],
  [/^find\s+/, (c) => c.replace(/^find /, "rtk find ")],
  [/^diff\s+/, (c) => c.replace(/^diff /, "rtk diff ")],
  // --- Containers ---
  [/^docker\s+compose(\s|$)/, (c) => c.replace(/^docker /, "rtk docker ")],
  [/^docker\s+(ps|images|logs|run|build|exec)(\s|$)/, (c) => c.replace(/^docker /, "rtk docker ")],
  [/^kubectl\s+(get|logs|describe|apply)(\s|$)/, (c) => c.replace(/^kubectl /, "rtk kubectl ")],
  // --- Network ---
  [/^curl\s+/, (c) => c.replace(/^curl /, "rtk curl ")],
  [/^wget\s+/, (c) => c.replace(/^wget /, "rtk wget ")],
  // --- Go ---
  [/^go\s+test(\s|$)/, (c) => c.replace(/^go test/, "rtk go test")],
  [/^go\s+build(\s|$)/, (c) => c.replace(/^go build/, "rtk go build")],
  [/^go\s+vet(\s|$)/, (c) => c.replace(/^go vet/, "rtk go vet")],
  [/^golangci-lint(\s|$)/, (c) => c.replace(/^golangci-lint/, "rtk golangci-lint")],
  // --- Python ---
  [/^pytest(\s|$)/, (c) => c.replace(/^pytest/, "rtk pytest")],
  [/^python\s+-m\s+pytest(\s|$)/, (c) => c.replace(/^python -m pytest/, "rtk pytest")],
];

// NOTE: not exported — opencode's plugin loader calls every module export as
// a plugin factory, and a non-Plugin export crashes boot ("null is not an
// object (evaluating 'n.provider')").
function rewrite(command: unknown): string | null {
  if (typeof command !== "string") return null;
  // Already using rtk anywhere at the head of the command
  if (RTK_RE.test(command)) return null;
  // Skip heredocs
  if (command.includes("<<")) return null;
  // Strip leading env-var assignments for matching, preserve for output
  const envMatch = command.match(ENV_PREFIX_RE);
  const envPrefix = envMatch ? envMatch[0] : "";
  const body = envPrefix ? command.slice(envPrefix.length) : command;
  // The stripped body may itself already invoke rtk — never double-prefix.
  if (RTK_RE.test(body)) return null;
  for (const [pattern, rewriter] of RULES) {
    if (pattern.test(body)) return envPrefix + rewriter(body);
  }
  return null;
}

export const RtkGuard: Plugin = async ({ $ }) => {
  try {
    await $`which rtk`.quiet();
  } catch {
    console.warn("[rtk-guard] rtk binary not found in PATH — plugin disabled");
    return {};
  }
  return {
    "tool.execute.before": async (input: any, output: any) => {
      const tool = String(input?.tool ?? "").toLowerCase();
      if (tool !== "bash" && tool !== "shell") return;
      const args = output?.args;
      if (!args || typeof args !== "object") return;
      const rewritten = rewrite(args.command);
      if (rewritten) args.command = rewritten;
    },
  };
};
