<div align="center">
  <img src="public/icon.svg" alt="Zuno Docs logo" width="88" height="88" />
  <h1>Zuno Docs</h1>
  <p><strong>Block-based Canvas &amp; print-ready Pages over one document — stored where you choose.</strong></p>

  <p>
    <a href="https://www.gnu.org/licenses/agpl-3.0.html"><img src="https://img.shields.io/badge/License-AGPL--3.0-c6fe1e?style=for-the-badge&labelColor=00160d" alt="License: AGPL-3.0" /></a>
    <img src="https://img.shields.io/badge/Storage-Local--First%20%26%20User--Owned-00824b?style=for-the-badge&labelColor=00160d" alt="Local-First and User-Owned" />
    <img src="https://img.shields.io/badge/Modes-Canvas%20%2B%20Pages-1259e6?style=for-the-badge&labelColor=00160d" alt="Canvas and Pages" />
    <img src="https://img.shields.io/badge/RTL-Arabic%20%C2%B7%20Urdu%20%C2%B7%20Hebrew-5f3ddb?style=for-the-badge&labelColor=00160d" alt="RTL Support" />
  </p>

  <p>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/React%2019-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite%208-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tiptap%203-1E293B?style=flat-square&logo=prosemirror&logoColor=white" alt="Tiptap 3 / ProseMirror" />
    <img src="https://img.shields.io/badge/Hono%205-E36002?style=flat-square&logo=hono&logoColor=white" alt="Hono 5" />
    <img src="https://img.shields.io/badge/PostgreSQL%2017-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 17" />
    <img src="https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
  </p>

  <p>
    <a href="#-why-zuno-docs">Why Zuno</a> &nbsp;&bull;&nbsp;
    <a href="#-features">Features</a> &nbsp;&bull;&nbsp;
    <a href="#-storage--privacy">Storage &amp; Privacy</a> &nbsp;&bull;&nbsp;
    <a href="#-getting-started">Getting Started</a> &nbsp;&bull;&nbsp;
    <a href="#-roadmap">Roadmap</a> &nbsp;&bull;&nbsp;
    <a href="#-sponsors-contributors--donations">Support</a> &nbsp;&bull;&nbsp;
    <a href="#-license--contributing">License</a>
  </p>
</div>

<!-- Replace with an app screenshot under docs/screenshots/ once captured. -->

> [!IMPORTANT]
> **One document, two editing modes, zero central file lock-in.**
> Draft freely on an open **Canvas**, flip to **Pages** for paper sizes, margins, headers, footers, and clean PDF output — while keeping every document on your own device, cloud drive, or NAS.

---

## ✨ Why Zuno Docs

Most writing apps force a trade-off between everyday flexibility, print layout, and owning your files:

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>✍️ Flowing Canvas</h3>
      Write fast with a <code>/</code> block menu, Markdown shortcuts, checklists, nested pages, backlinks, and callouts — without worrying about page boundaries while thinking.
    </td>
    <td width="50%" valign="top">
      <h3>📄 Print-Ready Pages</h3>
      Switch to <b>Pages</b> anytime over the exact same document for standard paper sizes, draggable margin rulers, headers, footers, page numbers, and crisp white PDF export.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>☁️ Storage You Own</h3>
      Zuno's server never acts as a file warehouse. Your writing stays in your browser today, and syncs to your own <b>Google Drive</b>, <b>Dropbox</b>, <b>Nextcloud / WebDAV</b>, or <b>NAS</b> next.
    </td>
    <td width="50%" valign="top">
      <h3>🌍 Built for Every Script</h3>
      First-class right-to-left (RTL) and mixed-direction editing with self-hosted fonts for Arabic, Urdu, and Hebrew, plus high-contrast and touch-friendly layouts.
    </td>
  </tr>
</table>

---

## 🧩 Features

### 🎨 Canvas & Paginated Layout
- 🔄 **Zero-duplication mode switch** — Toggle between **Canvas** and **Pages** instantly on the same live document.
- 📏 **Consistent pagination** — Fixed internal page measurements keep breaks at the exact same word across screens and exports.
- 🖨️ **Clean PDF & printing** — Headers, footers, page numbers, manual page breaks, outline panel, and automatic Table of Contents; dark mode stays dark on screen and prints clean white sheets.

### 📝 Rich Writing & Technical Content
- ⚡ **Slash & Markdown shortcuts** — Type `/` or Markdown triggers to add headings, checklists, quotes, code fences, dividers, subpages, and live `@` document links.
- 📊 **Smart tables** — Resize columns, merge cells, colour cells, and split tables cleanly across page breaks.
- 💻 **Code & LaTeX math** — Syntax-highlighted code blocks with one-click copy, plus inline and block LaTeX equations rendered via Temml.
- 🖼️ **Media & review** — Resizable/croppable images with captions and text wrap, inline audio/video playback, attachment cards, comments, and live Markdown source editing.

