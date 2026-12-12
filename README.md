# Spec-Driven Development Template

A documentation framework that keeps docs in sync with code during LLM-assisted development.

## The Problem

LLMs are fast at writing code but terrible at maintaining documentation. Docs drift within hours. By the end of a build phase, your README describes a system that no longer exists. This framework treats documentation as enforceable contracts — when code changes, the system knows which docs need updating and blocks progress until they're current.

## Quick Start

### 1. Install the templates

```bash
npx spec-driven-docs init
```

This copies all documentation templates, hooks, skills and GitHub checks into your project. Use `--force` to overwrite existing files.

### 2. Tell the LLM about your project

Open Claude Code (or your LLM of choice) in the project directory and prompt it to fill out the docs. For example:

> "Read the documentation templates in this repo. Fill out CLAUDE.md and vision.md. Delete any docs that aren't relevant. Do not write a plan yet."

The LLM reads your codebase, fills in the templates with project-specific content, and removes what doesn't apply.

### 3. Delete what you don't need

Not every project needs every file. A simple CLI tool doesn't need `artifacts.md` or `contracts.md`. A data pipeline might not need `stubs.md`. **Delete freely** — the glossary and hooks adapt to what's present.

The only files that should always exist:
- `CLAUDE.md` — LLM instructions for your project
- `docs/glossary/markdown-glossary.md` — the routing table that drives enforcement
- `docs/glossary/doc-triggers.json` — the routing table's file-path rules, checked on every pull request (edit them for your project)
- `docs/plan/plan-template.md` — the template every plan is copied from; never edited, and not a plan itself

Everything else is opt-in.

### 4. Write a plan when you're ready to build

Each plan is its own file: copy `docs/plan/plan-template.md` to `docs/plan/<plan-name>.md`, named for what the plan is for (e.g. `docs/plan/billing-v1.md`), and fill in the copy. A project can have several plans; phase numbers are per plan.

### 5. Work in phases

From here, work normally. Docs stay in sync because checks enforce it, not memory:
- Open a pull request → the docs check fails if code that a doc describes changed and the doc didn't
- Merge → the review gate holds the merge until an adversarial review of that exact commit is on record
- Complete a phase → mark it COMPLETE in the pull request that finishes it, after its validation script has run

Make the `docs` and `structure` checks required in your repository's branch protection settings, so a failing pull request can't be merged on GitHub either.

## What You Get

- **CLAUDE.md** — persistent LLM context and rules
- **vision.md** — system intent and principles
- **architecture.md** — structural overview
- **invariants.md** — non-negotiable constraints
- **models.md** — data model definitions
- **contracts.md** — interface completeness tracking
- **stubs.md** — stub registry
- **artifacts.md** — artifact type registry
- **plan-template.md** — the template each plan is copied from, as `docs/plan/<plan-name>.md` (never edited)
- **glossary.md** — term definitions
- **markdown-glossary.md** — the central routing table that drives everything
- **doc-triggers.json** — the routing table's machine-readable half: which file paths require which doc, enforced by the docs check
- **adr-template.md** — architecture decision record template
- **health-log.md** — codebase health assessment log

## Enforcement

The framework includes four layers of enforcement that prevent LLMs from ignoring documentation:

### GitHub Checks (enforced on every pull request)

Shipped via `npx spec-driven-docs init`.

| Workflow | Behavior |
|----------|----------|
| `docs-check.yml` | Fails a pull request that changes files matched by `docs/glossary/doc-triggers.json` without changing the matching doc. A doc that truly needs no change is cleared by a line in the pull request description: `No doc update: <doc path> - <why>`. Its `structure` job checks that invariants are append-only and that each plan completes its phases in order. Make both `docs` and `structure` required checks. |
| `adversarial-review.yml` | Posts a Claude review of every pull request that looks for what is wrong with it. Skips itself until the repository has the Claude GitHub App and a `CLAUDE_CODE_OAUTH_TOKEN` secret. |

### Claude Code Hooks (automatic)

Shipped via `npx spec-driven-docs init`. No setup required.

| Hook | Event | Behavior |
|------|-------|----------|
| `session-context.sh` | SessionStart | Loads the glossary routing table into Claude's context so it knows which docs to update |
| `adversarial-gate.sh` | PreToolUse (Bash, PowerShell) | Holds a pull request merge until an adversarial review of the commit being merged is recorded with `.claude/hooks/mark-adversarial.sh`, which posts the review on the pull request and prints the one merge command the gate accepts. A process gate on your computer, not a lock: it does not see merges made on GitHub. Needs `bash`, `node` and `gh`. |

### Claude Code Skills (on demand)

| Skill | Trigger | Behavior |
|-------|---------|----------|
| `codebase-health` | On demand (`/codebase-health`) | Structured assessment appended to health-log.md |

### Git Hooks (local, in this repo only)

`init` does not install these. To use them in a project, copy `scripts/hooks/` into it and run `git config core.hooksPath scripts/hooks`.

| Hook | Behavior |
|------|----------|
| `pre-commit` | Blocks commits containing AI co-authorship attributions in staged files |
| `commit-msg` | Blocks commits containing AI co-authorship attributions in commit messages |

## Learn More

- [docs/glossary/markdown-glossary.md](docs/glossary/markdown-glossary.md) — file-level contracts and the routing table that drives enforcement
- [docs/markdown-map.md](docs/markdown-map.md) — full documentation relationship analysis
