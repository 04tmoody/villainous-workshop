# Working on Villain Workshop

## Project goal and scope

Build a cohesive local/offline workshop for the user's original custom villain
components. The existing project includes card fronts, layered card backs,
Villain/Fate plus any number of named additional decks, and both Realm sides.
Use the supplied template layers and user-uploaded artwork; do not add copied
official card illustrations, published card text, or other existing game assets.

The user prefers incremental features: discuss the design and questions,
implement the agreed feature, then let the user test and approve it before
moving on. Avoid unrelated UI redesigns and do not add features without their
agreement. Tokens/tiles were postponed while the user decides the design.
Possible next features include galleries, validation, deck statistics, guides,
print exports, and playtesting.

## Run and test

- Node.js 20+. From the repository root: `npm run dev` (local server at
  http://127.0.0.1:5173; refresh after editing).
- `npm run build`: generates the standalone `dist/villain-workshop.html`.
- `npm test`: dependency-free tests for builds, project models, and archives.
- `npm install` then `npm run test:render`: canvas integration suite. This
  uses real raster drawing but a mock DOM, not a full browser.
- Before delivering a feature, run the relevant tests plus the build. Test
  editor interactions in a real browser when available, and report limits.
- Never edit generated HTML as the source. Make source changes under
  `src/` or `assets/`; create new source files as appropriate and register
  them in `scripts/source-order.json`.

## Architecture notes

This is an intentionally conservative refactor of the working revision 10
single-file application. Browser JS files are assembled in the explicit order
in `scripts/source-order.json` into one classic script, maintaining existing
top-level shared runtime bindings. They aren't individually imported ES
modules; be careful about initialization order, duplicate top-level names,
mutating shared globals, and adding early side effects. Node tooling is ESM.
If migrating the browser runtime to true ESM, do so incrementally while
testing migration and rendering equivalence.

- `src/core/project.js`: defaults and shared state (`project`, page, current
  deck/card, editing and recovery flags). `src/core/appearance.js` computes
  inherited appearance. `src/core/assets.js` caches uploads and finds every
  referenced asset for export. `src/core/project-format.js` normalizes and
  serializes the portable project format; `storage.js` handles installation,
  IndexedDB and local fallback.
- Core deck helpers are in `core/decks.js`. Always enumerate `deckIds(p)`,
  use stable deck IDs, and use `deckMode(id,p)` for front/back styling.
  Don't hardcode two-deck loops. Deck names are user-visible and mutable.
- `renderers/card.js` draws the original canvas; the wrapper in
  `renderers/card-preview.js` temporarily installs render state for previews
  and PNG generation. `core/canvas-state.js` contains the calibrated card
  dimensions/default offsets. `renderers/typography.js` handles type emphasis.
- `renderers/ornaments.js` and `editors/action-icons.js` contain the shared
  mask helpers. Assets in `assets/layers.json` are user-supplied raster
  layers; the build converts them to data URIs without changing their bytes.
- Realm rendering is in `renderers/realm.js` and `realm-back.js`;
  data/migration is in `core/realm-model.js`.
- Card-back renderer includes alpha-mask morphology and left/right
  reflection. Layer operations and pointer controls live in
  `editors/card-back.js`; layer state schema in `core/card-back-model.js`.
- UI elements are in `src/views/` and CSS is in `src/styles/`.
  Ensure new IDs are unique and all source references have a corresponding
  element. Hidden unrelated menus/advanced options should stay out of the way.

## User-approved behavior and invariants

- Card output 750 × 1050; keep calibrated title, ability, strength and cost
  positions unless the user asks to change them. Auto-fit titles (up to two
  lines) and ability text. Default ability width 575, may increase when needed.
  Empty ability = italic "No additional Ability.".
- Auto-highlight card types and custom types, no manual emphasis color.
  Ability supports action commands, activation costs and hyphen dividers.
  Cost and strength numerals use border color. Default Fate text black.
- Default Villain and Fate decks are permanent, targets 30 and 15. Additional
  decks have stable IDs, adjustable names/targets and Villain/Fate style.
  Quantities count towards targets, and export is one PNG per unique card,
  with filenames such as `3x Card_Name.png`. Deck ZIPs include one back
  per deck in the deck's folder. Support transferring cards among all decks.
- Global, deck and individual-card appearance overrides inherit correctly.
  Corner ornaments are transparent masks tinted to border color, mirrored/
  rotated as configured; handle automatic and manual border cutbacks.
- Realm output 4500 × 1275, fixed total board width regardless of 1–8 locations
  (four default). Location widths adjust to count. Any number of actions
  per row; 1–3 full size when possible, shrink extras to fit. Action disks
  use solid base background color; default upper area transparent black.
  Location names shrink instead of wrapping; objective has no card type
  highlights. Support labels above/below objective, location subtitle and lock.
  Realm Back: centered italic quote in left frame, auto quotation marks,
  inherited colors/ornaments, independent PNG export.
- Card backs: inherited background and border colors, name from project,
  white Fate background by default. Transparent uploaded images only,
  aspect ratio preserved; each layer can move, scale, rotate, manually flip,
  use no symmetry or left/right symmetry. Automatic stroke weight is
  approximate, with original mode/manual adjustment. Composition is shared
  with Villain by default for Fate and extra decks; independent overrides
  retain their own artwork. Keep view guides/selection handles out of exports.
- No PSD export, no reference overlay/testing controls in production.
- Save/load stays compatible with existing version-1 `.villain` archives:
  ZIP archive containing manifest.json and referenced image assets. Add
  normalizers/defaults for new fields. Never silently drop old data. Save
  artwork references in the manifest and ensure `referencedAssets` includes
  new asset fields. Autosave is browser-origin-specific; user should migrate
  by saving/loading the portable file.
- No external network dependency for generated standalone app. Local dev
  server and build must both continue to work. Preserve original source
  artwork; changes such as tint/weight are nondestructive.

## Build and test expectations

All user-facing new functions must be usable, not just visual controls.
Verify files are written, then test save/load, recovery, rendering, and ZIP
export paths affected by changes. Check legacy projects and custom decks.
A mock context can exercise logic and real raster output but doesn't verify
real browser layout; disclose when browser testing is unavailable.
