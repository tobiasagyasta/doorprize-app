# OpenCode implementation brief · Christmas raffle · Separate Christmas Draws page

Implement the audience presentation on a new, opt-in Christmas draws page in doorprize-app. Deliver a working route, check the result in a browser and report the files changed, tests run and remaining limitations. This document is the implementation brief. The repository determines actual file paths and data contracts.

## 1. Boundaries and integration

1. Locate the existing draws page, its audience view, draw trigger, reveal timing, winner source, replay behavior and operator controls. Trace how a completed draw differs from a pending one. Preserve those contracts. Run the existing flow once with safe test data if available. Never run a live draw for testing.
2. Keep the original Draws route, default button, label, link, shortcuts and presentation exactly as in the recording. Add one sibling route, suggested path `/draws/christmas`. Follow the repository’s actual route structure, event parameters, authorization and access rules. Keep Christmas components, styles, helpers and tests isolated to this new route. Reuse existing read-only data access and draw contracts. Do not change shared behavior.
3. The only permitted change outside the new route is one secondary button labeled **Undian Natal (Uji Coba)** beside the existing Draws launcher on the operator screen. Match its styling, access restrictions and navigation target. Pass the same event and draw context. Use a navigation link styled as a button, never a submit action or the handler that performs a draw. Leave the original launcher primary. No automatic redirects or saved preference. Keep the button off the projected display.
   - For comparison, use an existing test event or a local fixture with fictional winners. Never mix fixture data with live results. Opening the new page does not create a test draw. If no result is available, show the waiting state.
   - For fallback, exit presentation mode and use the original launcher. Both views should read the same authorized result for the same draw ID. If the original flow only holds results in memory, flag this limitation before live use and switch between rounds. Never initiate a new draw to recover a missing result.
   - Leave all other UI, global styles, API endpoints, Prisma schema, auth, imports and selection logic unchanged. No new mutations, packages or lockfile edits.
4. A visual replay reuses the existing ordered result. Navigation, resize, effects, timers, reconnection and replay must never select or write winners. Keep any genuine redraw behind its existing explicit operator action. Preserve the existing way to enter and exit presentation mode. Keep operator controls reachable off the projected canvas.
5. Absolute silence throughout. No audio assets, playback calls, speech, synthesized ticks, autoplay video or sound on completion. Suppress audio only inside the new route. Do not mute unrelated pages.

**Baseline from the supplied recording.** The prize heading and four cycling cards barely change when the result lands. Use the following composition only on the Christmas route. During anticipation the audience should read the prize first. After the reveal the winner names take the central area and the prize remains legible above them. Never cycle through real participant names as decoys.

## 2. Art direction · Bintang Natal

Build the visual around a single warm star above a deep evergreen stage. Its light creates the anticipation, its rays open the stage, and its final position anchors the prize heading. The effect should read as Christmas even without a holiday caption.

| Element | Treatment |
| --- | --- |
| Canvas | Pine black #041712 with a broad emerald #0A382C glow near the top. Keep the center nearly uniform. |
| Christmas accents | Two cropped folds of crimson ribbon #A41F39 at opposite outer corners, edged in muted gold. Shape with CSS or an original inline vector. Keep within the perimeter. |
| Star | Original elongated four-point gold star with four shorter diagonal rays and a small ivory core. Soft halo on a separate layer. Use one hero star and a few dim pinpoints. |
| Primary text | Warm ivory #FFF8E8, weight 800–900, tight spacing around -0.025em. Solid fill throughout the hold. |
| Prize after reveal | Champagne #FFD681, weight 700–800. Keep the label separate from the names by space and scale. |
| Motion accents | Gold #F8BF52, ivory and small touches of cranberry. Two outward bursts, then complete stillness. |

Use the heaviest suitable sans already available locally. Fall back to Arial Black, Arial, system-ui, sans-serif with adequate glyph coverage. No runtime font or asset downloads. Keep the original casing, punctuation and diacritics of names. Uppercase the prize visually if the measured result fits. Use Indonesian audience copy. Do not invent a church name, date, sponsor, slogan or verse.

