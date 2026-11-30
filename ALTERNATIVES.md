# Alternatives Research

How tiny can a kernel get while keeping React-like ergonomics (state → UI,
components, events)? This file records the landscape as of **July 2026,
rechecked 2026-11-30** against npm, GitHub releases, MDN BCD and
webstatus.dev, so future decisions argue against data, not vibes. Sizes are
min+gzip; `~` = secondary source; **?** = unverified.

auril.js baseline: **564 lines** kernel + Idiomorph v0.8.0 vendored (~3.8 KB),
model = render HTML strings → morph light DOM, no build step.

## Recheck 2026-11: what changed, what was wrong

- **Shipped since July:** Preact 11 (11.0 on 2026-09-30, now 11.2.0), Solid
  2.0 (2026-11-17, now 2.0.4 and npm `latest`), htmx 4 stable (4.0.0 on
  2026-08-28, now 4.0.2), Idiomorph 0.8.0 (vendored here).
- **Wrong already in July, corrected below:**
  - uhtml was on 5.x, not 4.7.1, and its prod DOM build is ~6.5 KB, not ~2.5 KB.
  - TC39 Signals is **Stage 1**, not Stage 2.
  - Reef's last release is 2024-10, not mid-2025.
  - hyperapp's last release is 2022-03, not 2023.
- **Catch:** `npm i htmx.org` still installs 2.0.11; htmx 4 sits under the
  `next` tag. Datastar's npm package is stuck at a 1.0 beta; use the GitHub
  build.

## Matrix

### Tagged-template renderers (same authoring model as auril)

| Library | Version (date) | Size | No-build | Rendering model | Typed-input safety | Maintenance | License |
|---|---|---|---|---|---|---|---|
| **uhtml** | 5.0.9 (Aug 2025) | ~6.5 KB (prod DOM build, measured) | ✅ single ESM file, 0 deps | Keyed template *parts* — only dynamic bindings update, static HTML never re-parsed | Excellent: nodes are stable, morphing layer not needed at all | **Slow**: no release in 15 months; single maintainer (WebReflection) = bus-factor risk | MIT |
| **lit-html 3 (standalone)** | 3.3.3 (May 2026); Lit 4 not out | ~7.5 KB | ⚠️ needs a pre-bundled ESM file (esm.sh) to vendor | Same parts model, maximum battle-testing (~5.7M dl/wk) | Excellent | Very healthy, Google-backed | BSD-3 |
| **Arrow.js** | 1.0.6 (Apr 2026) | <5 KB (claimed) | ✅ no compiler | `reactive()` + `` html`` `` fine-grained updates | Good **?** | Slow since its revival (last push 2026-07); repo moved to `standardagents/arrow-js`, billed as "for the agentic era" — direction unpredictable | MIT |
| **Reef.js** | 13.0.6 (Oct 2024) | ~2.6 KB | ✅ single file | render-to-string + own (simpler) DOM diff, `signal()` state | Moderate — diff less battle-tested than Idiomorph | **Dormant**: last push 2025-02 | MIT |
| **hyperapp** | 2.0.22 (Mar 2022) | ~1 KB | ✅ ESM, but VDOM `h()` calls, no HTML templates | Elm-style single state + VDOM | Good | **Dormant ~3 yrs** | MIT |

### Signal-reactive

