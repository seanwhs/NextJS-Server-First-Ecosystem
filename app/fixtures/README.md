# Pitfall Trap fixtures

Deliberately vulnerable or defective code used by the Companion Workbook's capstone
debugging set (D1–D6). **Never import these into routes** — they exist so learners can
reproduce each named trap locally, then apply and verify the corrective fix.

| Fixture | Trap | The defect (on purpose) | Workbook lab |
| --- | --- | --- | --- |
| `pt1-waterfall.tsx` | PT-1 Data Waterfall | Three independent queries awaited in sequence | Lab 4, D1 |
| `pt2-eager-boundary.tsx` | PT-2 Eager `'use client'` | Whole catalog hydrated because one filter needs state | Lab 8, D2 |
| `pt3-invisible-mutation.ts` | PT-3 Invisible Mutation | Repository write without cache surgery | Lab 6, D3 |
| `pt5-vulnerable-actions.ts` | PT-5 Hidden ≠ Authorized | `cancelEvent` without authorization checks | Lab 9, D5 |
| `pt6-trusting-action.ts` | PT-6 Unvalidated Action | `formData` fields trusted as types | Lab 5, D6 |

Each fixture carries a `// FIX:` comment describing the repair the capstone expects.
Run the attacks locally as described in the workbook; every successful attack against
a fixture must fail against the fixed implementation in `app/actions.ts`.
