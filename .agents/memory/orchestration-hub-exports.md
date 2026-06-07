---
name: Orchestration Hub exports
description: PNG/PDF export quirks in artifacts/orchestration-hub (Home.tsx)
---

- The diagram is captured with html-to-image `toPng`. It logs a non-fatal
  `Error inlining remote css file SecurityError: Failed to read the cssRules
  property from CSSStyleSheet` (cross-origin font stylesheets). The capture
  still resolves and the export completes. **Do not treat this console message
  as a failure** — verify the actual download instead.

- Capture pattern: `flushSync(setExportRenderLayers(ids))` then wait two
  `requestAnimationFrame`s before `toPng`, so the DOM paints the layer subset.
  Multi-page PDF export loops this per layer, so N selected layers = N
  sequential captures and can take 5-15s. e2e tests must wait accordingly.

- `pdf-select-all` is a toggle, not a force-select; first click may deselect
  everything if all were already selected. Account for this in tests.
