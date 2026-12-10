# 2. Start nearby search with a fake pet provider

- Date: 2026-11-09
- Status: Superseded by [0003](0003-rescue-groups-for-nearby-search.md)

## Context
Nearby search (S5) needs pets with a location. We did not have a Rescue Groups API key yet, and we
wanted the search rules (ZIP check, distance, nearest first) built and tested in Sprint 2.

## Decision
Search reads pets through a `PetListingProvider` interface. The first implementation,
`FakePetListingProvider`, returns three sample pets, and `ZipCoordinateService` knows a few ZIP codes.
Code: [#31](https://github.com/CST-438-P3/PROJCET03/pull/31).

## Consequences
The search rules and tests did not wait for the external API. The results are not real pets, and only
a few ZIP codes work, so this could not ship as the product.
