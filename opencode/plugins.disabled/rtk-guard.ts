// PreToolUse Bash → `rtk hook claude`.
// rtk is an external enforcement tool; if it exits non-zero, abort the bash
// call by throwing.

import type { Plugin } from "@opencode-ai/plugin";

export const RtkGuard: Plugin = async ({ $ }) => {
  return {
    "tool.execute.before": async (input: any, _output: any) => {
      if (input?.tool !== "bash") return;
      const res = await $`rtk hook claude`.nothrow().quiet();
      if (res.exitCode !== 0) {
        const msg = res.stderr?.toString().trim() || res.stdout?.toString().trim() || "rtk hook rejected this bash call";
        throw new Error(`rtk: ${msg}`);
      }
    },
  };
};
