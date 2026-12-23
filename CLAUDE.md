# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server at localhost:3000
npm run build     # Static export to out/, then scripts/after-build.mjs
npm run lint      # ESLint
npx tsc --noEmit  # Type check
npm test          # Unit tests (Vitest, tests/unit)
npm run test:e2e  # Smoke, axe accessibility, offline, and load-budget tests (Playwright) against out/; run npm run build first
npm run check     # lint + types + icon catalogs + unit tests
npm run test:visual:update        # refresh macOS screenshot baselines (tests/e2e/visual.spec.ts)
npm run test:visual:update-linux  # refresh Linux baselines for CI, in Docker
```

**Releases:** each delivered batch bumps `package.json` (minor), adds a `CHANGELOG.md` entry, and is tagged `vX.Y.Z` on `main`. The deploy workflow publishes only after every check passes.

## Architecture

Promptuary Draw is a Next.js (App Router) static site. The canvas engine is `@excalidraw/excalidraw@0.18.x`. Promptuary Draw owns all chrome around it; the engine supplies only the drawing toolbar, the properties panel, and the canvas.

```
src/
  app/
    page.tsx            "use client"; dynamically imports Studio (ssr: false)
    layout.tsx          Inter and JetBrains Mono via next/font, metadata, the CSP meta tag, and an early script that sets EXCALIDRAW_ASSET_PATH="/" (engine fonts from public/fonts, never a CDN)
    globals.css         design tokens (--fb-*, mapped to the Promptuary brand tokens in styles/promptuary.css), reset, engine theme mapping and hidden engine chrome
  styles/promptuary.css copy of the root brand tokens (brand/tokens/promptuary.css); re-copy when the brand changes
  icons.tsx             IconPark wrapper: the only way to use icons (lucide-compatible names, multi-colour at ≥16px, IconStyleContext)
  types/gifenc.d.ts     types for the lazily loaded GIF encoder
  components/studio/
    Studio.tsx          app shell: composes the hooks below with header, library, canvas, and panels
    use*.ts             useSettings, useBoards, useCanvasView, useIconPrefs, useSavedLibrary, useInsert, useShortcuts
    Header.tsx          board menu, palette trigger, canvas style, View, More, theme/accent menu, Export
    LibraryPanel.tsx    search and tabs; each tab is in library/ (CloudTab, IconsTab, ShapesTab, TemplatesTab, StylesTab, shared parts.tsx)
                        SearchResults.tsx is the "All" view while searching; PinnedStrip.tsx shows favorites and recents per tab; HoverCard.tsx previews tiles with data-title and data-src
    useIconPrefs.ts     favorites, recents, and usage counts for every item kind, keyed by itemKey()
    CommandPalette.tsx  ⌘K palette; commands.tsx builds the command list
    SettingsDialog.tsx  the family's dialog; sections and shortcuts are in sections.ts, Storage in StoragePanel.tsx
    TemplateGallery.tsx full template browser; library/templateEntries.ts merges every template source
    ToolPanels.tsx      floating Architecture review and on-device AI panels
    IconActions.tsx     toolbar for a selected cloud icon; SelectionActions.tsx for shapes, multiple items, and frames
    EmptyState.tsx      non-blocking empty-board card with "Start from text" and a template carousel
    ImageExportDialog.tsx  image export (scope, PNG scale, SVG with fonts, transparent, dark); lib/imageExport.ts renders
    useLayout.ts        library width and open state (localStorage forgeboard-layout), focus mode, SHEET_QUERY for the phone/tablet bottom sheet
    BoardPanels.tsx     floating Frames navigator, Find and replace, and the step-by-step Build panel (FloatingPanel from ToolPanels.tsx)
    HelpPanel.tsx       Help: topics, shortcuts, What's new; also on `?`. WhatsNew.tsx is the card shown once after an update
    FlowOverlay.tsx     connector flow drawn on a canvas above the engine while Play or a presentation is on
    Presentation.tsx    presenter: frames or build steps, zoom/slide/fade transitions; builds change opacity with captureUpdate NEVER while useBoards.pause() stops saving
    ErrorBoundary.tsx   "Reload this …" boundary around the canvas, library, panels, dialogs and presenter
    Tooltips.tsx        one tooltip layer for [data-tooltip] (never use title=; keep visible text as the accessible name)
    useDataSafety.ts    30-day backup reminder and storage-full warning
    OnboardingTour.tsx  first-run tour (data-tour anchors); tour and tips are skipped under navigator.webdriver
    ui.tsx              Button, IconButton, Menu, Dialog, Segmented (Radix-based)
    *.module.css        component styles; use the --fb-* tokens only
  lib/
    canvas.ts           all scene insertion (placeSkeleton/placeElements), canvas styles, AWS icons, templates, layouts
    fileIO.ts           import/export; loadSceneInto resets transient UI state
    preferences.ts      Settings type and defaults, themes, accents, localStorage keys (forgeboard-*)
    diagramStarters.ts  diagram templates built with the shape kit (bound connectors, frames); starters/ adds planning, platform, AI, cloud, software, business, security, and interview templates
    starters/dsl.ts     template grid DSL: icon/card nodes, links (flags d, a async, v/h, 2, -), zones, stages as frames, "Fill in:" hint
    shapes/sketch.ts    Sketch: collects skeletons and binds connectors; kit.ts iconBox embeds pack icons via iconSrc on insert
    shapes/             core shapes: kit.ts builders (rect, polygon, cylinder, labelBox…) and one module per section; each shape has id, keywords, size, ports, build()
    iconPacks.ts        extra icon packs (tech logos, Kubernetes, generic, and "mine"), lazy-loaded JSON catalogs in iconPacks/; myIcons.ts stores your own icons in IndexedDB
    cloudIcons.ts       unified AWS/GCP/Azure catalog, search, categories, provider terms
    ranking.ts          importance tiers (cloud Essentials, TECH_POPULAR, generic Essentials), matchScore, usage boost; lists are never A–Z
    librarySearch.ts    one ranked search over every icon catalog; tests/unit/searchCorpus.test.ts holds it to 95% top-3
    cloudIcons/         provider catalogs (aws.json, gcp.json, azure.json), AWS pack info, label matching
    stylePresets.ts     shape, provider, and connector style presets (connectors carry a meaning and legend text)
    styleKits.ts        board kits (hover preview with captureUpdate NEVER, apply as one step), text styles; customStyles.ts saves, exports, imports your own
    libraryCatalog.ts   sections and names for bundled shapes
    autoLayout.ts       ELK layouts (lazy import); layoutUnits.ts groups elements into units; connectors.ts arrow geometry
    quickConnect.ts, steps.ts  quick connect, convert, notes; numbered step badges
    notes.ts, findMatches.ts, findReplace.ts, frameActions.ts  sticky notes and callouts; find and replace; frame order (customData.frameOrder)
    generators/         text to diagram, sequence, ERD, table, mind map, timeline: pure text → skeleton functions (GenerateDialog.tsx)
    iconLookup.ts       names to cloud, generic, and tech icons for generated diagrams and imports
    diagramLint.ts      pure hygiene checks (overlap, dangling/unlabeled arrows, off-grid, icon size); lintFixes.ts applies fixes
    flow.ts, build.ts   connector flow (customData.flow; geometry, canvas drawing, animated SVG) and build plans (customData.buildStep, step badges, frames)
    animatedExport.ts   animated SVG, GIF (gifenc, lazy) and WebM export
    sceneFormat.ts      pdrawFormat in every save and the migrations from older formats; fileIds.ts content-addressed file ids and de-duplication
    releases.ts         version and release notes shown in the app (at most four each; same number as package.json, tested)
    sceneMerge.ts, tabs.ts  two tabs on one board: useBoards compares storage with what it last saw before every save, and merges by element
    offline.ts          service worker, update notice, install; sw.js gets its build id from scripts/after-build.mjs
    idle.ts             one-at-a-time idle queue for thumbnails
    review.ts, localAI.ts, diagramFormats.ts, localWorkspace.ts, aws*.ts, starterTemplates.ts, libraryItems.ts
