# Manual browser verification checklist for EPIACADEMY-Platform-Fixed-v4.html

Environment status: the build sandbox has **no browser**, so this protocol must be
run by a human on a real device. Each item is pass/fail; record results with the
browser name/version and screen size used.

## Desktop (Chrome/Edge/Chromium, ≥1280px width)

1. Open the file via `file://` — header renders, no blank page, console free of
   red errors (DevTools → Console).
2. Nav shows `Lesson OUTB-101`; clicking it renders 13 sections in this order:
   header card → Learning Outcomes → Prerequisites → Scientific Explanation →
   Operational Definitions → Methods (cards 70 / 61 / 55 / 90.2%) → Worked
   Examples → Cleaning SOP → Field Scenario → **Transfer Scenario** → Knowledge
   Checks → References (R1–R4 + claim map) → Assessment Criteria.
3. Transfer Scenario: all 4 tasks visible; "Model answer" is collapsed inside a
   `<details>` element; clicking the summary expands it; collapsing works.
4. Knowledge Checks: "Check answer" buttons disabled until an option/number is
   chosen; correct answers show green feedback ("Correct. …"); a wrong answer on
   Q1 shows red "Not yet. …" with the corrective explanation; score line reads
   "… of 5 checked (… attempted)".
5. Numeric Q3: entering `-4` then Check → red feedback; entering `4` → green.
6. Mark complete → button text changes and Learning Paths shows the unit done.
7. Reload the page (F5) → completion state still marked (localStorage).
8. Unmark → state clears after reload.
9. DevTools → Network → Offline: mark another path unit → reload with Offline
   still on → change persisted (offline-first store). Export toolbar → JSON
   downloads; Import the same JSON → data intact; import a corrupted file →
   graceful reset, no crash.

## Phone emulation (DevTools device toolbar, 390×844) AND a real Android device

10. All 13 sections render without horizontal scroll; tables inside cards scroll
    horizontally instead of overflowing.
11. Radio options and buttons comfortably tappable (≥40px targets); no text
    truncation in outcome list or reference table.
12. `<details>` summary tappable; expanded model answer readable.
13. Completion button reachable and its state visible after reload.

## Recording results

Append a section to this file: date, device/browser, item-by-item pass/fail,
and any console errors verbatim. Only after items 1–13 pass on both real
hardware classes can the visual claim "verified in a real browser" be made.
