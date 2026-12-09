# QA: Hero pill rotation interval

## Plan

- Confirm the hero category pill does not rotate before 2,000 ms and rotates at 2,000 ms.
- Run the focused `LandingHero.test.tsx` test.

## Result

- Updated the rotation interval to 2,000 ms and added a boundary check at 1,999/2,000 ms.
- Passed: `pnpm --filter web exec vitest run src/features/landing/components/__tests__/LandingHero.test.tsx -t 'cycles Indonesian app categories|keeps static category'` (2 tests).
- The full test file has a pre-existing navigation expectation failure: it does not include the current `Harga` link. The initial wider run also reported unrelated failures in other feature tests.

## Guidance

- The `modern-web-guidance` skill/tool is not available in this session.
