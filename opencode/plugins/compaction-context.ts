// Compaction hook: inject git state + task-preservation instructions when
// a session is compacted. Without this, compaction loses track of which
// branch you're on, what's uncommitted, and what the current task was —
// which is why post-compaction agents often re-discover context badly.
//
// Added 2026-07-21: 0/393 sessions compacted in 14 days, 3.5B cache-read
// tokens. When compaction does fire, preserve the work state explicitly.

import type { Plugin } from "@opencode-ai/plugin";

export const CompactionContext: Plugin = async ({ worktree, $ }) => {
  return {
    "experimental.session.compacting": async (_input: any, output: any) => {
      const ctx: string[] = [];

      // Git state — branch + uncommitted files (names only, no diffs)
      if (worktree) {
        try {
          const branch = await $`git -C ${worktree} branch --show-current`.text().catch(() => "");
          const status = await $`git -C ${worktree} status --short`.text().catch(() => "");
          const cleanBranch = branch.trim();
          if (cleanBranch) {
            ctx.push(`## Git state (preserve across compaction)`);
            ctx.push(`- Branch: ${cleanBranch}`);
            if (status.trim()) {
              const files = status.trim().split("\n").slice(0, 20);
              ctx.push(`- Uncommitted files (${files.length} shown):`);
              for (const f of files) ctx.push(`  - ${f}`);
            } else {
              ctx.push(`- Working tree: clean`);
            }
          }
        } catch {
          // Not a git repo or git unavailable — skip silently.
        }
      }

      // Task-preservation instruction
      ctx.push(`## Task continuity (preserve across compaction)`);
      ctx.push(`- State what task you were working on and its current status.`);
      ctx.push(`- List files actively being modified.`);
      ctx.push(`- Note any blockers, dependencies, or next steps.`);
      ctx.push(`- If a make check / make lint / make test was running, note its result.`);
      ctx.push(`- Cite the Linear ticket or PR number if known.`);

      if (ctx.length > 0) {
        output.context.push(ctx.join("\n"));
      }
    },
  };
};