| Library | Version (date) | Size | No-build | Rendering model | Typed-input safety | Maintenance | License |
|---|---|---|---|---|---|---|---|
| **VanJS + vanX** | van 1.6.2, vanX 0.6.4 (Nov 2026) | **1.0 KB** (+1.2 vanX) | ✅ by explicit design, 0 deps | `van.state` + function composition (`div(...)`) — abandons HTML strings | Excellent (in-place bindings) | Active | MIT |
| **Preact + htm (+signals)** | Preact 11.2.0 (Nov 2026), htm 3.1.1 (2022) — htm on Preact 11 **?** | ~7 KB all-in (single-file standalone exists) | ✅ via import map or standalone file | VDOM + components + hooks/signals — the "actual React ergonomics" ceiling | Excellent | Preact very active; htm "done" | MIT |
| **Solid (`solid-js/html`, no compiler)** | 2.0.4 (Nov 2026; 1.9.20 on `v1-latest`) — tagged-template mode in 2.0 **?** | ~7.1 KB+ | ⚠️ tagged-template mode is second-class (loses compiler optimizations, getter quirks) | Fine-grained signals, no VDOM | Excellent | Very active | MIT |
| **TC39 signal-polyfill** | 0.2.3 (Nov 2026, first release in 22 months) | ~1–2 KB | ✅ single ESM | State layer only — no rendering; could replace `store.js` | n/a | "Not for production"; API tracks Stage-1 proposal | Apache-2.0 |

### Attribute-driven / server-driven (paradigm shift, not state→template)

| Library | Version (date) | Size | Model | Why (not) for auril | License |
|---|---|---|---|---|---|
| **Alpine.js** | 3.17.5 (Oct 2026, active) | ~15 KB | Directives in HTML (`x-data`, `x-model`), mutates in place | Solid choice, but 15 KB and logic lives in HTML attributes | MIT |
| **petite-vue** | 0.4.1 (frozen ~2022) | ~5.8 KB | Vue-lite directives | **Frozen** — disqualified for new adoption | MIT |
| **htmx 4** | 4.0.2 (Nov 2026; stable since Aug, npm `next` only) | ~13.4 KB | Server returns HTML, client swaps/morphs (morph built in as `innerMorph`; Idiomorph lineage **?**) | Needs a server — wrong fit for client-only personal apps; validates the morph approach | BSD-2 |
| **Datastar** | 1.0.5 (Nov 2026; npm stale at a beta) | ~14.1 KB | Signals in attributes + SSE fragments | Server-driven; same mismatch as htmx | MIT |
| **fixi** | 0.9.4 (Apr 2026) | ~1.5 KB | Minimal hypermedia controls | Interesting philosophically; pre-1.0, slow | BSD |

### Morphing engines (drop-in for the Idiomorph slot)

| Engine | Size | Focus safety | Verdict |
|---|---|---|---|
| **Idiomorph 0.8.0** (current, Sep 2026) | ~3.8 KB | Best-in-class: id-set matching, `restoreFocus`, `ignoreActiveValue`, opportunistic `moveBefore()`. Known gaps filed by us: idiomorph#166 (reorder restarts CSS animations; fix in PR #169), #167 (shadow-root focus; worked around in `morph()`), #168 (`tagName` field shadowing) | Keep |
| morphdom | ~3.9 KB | id-attribute only; known focus loss cases | Strictly worse here; 2.7.8 (Jan 2026), slow |
| nanomorph | ~1.5 KB | activeElement caveats | Dead: last release 2021 |
| diffhtml | ~10+ KB | VDOM-style | Too big; still a 2023 beta |
| morphlex 2.0.0 (Oct 2026) | ~16.8 KB (measured; 4.4× Idiomorph). 3,053 lines of type-stripped JS built from 4,562 lines of TypeScript | Handles shadow-root focus, `moveBefore` across parents, `tagName`-named fields; `preserveChanges` keeps typed text. **Needs a `name` or `id` on every form control** | Serious candidate; not adopted (trial below) |

#### Trial: morphlex in Idiomorph's place (2026-11-30)

Swapped in behind auril's unchanged `morph()` signature, in a throwaway copy:

