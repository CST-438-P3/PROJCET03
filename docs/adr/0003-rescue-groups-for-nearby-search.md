# 3. Use Rescue Groups for nearby search

- Date: 2026-11-19
- Status: Accepted. Supersedes [0002](0002-fake-pet-provider-first.md)

## Context
Adopters need real pets near them, and the fake provider from ADR 0002 only had three sample pets.
We got a Rescue Groups API key.

## Decision
Add `RescueGroupsPetListingProvider` behind the same `PetListingProvider` interface. It is on when
the `pet-provider` Spring profile is active and `RESCUE_GROUPS_API_KEY` is set (production). Without
them, the fake provider still runs, so local runs and tests need no key.
Code: [#52](https://github.com/CST-438-P3/PROJCET03/pull/52).

## Consequences
Search shows real pets from many shelters. Their ids are Rescue Groups ids, not our post ids, so the
app opens them as listings, not through `GET /posts/{postId}` ([#66](https://github.com/CST-438-P3/PROJCET03/pull/66)). Our own posts are
not merged into these results yet, and distance, species and shelter names still need work
([#13](https://github.com/CST-438-P3/PROJCET03/issues/13)).
