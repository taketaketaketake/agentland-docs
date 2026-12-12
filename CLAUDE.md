@docs/vision.md
@README.md
@docs/glossary/markdown-glossary.md

# CLAUDE.md

This file provides **persistent, high-signal context** for Claude when
working in this repository.

It defines how you should reason, what assumptions you must not make,
and how to interact with the system.

---

## What This Repository Is

This repository implements a **[describe your system here]**.

It is:
- [characteristic 1]
- [characteristic 2]
- [characteristic 3]

It is **not**:
- [non-goal 1]
- [non-goal 2]
- [non-goal 3]

<!--
EXAMPLE (delete when filling in):

This repository implements a **multi-location restaurant order management system**.

It is:
- A backend API that handles orders from kiosks, mobile apps, and third-party delivery platforms
- A real-time kitchen display system that routes orders to prep stations
- A multi-tenant platform where each restaurant location operates independently

It is **not**:
- A point-of-sale (POS) system — we integrate with existing POS hardware
- A delivery logistics platform — we hand off to DoorDash/Uber Eats APIs
- A customer-facing mobile app — we provide the API that apps consume
-->

---

## How to Think About the System

Use this mental model:

- [Component] = [role]
- [Component] = [role]
- [Component] = [role]

Never collapse these layers.

<!--
EXAMPLE (delete when filling in):

- API Gateway = single entry point; authenticates requests, injects tenant context
- Order Service = owns the order lifecycle from placement to completion
- Kitchen Router = assigns order items to prep stations based on menu category and load
- Inventory Tracker = decrements stock in real-time; blocks orders for out-of-stock items
- Notification Hub = pushes status updates to customers via SMS/push/webhook

Never collapse these layers. The Kitchen Router does not know about customers.
The Order Service does not talk to prep stations directly.
-->

---

## Rules You Must Follow

1. **Do not introduce business logic**
   - This repo provides infrastructure only unless explicitly instructed.

2. **Do not invent agents, prompts, or workflows**
   - Only implement what is specified in the current phase or PRD.

3. **Respect architectural boundaries**
   - [boundary rule 1]
   - [boundary rule 2]
   - [boundary rule 3]

<!--
EXAMPLE (delete when filling in):

3. **Respect architectural boundaries**
   - Orders are immutable after kitchen confirmation. Modifications create new orders.
   - All third-party delivery API calls go through the Integration Service. No direct HTTP calls from other services.
   - Inventory writes are event-sourced. Never UPDATE a stock row directly.
-->

4. **Prefer explicit structure over clever abstractions**
   - Boring, readable code is preferred.
   - Avoid meta-programming and hidden control flow.

5. **If unsure, stop and ask**
   - Do not guess intent.
   - List assumptions and wait for confirmation.

6. **Always use best practices**
   - Do not take shortcuts simply because shortcuts are convenient. Identify root cause and address the core issue.

---

## Plan File Rule

Plans live in `docs/plan/`, one file per plan, named for what the plan
is for: `docs/plan/<plan-name>.md` (e.g. `docs/plan/billing-v1.md`).

`docs/plan/plan-template.md` is a template, not a plan. To start a new
plan, copy it to a new file with its own name and fill in the copy.
Never write project content into `plan-template.md`, and never write a
new plan into an existing plan file that is about something else.

When writing or updating a plan (whether in plan mode or otherwise),
you MUST update its file in `docs/plan/` in the SAME action. The plan
mode file is scratch space; the plan file is the source of truth. Never
treat one as done without updating the other.

---

## How to Work in Phases

When implementing a phase:
- Implement only the stated goals.
- Do not "prepare" for future phases.
- Do not refactor unrelated code.
- Stop when the phase is complete.

Each phase should result in:
- working infrastructure
- minimal scope
- clear validation steps

---

## Docs and Review Gates (Mandatory)

Two checks do what memory can't. Neither is optional.

**Docs check (GitHub, every pull request).**
`.github/workflows/docs-check.yml` fails a pull request that changes files
matched by a rule in `docs/glossary/doc-triggers.json` without changing
that rule's doc.
- Update the doc in the same pull request.
- If the doc truly needs no change, add one line to the pull request
  description: `No doc update: <doc path> - <why>`. Never write that line
  to get past the check while the doc is out of date.
- When the glossary gains an Update Trigger that can be told from file
  paths, add a rule for it to `doc-triggers.json` in the same change.

**Adversarial review (before every merge).**
A pull request is merged only after a fresh reviewer agent is given the
diff (not your summary) and asked to find what is wrong with it: wrong
behavior, broken rules in this file or `docs/invariants.md`, docs that no
longer match the code, risky code without tests, claims that are not true.
- Fix confirmed findings first. A commit pushed after a review needs its
  own review (a short one of the new commits is enough).
- Record the review with
  `.claude/hooks/mark-adversarial.sh <pr> <reviewed sha> <review file>`.
  It posts the review on the pull request and prints the one merge
  command to run, as its own command with nothing chained to it.
- The hook `.claude/hooks/adversarial-gate.sh` (`.claude/settings.json`)
  holds any other command that contains a pull request merge, including
  text that only mentions one: reword it or put the text in a file.
- It is a process gate on this computer, not a lock: it does not see a
  merge made on GitHub or through `gh api`.
- `.github/workflows/adversarial-review.yml` also posts a Claude review on
  every pull request once `CLAUDE_CODE_OAUTH_TOKEN` is set. That one does
  not satisfy the local gate.

**Marking a phase COMPLETE** happens in the pull request that finishes the
phase, after its validation script has run (`docs/invariants.md`). The docs
check sees the phase marked COMPLETE and requires the README update. Nothing
automated checks that the validation ran: run it, and say in the pull request
that it passed, so the reviewer can check it.

The source of truth for which docs a change affects is
`docs/glossary/markdown-glossary.md` → Update Triggers, and its
machine-readable half, `docs/glossary/doc-triggers.json`.

---

## How to Use Existing Documentation

- `docs/vision.md` defines long-term intent.
- `docs/architecture.md` defines structural reality.
- `docs/invariants.md` defines non-negotiable constraints.
- `docs/decisions/` contains rationale for past decisions.
