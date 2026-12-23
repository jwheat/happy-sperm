# Phase N Status — <Phase Name>

> Status report for a multi-model handoff. Spec: `../PHASES.md` §N. Live status: `../PROGRESS.md`.
>
> Created: YYYY-MM-DD · Last updated: YYYY-MM-DD

## Status: NOT STARTED / IN PROGRESS / BLOCKED / DONE (verified)

- Owner: <model/session or unassigned>
- Depends on: <phases>
- Blocks: <phases>
- Estimated shape: <files / rough scope>
- Blocker details (if BLOCKED): <what is needed to unblock>

## Objective

<One paragraph: what this phase delivers and what must remain true afterwards.>

## Pre-flight

- [ ] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [ ] `git status --short` — record baseline; do not revert pre-existing user work
- [ ] Confirm `npm run build` is clean at phase start

## Work checklist

- [ ] <file-level deliverable 1>
- [ ] <file-level deliverable 2>
- [ ] <refactor / integration step>
- [ ] <docs update>

## Acceptance criteria

- [ ] `npm run build` succeeds
- [ ] Manual playthrough of the affected flows
- [ ] No regressions in mobile touch controls / audio suspend on tab blur
- [ ] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Risks / watch-outs

- <known traps, e.g. pooling, config shape, scene data, autoplay policy>

## Deviations from `PHASES.md`

<Record any scope changes, dropped items, or design decisions made mid-phase; also add decisions to
the Decisions log in `../PROGRESS.md`.>

## Handoff notes for the next model

- <what to read, what state was left in, what the next phase is>
