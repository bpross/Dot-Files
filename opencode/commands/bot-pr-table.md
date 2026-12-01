---
description: Weekly merged-PR table for the bot (app/moov-agent-pipeline) - PRs against itself (agent-pipeline repo) vs production repos, Monday-start weeks
---

!`$HOME/.config/opencode/commands/bot-pr-table.sh "$ARGUMENTS"`

Render the TSV above as a markdown table with columns: Week of | agent-pipeline (self) | production repos | total. The rows are PRs merged by the bot, bucketed by merge date into Monday-start weeks. The current week is partial.

Add at most two short observations, for example a new record, a zero-production week, or the self:production ratio over the shown span. Do not re-run the script or start a polling loop. If a row shows ERR, say the GitHub rate limit blocked the count.