### 🗂️ Workspace, Assets & Recovery
- 🗃️ **Independent Asset Library** — Browse, search, filter, and reuse images and files across docs without deleting originals when editing a page.
- 🔁 **Import & Export** — Open Markdown, HTML, plain text, and Word (`.docx`) with an import receipt; export to `.docx`, PDF, standalone HTML, Markdown + asset ZIPs, or full workspace backups.
- 🕰️ **Version History & 30-Day Recycle Bin** — Automatic snapshots with word-level diffs, non-destructive restore, and recoverable deleted docs/assets.
- 🏷️ **Folders, Tags & Search** — Nested coloured folders, tags, stars, reusable templates, custom properties, backlinks, and full-text + filterable search.

### ♿ Accessibility & Themes
- 🌓 **Light, Dark, System & High-Contrast** themes with adjustable UI scale and reduced-motion support.
- ⌨️ **Customizable shortcuts** — Rebind editor and navigation keys from **Settings → Keyboard**.

<details>
<summary>⌨️ <b>Quick writing &amp; navigation shortcuts</b></summary>

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + K` | Search & quick jump |
| `/` | Open block command menu |
| `@` | Link another document (with live title sync) |
| `$$` | Insert LaTeX equation |
| `Ctrl/Cmd + Alt + 2` | Toggle heading |
| `Ctrl/Cmd + Shift + 9` | Toggle checklist |
| `Alt + ArrowUp / ArrowDown` | Move current block up or down |

</details>

---

## 🔒 Storage & Privacy

Zuno's server is a **front desk, not a bookshelf**. It handles OAuth sign-in (**Google, GitHub, Discord**), signed-in device sessions, and future guest access lists — never storing copies of your documents.

```mermaid
flowchart LR
  device["🖥️ <b>Your Device</b><br/>Editor, search &amp; offline IndexedDB"]:::blue
  cloud["☁️ <b>Your Storage</b><br/>Google Drive · Dropbox · Nextcloud/WebDAV · NAS"]:::green
  server["🪪 <b>Zuno Front Desk</b><br/>Hono + Postgres + Better Auth<br/><i>Sign-in &amp; sharing lists only — no files</i>"]:::violet

  device <-->|"Your documents &amp; assets"| cloud
  device <-->|"Identity &amp; active devices"| server

  classDef blue fill:#dbeafe,stroke:#1259e6,color:#0f296b
  classDef green fill:#dcfce7,stroke:#00824b,color:#003d22
  classDef violet fill:#ede9fe,stroke:#5f3ddb,color:#2e1a6b
```

| Storage Option | How It Works | Availability |
|---|---|---|
| <img src="https://cdn.simpleicons.org/googlechrome" width="16" height="16" alt="Browser" /> **Browser Storage** (`IndexedDB`) | Instant local saving + full workspace ZIP backups | ![Live today](https://img.shields.io/badge/Live_today-00824b?style=flat-square) |
| <img src="https://cdn.simpleicons.org/googledrive" width="16" height="16" alt="Google Drive" /> **Google Drive** (`drive.file`) | Isolated Zuno folder — Zuno only sees files it created | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat-square) |
| <img src="https://cdn.simpleicons.org/docker" width="16" height="16" alt="Docker" /> **Self-Hosted / NAS Docker** | Run Zuno (`server/files`) straight on your own server or NAS | ![Planned v0.2](https://img.shields.io/badge/Planned-v0.2-5f3ddb?style=flat-square) |
| <img src="https://cdn.simpleicons.org/dropbox" width="16" height="16" alt="Dropbox" /> **Dropbox** (`app_folder`) | Isolated app folder sync with zero access to other files | ![Planned v0.8](https://img.shields.io/badge/Planned-v0.8-5f3ddb?style=flat-square) |
| <img src="https://cdn.simpleicons.org/nextcloud" width="16" height="16" alt="Nextcloud" /> <img src="https://cdn.simpleicons.org/truenas" width="16" height="16" alt="NAS" /> **Nextcloud / WebDAV &amp; NAS** | Open-protocol sync for Nextcloud, CORS WebDAV, or mounted NAS folders | ![Planned v0.8](https://img.shields.io/badge/Planned-v0.8-5f3ddb?style=flat-square) |

> [!TIP]
> **Built-in sample workspace:** First launch opens *Riverside Library* — sample folders, equations, tables, RTL text, and version history ready to explore. Clear sample items anytime under **Settings → Your data**.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js 24+** and **npm**
- *(Optional, for running the auth backend)* **Docker**

### 1. Run the editor (browser-only)

```bash
git clone https://github.com/SoujanyaDasRoy/Zuno-Docs.git
cd Zuno-Docs
npm install
npm run dev
```

Open `http://localhost:5280` in your browser. Port `5280` stays fixed so your browser's local IndexedDB workspace remains at the same origin.

