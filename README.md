<p align="center"><img src="public/favicon.svg" width="72" height="72" alt=""></p>

<h1 align="center">Promptuary Draw</h1>

<p align="center"><strong>Architecture diagrams that stay on your device.</strong><br>
Cloud icons, templates, animation and presenting, in your browser. Free, private, and offline.</p>

<p align="center"><a href="https://draw.promptuary.in">Open the app</a> · <a href="public/guide/index.html">Guide</a> · <a href="CHANGELOG.md">What's new</a></p>

Part of [Promptuary](https://promptuary.in), the unified hub for AI skills, knowledge, and dev tools.

## Why Promptuary Draw

- **Private by default.** No accounts, servers, or tracking. Boards live in your browser and leave only when you export them.
- **Every official cloud icon.** All AWS, Google Cloud and Azure icons, 1,825 tech logos, 1,433 generic icons, Kubernetes, and your own SVG or PNG files, behind one search.
- **Start from something.** 128 templates for cloud architecture, AI and data, software design, process, planning, security, and interview practice.
- **Diagrams that move.** Animate the flow along connectors, build the board step by step, and present with zoom, slide or fade transitions.
- **Share anywhere.** PNG, SVG, animated SVG, GIF, WebM, PDF, a read-only HTML page, Mermaid, PlantUML, and diagrams.net.
- **Works offline.** Install it from the browser; it opens without a connection after the first visit.

## Highlights

| | |
|---|---|
| **Find anything** | ⌘K runs any action, opens any board, and inserts any icon or template. Press / to search the library. |
| **Draw faster** | Quick connect (+ handles), Tidy (auto-layout), boundaries that wrap the selection, sticky notes, callouts and numbered steps. |
| **Generate** | Turn text into a diagram, a sequence, an ER diagram from SQL, a table from CSV, a mind map, or a timeline. |
| **Import** | Mermaid, PlantUML, diagrams.net, Terraform, CloudFormation, ARM, Bicep, and Kubernetes YAML, with matching service icons. |
| **Style** | Board kits, connector meanings with a legend, text styles, and your own saved styles. Precise or Sketch lines. |
| **Animate** | Flow on connectors (dashes, dots, pulse, particles), step-by-step builds by numbered steps, frames, or a custom order. |
| **Present** | Frames become slides, with a laser pointer and keyboard navigation. Export frames as PDF or ZIP. |
| **Review** | An architecture review and diagram lint flag overlaps, loose arrows and odd icon sizes, with one-click fixes. |
| **Keep it safe** | Autosave, changes from two tabs combined, undo for every delete, version history, crash recovery, workspace backups (including your icons), and a reminder when you haven't backed up in 30 days. |
| **Make it yours** | The Promptuary look in light, dark and high contrast, five accents or any custom colour, and other themes (Paper, Arctic, Midnight, Carbon). |

## Supported browsers

The latest two versions of Chrome, Edge, Firefox and Safari, and Safari on iPadOS. Automated tests run in Chromium. WebM export needs a browser that can record video (Chrome, Edge or Firefox); use GIF or animated SVG elsewhere.

## Import and export

- **Import** (board menu or ⌘O): Promptuary Draw files (`.pdraw`, and `.forgeboard` from before the rename), diagrams.net `.drawio`/XML, Mermaid `.mmd`, PlantUML `.puml`, Terraform `.tf`, CloudFormation JSON/YAML, Azure ARM JSON and Bicep, Google Cloud Deployment Manager YAML, and Kubernetes YAML.
- **Export:** PNG (download or clipboard), SVG with embedded fonts, animated SVG, GIF, WebM, frames as PDF or ZIP, a read-only HTML page, a `.pdraw` file (⌘S), diagrams.net, Mermaid, and PlantUML.
- **Backup** (Settings → Storage): every board, version, preference, and your own icons in one file. Restoring adds copies and never overwrites.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export to out/
npm run lint
npm test         # unit tests
npm run test:e2e # smoke, family (two tabs, undo, backup, Help), accessibility, offline, and load-budget tests against out/
npm run check:icons        # every bundled cloud SVG has exactly one catalog entry
npm run import:cloud-icons -- --azure <dir> --gcp-core <dir> --gcp-category <dir> --gcp-legacy <dir>   # refresh Azure/GCP packs
```

## Licensing

Third-party licences and the AWS, Google Cloud, and Azure icon usage terms are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The file is also served as `/third-party-notices.txt` and linked from Settings → About.