No cards, pill badges, slot machines, persistent snow over the center, spinning wheels, emoji, navigation, visible replay button or dashboard on the stage. Avoid flashing the entire screen. Create impact through synchronized movement, a brief pause and a sudden change in scale.

## 3. Two treatments, one presentation

Use an existing explicit prize tier if available. Otherwise default to Grand for a single winner and Kinetic for multiple winners. Keep the mapping in one route-local function so a single ordinary prize or a premium group can use the other treatment later. Never infer value from prize text. Both treatments support every group size.

### Grand · the star opens

| Time from start | Direction |
| --- | --- |
| 0–1.0 s | The star rises a short distance and brightens. Two arcs of gold light trace inward from the top corners. The centered prize settles from 96% scale to full size. |
| 1.0–4.0 s | Show 3, 2, 1 below the prize. Each numeral gently contracts from 112% to 100% as one ring of light closes around it. Keep the prize still. |
| 4.0–4.35 s | Freeze the star and dim only the outer glow. Leave the prize readable. This quiet beat replaces a drumroll. |
| 4.35–5.0 s | Move the prize to the header. The star splits its light into two sweeping rays that travel outward. Uncover the full name from the center with a horizontal mask. Settle from 94% to 100% scale. |
| 5.0–6.4 s | Fire one mirrored pair of gold foil bursts at the sides. Let the rays fade. Hold the complete result for photos until the operator advances. |

### Kinetic · the ribbon opens

| Time from start | Direction |
| --- | --- |
| 0–0.6 s | Reveal the oversized prize from behind two broad horizontal masks. Two slim red ribbons sweep in beneath it. |
| 0.6–3.6 s | Show 3, 2, 1 in the same reserved space. Each digit slides up and stops cleanly. A gold highlight travels along the ribbons once per beat. |
| 3.6–3.85 s | Motion stops. The ribbons meet under the prize. |
| 3.85–4.35 s | The ribbons snap outward toward the sides as the prize moves up. Bring each name up through its own mask over 320 ms, staggered by 60 ms. Reserve all rows before the first enters. |
| 4.35–5.35 s | Brief edge sparks fade. The last name receives the same static reading time as the first. |

Timings are design defaults. Honor the existing reveal deadline if one exists. Scale the lead-in to fit it, skipping countdown beats if necessary. Never expose names early. If the result is late, hold the prize with a gently illuminated star and “Menunggu hasil”. Never restart the countdown on polling. A completed result opened on refresh goes directly to its readable hold.

## 4. Stage and visual hierarchy

Design for a 3.5 m × 2 m landscape display (7:4). Check 1890 × 1080 and 1920 × 1080. Use the actual available viewport and scale from a 1920 × 1080 reference. Center the stage, extend the background to fill spare space and never stretch letters. Use a route-local container and measure its actual inner bounds.

| Region | Reference at 1920 × 1080 |
| --- | --- |
| Safe area | 7% left and right, 6% top and bottom. No essential content outside. |
| Before | Star near 19% height, prize centered around 45%, countdown around 70%. Prize 184 px, countdown 112 px, optional count 52 px. |
| Result | Star and prize in top 6–24%. Names occupy 27–82%. Optional range at 86–94%. |
| Text | Prize above result 64 px, single name 144 px, grouped names 96 px, progress 44 px. These are starting sizes for rehearsal. |
| Effects | Clip particles to the outer 6% on each side. Keep the bottom center clear of decoration and all important names above the bottom 18%. |

Use consistent type sizes within each layout. A two-line prize can take extra header space. Recalculate available height before packing names. Keep the result prize smaller than the smallest winner. Reserve breathing room around descenders, accents and wrapped lines.

### Example frames using fictional data

The diagrams show reading order. Center the actual compositions. No drawn boxes or code-style type.