### 2. Optional: run the auth server (`server/`)

Copy `.env.example` to `.env` with your PostgreSQL and OAuth credentials, then run:

```bash
docker compose up -d
npm run db:migrate
npm run dev:server
```

The Hono + Better Auth backend listens on `http://localhost:5281` and proxies cleanly from Vite (`/api/*`).

<details>
<summary>🛠️ <b>All npm commands &amp; tech stack details</b></summary>

| Command | Description |
|---|---|
| `npm run dev` | Start Vite frontend dev server (`http://localhost:5280`) |
| `npm run dev:server` | Start Hono + Better Auth API server (`http://localhost:5281`) |
| `npm run db:migrate` | Apply Prisma PostgreSQL migrations |
| `npm test` | Run TypeScript checks and the Node test suite |
| `npm run build` | Build production bundle into `dist/` |

- **Frontend:** TypeScript 7, React 19, Vite 8, Tiptap 3, ProseMirror, Motion, Temml, `lowlight`, Mammoth, `docx`
- **Backend:** Node.js 24, Hono 5, PostgreSQL 17, Prisma 7, Better Auth (Google, GitHub, Discord)
- **Planned Sync:** Automerge 3 CRDT + immutable cloud change-envelope mailbox + transient WebSocket guest relay

</details>

---

## 🗺️ Roadmap

| Release | Focus | Status |
|---|---|---|
| **v0.1 · Write** | Sign-in & device sessions, Google Drive (`drive.file`), offline CRDT sync, Canvas editor, folders, RTL, Recycle Bin | ✅ Auth backend &amp; Editor live · 🔜 Drive storage next |
| **v0.2 · Organize &amp; find** | Self-hosted / NAS Docker storage, multi-account switching, search, backlinks, versions, templates, high contrast | ✅ Workspace live locally · 🗓️ Multi-account &amp; NAS server |
| **v0.3 · Rich content** | Media, Asset Library, merged-cell tables, code blocks, LaTeX math, diagrams, Markdown source | ✅ Core rich blocks live · 🗓️ Diagrams |
| **v0.4 · Pages** | Dual-mode Canvas/Pages, pagination, headers/footers, PDF &amp; `.docx` import/export | ✅ Live locally · 🗓️ Per-section page setup |
| **v0.5 · Collaborate** | Sharing, guest links, live co-editing, threaded comments, conflict review UI | ✅ Single-user comments · 🗓️ Sharing &amp; live sync |
| **v0.6 – v1.0+** | Suggestions, locks, passwords, access history, Dropbox &amp; Nextcloud/WebDAV, optional suggestion-only AI (`1.1`) | 🗓️ Planned |

---

## 💚 Sponsors, Contributors &amp; Donations

> [!NOTE]
> **Privacy shouldn't require owning servers at home — and Zuno shouldn't require subscriptions to fund servers.**
> Zuno Docs is built independently by [@SoujanyaDasRoy](https://github.com/SoujanyaDasRoy) with no venture backing or paywalled files, and will survive and grow strictly through **contributors, sponsors, and donations**.

Even if you don't own a home NAS or large local server, your privacy stays possible: Zuno lets you store everything in your browser or your own **Google Drive**, **Dropbox**, or **Nextcloud** without copying documents to a vendor database. Community support is what unlocks and sustains the shared pieces for everyone:

- 🌐 **Verified public domain** — lets **Google Drive** (`drive.file`) and **Dropbox** (`app_folder`) sync open cleanly for all public users, not just private test lists.
- 🖥️ **Community VPS &amp; Zuno server** — runs the zero-document front desk (sign-in, device sessions, and optional live collaboration / guest-link relays).
- ☁️ **More cloud storage integrations** — expands and maintains adapters across cloud drives, WebDAV, and NAS workflows.

### How you can help
- ⭐ **Star &amp; share** the repo so writers, students, and self-hosters discover it.
- 🤝 **Contribute** bug reports, UI/accessibility feedback, translations, and code PRs once public contributions open.
- ☕ **Sponsor or donate** *(GitHub Sponsors / donation links coming soon)* to help fund the domain, VPS, and ongoing cloud-sync work.

---

## 📜 License & Contributing

Zuno Docs is developed by [@SoujanyaDasRoy](https://github.com/SoujanyaDasRoy) and planned under **AGPL-3.0** ([gnu.org/licenses/agpl-3.0.html](https://www.gnu.org/licenses/agpl-3.0.html)) — a standalone `LICENSE` file and contributor agreement will be added before opening public PRs. All bundled dependencies use permissive open-source licenses (`MIT`, `ISC`, `BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `OFL-1.1`).

Before making local changes, read [`CLAUDE.md`](CLAUDE.md) and run `npm test`. Engineering notes and product specs live in [`docs/`](docs/).
