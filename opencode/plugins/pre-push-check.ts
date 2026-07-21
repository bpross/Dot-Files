// PreToolUse Bash matching `git push *` → run `make setup && make check` if
// a Makefile is present in cwd. Blocks the push if checks fail.

import type { Plugin } from "@opencode-ai/plugin";
import { existsSync } from "node:fs";

export const PrePushCheck: Plugin = async ({ $, directory }) => {
  return {
    "tool.execute.before": async (input: any, output: any) => {
      if (input?.tool !== "bash") return;
      const cmd: string = output?.args?.command ?? "";
      if (!/^\s*git\s+push\b/.test(cmd)) return;

      const cwd = directory ?? process.cwd();
      if (!existsSync(`${cwd}/Makefile`)) return;

      const setup = await $`make setup`.cwd(cwd).nothrow();
      if (setup.exitCode !== 0) {
        throw new Error("pre-push: `make setup` failed; push aborted");
      }
      const check = await $`make check`.cwd(cwd).nothrow();
      if (check.exitCode !== 0) {
        throw new Error("pre-push: `make check` failed; push aborted");
      }
    },
  };
};
