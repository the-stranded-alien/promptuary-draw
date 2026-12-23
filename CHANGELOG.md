# Changelog

Promptuary Draw (formerly Forgeboard) follows [semantic versioning](https://semver.org). Each release is tagged `vX.Y.Z` and deployed from `main`.

## 1.0.0-rc.3 — 2026-12-23

- Shared links show a picture (`share.png`, drawn by `brand/share/build.mjs` in the hub's repo). Added `sitemap.xml` and `robots.txt`.

## 1.0.0-rc.2 — 2026-12-23

Draw joins the family standard: the same header, Settings, Help and promises as the other Promptuary apps.

### Added
- **Safe in several tabs.** A board open in two tabs keeps the changes from both, shape by shape. Settings, favourites, your icons, styles and saved shapes follow too. Before, the tab that saved last replaced the other one's work.
- **Undo for every delete:** boards (instead of a warning), versions, saved shapes, your icons and styles, and "Delete all boards". The message is also reachable while a dialog is open.
- **Settings:** Storage (space used, Keep my data, back up, restore, delete all), App (install), Versions, and Features with **Hide AI features**. The library's start setting moved to Library. Shortcuts moved to Help.
- **Help** has a button in the header and opens with `?`.
- A **What's new** card once after an update, and a notice with Reload when a new version arrives in an open tab.
- Backups include your styles and how often you use each icon.

### Changed
- Draw has its own logo. The browser tab says the board's name and Draw.
- New visitors follow their device's light or dark theme. If you used Draw before, your theme stays as it was. A dark theme no longer flashes white while loading.
- The header is the family's: 56px, Export, search, theme, then Settings and Help. It fits screens from 320px.
- British spelling throughout. The Sparkles icon now means AI only.

### Fixed
- The canvas engine no longer asks a public CDN for fonts (the requests were already blocked, with 230 console errors).
- After an update that wasn't opened yet, starting offline could fail. The offline copy now changes over only when the new version has loaded.
- Tabs opened before a deploy can still load exports, layouts and icon packs.

## 1.0.0-rc.1 — 2026-12-05

The first release candidate for 1.0. Only fixes land until 1.0.0.

### 0.x in short
- **Library:** about 6,000 icons (every official AWS, Google Cloud and Azure icon, 1,825 tech logos, 1,433 generic icons, Kubernetes, and your own), 137 core shapes, and 128 templates. One ranked search covers all of them, with favorites and recents first.
- **Drawing help:** quick connect, Tidy (auto-layout), boundaries, sticky notes and callouts, numbered steps, board kits and connector meanings, find and replace, and an architecture review with one-click fixes.
- **Generate and import:** text to diagram, sequence, ERD, table, mind map and timeline; Mermaid, PlantUML, diagrams.net, Terraform, CloudFormation, ARM, Bicep and Kubernetes imports.
- **Share:** PNG, SVG, animated SVG, GIF and WebM, frames as PDF or ZIP, a read-only HTML page, and Mermaid, PlantUML and diagrams.net exports.
- **Present:** frames as slides, step-by-step builds, connector flow, and zoom, slide or fade transitions.
- **Private and offline:** no accounts, servers or tracking. Boards stay in your browser, and the app works offline once loaded.

## 0.26.0 — 2026-12-05

### Added
- **Help** (⌘K → Help and shortcuts): getting started, importing, exporting, animation, licensing, keyboard shortcuts, and What's new from this changelog. Searchable.
- **Your icons are in the workspace backup.** Backups now use format 2; format 1 backups still restore.
- **Crash recovery:** if a tab closes before a change reaches storage, the next visit restores it and offers Undo.
- **Backup reminder** after 30 days without a backup, and a **storage warning** before the browser's quota runs out. A full disk now says so instead of failing quietly.
- **Error boundaries:** if the library, a panel, a dialog or the canvas crashes, it offers "Reload this…" and the rest of the app keeps working.
- **Save format version** (`pdrawFormat`) in every board and file, with tested migrations from 0.x saves. Files from a newer version open with a note.

### Changed
- An icon used many times is stored once, so boards with repeated icons are smaller. Older boards are tidied when they open.
- Library search reuses a prebuilt index instead of rebuilding it on every keystroke.
- Board and frame thumbnails render in idle time, and the board gallery's thumbnails are ready before it opens.
- A Content Security Policy restricts the app to its own files. The canvas fonts now load from the app instead of a public CDN.
- Buttons with visible text announce that text to screen readers (tooltips no longer replace it).

## 0.25.0 — 2026-12-05

### Added
- **Connector flow:** select arrows and choose Flow for marching dashes, moving dots, a pulse, or particles, at three speeds, in either or both directions, in the arrow's color or the accent. Async, stream and replication connectors get a fitting default.
- **Play animations** (View menu or ⌘K) previews flow while you edit. Presenting always plays it. With reduced motion, flow is drawn as a still pattern. At most 60 arrows animate at once, preferring those on screen.
- **Step-by-step builds** (⌘K → Step-by-step build): reveal the board by numbered steps, by frame, or in a custom order. Shapes fade in, arrows draw along their path once both ends are showing, and each step is briefly highlighted. Builds never change the saved board.
- **Transitions** for presenting: zoom, slide, or fade.
- **Animated export** (Export → Animated): animated SVG, GIF, or WebM video, with duration, frame rate, scale, loop and background options, and a size warning for heavy GIFs.

### Changed
- **Forgeboard is now Promptuary Draw,** one of the Promptuary tools, with the Promptuary design system: the Promptuary mark, Inter and JetBrains Mono, IconPark icons, the magenta facet, and accents from the Promptuary palette (magenta, violet, coral, amber, teal). Earlier accent choices map to the nearest new one.
- A high-contrast mode follows the system setting, or set it in Settings → Appearance.
- Tooltips appear after a short pause, and at once on keyboard focus.
- Boards save as `.pdraw` and libraries as `.pdraw-library`. Files saved as `.forgeboard` and `.forgeboard-library` still open.
- Downloads are named `promptuary-draw-…` (backup, theme, library, styles).
- Saved boards, settings, favorites, and your icons carry over unchanged.

## 0.24.0 — 2026-12-05

### Added
- **46 new templates, 128 in all:**
  - **AI:** RAG chatbot, agent with tools, multi-agent workflow, LLM gateway and evals, fine-tuning pipeline, and an AI app on each cloud (Bedrock, Vertex AI, AI Foundry).
  - **Cloud architecture:** three-tier web app, event-driven microservices, streaming analytics, and static site and CDN, each for AWS, Google Cloud, and Azure; a data lakehouse; multi-region active-active; and a hybrid VPN.
  - **Software design:** microservices map, API design (REST and events), OAuth 2.0 and OIDC sign-in, CI/CD pipeline, release train, branching strategy, and bounded contexts.
  - **Process and planning:** customer journey map, service blueprint, BPMN order process, RACI matrix, OKR tree, product roadmap, and a Gantt plan.
  - **Security:** a threat model with trust boundaries, zero-trust access, and an incident response runbook.
  - **Interviews:** URL shortener, chat app, news feed, rate limiter, and video streaming.
- Each new template ends with a short "Fill in" hint saying what to replace.

### Changed
- Templates are grouped by what they're for: Start here and Popular first, then Architecture, AI & data, Software design, Process, Planning, Security, Interviews, and Layouts.
- Template search also matches the icons a template uses, so "redis" finds every template with Redis.

## 0.23.0 — 2026-12-05

### Added
- **Board kits:** Clean, Blueprint, Whiteboard, Midnight, Pastel workshop, Executive, and High contrast. Hover a kit to preview it on the canvas; click to restyle the selection or the whole board (colors, fills, text, connectors, line style, font, background) in one undoable step.
- **About 60 new shapes in five new sections:** AI (model, prompt, vector store, agent, tool, eval, guardrail, memory, retriever), BPMN (events, tasks, gateways, pool with lanes, data objects), Threat model (process, data store, external entity, trust boundary, threat and mitigation markers), Planning (Gantt bar, milestone, progress, KPI, task card, charts), and Arrows (block, chevron process, cycle, braces, split). Network gains a server rack, DMZ, VLAN, access point, and load balancer pair; Wireframe gains a list, form, toggle, slider, avatar, toast, and checkbox.
- **Connector meanings:** sync request, async event, data flow, data stream, replication, two-way, dependency, optional, and failure path. "Add legend" names each meaning used on the board.
- **Text styles:** title, heading, body, caption, and code.
- **Your styles:** save a style from the selection or a kit from the board, then export or import them as a small file to share a house style.

### Changed
- The Styles tab leads with what the selection can use: connector styles for an arrow, shape styles for a shape, text styles for text, and kits when nothing is selected.

## 0.22.0 — 2026-12-05

### Added
- **About 500 more tech logos (1,825 in all):** official logos from brand kits (svgl), AI labs and models (lobe-icons), and data, observability, and business tools. New logos include Pinecone, Weaviate, Chroma, Cohere, xAI, Midjourney, Runway, Black Forest Labs, AI21 Labs, dbt, Tableau, Microsoft Teams, Twilio, Visa, Mastercard, Apple Pay, Google Pay, MinIO, Valkey, LaunchDarkly, Oracle, Alibaba Cloud, and OVHcloud. Logos with a brand-kit link point to the owner's guidelines.
- **My icons:** drop SVG or PNG files on the Icons tab's "My icons" view, or pick them with "Add icons…". They stay on this device, keep their proportions, and show up in search and favorites.
- Everyday symbols in the generic set: trophy, crown, lightbulb, clipboard, undo and redo, regex, headset, timer, coupon.

### Changed
- Only 7 labeled placeholders remain (26 before). Generic icons cover LLM, vector database, embeddings, and AI agent.
- AWS resource names match their services ("AWS Identity and Access Management Role"), so "iam role" finds it.
- The search corpus doubled to 610 real queries, all of which find the expected item in the top 3.

## 0.21.0 — 2026-12-05

### Added
- **AWS resource and general icons:** 449 more official AWS icons: S3 bucket, Lambda function, DynamoDB table, EC2 instance, users, client, internet, office building, and more. "General" is the first AWS category; "s3 bucket" or "lambda function" finds the resource directly.
- **About 1,400 generic icons** (was 115) in 19 categories, including Network, Development, AI & science, Places, Logistics, Time, and Media. Each is searchable by its everyday synonyms.
- **Hover preview:** resting on an icon shows it large, with its full name, source, category, and license note.

### Changed
- Abbreviations find the right logo: "tf" Terraform, "es" Elasticsearch, "gpt" OpenAI, "k8s" Kubernetes, "otel" OpenTelemetry.
- A search word that is a whole word of a name ranks with name prefixes, so "chart" finds Bar chart first.

## 0.20.0 — 2026-12-05

### Added
- **Search across the whole library:** typing shows an "All" view with top results from every cloud and icon pack, then shapes, templates, and styles, best match first, each with "Show all". Clearing the search returns to the tab you were on.
- **Importance ranking:** every list leads with what people use most. Cloud opens on Essentials (about 30 services per provider), Icons opens on common concepts and popular tech, and Templates opens on "Start here". Lists inside categories are ordered by importance, not A–Z, and items you use often rise (counted only on this device).
- **Favorites for everything:** star any icon, shape, template, or style. Each tab opens with a strip of your favorites and recent items.

### Changed
- The search field has one clean focus ring, a clear button inside it, and the same short placeholder everywhere.
- Library tabs fit their row and scroll with edge fades instead of clipping.
- Templates in the panel use compact two-column tiles; the description shows on hover.
- About 125 logo names are fixed ("Adobe Firefly", "React Native", "Vue Storefront"), and duplicates are merged.
- Generic icons have plain names ("Document", "Warning", "Bar chart") and synonyms, so "email", "payment", and "robot" find them.

## 0.19.0 — 2026-12-05

### Added
- **Image export dialog** (Export → PNG image… or SVG image…): export the whole board, the selection, or one frame. PNG at 1×, 2×, or 4×; SVG with fonts embedded; transparent or dark backgrounds; live preview. A frame's Export button opens it for that frame.
- **Copy as SVG** in the Export menu and the command palette.
- **Diagram hygiene** in the review panel: overlapping shapes, loose or unattached arrows, unlabeled arrows, off-grid shapes, and odd icon sizes, each with a one-click fix that bound arrows follow.
- **Focus mode** (⌘.): hides the header and library. Press Esc or "Exit focus mode" to return.
- **Resizable library:** drag its edge (or use the arrow keys); double-click resets it. Its width and open state are remembered.
- **Recolor generic icons** from the selection toolbar. Brand logos and cloud icons are never recolored.
- **Similar icons in Replace:** the same service on the other clouds, then the rest of its category.

### Changed
- On phones and touch tablets the library is a bottom sheet and starts closed. The empty board fits narrow screens.

## 0.18.0 — 2026-12-05

### Added
- **Find and replace** (⌘F, or More → Find and replace): search every label, text, and frame name, step through matches, and replace one or all in one undoable step. Match case and whole word options. Labels re-wrap to fit their shapes.
- **Frame navigator** (More → Frames): thumbnails of every frame. Jump to a frame, rename it, present from it, or move it up and down. The order sets presentation and PDF export order.
- **Sticky notes, tags, and callouts** (⌘K): sticky notes in five colors, tag chips, and a callout whose pointer stays attached to the selected shape when either moves.
- **Welcome tour:** three short steps (library, command palette, export) on first run. Skip it, or replay it from Settings → Behavior.
- **Empty board:** "Start from text" and a carousel of featured templates.
- One-time tips the first time you select a shape, several items, or a frame.

## 0.17.0 — 2026-12-05

### Added
- **Planning boards:** architecture decision record, incident postmortem with a timeline, STRIDE threat model with a trust boundary, sprint board, user story map with release lines, retrospective, and SWOT.
- **Kubernetes and platform templates:** cluster anatomy, GitOps delivery with Argo CD, service mesh with Envoy sidecars and Istio, and an OpenTelemetry observability stack. They use Kubernetes icons and tech logos, embedded on insert and shown in previews.
- **13 more cloud starters:**
  - AWS: multi-tenant SaaS, zero-trust access, and cost-optimized batch.
  - Google Cloud: data platform, ML pipeline, hybrid connectivity, multi-region serving, and IAM landing zone.
  - Azure: landing zone, AI search assistant, API platform, data lakehouse, and disaster recovery.
- The template gallery gains Planning and Platform groups.

### Changed
- The Loki logo is now named "Grafana Loki".

## 0.16.0 — 2026-12-05

### Added
- **Generate a diagram** (⌘K → "Text to diagram", or "Generate …"): write or paste text, see a live preview, then insert editable shapes and connectors in one undoable step. Drafts are kept per type.
  - **Text to diagram:** one chain per line, such as `User -> [ALB] -> [ECS: api] -> [RDS: orders db]`. `[Type: name]` shows the service's icon, `-->` is dashed, `<->` is two-way, and `: label` names the last arrow. Layout is left to right or top to bottom.
  - **Sequence diagram:** participants, calls, dashed replies, activation bars, notes, and self-calls.
  - **Entity relationship:** paste SQL `CREATE TABLE` statements (inline and table-level keys) or write a short form. Tables show PK and FK markers and types, joined by crow's-foot connectors.
  - **Table:** paste CSV, TSV (for example, from a spreadsheet), or a Markdown table.
  - **Mind map:** an indented outline, balanced or right-hand.
  - **Timeline:** lanes with dated bars, milestones, and quarters.
- Names in text diagrams resolve to cloud icons, generic icons (user, browser, phone…), and tech logos.
- **Match tech logos** (Settings → Library, on by default): text diagrams and infrastructure imports show brand logos for names like Kafka or Postgres.

## 0.15.0 — 2026-12-05

### Added
- **Auto-layout** (⌘K → "Auto-layout", or Tidy on a multiple selection): left to right, top to bottom, tree, or grid. It works on the selection, or the whole board outside frames. Groups, labels, and boundaries with their contents move as one, and connected arrows follow. One undoable step. The layout engine (ELK) loads on first use.
- **Quick connect:** select a rectangle, ellipse, or diamond and click one of the four + handles to add a connected copy on that side.
- **Contextual toolbar** for selections that aren't cloud icons:
  - One shape: convert between rectangle, ellipse, and diamond, add a note beside it, or number the flow.
  - Several items: tidy, wrap in a provider boundary, or save to the library.
  - A frame: present from here, export frames, or rename.
- **Numbered steps:** ⌘K → "Add numbered step" drops the next badge, and badges renumber when one is deleted. "Number flow" badges every shape reachable along arrows from the selected one.
- Present can start from a chosen frame.

## 0.14.0 — 2026-12-05

### Added
- **The tech logo pack grows from 370 to 1,327 logos**, one per brand, merged from five sources: CNCF's official project artwork, devicon, tech-stack-icons, developer-icons, and Simple Icons. Where several sources have a brand, the preferred one wins.
- Coverage:
  - Apache projects: Kafka, Spark, Flink, Airflow, Cassandra, Hadoop, Hive, Pulsar, NiFi, Druid, Superset, Camel, Ignite, Tomcat, and more.
  - All CNCF projects that publish an icon.
  - Databases of every kind: relational, document, key-value, graph, time-series, search, vector, and warehouse.
  - Observability, messaging, CI/CD, languages and frameworks, security, and SaaS.
  - A much larger AI set: OpenAI, ChatGPT, Grok, Stability AI, Groq, Together AI, Fireworks AI, Cerebras, Vertex AI, Bedrock, DeepSeek, Qwen, Kimi, and many more.
- Real logos replace the placeholders for most AI brands. Placeholders remain only where no source has a usable logo.

### Licensing
- Every logo records its source and license. The third-party notices list each source and every logo that carries its own license.
- Logos whose own license forbids commercial use or derivatives stay placeholders, whichever package redistributes them.
- Any brand can be left out through `EXCLUDED_BRANDS` in the import config.

## 0.13.0 — 2026-12-05

### Added
- **Icons tab** in the library, with three new packs. They load on first use, so startup is unchanged.
  - **Tech logos (370):** AI & ML, databases, data and streaming, observability, DevOps and platform, CI/CD, languages and frameworks, security and identity, and SaaS. The AI set covers labs (Anthropic, Google, Meta, Mistral, DeepSeek, Hugging Face, NVIDIA…), products (Claude, Gemini, Copilot, Cursor…), and APIs and inference platforms (Claude API, OpenRouter, Replicate, Groq…).
  - **Kubernetes (41):** resources, control plane, and infrastructure, from the Kubernetes community set.
  - **Generic (115):** people, devices, content, communication, security, data, system, status, and commerce concepts.
- Search covers every pack, with exact and prefix name matches ranked first. Tiles show each icon's pack and license, and the library remembers the last pack you used.
- `npm run import:icon-packs` re-imports the packs from pinned sources, and `check:icons` verifies them.

### Licensing
- Logos are imported unmodified from Simple Icons and are trademarks of their owners. Settings → About and the third-party notices say so, and list each logo that carries its own license.
- Brands Simple Icons doesn't publish (for example OpenAI, xAI, Cohere, and several inference APIs) appear as neutral labeled placeholders with no logo artwork. So do logos whose license forbids commercial use or derivatives (Vue.js, Tauri, Let's Encrypt).

### Changed
- The library tabs fit five tabs on one row.

## 0.12.0 — 2026-12-05

### Added
- **Template gallery** (⌘K → Browse templates, the empty board card, the Templates tab, or Boards → New from template). It shows large previews with filters by type (diagrams, cloud architecture, layouts, whiteboard) and cloud, plus search. Each template can go on the current board or into a new board named after it. Diagrams with stages list their frames.
- **10 diagram starters** built from the core shapes: flowchart, swimlane process, sequence diagram, entity relationship, class diagram, state machine, C4 model (context, containers, and components as three frames), mind map, org chart, and network topology. Connectors are bound, so they follow when you move shapes.
- **Library search:**
  - Matches are highlighted in tile names.
  - Recent searches appear when you focus the empty search box.
  - When the current tab has no results, a button jumps to the tab with the most matches.
- The Shapes tab has a row of section jumps, and dragging a tile drags its preview.

### Changed
- The Templates tab lists everything in the same groups as the gallery, and links to it.
- plan.md adds a broad software and AI technology catalog (a new batch 5), and AI labs, their products, and their APIs to batch 4's logos. Later batches move down by one.

## 0.11.0 — 2026-12-05

### Added
- **79 core shapes** in eight sections: Flowchart, System design, UML, C4 model, Network, Data, Wireframe, and Annotations. They form one family: consistent sizes, soft fills, and centered labels that stay put when resized. They follow the canvas style, so the same shape is crisp in Precise and hand-drawn in Sketch.
- Search finds shapes by what they are for, not only by name. For example, “redis” finds Cache and “cron” finds Scheduled job.
- Settings → Library → **Classic shapes** lists the earlier shape drawings. They're hidden by default; the Shapes tab also has a link to show them. Boards that already use them are unaffected.

### Changed
- The library panel is split into one component per tab, with shared tiles and sections, which makes it easier to extend.
- Unit checks cover every core shape's metadata, unique id, element bounds, and connection points.

## 0.10.1 — 2026-12-05

- Removed a throwaway local test script that was committed by mistake and failed CI, and ignored that file pattern so it can't recur. v0.10.0 never deployed; this release ships it.

## 0.10.0 — 2026-12-05

Plan 4, batch 1: design foundations.

- A refreshed visual system:
  - Type, spacing, and elevation tokens, plus success, warning, and info colors in every theme.
  - Softer layered shadows and smoother motion.
  - Menus with uppercase section labels and keycap shortcuts.
  - Dialogs with header icons and a tinted footer.
- The drawing toolbar, properties panel, and zoom controls are restyled to match Forgeboard's panels.
- Canvas backdrops (View → Backdrop): a dot grid or a blueprint grid that pans and zooms with the board. Exports still use a solid page.
- A canvas control in the corner with zoom to fit and a minimap. Click or drag the minimap to move around the board.
- New notifications: stacked toasts with an icon, a tone (info, success, error, busy), and an action button.
  - Restyle, swap provider, legend, and imports offer Undo.
  - Imports and exports show progress while they run.
- The save status shows how long ago the board was saved.
- Confirmations name the board they affect ("Clear “Roadmap”?").
- Visual regression tests: screenshots of the shell, a board, Settings, the Export menu, and the command palette, in light and dark themes, checked against macOS and Linux baselines.

## 0.9.0 — 2026-12-05

Batch 7: personalization, accessibility, offline, and performance.

- Custom accent: pick any color in Settings → Appearance (or the theme menu). Forgeboard derives light- and dark-theme variants that keep 4.5:1 contrast for buttons and accent text, and shows what it adjusted.
- Theme files: export and import your theme, accent, corners, and density as JSON.
- Accessibility:
  - axe runs on all six themes, Settings, the command palette, the board gallery, and Export frames. Serious and critical issues fail CI.
  - Darkened secondary text on Light, Paper, and Arctic to meet AA, fixing the known Paper/Arctic gap.
  - Every theme's text tokens and accents are contrast-tested.
  - The command search button's accessible name now matches its visible label.
  - Board thumbnails are decorative.
  - A screen-reader live region announces inserts, toasts, and style changes.
  - Library tiles are reachable from the keyboard: ↓ from search goes to the first result, arrow keys move between tiles, ↑ from the top row returns to search, and Home/End jump to the ends.
- Installable and offline: a web app manifest with app icons, and a service worker.
  - Once you've visited, the app opens without a connection.
  - Icons and fonts are cached as you use them, so the icon packs never download in bulk.
- Faster library: icon grids mount in four-row chunks as they scroll into view.
  - Icon images fetched on first load: 116 → 24 (443 KB → 89 KB).
  - Tiles mounted when switching to Azure: 650 → 39.
  - A first-load budget is enforced in CI.

## 0.8.0 — 2026-12-05

Batch 6: presentation and output.

- Present: full-screen slides from the board's frames in reading order, with keyboard navigation (arrows, Space, Page Up/Down, Home/End), a laser pointer (L), and controls that fade while you talk. Boards without frames present as one slide. Exiting restores your view.
- Export frames as a multi-page PDF or as numbered PNGs in a ZIP. Each page can carry a legend panel for what's on it and a title block with the board name, page, author, and date. Both files are written in the browser with no extra libraries.
- Insert legend: adds a grouped legend of the board's cloud icons and connector styles beside the diagram.
- Our "More" menu is now named "More actions", so it no longer shares a name with the drawing toolbar's "More tools".

## 0.7.0 — 2026-12-05

Batch 5: library, versions, and boards.

- Saved library: a Manage dialog to rename items, file them into folders (shown as groups in the Shapes tab), reorder them by dragging or with buttons, and export or import a `.forgeboard-library` file. Library files from the engine's own format import too.
- Version history: a timeline of automatic and named versions with a large preview. "Save version…" makes a named checkpoint (up to 30 are kept alongside the 10 latest automatic ones). Restoring keeps the current board as a version so you can switch back. Versions survive backups.
- Board gallery: all boards with thumbnails, search, sort by recent or name, tags with filter chips, inline rename, duplicate, delete, and "New from template".
- Fixed: menus opened inside dialogs appeared behind them, and long menus ran off the screen; menus now sit on top and scroll.

## 0.6.1 — 2026-12-05

- Fixed the deploy: `npm ci` on the CI runner (Node 22, npm 10) rejected the lock file written by npm 11, so v0.3.0–v0.6.0 passed locally but never published. The lock file now satisfies both npm versions.

## 0.6.0 — 2026-12-05

Batch 4: restyle and icon actions.

- "Apply Precise/Sketch style to this board" in the View menu and the command palette. It updates roughness, fills, fonts (re-measuring text), and arrow type on existing content. Curved or straight arrows become elbow arrows anchored to the shapes they connect, and back. One undo reverts it.
- Selecting a cloud icon shows a toolbar with Replace (searchable icon picker across all three clouds), Label on/off, size S/M/L (resizes around the center and keeps the label underneath), and Other clouds (jump to the equivalent service).

## 0.5.0 — 2026-12-05

Batch 3: swap provider and multi-cloud review.

- Swap icons to AWS, Google Cloud, or Azure from the command palette. It works on the selection, or on the whole board when nothing is selected. A table of 55 equivalent services drives it (EC2 ↔ Compute Engine ↔ Virtual Machine, S3 ↔ Cloud Storage ↔ Storage Account, and so on). Icon labels are renamed too, the change undoes in one step, and icons with no equivalent are listed.
- Icons placed from now on remember which service they show, so swaps and reviews can recognize them.
- Architecture review adds Azure checks (public IP without NSG/firewall/WAF, database redundancy, Key Vault, zones, managed identities) and Google Cloud checks (Cloud Armor/IAP, Cloud SQL HA, Secret Manager, zonal vs regional, service accounts). Findings are grouped by provider, and providers are detected from icons as well as labels.
- Fixed: clicking several library items in a row no longer stacks them on top of each other.

## 0.4.0 — 2026-12-05

Batch 2: multi-cloud imports.

- Terraform import understands `azurerm_*` and `google_*` resources (about 120 types), with readable names, provider icons, and reference connectors.
- New importers: Azure ARM templates (including nested child resources and `dependsOn`), Bicep files (symbolic references, `parent`, and modules noted), and Google Cloud Deployment Manager configs (`$(ref.…)` and `dependsOn`).
- Label matching covers all three clouds: templates and imports pick Azure or Google Cloud icons when the text names those services, and fall back to AWS otherwise.
- Import summaries name the detected format and say what was left out.

## 0.3.0 — 2026-12-05

Batch 1 of the enhancement plan: make it safe to keep changing.

- Unit tests (Vitest) for icon search, style presets, settings migration, backup parsing and merging, architecture review, and Terraform, CloudFormation, Kubernetes, and PlantUML import.
- Browser smoke tests (Playwright) against the static export: load, insert from every cloud, style presets, command palette, theme switching, persistence across reloads, and SVG export.
- The deploy workflow now runs lint, type check, icon check, unit tests, build, and smoke tests, and only publishes when all pass. Pull requests run the same checks without deploying.
- Fixed: searching "s3" (or any exact alias) now ranks that service first.
- Fixed: while searching, the library tabs no longer overflow the panel and hide the Styles tab.
- Refactor: `Studio` split into focused hooks; AWS catalog files moved under `lib/cloudIcons/`; backup import split into pure, testable functions.

## 0.2.0 — 2026-12-05

- Azure and Google Cloud icon packs (1,236 icons in total), per-provider boundaries, and starters.
- Seven themes, seven accents, corners, density, and motion settings; a larger Settings dialog.
- Style presets and the ⌘K command palette.

## 0.1.0

- Forgeboard shell: header, docked library, boards, Precise and Sketch canvas styles.