- **Correctness:** all 20 Chrome stress scenarios pass, including the three
  Idiomorph gaps (idiomorph#166–168). Reorders: 0 remounts. All examples run.
- **Contract change:** the todos search box lost focus until it got a `name`.
  morphlex matches form controls by `name` or `id` only.
- **Speed (4× throttle, Chrome 158):** a narrow update at 1000 nodes is
  5.8–6.1 ms against Idiomorph's 25–27 ms. A wide update is 20 ms against
  26.7 ms. Morph cost then tracks *change* size, not only tree size, which
  would overturn PERFORMANCE.md finding (2) and loosen the 250-node rule.
- **Costs:** crashes under happy-dom, so the kernel's unit tests would need a
  real browser. The vendored file is build output from TypeScript, which
  strains "nothing is generated". 4.4× Idiomorph's size.

**Decision 2026-11-30: stay with Idiomorph.** The `name`-or-`id` rule changes
the app contract, and the test setup would move into a real browser. Re-run
this trial when morphlex reaches 2.1, or when Idiomorph leaves #166–168 open.

## Disqualified outright

Stencil (mandatory compiler), Microsoft FAST (deprecated in favor of Fluent
UI), Mavo/Strawberry (**?** likely inactive). Cami.js is a conceptual sibling
(light-DOM WC + observables + lit-html) worth a skim, maintenance unverified.

## Platform futures (what could shrink the kernel in 2–4 years)

| Proposal | Status (mid-2026) | Kernel impact |
|---|---|---|
| **TC39 Signals** | **Stage 1** (an earlier revision of this file said Stage 2; it never was). Polyfill 0.2.3 (Nov 2026) | Could eventually delete `store.js`; polyfill vendorable today but API churn. Keep the Store API swappable, but do not plan around it |
| **DOM Parts** | Proposal only, no engine ships it; no standards progress in 2026 | Would make templating native — biggest possible shrink, not on a 2-yr horizon |
| **Template Instantiation** | Folded into DOM Parts | Don't wait |
| **`Element.moveBefore()`** + `connectedMoveCallback` | Chrome 133+, Firefox 144+. Safari: an IDL scaffold behind a flag (WebKit, Apr 2026), not in STP — not Baseline | Idiomorph uses it; `AurilElement` defines `connectedMoveCallback`, so reorders do not remount. When Safari ships, the Safari remount limit goes away with zero kernel lines |
| **Sanitizer API / `setHTML`** | Firefox 148 + Chrome 146, no Safari (WebKit bug open) | Could replace `html.js` escaping once Safari ships — recheck against auril's Safari 26.2 floor |

## Shortlist — actually worth evaluating

1. **lit-html standalone** — now the stronger template-parts candidate. True
   keyed parts would *delete* the morph layer and the whole focus/input problem
   class, and per scenario 4 would target the 86–90 % of morph that is tree
   walking — the largest measured win available. With uhtml at ~6.5 KB, the
   size gap is ~1 KB, and lit-html is far better maintained. Trade-off:
   awkward vendoring (pre-bundled ESM needed); morphing arbitrary HTML strings
   (server fragments) and `moveBefore()` are lost.
2. **uhtml** — same paradigm, single ESM file, easiest to vendor. Demoted in
   2026-11: the size advantage was a stale figure, and it has had no release
   in 15 months on a single maintainer.
3. **Status quo (Idiomorph 0.8.0 + `ignoreActiveValue`)** — the null
   alternative. Focus/input safety is solved, including inside shadow roots
   and across `moveBefore()` reorders as of 2026-11; the string-morph model
   keeps render() trivially debuggable and server-fragment-compatible.
4. **VanJS + vanX** — proof that 1 KB suffices *if* you trade HTML strings
   for function composition. Strongest "smaller than auril" data point.
5. **Preact + htm + signals (single file)** — the ~7 KB ceiling giving real
   React ergonomics; the benchmark auril competes against. Preact 11 is out;
   re-measure the size and check htm against it before citing this again.

## Concepts adopted / deferred (2026-07)

- **Adopted — render memoization** (from the parts-based renderers'
  "don't touch what didn't change"): `update()` skips the morph when render()
  output is string-identical to the last update.
- **Adopted — controlled-input convention** (from React/Alpine `x-model`):
  named canonical in FRAMEWORK.md Conventions; pattern only, no kernel code.
- **Adopted — signals-swappable store constraint** (from TC39 Signals): store
  API surface stays implementable on a future `Signal.State` backend.
- **Deferred — declarative morph-exempt regions** (from Reef's `reef-ignore`):
  a default `beforeNodeMorphed` callback skipping `data-morph-ignore` nodes,
  ~2 lines in morph.js. Waits for the two-app rule: adopt when a second app
  embeds a self-managed widget (contenteditable, chart lib).

## Measured: the morph model's real cost (2026-07, dbmonster)

`examples/dbmonster/` re-renders a full table through render()+morph every
animation frame. Results:

- **Chrome**: 60 fps steady at 40 and 80 rows — morph itself is not the
  bottleneck at personal-app scale.
- **Firefox (Zen)**: dips to ~50 fps, occasional ~19 fps drops. Profiler shows
  Incremental CC + sawtooth memory: every frame allocates a ~40 KB HTML string
  and Idiomorph parses it into a throwaway `<template>` tree (~600 nodes at
  80 rows ≈ 36k discarded nodes/s). Chrome's generational GC absorbs this;
  Firefox's cycle collector takes it out of the frame budget.

Interpretation: parse-per-update allocation is the morph model's inherent
cost, and it is exactly what parts-based renderers (uhtml/lit-html) avoid —
they parse templates once and touch only bindings. It only matters at
*sustained rAF frequency*; event-driven personal apps (keystrokes, clicks)
never approach it. Counts as **one** observed instance of morph-model pain
toward the two-instance revisit trigger below.

## Quantified: the same cost, measured (2026-08)

[PERFORMANCE.md](./PERFORMANCE.md) replaces the dbmonster eyeball test with
`bench/` — four scenarios in a throttled Chrome, committed numbers. The headline
for *this* file: morph costs **6–9× `innerHTML`** on Chrome 158 (5–7× on
Chrome 150; morph itself did not move, `innerHTML` got faster) and its cost
tracks **tree size, not change size** (a one-row change costs 82–100 % of
changing every row), while building the HTML string is only 1–2 % of an update.

Scenario 4 splits morph itself: **the tree walk is 86–90 %, the HTML parse only
10–14 %.** Two consequences for the choices in this file, and they point in
opposite directions:

- **A parse-only fix is not worth waiting for.** A template-caching Idiomorph,
  or changing `morph()` to accept pre-parsed nodes, recovers ~14 %. Strike it
  from consideration.
- **The case for template parts is *stronger* than the parse figure suggests.**
  uhtml and lit-html do not merely parse once — they update bindings directly
  and never walk the tree. That targets the 86–90 %, not the 14 %. If this fork
  is ever taken, the expected win is most of the morph cost, not a slice of it.

One caveat, so the two measurements are not read as conflicting: scenario 4
measures **time**, and the Firefox finding above is about **allocation**. A 14 %
time cost can still be the dominant source of garbage, because the whole parsed
tree is discarded every update. Nothing here contradicts the dbmonster
observation, and nothing here measures it.

This is **not** a second instance of morph-model pain. It measures the same
phenomenon the dbmonster run surfaced, more precisely; it does not surface a new
one. **The trigger below still stands at one instance.** The mitigation adopted
instead was a documented ~250-node per-component ceiling (FRAMEWORK.md
Conventions) — zero kernel lines, and it keeps every morph walking a small tree.

**Standing conclusion (reaffirmed 2026-08):** the string+morph model stays. The
genuine future fork in the road is *template parts* (uhtml/lit-html today, DOM
Parts natively later): revisit when either the two-app rule surfaces morph-model
pain twice, or DOM Parts ships cross-browser. The 2026-08 measurements sharpen
what to check at that point — see the revisit-trigger table in PERFORMANCE.md,
especially "separate parse cost from diff cost", which decides whether template
caching alone would recover most of the 6–9×. Rechecked 2026-11 with
Idiomorph 0.8.0: the walk is still 87–90 %, so the conclusion holds.