```

### Rules

- **No engine branding in the UI.** Don't render the engine's main menu, library sidebar, help links, or anything that names it. Hidden selectors live in `globals.css`. The MIT notice stays in `THIRD_PARTY_NOTICES.md`, which is copied to `public/` by `predev`/`prebuild`.
- **Don't duplicate engine controls.** Shape tools, styling, alignment, layers, and arrows come from the engine's toolbar and properties panel. Add Promptuary Draw UI only for things the engine lacks.
- **Theme the engine through CSS variables** in `globals.css`, using the doubled `.excalidraw.excalidraw` selector so overrides beat the engine stylesheet, which loads later.
- **Themes are tokens.** New colors go in `globals.css` under `[data-theme]`, `[data-base]`, or `[data-accent]`; components use `--fb-*` only.
- **Extra icon packs** come from `npm run import:icon-packs` (sources and version pins in `scripts/icon-packs.config.mjs`; tech logos merge CNCF, devicon, tech-stack-icons, developer-icons, svgl, lobe-icons, gilbarbara/logos, and Simple Icons, one per brand). Logos stay unmodified and labeled as trademarks. Brands without an allowed logo get labeled placeholders, never redrawn logos.
- **Cloud icons are imported, never edited.** Refresh with `npm run import:cloud-icons` (AWS resource and general icons: `scripts/import-aws-resources.mjs`) and verify with `npm run check:icons`. Provider terms forbid modifying icon artwork.
- **Order by importance.** New catalog items get a place in `lib/ranking.ts` if they're essential or popular; new searchable items need corpus queries in `tests/unit/fixtures/searchCorpus.ts`.
- **Insert content through `lib/canvas.ts`** so canvas style, positioning, grouping, and selection stay consistent.
- **Accessibility is tested.** `tests/e2e/a11y.spec.ts` runs axe on every theme and the main dialogs; new UI must pass it. Text tokens and accents are checked for AA contrast in `tests/unit/contrast.test.ts`.
- **Offline:** `public/sw.js` caches same-origin GETs only (shell network-first, `/_next/static` cache-first, everything else stale-while-revalidate). Bump its cache names if the caching scheme changes.
- **Logo:** `public/favicon.svg` and the icons are copied from `../brand/logos`. Never edit them here.
- **Brand:** follow the root `brand/` system and `promptuary-*` skills. Draw's facet is magenta; AI features use violet. Icons come from `@/icons` (IconPark) only.
- **Save format:** bump `SCENE_FORMAT` in `lib/sceneFormat.ts` and add a migration (with a unit test) whenever saved scene data changes shape. Backups use `BACKUP_VERSION` in `localWorkspace.ts`.
- **Notifications** go through `notify(message, { tone, action, id })` from `Toasts.tsx`; pass `undoAction` for changes the engine's history can revert, and reuse an `id` to turn a busy toast into its result.
- **Visual changes** need refreshed screenshot baselines on both platforms; review the diffs before committing them.
- **Deleting:** always offer Undo (`notify` with an action). A toast shows inside an open dialog, because nothing behind a dialog can be reached.
- **Storage:** save boards only through `localWorkspace.ts`, which tells the other tabs. In `useBoards`, `lastSaved` is what this editor wrote and `stored` is what storage held when last seen; set both with `markSaved`.
- **AI:** Sparkles and violet (`--fb-ai`) mean AI only, and every AI entry point respects `settings.hideAi`.
- **After an engine upgrade,** the build fails if `scripts/after-build.mjs` finds nothing to change (font CDN, `unload`). Check what the engine does now, then adjust it.
- **Words:** British spelling in the interface. Names of settings, files and stored values keep their spelling.
- **Static and local only:** no accounts, servers, telemetry, or network calls beyond bundled assets.

### Key decisions

Follow `../CLAUDE.md` and the root `promptuary` skill.

**Name:** the app is Promptuary Draw, one of the Promptuary tools (formerly Forgeboard). Internal identifiers keep the old name so saved data survives: localStorage and IndexedDB keys (`forgeboard-*`), the service worker cache names, the `--fb-*` tokens, the `forgeboard` export id, and file format markers. New files save as `.pdraw` and `.pdraw-library`; `.forgeboard` files still open.

**Static export** (`next.config.ts`: `output: "export"`, `trailingSlash: true`) deploys to GitHub Pages at `draw.promptuary.in` via `.github/workflows/deploy.yml`.

**Font assets:** the engine loads its canvas fonts from `public/fonts/`. After a package upgrade:

```bash
cp -r node_modules/@excalidraw/excalidraw/dist/prod/fonts public/
```

**Boards** are stored in IndexedDB (`forgeboard-workspace`), with a per-board localStorage copy as a fallback. `draw-excalidraw-scene` is read once, to migrate the old single-board save.

**`transpilePackages`** in `next.config.ts` is required because the engine packages ship as ESM.
