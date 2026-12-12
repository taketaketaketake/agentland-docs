// The merge gate's logic (see adversarial-gate.sh, which calls this).
//
// It does not try to parse shell. The rule is deliberately blunt:
//
//   A command that contains the GitHub CLI's pull-request merge (the word gh,
//   then "pr merge") is allowed only when the WHOLE command is exactly
//
//       gh pr merge <number> --merge|--squash|--rebase [--delete-branch] --match-head-commit <full sha>
//
//   and that commit has an adversarial review on record for that pull request
//   (written by mark-adversarial.sh). gh itself refuses if the head has moved.
//
// So a merge is always its own command, with nothing chained before or after
// it. Anything else that contains those words is held (written plainly: a
// variable, a quoted half-word or a gh alias that hides them is not seen), including a commit
// message or a document that merely mentions them: reword it ("merging the
// pull request"), or put the text in a file. That false alarm is the price of
// having no quoting or chaining rules to get wrong.
//
// This is a process gate for honest sessions, not a security boundary: it does
// not see a merge made on GitHub, through `gh api`, or by pushing to main.
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const deny = (reason) => {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `Adversarial review gate: ${reason}` } }));
  process.exit(0);
};

let command = '';
try {
  command = String((JSON.parse(readFileSync(0, 'utf8')).tool_input || {}).command || '');
} catch {
  process.exit(0);
}

// Line continuations (bash \, PowerShell `) joined, so the words can't be split across lines
const joined = command.replace(/[\\`]\r?\n/g, ' ');
// gh (any path, any case, .exe or not), then "pr merge" later in the same command,
// flags between the two words included (gh pr -R owner/repo merge)
if (!/(?:^|[^A-Za-z0-9_])gh(?:\.exe)?(?![A-Za-z0-9_-])[\s\S]*?(?:^|[^A-Za-z0-9_-])pr(?:\s+--?[A-Za-z][\w-]*(?:[ \t=]+[^\s-]\S*)?)*\s+merge(?![A-Za-z0-9_-])/i.test(joined)) process.exit(0);

const FORM = 'gh pr merge <number> --merge --match-head-commit <reviewed commit, full sha>';
const HOW = `Run the merge as its own command, exactly: ${FORM} (--squash or --rebase instead of --merge, and --delete-branch, are accepted; nothing before or after it). First record the review: .claude/hooks/mark-adversarial.sh <number> <reviewed sha> <review file>, which prints the command. If this command only mentions a merge (a commit message, a comment, a document), reword it or put the text in a file.`;

const exact = command.trim().match(/^gh pr merge (\d+) --(?:merge|squash|rebase)(?: --delete-branch)? --match-head-commit ([0-9a-f]{40})$/);
if (!exact) deny(`this command contains a pull request merge but is not the one accepted form. ${HOW}`);
const [, number, sha] = exact;

let records = process.env.ADVERSARIAL_RECORDS;
if (!records) {
  try {
    const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const common = execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd, encoding: 'utf8' }).trim();
    records = join(/^([A-Za-z]:)?[\\/]/.test(common) ? common : join(cwd, common), 'adversarial-reviews');
  } catch {
    deny(`could not find this repository's review records, so the merge is held. ${HOW}`);
  }
}

const record = join(records, sha);
if (!existsSync(record)) {
  deny(`pull request #${number} has no adversarial review of ${sha.slice(0, 7)}. Before merging: (1) start a fresh reviewer agent, give it the diff (gh pr diff ${number}) and the files it touches, not your conclusions, and ask it to find defects: wrong behavior, broken CLAUDE.md rules or invariants, risky paths changed without tests, docs that no longer match the code (the routing table in docs/glossary/markdown-glossary.md), a phase marked COMPLETE without its validation run, claims that are not true; (2) fix what is confirmed and push; a commit pushed after a review needs its own review (a short one of the new commits is enough); (3) record the review of the commit you will merge. ${HOW}`);
}
const forPr = readFileSync(record, 'utf8').match(/^pr=(\d+)$/m)?.[1];
if (forPr !== number) deny(`the review on record for ${sha.slice(0, 7)} is for pull request #${forPr ?? '?'}, not #${number}. ${HOW}`);
process.exit(0);
