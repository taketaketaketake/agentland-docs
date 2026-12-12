#!/bin/bash
# Record an adversarial review of one commit of a pull request (see
# adversarial-gate.sh). The commit must be the pull request's head: a review of
# an older commit does not cover what was pushed after it.
#   .claude/hooks/mark-adversarial.sh 57 <reviewed commit sha> /path/to/review.md
# The file is the reviewer's findings and, for each, what was done about it.
# The review is posted on the pull request, then the record is written.
# Prints the one merge command the gate accepts.
set -e
n="$1"; sha="$2"; file="$3"
[[ "$n" =~ ^[0-9]+$ && "$sha" =~ ^[0-9a-f]{7,40}$ ]] || { echo "Usage: mark-adversarial.sh <pr number> <reviewed commit sha> <review file>" >&2; exit 1; }
[ -f "$file" ] || { echo "No review file at: $file" >&2; exit 1; }
size="$(wc -c < "$file")"
[ "$size" -ge 200 ] || { echo "The review file is too short to be a review. Record the findings and what was done about each." >&2; exit 1; }
[ "$size" -le 60000 ] || { echo "The review file is too long to post as one comment (60,000 characters). Shorten it." >&2; exit 1; }
head="$(gh pr view "$n" --json headRefOid -q .headRefOid)"
[ -n "$head" ] || { echo "Could not read pull request #$n." >&2; exit 1; }
case "$head" in
  "$sha"*) ;;
  *) echo "Pull request #$n is now at ${head:0:7}, not $sha: commits were pushed after the review. Have the new commits reviewed (git diff $sha $head), then record that review." >&2; exit 1 ;;
esac
records="${ADVERSARIAL_RECORDS:-$(git rev-parse --git-common-dir)/adversarial-reviews}"
mkdir -p "$records"
# Posted first: if the post fails there is no record, and a second run posts once.
{ printf '## Adversarial review of %s\n\n' "${head:0:7}"; cat "$file"; } | gh pr comment "$n" --body-file - >/dev/null
{ printf 'pr=%s\nreviewed=%s\n\n' "$n" "$(date -u +%Y-%m-%dT%H:%MZ)"; cat "$file"; } > "$records/$head.tmp"
mv "$records/$head.tmp" "$records/$head"
echo "reviewed: #$n at ${head:0:7}"
echo "merge with (as its own command):"
echo "gh pr merge $n --merge --match-head-commit $head"
