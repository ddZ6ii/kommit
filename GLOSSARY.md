# Kommit

An AI-guided daily standup in which developers turn their plans into commitments and track how reliably they keep them.

## Language

### Standup

**Standup**:
A user's one guided conversation for a given day, covering review, today and blockers.
_Avoid_: Daily, check-in, session

**Review**:
The opening step of a standup, where the user gives a status to each commitment still open from earlier days.
_Avoid_: Yesterday step, retro

**Abandoned standup**:
A standup left unfinished when its day ended.
_Avoid_: Expired, cancelled

### Commitments

**Commitment**:
A deliverable the user promises to finish on the day of the standup that created it.
_Avoid_: Task, todo, engagement, item

**Proposed commitment**:
A commitment the AI extracted that the user has not yet validated.
_Avoid_: Draft, suggestion

**Kept**:
A commitment reviewed as `done`. A day's **kept rate** is the share of its commitments that were kept.
_Avoid_: Completed, achieved

**Carry-over**:
A new commitment created from one reviewed as `partial` or `not_done`, linked back to it.
_Avoid_: Rollover, postpone, reschedule

**Dropped**:
A commitment the user consciously abandoned, so it never carries over.
_Avoid_: Cancelled, deleted

**Goal**:
Multi-day work that several commitments contribute to.
_Avoid_: Feature, project, epic

**Blocker**:
Something preventing progress, optionally tied to a commitment, open until resolved.
_Avoid_: Impediment, issue

### Time

**Workday**:
A weekday the user has declared as worked. Only workdays count in stats and streaks.
_Avoid_: Business day

**Streak**:
The number of consecutive workdays with a completed standup.

### People and spaces

**Workspace**:
The space that owns standups, commitments and goals. Every user gets a personal one.
_Avoid_: Team, organization

**Demo user**:
A temporary user created from the landing page, with seeded history and replayed AI answers.
_Avoid_: Guest, test account
