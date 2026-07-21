// Port of ~/.claude/hooks/go-lsp/lib/go-symbols.js
// Detects whether a search pattern looks like a Go code symbol that should
// be navigated via LSP rather than searched with rg/grep.

const ZERO_WIDTH = /[­​-‏⁠-⁤﻿]/g;

const GO_KEYWORDS = new Set([
  "break", "case", "chan", "const", "continue", "default", "defer",
  "else", "fallthrough", "for", "func", "go", "goto", "if", "import",
  "interface", "map", "package", "range", "return", "select", "struct",
  "switch", "type", "var",
]);

const GO_BUILTINS = new Set([
  "append", "cap", "close", "copy", "delete", "error", "false", "imag",
  "iota", "len", "make", "new", "nil", "panic", "print", "println",
  "real", "recover", "true", "string", "byte", "rune", "int", "uint",
]);

const TEXT_SEARCH_PREFIXES = [
  /^(TODO|FIXME|HACK|XXX|NOTE|BUG)/i,
  /^(invalid|failed|cannot|unable|missing|unknown|unexpected|not found)/i,
  /^(getting|fetching|loading|saving|creating|updating|deleting)/i,
  /^(beginning|finished|starting|stopping|running|executing)/i,
  /^https?:\/\//,
  /^\d/,
  /^["'`]/,
];

export function isGoSymbol(raw: unknown): boolean {
  if (!raw || typeof raw !== "string") return false;
  const s = raw.replace(ZERO_WIDTH, "").trim();

  if (s.length < 3) return false;
  if (/\s/.test(s)) return false;
  if (/[&?+[\]{}()\\^$*|]/.test(s)) return false;
  if (/[/\\.]/.test(s)) return false;
  if (GO_KEYWORDS.has(s) || GO_BUILTINS.has(s)) return false;
  if (TEXT_SEARCH_PREFIXES.some((rx) => rx.test(s))) return false;
  if (/^[A-Z][A-Z0-9_]+$/.test(s)) return false;
  if (/^[a-z]{1,10}$/.test(s)) return false;
  if (/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(s)) return false;

  const isPascalCase = /^[A-Z][a-zA-Z0-9]{2,}$/.test(s);
  const isCamelCase =
    /^[a-z][a-zA-Z0-9]{3,}$/.test(s) && /[A-Z]/.test(s.slice(1));

  return isPascalCase || isCamelCase;
}

export function extractGoSymbols(pattern: string | undefined | null): string[] {
  if (!pattern) return [];
  const cleaned = String(pattern).replace(ZERO_WIDTH, "").replace(/\\["']/g, "");
  if (/^["'`]/.test(cleaned.trim())) return [];

  const parts = cleaned
    .split(/[|()\s,+*?[\]{}\\]+/)
    .map((p) => p.replace(/[^a-zA-Z0-9_]/g, "").trim())
    .filter(Boolean);

  return [...new Set(parts.filter(isGoSymbol))];
}

export { ZERO_WIDTH };
