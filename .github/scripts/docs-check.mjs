// Docs check: a pull request that changes code a doc describes must change that
// doc too, or say in its description why the doc needs no change.
//
// Rules: docs/glossary/doc-triggers.json (see its $comment).
// Opt-out, one line per doc in the pull request description:
//   No doc update: docs/models.md - the migration only renames an index
//
// In CI: run by .github/workflows/docs-check.yml with BASE_SHA, HEAD_SHA and PR_BODY.
// Locally: BASE_SHA=origin/main node .github/scripts/docs-check.mjs
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const RULES_FILE = 'docs/glossary/doc-triggers.json';
const base = process.env.BASE_SHA || process.argv[2];
const head = process.env.HEAD_SHA || 'HEAD';
const body = process.env.PR_BODY || '';

if (!base) {
  console.error('Set BASE_SHA (the commit the pull request is compared with).');
  process.exit(2);
}
if (!existsSync(RULES_FILE)) {
  console.log(`No ${RULES_FILE}: nothing to check.`);
  process.exit(0);
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// Glob to regex: ** any folders, * within one folder, ? one character
const globRe = (glob) => {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
};
const matchesAny = (file, globs = []) => globs.some((g) => globRe(g).test(file));

const { rules = [] } = JSON.parse(readFileSync(RULES_FILE, 'utf8'));

// Files changed in the pull request, with A for added
const changed = new Map();
for (const line of git('diff', '--name-status', '--no-renames', `${base}...${head}`).split('\n')) {
  const [status, file] = line.split('\t');
  if (file) changed.set(file, status);
}

const addedLines = (file) =>
  git('diff', '-U0', `${base}...${head}`, '--', file)
    .split('\n')
    .filter((l) => l.startsWith('+') && !l.startsWith('+++'))
    .map((l) => l.slice(1));

// "No doc update: <doc> - <reason>" (any dash), the reason at least a few words
const optedOut = new Map();
for (const m of body.matchAll(/^\s*No doc update:\s*`?([^\s`]+)`?\s*[-–—:]+\s*(.+?)\s*$/gim)) {
  if (m[2].length >= 10) optedOut.set(m[1], m[2]);
}

const failures = [];
for (const rule of rules) {
  if (!rule.update || !existsSync(rule.update)) continue;
  const hits = [...changed.entries()]
    .filter(([file, status]) => file !== rule.update)
    .filter(([file, status]) => (rule.when && matchesAny(file, rule.when)) || (rule.added && status === 'A' && matchesAny(file, rule.added)))
    .filter(([file]) => !matchesAny(file, rule.except))
    .map(([file]) => file)
    .filter((file) => !rule.addedLineMatches || addedLines(file).some((l) => new RegExp(rule.addedLineMatches).test(l)));
  if (hits.length === 0) continue;
  if (changed.has(rule.update)) continue;
  if (optedOut.has(rule.update)) {
    console.log(`OK (no update needed, per the description): ${rule.update} - ${optedOut.get(rule.update)}`);
    continue;
  }
  failures.push({ rule, hits });
}

if (failures.length === 0) {
  console.log('Docs check passed: every triggered doc was updated or has a reason on record.');
  process.exit(0);
}

for (const { rule, hits } of failures) {
  const shown = hits.slice(0, 5).join(', ') + (hits.length > 5 ? `, and ${hits.length - 5} more` : '');
  console.log(`::error file=${rule.update}::${rule.because}: ${shown} changed, but ${rule.update} did not.`);
}
console.log(`
Update each doc above in this pull request. If one truly needs no change, add a line
to the pull request description saying why, then re-run the check:
  No doc update: <doc path> - <why it needs no change>
Rules: ${RULES_FILE}. Routing table: docs/glossary/markdown-glossary.md.`);
process.exit(1);
