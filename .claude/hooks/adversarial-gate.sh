#!/bin/bash
# PreToolUse hook (registered in .claude/settings.json for Bash and PowerShell):
# a pull request is not merged from a Claude session until an adversarial review
# of the commit being merged is on record.
#
# The review is a second reader with no stake in the change: a fresh agent given
# the diff and asked to find what is wrong with it, not the author's summary.
# Confirmed findings are fixed first; a commit pushed after a review needs its
# own review (a short one of the new commits is enough). Then:
#   .claude/hooks/mark-adversarial.sh <pr number> <reviewed commit sha> <review file>
#   gh pr merge <pr number> --merge --match-head-commit <reviewed commit sha>
# The merge is run as its own command, exactly in that form.
#
# The rules are in adversarial-gate.mjs. This wrapper keeps every other command
# fast: nothing is started unless the command mentions a merge.
input="$(cat)"
case "$input" in *merge*) ;; *) exit 0 ;; esac
if ! command -v node >/dev/null 2>&1; then
  # Without node the command can't be checked: hold what looks like a pull request merge
  if [[ "$input" =~ pr([[:space:]]|\\[tnr])+(-[^[:space:]]*([[:space:]]|\\[tnr])+[^[:space:]]*([[:space:]]|\\[tnr])+)*merge ]]; then
    printf '%s' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Adversarial review gate: node is not available to check this command, so a command that looks like a pull request merge is held. Install node to merge."}}'
  fi
  exit 0
fi
printf '%s' "$input" | node "$(dirname "$0")/adversarial-gate.mjs"
