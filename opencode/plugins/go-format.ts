// PostToolUse Write|Edit → gofmt + go vet on .go files.
// Mirrors the inline jq+shell hook from ~/.claude/settings.json.

import type { Plugin } from "@opencode-ai/plugin";

export const GoFormat: Plugin = async ({ $ }) => {
  return {
    "tool.execute.after": async (input: any, output: any) => {
      const tool = input?.tool;
      if (tool !== "edit" && tool !== "write") return;

      const file =
        output?.args?.filePath ??
        output?.args?.file_path ??
        output?.args?.path;
      if (typeof file !== "string" || !file.endsWith(".go")) return;

      const dir = file.substring(0, file.lastIndexOf("/")) || ".";
      try {
        await $`gofmt -w ${file}`.quiet().nothrow();
        await $`go vet .`.cwd(dir).nothrow();
      } catch {
        // Non-fatal: vet output goes to the user; formatter errors are swallowed
        // to match the Claude hook's `|| true` behavior.
      }
    },
  };
};
