// worktree-status — consolidated "where am I" check for Moov Go service repos.
// Replaces 4-5 bash calls (git branch, git status, git log, gh pr status, make
// check status) with one tool call. Saves ~500 tokens of bash output per check.
//
// Added 2026-07-21: session-retro showed `git status`, `git diff`, `git log`,
// and `gh` among the top bash buckets. This tool collapses the common prefix.

import { tool } from "@opencode-ai/plugin";

export default tool({
  description:
    "Get a consolidated worktree status: current branch, uncommitted files, commits vs main, and PR status. Use at session start or before committing to get oriented in one call instead of running git/gh commands separately.",
  args: {
    worktree: tool.schema
      .string()
      .optional()
      .describe("Path to the git worktree. Defaults to the session worktree."),
  },
  async execute(args, context) {
    const wt = args.worktree || context.worktree || context.directory;
    const $ = Bun.$;

    async function run(cmd: string[]): Promise<string> {
      try {
        return (await $`${cmd}`.cwd(wt).quiet().text()).trim();
      } catch (e: any) {
        return `error: ${e.message || e}`;
      }
    }

    // Run all checks in parallel for speed
    const [branch, status, logMain, prStatus] = await Promise.all([
      run(["git", "branch", "--show-current"]),
      run(["git", "status", "--short"]),
      run(["git", "log", "--oneline", "-10", "origin/main..HEAD"]),
      run(["gh", "pr", "status", "--json", "number,title,state,reviewDecision"]),
    ]);

    const lines: string[] = [];
    lines.push(`## Worktree: ${wt}`);
    lines.push(`- Branch: ${branch || "(detached)"}`);

    if (status && !status.startsWith("error")) {
      const files = status.split("\n").filter(Boolean);
      if (files.length === 0) {
        lines.push(`- Working tree: clean`);
      } else {
        lines.push(`- Uncommitted files (${files.length}):`);
        for (const f of files.slice(0, 30)) lines.push(`  ${f}`);
        if (files.length > 30) lines.push(`  ... and ${files.length - 30} more`);
      }
    } else if (status.startsWith("error")) {
      lines.push(`- Working tree: ${status}`);
    }

    if (logMain && !logMain.startsWith("error")) {
      const commits = logMain.split("\n").filter(Boolean);
      if (commits.length === 0) {
        lines.push(`- Commits vs main: none (up to date or no main tracking)`);
      } else {
        lines.push(`- Commits vs main (${commits.length}):`);
        for (const c of commits.slice(0, 10)) lines.push(`  ${c}`);
      }
    } else if (logMain.startsWith("error")) {
      lines.push(`- Commits vs main: ${logMain}`);
    }

    if (prStatus && !prStatus.startsWith("error")) {
      try {
        const pr = JSON.parse(prStatus);
        const current = pr.currentSelection || pr.current;
        if (current) {
          lines.push(
            `- PR #${current.number}: ${current.title} (${current.state}${
              current.reviewDecision ? `, ${current.reviewDecision}` : ""
            })`,
          );
        } else {
          lines.push(`- PR: none open for this branch`);
        }
      } catch {
        lines.push(`- PR: (could not parse gh output)`);
      }
    } else if (prStatus.startsWith("error")) {
      lines.push(`- PR: ${prStatus}`);
    }

    return lines.join("\n");
  },
});
