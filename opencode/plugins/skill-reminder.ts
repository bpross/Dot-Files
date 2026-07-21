// PreToolUse Edit|Write → nudge to consult relevant skill.
// Reads ~/.claude/hooks/skill-map (tab-separated glob<TAB>skill-name), matches
// the file being edited against each glob, and emits a reminder for any skill
// not yet recorded in skills-read.txt.

import type { Plugin } from "@opencode-ai/plugin";
import { appendFileSync, existsSync, readFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { homedir } from "node:os";

const HOME = homedir();
const SKILL_MAP = `${HOME}/.claude/hooks/skill-map`;
const SKILLS_READ = `${HOME}/.claude/cache/agent-state/skills-read.txt`;
const SKILLS_DIR = `${HOME}/.claude/skills`;
const HINT_LOG = `${HOME}/.claude/cache/skill-hints.log`;

function globToRegExp(glob: string): RegExp {
  let r = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        r += ".*";
        i++;
      } else {
        r += "[^/]*";
      }
    } else if (c === "?") {
      r += "[^/]";
    } else if (".+^$(){}|\\".includes(c)) {
      r += "\\" + c;
    } else {
      r += c;
    }
  }
  return new RegExp("^" + r + "$");
}

export const SkillReminder: Plugin = async ({ client }) => {
  return {
    "tool.execute.before": async (input: any, output: any) => {
      const t = input?.tool;
      if (t !== "edit" && t !== "write") return;
      if (!existsSync(SKILL_MAP)) return;

      const file: string =
        output?.args?.filePath ?? output?.args?.file_path ?? "";
      if (!file) return;

      mkdirSync(dirname(SKILLS_READ), { recursive: true });
      const read = new Set(
        existsSync(SKILLS_READ)
          ? readFileSync(SKILLS_READ, "utf8").split("\n").filter(Boolean)
          : [],
      );

      const map = readFileSync(SKILL_MAP, "utf8");
      const hits: string[] = [];
      for (const line of map.split("\n")) {
        if (!line || line.startsWith("#")) continue;
        const [glob, skill] = line.split("\t");
        if (!glob || !skill) continue;
        if (read.has(skill)) continue;
        if (globToRegExp(glob).test(file)) hits.push(skill);
      }

      if (hits.length === 0) return;
      const msg =
        `REMINDER: editing ${file} — consider reading skill(s): ` +
        hits.map((s) => `'${s}' (cat ${SKILLS_DIR}/${s}/SKILL.md)`).join(", ");
      // Don't write to stderr — opencode's TUI owns the terminal.
      try {
        mkdirSync(dirname(HINT_LOG), { recursive: true });
        appendFileSync(HINT_LOG, `[${new Date().toISOString()}] ${msg}\n`);
      } catch {
        // Best-effort; never block tool execution on a write failure.
      }
    },
  };
};
