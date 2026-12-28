<div align="center">
  <img src="public/icon.svg" alt="Zuno Docs logo" width="80" height="80" />
  <h1>Zuno Docs</h1>
  <p><strong>Block-based writing and print-ready pages over one document — stored where you choose.</strong></p>
  <p>
    <a href="https://www.gnu.org/licenses/agpl-3.0.html"><img src="https://img.shields.io/badge/license-AGPL--3.0-c6fe1e?labelColor=00160d" alt="License: AGPL-3.0" /></a>
    <img src="https://img.shields.io/badge/storage-Local--first%20%C2%B7%20User--owned-004f32?labelColor=edf2e5" alt="Storage: Local-first and User-owned" />
    <img src="https://img.shields.io/badge/stack-React%20%C2%B7%20Tiptap%20%C2%B7%20Hono%20%C2%B7%20Postgres-00160d?labelColor=edf2e5" alt="Stack: React, Tiptap, Hono, Postgres" />
  </p>
</div>

<p align="center">
  <a href="#why-zuno-docs">Why Zuno Docs</a> &middot;
  <a href="#features">Features</a> &middot;
  <a href="#storage--privacy">Storage &amp; Privacy</a> &middot;
  <a href="#getting-started">Getting Started</a> &middot;
  <a href="#roadmap">Roadmap</a> &middot;
  <a href="#license">License</a>
</p>

---

Zuno Docs is an open-source, web-based document workspace and word processor designed around two ideas:

1. **One document, two modes:** Draft freely on an open **Canvas**, then switch to **Pages** when you need paper sizes, draggable margins, headers, footers, page numbers, and clean PDF output — without duplicating or exporting your work early.
2. **You own your files:** Zuno's server never holds copies of your documents. Your work lives on your device, in cloud storage you connect, or on your own server or NAS.

<!-- Replace with an app screenshot under docs/screenshots/ once ready. -->

---

## Why Zuno Docs

Most writing tools split into two camps:

- **Block workspaces** are great for quick notes, linking, and organizing — until you need fixed paper sizes, clean page breaks, headers, footers, and reliable printing.
- **Traditional word processors** format printable pages well, but feel heavy for linked workspaces and everyday structured writing.
- **Cloud-locked apps** keep all of your writing on someone else's server by default.

Zuno Docs brings both editing modes into one calm workspace while leaving file storage in your hands.

---

## Features

### Canvas & Pages
- **Dual-mode editing:** Switch seamlessly between flowing **Canvas** blocks and paginated **Pages** over the exact same document.
- **Consistent pagination:** Fixed internal page measurements keep breaks consistent across zoom levels, screen sizes, and printed sheets.
- **Print & PDF ready:** Standard paper sizes, portrait/landscape orientation, draggable margin rulers, manual page breaks, headers, footers, page numbers, outline panel, and automatic table of contents. Dark mode keeps pages comfortable on screen while printing clean white sheets.

### Rich Authoring & Media
- **Structured blocks & shortcuts:** `/` slash menu and Markdown typing shortcuts (`#`, `-`, `1.`, `[ ]`, `>`, code fences, `---`, `$$`, `@` links) for headings, checklists, quotes, dividers, subpages, and live document links.
- **Typography controls:** Font families, text sizes, theme-safe colours, alignment, and tight/normal/wide line spacing shared across Canvas and Pages.
- **Tables & code:** Column resizing, merged cells, cell colours, tables splitting cleanly across pages, and syntax-highlighted code blocks with one-click copy.
- **Math & media:** Inline and block LaTeX equations rendered via Temml; resizable, croppable images with captions and text wrap; inline audio/video playback; attachment cards; comments; and live Markdown source view.

### Files, Versions & Organization
- **Reusable Asset Library:** Browse, search, filter, and reuse uploaded images and files across documents without losing originals when removing them from a page.
- **Import & Export:** Open Markdown, plain text, HTML, and Word (`.docx`) files with an import summary receipt; export to `.docx`, PDF, standalone HTML, Markdown (with bundled ZIP assets), plain text, or a full workspace ZIP backup.
- **Version history & Recycle Bin:** Automatic snapshots with word-level diffs and non-destructive restore, plus a 30-day Recycle Bin for documents and assets.
- **Folders, tags, templates & search:** Nested coloured folders, cross-folder tags, stars, reusable custom templates, custom document properties (dates, choices, numbers, toggles), backlinks, and full-text + property search.

### Accessibility & Multilingual Support
- **Themes & layout:** Light, dark, system, and high-contrast themes; adjustable UI text scale; customizable keyboard shortcuts; reduced-motion support; and responsive desktop, tablet, and mobile layouts.
- **Right-to-left (RTL) first-class:** Automatic and mixed-direction text in both editor and interface, with self-hosted variable fonts including Arabic, Urdu, and Hebrew.

