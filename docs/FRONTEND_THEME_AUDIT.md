# Frontend Theme Audit

## Scope

Audited the active Vite app under `frontend/src`, including shared UI, authentication, owner/manager, super-admin, tenant, billing, room, and complaint pages.

## Completed

- Centralized Tailwind color utilities used by the app around the light/dark CSS tokens in `frontend/src/app/index.css`.
- Added missing Tailwind aliases for elevated/hover surfaces, secondary/muted text, primary hover, and the popover shadow. This also fixes existing `surface-soft` and `shadow-popover` classes that did not have complete theme mappings.
- Routed existing orange/amber brand utilities to `--primary`, `--primary-hover`, and `--accent`, so existing page buttons, highlights, links, and badges track changes to the theme tokens.
- Added centralized info/success/warning/danger colors and soft backgrounds for badges and status indicators.
- Replaced fixed page/layout colors in login, profile, operations, super-admin, and restricted-account views with semantic theme utilities.
- Changed the active navigation highlight to use the primary theme color.
- Made the Razorpay checkout accent read the current `--primary` CSS value.
- Restored the tenant dashboard hero background using the theme gradient; retained the existing in-progress dashboard edits.

## Theme editing

Change the light and dark values in `frontend/src/app/index.css`. Brand values are `--primary`, `--primary-hover`, and `--accent`; surfaces, text, borders, shadows, and status colors are also defined there. Existing palette utility classes in the app are mapped to these tokens in the `@theme inline` block.

Error, success, warning, and information colors are intentionally separate from the brand primary color so status meaning remains recognizable when the brand palette changes.

## Remaining checks

- [ ] Visually review representative routes in both light and dark mode at desktop and mobile widths, especially tenant dashboard hero contrast, menus, tables, dialogs, and navigation.
- [ ] Recheck text and control contrast after changing brand/status token values; the build does not verify WCAG contrast.
- [ ] Decide whether root `pgindex.html` is still needed. It is not referenced by the Vite app and has its own CDN Tailwind palette, so it is outside this token system.
- [ ] Add visual regression coverage if theme changes need automated screenshot-level protection; current build/lint checks cannot catch visual regressions.

## Validation performed

Run from `frontend/`:

- `npm run build`
- `npm run lint`
