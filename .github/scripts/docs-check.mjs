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

// core.quotepath=false and -z keep file names with spaces or non-ASCII characters intact
const git = (...args) => execFileSync('git', ['-c', 'core.quotepath=false', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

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
// (a moved file counts as deleted at its old path and added at its new one)
const changed = new Map();
const fields = git('diff', '--name-status', '--no-renames', '-z', `${base}...${head}`).split('\0');
for (let i = 0; i + 1 < fields.length; i += 2) {
  if (fields[i + 1]) changed.set(fields[i + 1], fields[i]);
}

const addedLines = (file) =>
  git('diff', '-U0', `${base}...${head}`, '--', `:(literal)${file}`)
    .split('\n')
    .filter((l) => l.startsWith('+') && !l.startsWith('+++'))
    .map((l) => l.slice(1));

// "No doc update: <doc> - <reason>" (any dash), the reason at least a few words.
// May start a bullet or a quote; lines inside code blocks don't count.
const optedOut = new Map();
const prose = body.replace(/^\s*(```|~~~)[\s\S]*?^\s*\1.*$/gm, '');
for (const m of prose.matchAll(/^\s*(?:[-*+>]\s*)*No doc update:\s*`?([^\s`]+)`?\s*[-–—:]+\s*(.+?)\s*$/gim)) {
  if (m[2].length >= 10) optedOut.set(m[1].replace(/^\.\//, ''), m[2]);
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
