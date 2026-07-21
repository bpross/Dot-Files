// PostToolUse Read → record skill reads.
// Tracks which ~/.claude/skills/<name>/SKILL.md files have been read this
// session so skill-reminder.ts won't nag about them again.

import type { Plugin } from "@opencode-ai/plugin";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { homedir } from "node:os";

const SKILLS_READ = `${homedir()}/.claude/cache/agent-state/skills-read.txt`;

export const SkillRecorder: Plugin = async () => {
  return {
    "tool.execute.after": async (input: any, output: any) => {
      if (input?.tool !== "read") return;
      const file: string =
        output?.args?.filePath ?? output?.args?.file_path ?? "";
      const m = file.match(/\/skills\/([^/]+)\/SKILL\.md$/);
      if (!m) return;
      const skill = m[1];

      mkdirSync(dirname(SKILLS_READ), { recursive: true });
      let existing = "";
      try {
        if (existsSync(SKILLS_READ)) existing = readFileSync(SKILLS_READ, "utf8");
      } catch {}
      if (existing.split("\n").includes(skill)) return;
      appendFileSync(SKILLS_READ, skill + "\n");
    },
  };
};
