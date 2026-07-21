// PreToolUse Grep and Bash(rg/grep) → warn (non-blocking) when the search
// pattern looks like a Go code symbol. Suggests the LSP tool instead.
// Ports ~/.claude/hooks/go-lsp/{grep-guard,bash-guard}.js.

import type { Plugin } from "@opencode-ai/plugin";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { homedir } from "node:os";
import { extractGoSymbols, ZERO_WIDTH } from "./lib/go-symbols";
import { buildSuggestion, buildWarning } from "./lib/lsp-suggest";

const HINT_LOG = `${homedir()}/.claude/cache/go-lsp-hints.log`;

const NON_CODE_GLOBS = /\.(md|txt|log|json|jsonc|yaml|yml|toml|xml|sql|sh|proto|env|csv|html|mod|sum|lock)$/i;
const NON_CODE_PATHS = /(pkg\/mod|testdata|\.claude|\.git|\.task|docs?|migrations?|scripts?)\b/i;
const NON_CODE_TYPE_FLAGS =
  /(?:-t|--type[= ])\s*(yaml|yml|json|toml|xml|sql|markdown|md|sh|proto|txt|csv|html)/i;
const NON_CODE_INCLUDE =
  /--include=?\*?\.(yaml|yml|json|toml|xml|sql|md|sh|proto|txt|csv|html|mod|sum)/i;
const NON_CODE_GLOB_FLAG =
  /-g\s+['"]?\*?\.(yaml|yml|json|toml|xml|sql|md|sh|proto|txt|csv)['"]?/i;

// Linear tokenizer for `rg`/`grep` invocations. Replaces a regex set that had
// catastrophic backtracking on long flag chains and unbalanced quotes — that
// wedged the opencode event loop mid-stream on heavy sessions.
function extractPattern(raw: string): string | null {
  const tokens: string[] = [];
  let i = 0;
  const n = raw.length;
  while (i < n) {
    while (i < n && /\s/.test(raw[i])) i++;
    if (i >= n) break;
    const ch = raw[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let buf = "";
      while (i < n && raw[i] !== quote) {
        if (raw[i] === "\\" && i + 1 < n) { buf += raw[i + 1]; i += 2; }
        else { buf += raw[i]; i++; }
      }
      if (i < n) i++;
      tokens.push(quote + buf + quote);
    } else {
      let buf = "";
      while (i < n && !/\s/.test(raw[i])) { buf += raw[i]; i++; }
      tokens.push(buf);
    }
    if (tokens.length > 64) break;
  }

  let cmdIdx = -1;
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    if (t === "rg" || t === "grep") { cmdIdx = k; break; }
  }
  if (cmdIdx < 0) return null;

  for (let k = cmdIdx + 1; k < tokens.length; k++) {
    const t = tokens[k];
    if (t.startsWith("-")) continue;
    if (t.startsWith('"') && t.endsWith('"')) return t.slice(1, -1);
    if (t.startsWith("'") && t.endsWith("'")) return t.slice(1, -1);
    return t;
  }
  return null;
}

function warn(symbols: string[]): void {
  // Don't write to stderr — opencode's TUI owns the terminal and any direct
  // output corrupts the display. Append to an audit log instead; the model
  // already gets the "LSP first" rule from ~/.claude/rules/go-lsp-first.md.
  try {
    mkdirSync(dirname(HINT_LOG), { recursive: true });
    const msg = buildWarning(symbols, buildSuggestion(symbols, "  "));
    appendFileSync(HINT_LOG, `[${new Date().toISOString()}] ${msg}\n`);
  } catch {
    // Best-effort logging; never block tool execution on a write failure.
  }
}

export const GoLspGuards: Plugin = async () => {
  return {
    "tool.execute.before": async (input: any, output: any) => {
      const tool = input?.tool;

      // ---- Grep tool ----
      if (tool === "grep") {
        const args = output?.args ?? {};
        const pattern = String(args.pattern ?? "").trim();
        const glob = String(args.glob ?? "");
        const path = String(args.path ?? "");
        if (NON_CODE_PATHS.test(path)) return;
        if (NON_CODE_GLOBS.test(glob)) return;
        const symbols = extractGoSymbols(pattern);
        if (symbols.length) warn(symbols);
        return;
      }

      // ---- Bash tool wrapping rg/grep ----
      if (tool === "bash") {
        const raw = String(output?.args?.command ?? "").trim().replace(ZERO_WIDTH, "");
        if (!/\b(grep|rg)\b/i.test(raw)) return;
        if (/\bgit\s+grep\b/i.test(raw)) return;
        if (NON_CODE_TYPE_FLAGS.test(raw)) return;
        if (NON_CODE_INCLUDE.test(raw)) return;
        if (NON_CODE_GLOB_FLAG.test(raw)) return;
        if (NON_CODE_PATHS.test(raw)) return;

        const rawPattern = extractPattern(raw);
        if (!rawPattern) return;
        const symbols = extractGoSymbols(rawPattern);
        if (symbols.length) warn(symbols);
      }
    },
  };
};
