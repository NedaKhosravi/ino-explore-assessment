# Dark mode verification

## Ownership and first paint

The root layout includes a synchronous, static trusted head script. It accepts
only `light`/`dark` from `ino-theme`, otherwise resolves prefers-color-scheme,
defaulting to light when unavailable. Storage read failures still use the OS.
Only the intentionally changed HTML class has suppressHydrationWarning.

ThemeProvider creates a separate stable Zustand store. It renders a deterministic
light server snapshot, then synchronizes the toggle's ARIA state on mount. Both
SVGs exist in identical server/client markup; CSS displays the correct icon before
hydration. Theme state never enters the Query cache, URL or live-price store.
System changes apply until explicit selection; storage events synchronize tabs.
Listeners clean up under Strict Mode. Blocked writes retain the choice in memory.
No additional memoization is needed: the provider context is a stable store and
only useTheme consumers subscribe. Cards and feeds change appearance through CSS.

## Deterministic evidence

- `tests/unit/ui/theme.test.tsx`: nine cases cover script/provider precedence,
  both system preferences, invalid/blocked storage, both toggles, persistence,
  system/storage updates and Strict Mode listener cleanup.
- `tests/integration/theme-hydration.test.tsx`: server toggle DOM survives hydration
  after dark initialization; no recoverable errors or console errors.
- `tests/integration/price-render-isolation.test.tsx`: light-to-dark-to-light
  toggles produce zero deltas for every instrumented list, item, product card,
  price display and status boundary. Query data and the entire price state retain
  strict identity, with zero extra feed reads. Existing price-event, status-change
  and positive-control parent-render assertions remain intact.

## Browser and contrast evidence

Production Chrome/CDP checks at 1440x900 and 375x812 verified initial dark fallback,
light persistence over a dark OS on reload, Enter-key switching, 44x44 toggle,
solid card/input surfaces, no horizontal page overflow and no runtime/hydration
console errors. Codex inspected the requested dark desktop/mobile PNGs in
`screen-shots/`. Reduced-motion emulation disables control color transitions.
Blocking hydration bundles still produced the dark HTML class. The toolbar
resolved to 85% opacity with 12px backdrop blur; the Sun icon measured 20px.
Browser checks also confirmed active Like/Save colors and the solid empty state;
Codex inspected a temporary scrolled product-card capture.
Pressed state variants override base button colors; icon sizing avoids padding
conflicts with shared buttons.

Resolved CSS variables were checked using the WCAG relative-luminance formula:
12 text/background pairs per theme (24 total), minimum 5.72:1. Pairs cover primary
and muted text on canvas/surface, accent and on-accent, stock/live/price badges,
danger, selected controls and liked controls. This verifies semantic text colors;
it is not a full accessibility audit of remote media or every browser state.

Delivery checks: typecheck, lint, all 188 tests in 32 files, and production build.
Source files stay below 200 physical lines, with no explicit any types or lint
disable comments. Browser scripts were temporary tooling outside the repository;
no Playwright dependency, shipped debug control or human review is claimed.
