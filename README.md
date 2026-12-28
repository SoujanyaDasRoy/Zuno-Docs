<div align="center">
  <img src="public/icon.svg" alt="Zuno Docs logo" width="80" height="80" />
  <h1>Zuno Docs</h1>
  <p><strong>Block-based writing and paginated documents in one place, stored where you choose.</strong></p>
  <p>
    <a href="https://www.gnu.org/licenses/agpl-3.0.html"><img src="https://img.shields.io/badge/license-AGPL--3.0-c6fe1e?labelColor=00160d" alt="License: AGPL-3.0" /></a>
    <img src="https://img.shields.io/badge/stage-Phase%200%20%C2%B7%20Frontend%20Baseline-00160d?labelColor=edf2e5" alt="Stage: Phase 0 Frontend Baseline" />
    <img src="https://img.shields.io/badge/storage-Local--first%20(IndexedDB)-004f32?labelColor=edf2e5" alt="Storage: Local-first IndexedDB" />
  </p>
</div>

<p align="center">
  <a href="#features">Features</a> &middot;
  <a href="#getting-started">Getting Started</a> &middot;
  <a href="#architecture">Architecture</a> &middot;
  <a href="#roadmap">Roadmap</a> &middot;
  <a href="#contributing">Contributing</a>
</p>

---

Zuno Docs is an open-source, web-based document editor that brings structured block writing and print-ready pages together over a single document model. Write freely on a flowing **Canvas**, then switch to **Pages** when you need paper sizes, margins, headers, footers, page numbers, and clean PDF output — without duplicating the document or exporting early.

It is designed so users keep ownership of their files on their own device, connected cloud storage, or self-hosted server. Right now, the repository contains the **Phase 0 frontend baseline**, running entirely in the browser with IndexedDB storage while the backend is planned next.

<!-- Hero visual placeholder: replace with an actual app screenshot (e.g. docs/screenshots/hero-canvas-pages.png) once captured in light and dark themes. -->

---

## Contents

