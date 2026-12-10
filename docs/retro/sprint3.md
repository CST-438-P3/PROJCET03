# Sprint 3 retro

- Captain: Jayson Jauregui. Deputy: Joshua Shin
- Milestone: [Sprint3](https://github.com/CST-438-P3/PROJCET03/milestone/3)
- Planned vs done: 20 issues planned, 19 closed, 1 carried over
  ([#28](https://github.com/CST-438-P3/PROJCET03/issues/28) Playwright test of nearby search in CI)
- Release: [`v0.3.0`](https://github.com/CST-438-P3/PROJCET03/releases/tag/v0.3.0)

## What we did
GitHub sign-in (S1) and token checks, nearby search with distance (S5), the post page (S6), editing
and deleting posts (S7), inquiries (S9), and the admin API and screen (S10).

## What went well
- This was our biggest sprint: most MVP stories reached the app.
- Ownership rules (staff-only edits, admin-only routes) shipped with 403 tests.

## What did not
- The Playwright test of the vertical slice did not get into CI.
- Search still used the fake provider, and our own posts were not part of search.

## What we changed next sprint
Get production live (Render and Neon, [#59](https://github.com/CST-438-P3/PROJCET03/issues/59)) so the dry run uses the real URL.
