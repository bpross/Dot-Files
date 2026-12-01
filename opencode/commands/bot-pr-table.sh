#!/bin/bash
# Weekly merged-PR counts by the agent-pipeline bot: self vs production.
# Usage: bot-pr-table.sh [weeks]   (default 12; Monday-start weeks)
set -euo pipefail

N="${1:-12}"
case "$N" in (*[!0-9]*|'') N=12;; esac
[ "$N" -gt 26 ] && N=26
# org: and repo: are conflicting positive qualifiers (GitHub drops one), so the
# self query carries repo: alone and the prod query carries org: plus -repo:.
BASE="author:app/moov-agent-pipeline+is:pr+is:merged"

count() { # count <full-query>
  local r
  for attempt in 1 2; do
    if r=$(gh api "search/issues?q=$1&per_page=1" --jq .total_count 2>/dev/null); then
      printf '%s\n' "$r"
      return
    fi
    sleep 60
  done
  echo ERR
}

u=$(( $(date +%u) - 1 ))
for (( i = N - 1; i >= 0; i-- )); do
  off=$(( u + 7 * i ))
  mon=$(date -v-${off}d +%F)
  sun=$(date -v-${off}d -v+6d +%F)
  s=$(count "repo:moovfinancial/agent-pipeline+$BASE+merged:$mon..$sun")
  p=$(count "org:moovfinancial+$BASE+-repo:moovfinancial/agent-pipeline+merged:$mon..$sun")
  printf '%s\t%s\t%s\t%s\n' "$mon" "$s" "$p" "$(( s + p ))"
  sleep 1
done