```text
        GRAND · BEFORE                      GRAND · HOLD

               ✦                                  ✦
                                            SEPEDA LISTRIK
        SEPEDA LISTRIK
                                            Alexandra Maria
               3                             Kusumawardani

          1 PEMENANG
```

```text
       KINETIC · BEFORE                   KINETIC · PAGE TWO

               ✦                                  ✦
                                               DIM SUM
            DIM SUM                         Grace Natalia
                                            Rizky Pratama
               3                          Johannes Christian
                                               Simatupang
          10 PEMENANG                      5–7 DARI 10 PEMENANG
```

Treat the last two lines of the long name as one block. Keep wrapped lines close together and separate people by a noticeably larger gap. Use a short gold divider between people only if a wrapped name could look like two winners. No numbered ranking.

## 5. Ten or more winners and long names

**Run the buildup once per draw.** For a bulk prize use full-width stacked rows across every page. This keeps the eye in one place as the MC reads down. Allow up to four people per page. Use two lines for a long name, consuming the corresponding space. Keep one consistent group font size across pages, including a final page with fewer people.

| Result | Default composition |
| --- | --- |
| 1 | Centered spotlight. Balance two or three lines if needed. |
| 2 | Two full-width name blocks, equal emphasis. |
| 3–4 | Stacked rows. A 2 × 2 arrangement is optional only when all four short names fit at the group size and are unambiguous. |
| 5+ | Measured, ordered pages. Show the exact inclusive range and total. Never switch to scrolling credits. |

### Packing algorithm

1. Wait for the local font to settle. Use a hidden DOM measurer with identical width, font, tracking, weight and line height. Measure actual text, including the prize. Keep the measurement layer inaccessible to screen readers. Use no character-count thresholds.
2. Break names at spaces and prefer balanced lines. Preserve full names, including repeated names belonging to distinct entries. Do not sort, abbreviate, ellipsize or silently drop entries. Prefer intact words. For a single overlong token, use grapheme-safe wrapping as a last resort.
3. For each candidate page of one through four consecutive winners, check the rendered width and the sum of block heights, gaps and separators against the available area. A wrapped block counts as one person. Reject any overflowing layout.
4. Choose the fewest pages that fit, then minimize single-person pages and balance used heights. A short dynamic program over suffixes with at most four candidates per index is sufficient. Keep draw order. For ten names, 4 + 3 + 3 is a useful target when it fits. For eleven, try 4 + 4 + 3. Actual measurements win.
5. Give an exceptionally long entry a full page at the group size, borrowing unused space from the ornament and footer before reducing content. If even that fails, flag the entry during rehearsal for operator review. At runtime preserve every grapheme by splitting the exceptional name over clearly marked consecutive continuation frames as a final fallback. Never treat a continuation as another winner. Apply equivalent overflow checks to long prize titles.
6. On fullscreen change or resize, repack around the first visible winner ID or stable result index. Do not restart the intro. Commit the new layout atomically. Use the original ordered result as the source for every replay.

### Operator pacing

Preserve existing controls first. Where shortcuts are free, support Right and Left for result pages, Space for pause/resume of optional auto-advance, and R for **visual replay of the same result**. Scope shortcuts to the active presentation, ignore held keys, modified shortcuts and editable controls. Never override an existing draw or exit shortcut. Remove listeners on unmount.

- Default to manual advancement so the MC decides when to move on. Right on the last page holds. Left on the first page holds.
- For optional autoplay, hold each page for at least 8 seconds after entrance and add 2 seconds per extra wrapped line. Pause when the tab is hidden. Hold the final page unless the operator explicitly enables a recap loop.
- Between pages, keep star and prize fixed. Fade the outgoing names before revealing the next group. Update the range with the new names. Allow about 450 ms. No repeated countdown. Use the strongest celebration on the first reveal. Keep recap pages still.
- For photographs, stop all effects within 1.5 seconds of the final name landing. No pulsing names or drifting particles during a hold. A recap must be possible without redrawing.