- [Overview](#overview)
- [Why This Project?](#why-this-project)
- [Features](#features)
- [Product Preview](#product-preview)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Usage](#usage)
- [Roadmap](#roadmap)
- [Known Limitations](#known-limitations)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Most writing work starts fluid and ends structured. Zuno Docs handles both in the same workspace:

- **What it is:** A browser-based document editor and organizer with two synchronized views (**Canvas** and **Pages**), an independent asset library, version history, templates, and Markdown/Word interoperability.
- **Who it is for:** Students writing notes and assignments, developers authoring technical docs with code and equations, writers drafting long-form work, researchers organizing structured material, professionals preparing printable reports, and people managing personal documents. Team collaboration is planned for a later release.
- **What works today:** Writing, formatting, pagination, printing/PDF export, Word (`.docx`) import and export, asset management, version diffs and restore, search, folders, tags, templates, RTL text, light/dark/high-contrast themes, and ZIP backups — all stored locally in your browser.
- **What does not exist yet:** No server, user accounts, sign-in, cloud storage sync, link sharing, live co-editing, or AI features.

---

## Why This Project?

### The problem

Writers usually have to choose between two mismatched tools:

1. **Workspace apps** make everyday drafting, linking, and organizing easy, but struggle when a document needs fixed paper sizes, consistent page breaks, headers, footers, or clean printing.
2. **Traditional word processors** produce formatted pages well, but feel heavy for quick notes, interconnected workspaces, and structured block editing.

On top of that, most modern tools keep users' documents on the vendor's servers by default, making offline access, portability, and self-hosting secondary concerns.

### Philosophy and principles

Zuno Docs is built on a simple principle: **advanced capabilities should stay out of the way until you need them.**

The project follows seven non-negotiable rules defined in [`docs/product/prd.md`](docs/product/prd.md):

- **Data preservation first.** Never silently overwrite or discard user content. Local edits save immediately, restoring an old version keeps the current one, deleted items stay recoverable in the Recycle Bin for 30 days, and unresolvable conflicts preserve both copies.
- **User-owned storage.** Zuno is designed never to store copies of user documents, assets, or version history on a central server. Files live on the user's device, in cloud storage they connect, or on their own server.
- **One document, two modes.** Canvas and Pages always read and edit the same structured content model. Markdown is an authoring shortcut and source view, not the internal storage format.
- **Assets live independently.** Removing an image or file from a document never deletes the asset from the library. Embedded metadata is never silently altered or guessed.
- **Security on the server.** Once the backend exists, every permission check runs on the server; hiding a button in the UI is never treated as protection.
- **Right-to-left everywhere.** Mixed-direction and right-to-left scripts are first-class in both the editor and interface chrome.
- **Optional AI.** Every core workflow works with AI turned off. Any future AI edits will arrive as reviewable suggestions rather than overwriting text directly.

### Vision (separate from current functionality)

Long-term, Zuno Docs aims to pair this browser workspace with a minimal, self-hostable backend that connects to user-chosen storage, syncs edits offline across devices, relays live collaboration for shared documents without storing copies, enforces granular permissions and edit locks, and supports academic workflows (citations, cross-references, diagrams, charts), extensions, and optional AI suggestions. None of the backend or collaboration features are implemented yet.

---

## Features

The features below are **implemented and working today** in the browser baseline (44 of 68 items tracked in [`docs/engineering/frontend.md`](docs/engineering/frontend.md)).

### Canvas and Pages

- **Dual view over one document:** Draft in **Canvas** (default vertical block flow) and switch to **Pages** at any time without duplicating content.
- **Consistent pagination:** Page breaks are measured at a fixed internal size so pages break at the same word across zoom levels, screen sizes, and printed paper.
- **Page setup and layout:** Standard paper sizes, portrait or landscape orientation, draggable ruler margin handles, manual page breaks, and custom headers/footers with configurable page-number placement.
- **Clean printing and PDF:** Printed sheets and "Save as PDF" always render on white paper — including when the app is in dark mode — with your laid-out headers, footers, and page numbers.
- **Navigation inside long documents:** Outline panel built from headings and an automatic table of contents block with page numbers.

### Writing and Rich Content

- **Core blocks:** Plain text, lead/introduction paragraphs, two heading levels, checklists, bulleted lists, numbered lists, blockquotes, horizontal dividers, subpages, and live document links (`@`) that keep titles updated.
- **Typography controls:** Selectable font families (including RTL fonts), text sizes, theme-safe text colours, alignment, and tight/normal/wide line spacing. Formatting stays consistent between Canvas and Pages.
- **Tables:** Column resizing, merged cells, cell colours, and splitting across page boundaries in Pages mode.
- **Code blocks:** Language selector, syntax highlighting via `lowlight`/`highlight.js`, and one-click copy.
- **Equations:** Inline and block LaTeX equations rendered to MathML with live preview via Temml.
- **Images and media:** Upload or reuse images with resizing, aspect-aware cropping, alignment/text wrap, captions, and alt text; audio and video play inline; non-media files render as cards.
- **Review and source editing:** Open/resolved comments (edit and delete your own) and a **Markdown source view** to inspect, copy, download, or edit the document as Markdown.

### Files, Versions, and Templates

- **Central asset library:** Browse, search, filter, preview, add notes to, and reuse uploaded images and files across documents. Deleting an asset warns which documents still use it and keeps it in the Recycle Bin for 30 days.
- **Import and export:**
  - *Open as document:* Markdown, plain text, HTML, and Word (`.docx`, up to 200 MB). An import receipt shows what carried over and what did not; the original file stays untouched in Assets.
  - *Download:* Word (`.docx`), PDF (via browser print), standalone HTML, Markdown (bundled as a ZIP when files are attached), and plain text. Before downloading, Zuno lists what that format preserves and what stays behind.
  - *Safe handling:* Files that could execute scripts (such as HTML, SVG, or XML) are never opened in an app tab; they are only offered as downloads.
- **Version history:** Automatic snapshots after 10 minutes of inactivity and before any restore. Browse history by day, compare against the current version with inline word-level diffs, and restore non-destructively. Retention keeps all versions for 2 days, then one per day for a month, then one per week (named versions always stay).
- **Templates and metadata:** Save any document as a reusable template; rename, duplicate, or delete custom templates; attach descriptions and custom facts/properties (date, choice, number, yes/no) that are searchable and filterable; nest pages inside pages; inspect automatic backlinks beneath documents in Canvas mode.

### Organization, Accessibility, and Languages

- **Workspace structure:** Nested coloured folders (each document has one primary location), cross-folder tags, stars, customizable sidebar order/visibility/sections, and a 30-day Recycle Bin (nested pages move and restore with their parent).
- **Search and navigation:** Full-text search across titles, content, descriptions, custom facts, folders, tags, and Settings pages — with combinable filters (folder, tag, date, custom facts) and quick switching between Canvas and Pages.
- **Accessibility and theming:** Light, dark, and system themes; high-contrast mode; 5 UI text-size levels (`rem`-scaled interface chrome with fixed `--px` document typography for print stability); customizable keyboard shortcuts; reduced-motion support; and touch-ready phone/tablet layouts.
- **Multilingual and RTL support:** Automatic and mixed-direction text across the interface and editor, with self-hosted variable fonts including Arabic (`Noto Naskh Arabic`), Urdu (`Noto Nastaliq Urdu`), and Hebrew (`Frank Ruhl Libre`).

### Not Implemented Yet (Visible Placeholders)

To stay transparent about what is live versus pending backend work (Parts 4–6 in [`docs/engineering/frontend.md`](docs/engineering/frontend.md)):

- **Inbox** button displays a placeholder notice.
- **Share** dialog renders its layout with controls disabled until accounts and a server exist.
- **Saved** badge shows local browser save status as static text (the clickable sync detail panel is not built yet).
- **Conflict resolution** saves colliding multi-tab edits as a separate document; side-by-side comparison/merging UI is pending.
- **Recents** tracks opened and edited events only (not comments, shares, or restores yet).
- **Missing screens/features:** Welcome onboarding, sign-in/accounts, storage provider selection, error recovery screens, cold-start offline service worker, guest/no-access views, folder sharing, `@` user mentions, live cursors, suggestions mode, document/section/block locks, passwords, copy/print/download deterrents, and access history.

---

## Product Preview

No up-to-date screenshots of the current UI are committed to the repository yet.

<!-- Replace these placeholders with actual captures from the running app (Canvas light, Pages dark, Asset library, mobile view) once saved under e.g. docs/screenshots/. Do not link docs/assets/dead-buttons.png here — it predates Parts 1–3. -->

| Desktop — Canvas & Pages | Mobile & Assets |
|---|---|
| *Screenshot placeholder: Canvas editor (light) and Pages layout (dark)* | *Screenshot placeholder: mobile layout and Asset library* |

---

## Architecture

Zuno Docs is structured as a **modular monolith** in TypeScript and React. Module dependencies are strictly one-way and automatically enforced during `npm test` by [`src/modules.test.ts`](src/modules.test.ts).

```mermaid
flowchart LR
  library["src/library (state, IndexedDB, merge, search)"]
  ui["src/ui (tokens, icons, dialogs, motion)"]
  screens["Feature modules (home, editor, assets, search, settings, share)"]
  app["src/app (sidebar, menus, routing, shell)"]
  future["Planned backend (auth, sync relay, permissions)"]

  library --> screens
  ui --> screens
  screens --> app
  library -.-> future
```

| Module | Purpose | Allowed imports |
|---|---|---|
| `src/library` | Data types, workspace state (`library.ts`), IndexedDB persistence (`disk.ts`), merging, search, links, versions, export | None |
| `src/ui` | Design tokens & light/dark themes (`ui.css`), icons, dialogs, popovers, motion, keyboard shortcut handling | None |
| `src/home`, `editor`, `assets`, `search`, `settings`, `share` | Self-contained screen modules | `library`, `ui` |
| `src/app` | Application shell, sidebar, context menus, hash routing (`route.ts`), wiring between screens | All modules |

**Key boundary for backend integration:** [`src/library/disk.ts`](src/library/disk.ts) is the only file that touches IndexedDB, and [`src/library/library.ts`](src/library/library.ts) is the single coordinator for workspace mutations and cross-tab conflict detection. Future storage adapters and sync layers plug in behind `src/library` without rewriting screen components.

See [`docs/engineering/architecture.md`](docs/engineering/architecture.md) for the broader storage/sharing trade-offs and [`docs/engineering/backend.md`](docs/engineering/backend.md) (or the visual walkthrough in [`docs/assets/backend.html`](docs/assets/backend.html)) for the proposed backend design.

---

## Technology Stack

### Currently Used (Frontend Baseline)

| Category | Technology | License |
|---|---|---|
| Language & UI | TypeScript 7, React 19 | Apache-2.0, MIT |
| Build & Dev Server | Vite 8 | MIT |
| Rich-Text Editor | Tiptap 3, ProseMirror | MIT |
| Animation | Motion (Framer Motion) | MIT |
| Math Rendering | Temml (LaTeX to MathML) | MIT |
| Code Highlighting | lowlight, highlight.js | MIT, BSD-3-Clause |
| Word Interoperability | Mammoth (`.docx` import), `docx` (`.docx` export) | BSD-2-Clause, MIT |
| Icons | Lucide (126-icon subset in `src/ui/icons.ts`) | ISC, MIT |
| Self-Hosted Variable Fonts | Geist, Geist Mono, Funnel Display, Source Serif 4, Atkinson Hyperlegible Next, Caveat, Noto Naskh Arabic, Noto Nastaliq Urdu, Frank Ruhl Libre | OFL-1.1 |
| Persistence (local) | Browser IndexedDB | Built in |
| Testing | Node.js test runner (`node --test`) | Built in |

*Note: All UI primitives (buttons, menus, dialogs, tabs, switches) are custom-built on standard browser APIs. Heavy format libraries (`mammoth`, `docx`, `temml`, `lowlight`) are loaded on demand.*

### Backend / Database / Infrastructure

**Decided so far (not all installed yet):** TypeScript + Node.js 24 + Hono 5 (foundation in `server/`), **PostgreSQL + Prisma** (database, not set up yet), and **Python + FastAPI** for the future optional AI service (`1.1`). Auth and CRDT libraries remain open. See [`docs/engineering/stack.md`](docs/engineering/stack.md) and [`docs/engineering/backend.md`](docs/engineering/backend.md).

---

## Getting Started

### Prerequisites

- **Node.js 24+** (unit tests execute `.test.ts` files directly via Node's built-in test runner)
- **npm**

### Installation and Local Setup

```bash
git clone https://github.com/SoujanyaDasRoy/Zuno-Docs.git
cd Zuno-Docs
npm install
```

### Environment Configuration

No `.env` file or API keys are required. The current application runs completely locally in the browser with no external backend or third-party credentials.

### Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server at `http://localhost:5280` |
| `npm run dev:server` | Start the backend server foundation (`server/`) at `http://localhost:5281` |
| `npm test` | Run TypeScript type checking (`tsc`) and all unit tests (`src/**/*.test.ts`, `server/**/*.test.ts`) |
| `npm run build` | Type-check and create a production build in `dist/` |
| `npm run preview` | Preview the `dist/` production build locally at `http://localhost:5280` |

Run a single test file directly:

```bash
node --test src/library/library.test.ts
```

> **Fixed port `5280`:** [`vite.config.ts`](vite.config.ts) sets `port: 5280` and `strictPort: true` because browsers isolate IndexedDB data per origin (`localhost:<port>`). Opening the app on a different port looks like a brand-new empty workspace.

---

## Usage

1. **Start in the sample workspace:** On first launch, Zuno loads *Riverside Library* — a sample workspace with nested folders, tags, comments, a table, RTL quote text, an illustrated reading room plan, and existing version history. Remove sample items anytime from **Settings → Your data**.
2. **Write and structure:** Create a document from the sidebar or start from a template. Type `/` to insert or convert blocks, or use Markdown typing shortcuts:
   - `#`, `###` for headings · `-`, `1.`, `[ ]` for lists and checklists · `>` for quotes · ```` ``` ```` for code · `---` for dividers · `$$` for equations · `@` to link another document.
3. **Default keyboard shortcuts** (customizable in **Settings → Keyboard**):
   - `Ctrl/Cmd + K`: Search and quick navigation
   - `Ctrl/Cmd + B`, `I`, `U`: Bold, italic, underline · `Ctrl/Cmd + Shift + K`: Link
   - `Ctrl/Cmd + Alt + 2`: Heading · `Ctrl/Cmd + Shift + 9`: Checklist
   - `Alt + ArrowUp / ArrowDown`: Move the current block up or down
4. **Switch to Pages and print:** Toggle from **Canvas** to **Pages** in the document header to adjust paper size, margins (via Page setup or the ruler handles), headers, footers, page numbers, and page breaks. Choose **Download → PDF** (or Print) to save clean white pages.
5. **Import, export, and back up:** Open Markdown, plain text, HTML, or `.docx` files as documents, drop media directly into the editor, browse reusable files in **Assets**, check snapshots in **Version history**, and export a full workspace ZIP backup under **Settings → Your data**.

---

## Roadmap

No dates are assigned; releases follow the sequence in [`docs/product/roadmap.md`](docs/product/roadmap.md). Because the frontend was started ahead of the backend, several UI screens from releases 0.1–0.5 already work locally, **but a release counts as complete only once its backend works too.**

| Phase / Version | Scope | Current status |
|---|---|---|
| **Phase 0** | Architecture decisions, prototypes, and frontend baseline | **In progress** — 44/68 frontend items done; 24 remaining; minimal Hono server foundation in `server/` |
| **0.1 Write** | Auth, user-chosen storage, offline sync, Canvas editor, folders, RTL, Recycle Bin | Frontend largely working; auth, storage choice, sync, and offline startup pending |
| **0.2 Organize & find** | Self-hosted storage, multiple accounts, tags, search, backlinks, versions, templates, accessibility | Local UI working; multi-account and own-server storage pending |
| **0.3 Rich content** | Media, asset library, tables, code highlighting, LaTeX equations, diagrams, Markdown view | Mostly working locally; diagrams pending |
| **0.4 Pages** | Dual-mode Canvas/Pages, pagination, typography, outline/TOC, PDF & DOCX I/O | Working locally; per-section page setup pending |
| **0.5 Collaborate** | Sharing, guests, live co-editing, threaded comments, inbox, conflict review | Single-user comments only; sharing UI disabled; backend pending |
| **0.6 Control** | Suggestions, locks, passwords, copy/print/download deterrents, access history | Planned |
| **0.7 Academic & technical** | Footnotes, citations (APA/MLA/Chicago/IEEE), visual equation/diagram builders, charts, TEX/BIB import | Planned |
| **0.8 Files & storage** | Broader file format support, more storage and sign-in providers, asset metadata editing | Planned |
| **1.0 Stable** | Performance, security & accessibility audits, backup verification, self-hosting guide | Planned |
| **1.1 – 1.3** | Optional AI assistant (suggestion-only), extensions & API, Zuno Sheets integration | Post-1.0 |

### Development Transparency

This baseline represents the frontend client. It was initially built with AI assistance so the product workflows and editor could be validated early; the upcoming backend (authentication, storage connectors, offline sync, permissions, and live collaboration relay) is being designed and engineered from scratch by the repository maintainer, [@SoujanyaDasRoy](https://github.com/SoujanyaDasRoy).

---

## Known Limitations

- **Browser-only storage:** Clearing browser site data deletes all documents, assets, and history. Back up regularly via **Settings → Your data**.
- **Limited browser/device testing:** Parts 1–3 have been tested in Chromium (with simulated mobile touch). Firefox, Safari, and physical phones have not yet been verified.
- **Word (`.docx`) import fidelity:** Structure and content import reliably, but original fonts, colours, headers, and footers are not preserved. An import receipt reports what was skipped, and the original file stays in Assets.
- **Offline cold start:** An already-open tab continues working without internet, but opening Zuno fresh while offline requires a service worker (not added yet).
- **External images:** Remote image URLs remain hosted on their original site; if removed there, they disappear from the document.
- **Multi-tab conflicts:** When two tabs edit incompatible parts of the same document, both copies are kept as separate documents with no side-by-side picker yet.
- **In-app attribution:** The "Made with" credits table in [`src/settings/About.tsx`](src/settings/About.tsx) currently lists only 5 libraries and needs updating to cover all bundled dependencies listed above.

---

## Contributing

Zuno Docs is early-stage, and contributions are not yet open for direct merge until the repository adds a `LICENSE` file and contributor license agreement (CLA) as noted in [`docs/product/roadmap.md`](docs/product/roadmap.md). Issues, feedback, and design discussions are welcome once the repository is public.

When working on the repository locally:

1. Read [`docs/product/prd.md`](docs/product/prd.md) (requirements and open decisions) and [`docs/engineering/frontend.md`](docs/engineering/frontend.md) (UI checklist) before changing features.
2. Respect the module boundaries enforced by [`src/modules.test.ts`](src/modules.test.ts).
3. Run `npm test` before finishing any change; for UI changes, verify both light and dark themes and a phone-width viewport.
4. Check dependency licenses before adding any package — avoid GPL, AGPL, or proprietary dependencies without discussion.

### Project Documentation

| Document | Purpose |
|---|---|
| [`docs/product/prd.md`](docs/product/prd.md) | Product requirements and open decisions (source of truth) |
| [`docs/engineering/frontend.md`](docs/engineering/frontend.md) | Checklist of completed and remaining frontend items (44/68 done) |
| [`docs/engineering/architecture.md`](docs/engineering/architecture.md) | Storage, sync, sharing models, and module boundaries |
| [`docs/engineering/backend.md`](docs/engineering/backend.md) | Proposed backend design and step-by-step build sequence |
| [`docs/assets/backend.html`](docs/assets/backend.html) | Interactive visual walkthrough of `docs/engineering/backend.md` |
| [`docs/product/roadmap.md`](docs/product/roadmap.md) | Release milestones and Phase 0 decisions |
| [`docs/engineering/stack.md`](docs/engineering/stack.md) | Dependency evaluation, license audit, and current frontend stack |
| [`docs/product/monetization.md`](docs/product/monetization.md) | Early proposal only (no paid features or limits exist) |

---

## License

Zuno Docs is decided to be licensed under **AGPL-3.0** ([full text on gnu.org](https://www.gnu.org/licenses/agpl-3.0.html)). Two repository items remain pending before public release:

- Adding a standalone `LICENSE` file to the repository root.
- Recording whether the license is `"AGPL-3.0-only"` or `"AGPL-3.0-or-later"` (`docs/product/prd.md` §25 G).

All bundled runtime libraries use permissive open-source licenses (`MIT`, `ISC`, `BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `OFL-1.1`). See [`docs/engineering/stack.md`](docs/engineering/stack.md) for the full dependency license audit.
