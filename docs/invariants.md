# System Invariants

This document defines **non-negotiable invariants** of the system.

These invariants are architectural constraints that must hold regardless
of implementation details, agent behavior, model choice, or future
feature additions.

If a change violates one of these invariants, the change is incorrect
and must be revised or rejected.

---

## 1. [Invariant Name]

[Description of what must always be true]

---

## 2. [Invariant Name]

[Description of what must always be true]

---

## 3. [Invariant Name]

[Description of what must always be true]

---

## Triggered Docs Change With the Code

**A pull request that changes what a doc describes changes that doc too, or records why it doesn't need to.**

- Which docs a change affects: `docs/glossary/markdown-glossary.md` → Update Triggers, and its machine-readable half, `docs/glossary/doc-triggers.json`.
- "Records why": one line in the pull request description, `No doc update: <doc path> - <why>`.

This invariant is enforced by:
- `.github/workflows/docs-check.yml` (fails the pull request; make it a required check)
- the adversarial review, which checks docs the rules can't see

---

## Pull Requests Are Merged Only After Adversarial Review

**No pull request is merged until a fresh reviewer, given the diff and not the author's account, has looked for what is wrong with the commit being merged, and confirmed findings are fixed.**

This invariant is enforced by:
- `.claude/hooks/adversarial-gate.sh` (holds the merge until the review is recorded with `.claude/hooks/mark-adversarial.sh`)
- `CLAUDE.md` Docs and Review Gates (behavioral rule)

---

## Phase Completion Requires Validation

**A phase MUST NOT be marked COMPLETE unless its corresponding validation script has been executed successfully.**

Rules:
- Every phase that introduces or modifies executable behavior MUST have a validation script.
- Validation scripts MUST be run before phase status is marked COMPLETE.
- A passing test suite is insufficient without phase-scoped validation.

Violation of this invariant invalidates phase completion.

This invariant is enforced by the adversarial review, which checks that a phase marked COMPLETE had its validation run.
