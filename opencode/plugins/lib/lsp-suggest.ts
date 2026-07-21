// Port of ~/.claude/hooks/go-lsp/lib/lsp-suggest.js
// Builds the human-readable LSP suggestion text shown when a Go symbol
// search is detected.

export function buildSuggestion(symbols: string[], indent = "  "): string {
  const lines: string[] = [];
  for (const sym of symbols) {
    const isExported = /^[A-Z]/.test(sym);
    if (isExported) {
      lines.push(
        `${indent}• LSP(operation="workspaceSymbol", ...) — locate "${sym}" across all packages`,
        `${indent}  Then LSP(operation="findReferences", ...) from the result position`,
      );
    } else {
      lines.push(
        `${indent}• From a call site of ${sym}: LSP(operation="goToDefinition", ...)`,
        `${indent}  Then LSP(operation="findReferences", ...) to find all usages`,
      );
    }
  }
  return lines.join("\n");
}

export function buildWarning(symbols: string[], suggestion: string): string {
  return (
    `GO-LSP-FIRST hint: Pattern contains Go symbol(s) [${symbols.join(", ")}]. ` +
    `For precise navigation prefer:\n${suggestion}`
  );
}