## 6. Implementation notes

Use the supplied Next.js 16, React 19, TypeScript 5, Tailwind 4, framer-motion 12 and react-confetti 6 stack. No additional library is necessary.

- Reuse the existing data flow from the new route. Put browser measurement, effects and navigation inside a small client component. Use route-local CSS variables or a CSS module for the stage. Do not mark the whole route client-side solely for animation.
- Suggested local units are DrawStage, PrizeHeading, WinnerPage, ChristmasBackdrop, EdgeConfetti, useRevealSequence and packWinnerPages. Adapt names to project conventions. Keep packing independent of animation.
- With framer-motion, use a shared prize element or layout transition, masked wrappers, transform and opacity. Use ease-out [0.16, 1, 0.3, 1] for settling. Avoid per-character animation of winner names. Key transitions by draw identity, replay generation and page index. Do not remount the entire stage for page changes.
- Render two narrow, clipped react-confetti canvases with measured dimensions, one per edge. Start with 36 pieces per side, recycle disabled, a gold-heavy palette and pointer events disabled. Unmount when complete or at the hard stop. A source rectangle alone does not protect the center. Keep CSS ribbons and star effects independent of the canvas.
- Keep a presentation state machine with idle, anticipation, waiting, revealing, holding and page transition states. Accept the existing authorized result only when its draw identity matches. Ignore duplicate deliveries. Clear every timer, animation and observer on cancellation, new draw or unmount. A stale callback must never reveal the previous prize.
- Prefer a stable, read-only snapshot for a completed reveal. Before authorization, keep names out of the audience DOM, including measurement nodes. On missing data, empty results or errors, show the existing safe state or a calm Indonesian message. Do not expose stack traces, participant contact details or synthetic winners.
- Respect reduced motion. Replace sweeps, particles and scale changes with static states and a short dissolve. Keep timing gates and operator navigation intact. Use real text, hide decorations from assistive technology and announce the completed page once. Keep the display usable with the animation layer disabled.
- Test performance on the event laptop. Avoid animating large blur filters, triggering React renders on every frame or measuring during motion. If performance drops, reduce particles and glow layers first.

## 7. Acceptance and delivery

Use local fixtures or the existing test harness. Never seed production. Run the repository's lint and build scripts with its existing package manager. Do not change unrelated code to clear existing failures.

- [ ] Test both buttons with the same test event. Confirm the original four-card view is unchanged, the Christmas button opens its separate page, and opening, refreshing and switching views make zero draw mutations. Verify fallback with a completed test result and compare winner IDs.
- [ ] Capture Grand and Kinetic before and after frames, including a 10-winner middle page and a long-name hold. Confirm the prize stays above the names after reveal.
- [ ] Exercise 1, 2, 3, 4, 5, 10, 11, 25 and 50 winners. Test repeated display names with distinct IDs, one very long unbroken name, punctuation, accents, mixed casing and a two-line prize. Check boundaries at both reference resolutions and 1280 × 720.
- [ ] Flatten the packed pages and compare winner IDs in order to the input. Continuation frames count once. Check range labels, no clipped glyphs, no overlaps and consistent group size.
- [ ] Check slow results, empty results, duplicate events, rapid navigation, refresh, fullscreen resize, hidden tabs, reduced motion and a new draw interrupting an old sequence. Confirm replay makes zero draw requests.
- [ ] Verify silence, stationary photo holds, no confetti over names, no visible operator chrome and no external asset dependency during the show.
- [ ] Verify the diff contains only the new route, its local files and the added launcher. Report actual paths, mode selection, keys, test results, remaining blockers and any assumptions. If browser checks are unavailable, say which ones remain unverified.

**Venue rehearsal:** Use the longest real prize title and representative long names on the actual display. Ask a back-row reader to read them aloud and photograph a hold. If reading is difficult, raise the group type size and lower the page capacity. The physical screen dimensions alone cannot establish the correct font size.