---

## Storage & Privacy

Zuno's backend acts as a **front desk, not a bookshelf**: it handles sign-in (**Google, GitHub, and Discord** via OAuth), active session/device management, and future guest access lists — never storing user document content.

| Where documents live | How it works | Status |
|---|---|---|
| **Browser storage (IndexedDB)** | Instant local saving + full workspace ZIP export | **Live today** |
| **Google Drive** | Least-privilege `drive.file` folder access (Zuno sees only its own files) | **Next (`v0.1`)** |
| **Self-hosted server / Docker** | Run Zuno with `server/files` storing documents on your own disk or **NAS** | **Planned (`v0.2`)** |
| **Dropbox** | Scoped `app_folder` cloud sync without exposing the rest of your Dropbox | **Planned (`v0.8`)** |
| **Nextcloud / WebDAV & NAS** | Open-protocol sync for Nextcloud, NAS WebDAV (with CORS), or mapped NAS folders | **Planned (`v0.8` / folder)** |

> **First-launch sample workspace:** Zuno opens with *Riverside Library* (sample folders, tags, comments, equations, tables, RTL text, and version history) so you can explore right away. Sample data can be removed anytime under **Settings → Your data**.

---

## Getting Started

### Prerequisites
- **Node.js 24+** and **npm**
- *(Optional, for running the auth server)* **Docker** (for PostgreSQL)

### 1. Run the workspace (browser-only)

```bash
git clone https://github.com/SoujanyaDasRoy/Zuno-Docs.git
cd Zuno-Docs
npm install
npm run dev
```

Open `http://localhost:5280` in your browser. Port `5280` is kept fixed so your browser's local IndexedDB workspace stays at the same origin across runs.

### 2. Optional: run the auth backend (`server/`)

Copy `.env.example` to `.env`, start PostgreSQL, apply migrations, and start the API server alongside Vite:

```bash
docker compose up -d
npm run db:migrate
npm run dev:server
```

The Hono + Better Auth server runs at `http://localhost:5281` and proxies cleanly from Vite (`/api/*`).

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the frontend dev server (`http://localhost:5280`) |
| `npm run dev:server` | Start the backend server (`http://localhost:5281`) |
| `npm test` | Run TypeScript checks and the Node test suite |
| `npm run build` | Build the production frontend bundle into `dist/` |

---

## Tech Stack

- **Frontend:** TypeScript, React 19, Vite 8, Tiptap 3 / ProseMirror, Motion, Temml, `lowlight`, Mammoth, `docx`
- **Backend:** Node.js 24, Hono 5, PostgreSQL 17 + Prisma, Better Auth (Google, GitHub, Discord OAuth)
- **Sync & Collaboration (planned):** Automerge 3 CRDT + immutable cloud change-envelope mailbox for offline sync, with a transient WebSocket relay for live co-editing and guest links

---

## Roadmap

| Release | Focus | Status |
|---|---|---|
| **v0.1 · Write** | Google/GitHub/Discord sign-in + device sessions, Google Drive storage, offline CRDT sync, Canvas editor, folders, RTL, Recycle Bin | Auth backend complete; editor & local workspace live; Drive storage next |
| **v0.2 · Organize & find** | Self-hosted / NAS Docker storage, multi-account switching, search, backlinks, version restore, templates, high contrast | Workspace features live locally; multi-account & self-hosted storage planned |
| **v0.3 · Rich content** | Media, Asset Library, merged-cell tables, code blocks, LaTeX equations, diagrams, Markdown source | Core blocks & media live locally; diagrams planned |
| **v0.4 · Pages** | Dual-mode Canvas/Pages, pagination, headers/footers, PDF & `.docx` import/export | Live locally; per-section page setup planned |
| **v0.5 · Collaborate** | Sharing, guest links, live co-editing, threaded comments, conflict review UI | Single-user comments live; sharing & live sync planned |
| **v0.6 – v1.0+** | Suggestions, locks, passwords, access history, Dropbox & Nextcloud/WebDAV storage, optional suggestion-only AI (`1.1`) | Planned |

---

## Contributing & Documentation

Zuno Docs is actively under development by [@SoujanyaDasRoy](https://github.com/SoujanyaDasRoy). Product requirements, architecture decisions, and engineering notes live in [`docs/`](docs/). Before contributing code once the repository opens for PRs, please read [`CLAUDE.md`](CLAUDE.md) and run `npm test`.

---

## License

Zuno Docs is planned under **AGPL-3.0** ([gnu.org/licenses/agpl-3.0.html](https://www.gnu.org/licenses/agpl-3.0.html)), with a standalone `LICENSE` file and contributor agreement to be finalized before opening public contributions. All bundled dependencies use permissive open-source licenses (`MIT`, `ISC`, `BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `OFL-1.1`).
