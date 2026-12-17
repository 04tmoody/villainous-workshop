# Villain Workshop

A local, offline-capable editor for custom villain projects: cards, card backs,
multiple decks, Realm fronts and backs, custom types, action masks, and corner
ornaments. This source project was extracted from the working single-file
Workshop revision 10. No feature changes were made during the extraction.

## Choose how to open it

### Just use the editor

Open **`dist/villain-workshop.html`** in your browser. It is the generated,
standalone release with all fonts, template layers, styles, and code embedded.
It does not require Node.js, a network connection, or any sibling files.

### Develop in VS Code / Codex

1. Extract this ZIP to a directory such as `C:\Projects\villain-workshop`.
2. Open the entire extracted folder in VS Code (the folder containing
   `package.json`).
3. Install Node.js 20 or newer if necessary.
4. In a terminal in the project folder:

   ```sh
   npm run dev
   ```

5. Visit **http://127.0.0.1:5173**. Edit a source file, then refresh the browser
   to see changes. Stop the server with Ctrl+C.

   The dev server is local only and composes the source on every request.
   It doesn't write to or publish any of your files. If 5173 is unavailable:

   ```sh
   npm run dev -- --port 5174
   ```

6. Open the same folder in Codex. Start by asking it to read
   `AGENTS.md` and make your requested changes in the source files.

Dev, build, and the basic tests use only Node's standard library: you do **not**
need to run `npm install` for those commands.

### Important: bring your projects across

Before switching from the old HTML file to the development server, use
**Save project** in the old app to download your current `.villain` project.
Then use **Load project** in the new app. The version-1 portable project
format is unchanged, but browsers isolate autosaves by origin (local file
versus localhost, and even different localhost ports). Do not assume your
old auto-recovered project will automatically appear at a new address.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local development server. |
| `npm run build` | Rebuild `dist/villain-workshop.html` as an entirely offline release. |
| `npm test` | Run the dependency-free build, model, text, and archive tests. |
| `npm install` | Optional: install the canvas dev dependency for rendering tests. |
| `npm run test:render` | Rebuild the distribution, then run real-canvas integration tests. |

The included release is generated; **edit the source files, not
`dist/villain-workshop.html`**. Rebuild after changing source or template assets.

## Source layout

```text
villain-workshop/
├── index.html                 # Shell template (assembled by dev/build)
├── package.json
├── AGENTS.md                   # Context and constraints for Codex
├── assets/
│   ├── layers.json             # Template image key/path/mime manifest
│   ├── fonts/                  # Embedded fonts as real TTFs + OFL licenses
│   ├── frames/                 # Supplied-template frame masks
│   ├── action-icons/           # Supplied action masks
│   ├── symbols/
│   └── textures/
├── src/
│   ├── main.js                 # Application startup
│   ├── core/                   # Project data, assets, persistence, ZIP,
│   │                           # navigation, colors and deck models
│   ├── renderers/              # Canvas drawing, text, ornaments, Realm,
│   │                           # card backs and preview rendering
│   ├── editors/                # Feature UI, event bindings, editing operations
│   ├── styles/                 # Fonts, shared CSS, and page-specific CSS
│   └── views/                  # HTML fragments for each screen and dialog
├── scripts/
│   ├── source-order.json       # Explicit JS/CSS/view assembly order
│   ├── assemble.mjs
│   ├── build.mjs
│   └── dev.mjs
├── tests/
└── dist/
    └── villain-workshop.html
```

### Where to edit a feature

| Feature | Primary source |
|---|---|
| Card text, sizes, cost/strength, icons, divider behavior | `src/renderers/card.js`, `typography.js`, `core/canvas-state.js` |
| Card front editing and appearance overrides | `src/editors/card.js`, `card-events.js`, `src/views/card-editor.html` |
| Card backs, stroke matching, symmetry and artwork layers | `src/renderers/card-back.js`, `src/editors/card-back.js`, `src/core/card-back-model.js` |
| Realm layout, action rows and objective | `src/renderers/realm.js`, `src/editors/realm.js`, `src/core/realm-model.js` |
| Realm back and quote | `src/renderers/realm-back.js`, `src/editors/realm.js` |
| Deck management and navigation | `src/core/decks.js`, `src/editors/decks.js`, `deck-management.js`, `src/core/navigation.js` |
| Project format and migrations | `src/core/project-format.js` and the model files |
| Portable files and recovery | `src/core/zip.js`, `storage.js`, `export.js` |
| UI styles/markup | `src/styles/`, `src/views/` |
| Add a new source file | Register its path in `scripts/source-order.json`. |

The JavaScript source is split into **ordered classic-script sections**, not
independent ES modules yet. This deliberately preserves the shared lexical
scope, rendering context and state of the existing application. Both the
developer server and the standalone builder assemble the same sections.
A later incremental refactor can introduce explicit modules and dependency
injection; don't convert the entire runtime at once without regression tests.
The Node-side tooling in `scripts/` is already native ES modules.

## Tests and refactor verification

- Seven Node tests cover source assembly, unique HTML IDs, required DOM
  bindings, exact embedded assets, deterministic builds, defaults, custom
  decks, project schema migration, Realm and symmetry logic, formatted
  card text, and portable file round-trips.
- The optional canvas integration suite uses actual canvas rendering and a
  lightweight DOM/event adapter. It validates stroke weights, imports,
  fitting, symmetry, project installation, card movement, deck overrides,
  PNG output, and the multi-deck archive.
- During extraction, six representative PNG renders from the original
  version-10 HTML and the built HTML were compared. All six were byte-for-byte
  identical: Villain card, Fate card, Villain back, Fate back, Realm front,
  and Realm back. This is a sampled rendering equivalence check, not exhaustive
  visual coverage.
- The local HTTP server and exact asset responses were verified. The
  interaction tests are not a substitute for running the app in a real browser.

## Initialize a Git repository (optional)

The archive is ready to become a local repository. From the extracted folder:

```sh
git init
git add .
git commit -m "Extract Villain Workshop source project"
```

The generated `dist/` and `node_modules/` directories, project saves
(`*.villain`), and temporary test output are ignored. Commit source and
assets as the source of truth. You can distribute a freshly built standalone
HTML separately. No remote repo is required.
