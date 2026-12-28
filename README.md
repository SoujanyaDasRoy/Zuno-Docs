<div align="center">
  <img src="public/icon.svg" alt="Zuno Docs logo" width="88" height="88" />
  <h1>Zuno Docs</h1>
  <p><strong>Block-based Canvas &amp; print-ready Pages over one document — owned by you, from browser to enterprise buckets.</strong></p>

  <p>
    <a href="https://www.gnu.org/licenses/agpl-3.0.html"><img src="https://img.shields.io/badge/License-AGPL--3.0-c6fe1e?style=flat&labelColor=00160d" alt="License: AGPL-3.0" /></a>&nbsp;
    <img src="https://img.shields.io/badge/Local--First-BYO_Cloud-00824b?style=flat&labelColor=00160d" alt="Local-First BYO Cloud" />&nbsp;
    <img src="https://img.shields.io/badge/Modes-Canvas_%2B_Pages-1259e6?style=flat&labelColor=00160d" alt="Canvas and Pages" />&nbsp;
    <img src="https://img.shields.io/badge/Scripts-RTL_Ready-5f3ddb?style=flat&labelColor=00160d" alt="RTL Ready" />
  </p>

  <p>
    <a href="#how-zuno-works--tech-stack">Stack</a> &nbsp;&bull;&nbsp;
    <a href="#usage-plan-consumers--enterprises">Consumer &amp; Enterprise Guide</a> &nbsp;&bull;&nbsp;
    <a href="#features">Features</a> &nbsp;&bull;&nbsp;
    <a href="#storage-matrix">Storage Matrix</a> &nbsp;&bull;&nbsp;
    <a href="#getting-started">Getting Started</a> &nbsp;&bull;&nbsp;
    <a href="#sponsors-contributors--donations">Support</a>
  </p>
</div>

<!-- Replace with an app screenshot under docs/screenshots/ once captured. -->

> [!IMPORTANT]
> **One document, two editing modes, zero vendor lock-in.**
> Draft freely on an open **Canvas**, flip to **Pages** for paper sizes, margins, headers, footers, and clean white PDF output — while storing every document on your own device, S3-compatible bucket, Dropbox, Nextcloud, or NAS.

---

## How Zuno Works &amp; Tech Stack

Most tools force you to choose between quick block workspaces and real paginated documents — and then lock all your files inside their cloud database. Zuno combines **Canvas** and **Pages** in one editor while keeping Zuno's server strictly a **front desk** (OAuth identity, device sessions, and future guest links — never file storage).

| Layer | Technologies Used | Purpose |
|---|---|---|
| **Frontend UI** | <img src="https://api.iconify.design/logos/typescript-icon.svg" width="18" height="18" align="absmiddle" alt="TypeScript" /> **TypeScript 7** &nbsp;&nbsp; <img src="https://api.iconify.design/logos/react.svg" width="18" height="18" align="absmiddle" alt="React" /> **React 19** &nbsp;&nbsp; <img src="https://api.iconify.design/logos/vitejs.svg" width="18" height="18" align="absmiddle" alt="Vite" /> **Vite 8** | Fast client workspace, responsive desktop/mobile layout, accessible theming |
| **Rich-Text Engine** | <img src="https://api.iconify.design/simple-icons/prosemirror.svg?color=%238b5cf6" width="18" height="18" align="absmiddle" alt="ProseMirror" /> **Tiptap 3 + ProseMirror** | Canvas blocks, paginated layout measurement, merged tables, LaTeX (`Temml`), code blocks, `.docx`/Markdown I/O |
| **Sign-In &amp; Front Desk** | <img src="https://api.iconify.design/logos/hono.svg" width="18" height="18" align="absmiddle" alt="Hono" /> **Hono 5** &nbsp;&nbsp; <img src="https://api.iconify.design/logos/postgresql.svg" width="18" height="18" align="absmiddle" alt="PostgreSQL" /> **PostgreSQL 17** &nbsp;&nbsp; <img src="https://api.iconify.design/simple-icons/prisma.svg?color=%2338bdf8" width="18" height="18" align="absmiddle" alt="Prisma" /> **Prisma 7** | Better Auth (<img src="https://api.iconify.design/logos/google-icon.svg" width="16" height="16" align="absmiddle" alt="Google" /> Google, <img src="https://api.iconify.design/simple-icons/github.svg?color=%238b949e" width="16" height="16" align="absmiddle" alt="GitHub" /> GitHub, <img src="https://api.iconify.design/logos/discord-icon.svg" width="16" height="16" align="absmiddle" alt="Discord" /> Discord), active device sessions, never storing documents |
| **Frontend Hosting** | <img src="https://api.iconify.design/logos/cloudflare-icon.svg" width="18" height="18" align="absmiddle" alt="Cloudflare Pages" /> **Cloudflare Pages** | `$0` static hosting with unlimited bandwidth |
| **Sync Engine (Planned)** | **Automerge 3 CRDT** | Offline-first multi-device sync mailbox + transient WebSocket relay for shared docs |

---

## Usage Plan: Consumers &amp; Enterprises

Whether you're a student writing privately on one laptop, an everyday user wanting phone + PC sync for `$0`, or an enterprise team keeping everything inside your own cloud buckets, Zuno adapts to your setup.

### For Regular Consumers (`$0`)

| How you use Zuno | Where your files live | PC + Phone sync? | What happens when you close tabs / shut down PC |
|---|---|---|---|
| <img src="https://api.iconify.design/logos/chrome.svg" width="20" height="20" align="absmiddle" alt="Browser" />&nbsp; **Zero-Setup Browser Mode** *(Live today)* | Browser **IndexedDB** on your SSD | Single device *(export ZIP backups anytime)* | **Data stays safe.** Reopen the same browser tomorrow and everything loads back. *(Cleared only if you use Incognito, wipe site data, or leave Apple Safari unopened for 7 days.)* |
| <img src="https://api.iconify.design/flat-color-icons/folder.svg" width="20" height="20" align="absmiddle" alt="Local Folder" />&nbsp; **PC Folder / Synced Drive Folder** *(v0.1)* | A real folder on your computer *(Chrome/Edge)* | PC-to-PC if you pick a desktop Drive/Dropbox folder | Survives even if you clear browser history. Backed directly by files on your disk. |
| <img src="https://api.iconify.design/logos/dropbox.svg" width="20" height="20" align="absmiddle" alt="Dropbox" />&nbsp; **Dropbox** (`app_folder`) *(v0.1)* | Isolated Zuno folder inside your Dropbox | **Yes — PC, Mac &amp; Phone** | Syncs across devices automatically without exposing the rest of your Dropbox. |
| <img src="https://api.iconify.design/logos/cloudflare-icon.svg" width="20" height="20" align="absmiddle" alt="Cloudflare R2" />&nbsp; <img src="https://api.iconify.design/simple-icons/backblaze.svg?color=%23E21E29" width="20" height="20" align="absmiddle" alt="Backblaze B2" />&nbsp; **Free Personal Bucket (`R2` / `B2`)** *(v0.1)* | Your own **Cloudflare R2** (`10 GB` free) or **Backblaze B2** (`10 GB` free) | **Yes — PC, Mac &amp; Phone** | Rich-text documents are tiny kilobytes — `10 GB` holds **hundreds of thousands of documents** for `$0`, in your own bucket with full cross-device sync. |
| <img src="https://api.iconify.design/logos/docker-icon.svg" width="20" height="20" align="absmiddle" alt="Docker" />&nbsp; <img src="https://api.iconify.design/simple-icons/truenas.svg?color=%230095D5" width="20" height="20" align="absmiddle" alt="NAS" />&nbsp; **Home NAS (`Docker` / `WebDAV`)** *(v0.2 / v0.8)* | Your own **Synology / QNAP / TrueNAS** | **Yes — every browser &amp; phone** | Private LAN/VPN workspace on your own drives, with zero third-party cloud accounts. |

> [!TIP]
> **Don't have a home NAS or enterprise cloud?** Connect **Dropbox** or a free **`10 GB` Cloudflare R2** bucket — both give regular consumers true laptop + phone sync for **`$0`** without managing servers at home.

### For Enterprises, Universities &amp; Teams

| Deployment &amp; Storage | Providers Covered | Why IT &amp; Teams Choose It |
|---|---|---|
| **S3-Compatible Object Storage** *(v0.1)* | <img src="https://api.iconify.design/logos/aws-s3.svg" width="18" height="18" align="absmiddle" alt="AWS S3" /> **AWS S3** &nbsp;&bull;&nbsp; <img src="https://api.iconify.design/logos/google-cloud.svg" width="18" height="18" align="absmiddle" alt="Google Cloud Storage" /> **Google Cloud Storage** *(S3 HMAC)* &nbsp;&bull;&nbsp; <img src="https://api.iconify.design/logos/cloudflare-icon.svg" width="18" height="18" align="absmiddle" alt="Cloudflare R2" /> **Cloudflare R2** &nbsp;&bull;&nbsp; <img src="https://api.iconify.design/simple-icons/minio.svg?color=%23C72E49" width="18" height="18" align="absmiddle" alt="MinIO" /> **MinIO** &nbsp;&bull;&nbsp; <img src="https://api.iconify.design/simple-icons/backblaze.svg?color=%23E21E29" width="18" height="18" align="absmiddle" alt="Backblaze B2" /> **Backblaze B2** | **One connector covers every major cloud.** Files stay inside your organization's own IAM/bucket policies (`AwsClient` / presigned URLs), cross-platform across Windows, macOS, Linux, and mobile. |
| **Self-Hosted Docker (`server/files`)** *(v0.2)* | <img src="https://api.iconify.design/logos/docker-icon.svg" width="18" height="18" align="absmiddle" alt="Docker" /> **Docker Compose** on internal VPS, bare metal, or corporate NAS | Single-stack internal deployment (`Hono + Postgres + disk storage`). Zero data leaves your corporate network. |
| **Private Institutional Cloud** *(v0.8)* | <img src="https://api.iconify.design/simple-icons/nextcloud.svg?color=%230082C9" width="18" height="18" align="absmiddle" alt="Nextcloud" /> **Nextcloud &amp; WebDAV** | Integrates cleanly with existing university, government, and European sovereign Nextcloud setups. |

---

## Features

- **Dual-Mode Canvas &amp; Pages:** Toggle seamlessly between flowing **Canvas** blocks and fixed-measurement **Pages** over one live document — draggable margin rulers, headers, footers, page numbers, outline panel, auto Table of Contents, and white-paper PDF printing even in dark mode.
- **Rich Technical Writing:** `/` slash menu, Markdown shortcuts &amp; source view, resizable/mergeable/coloured tables that split cleanly across pages, syntax-highlighted code blocks with copy, and inline/block LaTeX equations via **Temml**.
- **Assets, Import &amp; Export:** Independent Asset Library (images with resize/crop/text wrap, inline audio/video, attachment cards), `.docx` / Markdown / HTML / plain-text import with receipts, `.docx` / PDF / HTML / ZIP export, automatic word-diff Version History, and 30-day Recycle Bin.
- **Accessibility &amp; Multilingual RTL:** Light, dark, system, and high-contrast themes; scalable UI chrome; customizable keyboard shortcuts; nested folders, tags, custom document properties, backlinks, full-text search; and first-class Arabic, Urdu, and Hebrew RTL support.

<details>
<summary><b>Quick writing &amp; navigation shortcuts</b></summary>

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + K` | Search &amp; quick jump |
| `/` | Open block command menu |
| `@` | Link another document (live title sync) |
| `$$` | Insert LaTeX equation |
| `Ctrl/Cmd + Alt + 2` | Toggle heading |
| `Ctrl/Cmd + Shift + 9` | Toggle checklist |
| `Alt + ArrowUp / ArrowDown` | Move current block up or down |

</details>

---

## Storage Matrix

```mermaid
flowchart LR
  device["<b>Your Device</b><br/>Editor, search &amp; offline IndexedDB"]:::blue
  cloud["<b>Your Storage</b><br/>S3 (AWS / R2 / GCS / MinIO / B2) · Dropbox · Nextcloud · NAS"]:::green
  server["<b>Zuno Front Desk</b><br/>Hono + Postgres + Better Auth<br/><i>Sign-in &amp; sharing lists only — zero files kept</i>"]:::violet

  device <-->|"Your documents &amp; assets"| cloud
  device <-->|"Identity &amp; active devices"| server

  classDef blue fill:#dbeafe,stroke:#1259e6,color:#0f296b
  classDef green fill:#dcfce7,stroke:#00824b,color:#003d22
  classDef violet fill:#ede9fe,stroke:#5f3ddb,color:#2e1a6b
```

| Storage Option | Best For | Availability |
|---|---|---|
| <img src="https://api.iconify.design/logos/chrome.svg" width="20" height="20" align="absmiddle" alt="Browser" />&nbsp; **Browser Storage** (`IndexedDB`) | Zero-setup writing on one device + ZIP backups | ![Live today](https://img.shields.io/badge/Live_today-00824b?style=flat) |
| <img src="https://api.iconify.design/flat-color-icons/folder.svg" width="20" height="20" align="absmiddle" alt="Local Folder" />&nbsp; **Local / OS-Mounted NAS Folder** (`Chrome`/`Edge`) | Surviving browser-data clears + local/mapped drives | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat) |
| <img src="https://api.iconify.design/logos/aws-s3.svg" width="20" height="20" align="absmiddle" alt="AWS S3" />&nbsp; <img src="https://api.iconify.design/logos/cloudflare-icon.svg" width="20" height="20" align="absmiddle" alt="Cloudflare R2" />&nbsp; <img src="https://api.iconify.design/logos/google-cloud.svg" width="20" height="20" align="absmiddle" alt="Google Cloud Storage" />&nbsp; <img src="https://api.iconify.design/simple-icons/minio.svg?color=%23C72E49" width="20" height="20" align="absmiddle" alt="MinIO" />&nbsp; <img src="https://api.iconify.design/simple-icons/backblaze.svg?color=%23E21E29" width="20" height="20" align="absmiddle" alt="Backblaze B2" />&nbsp; **S3-Compatible** (`AWS S3`, `R2`, `GCS`, `MinIO`, `B2`) | Enterprises &amp; `$0` R2/B2 cross-platform sync | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat) |
| <img src="https://api.iconify.design/logos/dropbox.svg" width="20" height="20" align="absmiddle" alt="Dropbox" />&nbsp; **Dropbox** (`app_folder`) | Everyday consumer sync (first 50 public users need no domain) | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat) |
| <img src="https://api.iconify.design/logos/docker-icon.svg" width="20" height="20" align="absmiddle" alt="Docker" />&nbsp; **Self-Hosted Docker** (`server/files`) | Full control on your own VPS, server, or NAS | ![Planned v0.2](https://img.shields.io/badge/Planned-v0.2-5f3ddb?style=flat) |
| <img src="https://api.iconify.design/simple-icons/nextcloud.svg?color=%230082C9" width="20" height="20" align="absmiddle" alt="Nextcloud" />&nbsp; <img src="https://api.iconify.design/simple-icons/truenas.svg?color=%230095D5" width="20" height="20" align="absmiddle" alt="NAS" />&nbsp; **Nextcloud / WebDAV** | Universities, sovereign teams &amp; NAS WebDAV (with CORS) | ![Planned v0.8](https://img.shields.io/badge/Planned-v0.8-5f3ddb?style=flat) |
| <img src="https://api.iconify.design/logos/google-drive.svg" width="20" height="20" align="absmiddle" alt="Google Drive" />&nbsp; **Google Drive** (`drive.file`) | Everyday consumers once public domain is funded *(≤100 testers meanwhile)* | ![Community Goal](https://img.shields.io/badge/Community_Goal-8a6500?style=flat) |

---

## Getting Started

### 1. Run the workspace (browser-only)

```bash
git clone https://github.com/SoujanyaDasRoy/Zuno-Docs.git
cd Zuno-Docs
npm install
npm run dev
```

Open `http://localhost:5280` in your browser. Port `5280` stays fixed so your local IndexedDB workspace remains at the same origin across runs. First launch opens *Riverside Library* (sample data removable anytime under **Settings → Your data**).

### 2. Optional: run the auth server locally (`server/`)

Copy `.env.example` to `.env` with your PostgreSQL and OAuth keys, then run:

```bash
docker compose up -d
npm run db:migrate
npm run dev:server
```

The Hono + Better Auth server runs at `http://localhost:5281` and proxies cleanly from Vite (`/api/*`).

<details>
<summary><b>All npm commands &amp; hosting notes</b></summary>

| Command | Description |
|---|---|
| `npm run dev` | Start Vite frontend (`http://localhost:5280`) |
| `npm run dev:server` | Start Hono + Better Auth API server (`http://localhost:5281`) |
| `npm run db:migrate` | Apply Prisma PostgreSQL migrations |
| `npm test` | Run TypeScript checks and the Node test suite |
| `npm run build` | Build production frontend into `dist/` |

- **Public Frontend Host:** **Cloudflare Pages** (`$0`, unlimited static bandwidth, no credit card).
- **Early `$0` Backend Options (no credit card):** **Leapcell + Neon Postgres** (Node container, `<250 ms` wake) vs. **Cloudflare Workers + Hyperdrive + Neon Postgres** (same-origin edge).

</details>

---

## Roadmap

| Release | Focus | Status |
|---|---|---|
| **v0.1 · Write** | Sign-in &amp; device sessions, **S3-compatible** (AWS/R2/GCS/MinIO/B2), **Dropbox** (`app_folder`), local/NAS folder picker, offline CRDT sync, Canvas editor, RTL, Recycle Bin | ![Auth & Editor Live](https://img.shields.io/badge/Auth_%26_Editor-Live-00824b?style=flat)&nbsp; ![Sync Next](https://img.shields.io/badge/Sync-Next-1259e6?style=flat) |
| **v0.2 · Organize &amp; find** | Self-hosted Docker / NAS storage (`server/files`), multi-account switching, search, backlinks, versions, templates, high contrast | ![Local UI Live](https://img.shields.io/badge/Local_UI-Live-00824b?style=flat)&nbsp; ![Storage Planned](https://img.shields.io/badge/Docker-Planned-5f3ddb?style=flat) |
| **v0.3 · Rich content** | Media, Asset Library, merged-cell tables, code blocks, LaTeX math, diagrams, Markdown source | ![Core Live](https://img.shields.io/badge/Core-Live-00824b?style=flat)&nbsp; ![Diagrams Planned](https://img.shields.io/badge/Diagrams-Planned-5f3ddb?style=flat) |
| **v0.4 · Pages** | Dual-mode Canvas/Pages, pagination, headers/footers, PDF &amp; `.docx` import/export | ![Live](https://img.shields.io/badge/Pages-Live-00824b?style=flat)&nbsp; ![Sections Planned](https://img.shields.io/badge/Per--Section-Planned-5f3ddb?style=flat) |
| **v0.5 · Collaborate** | Sharing, guest links, live co-editing, threaded comments, conflict review UI | ![Comments Live](https://img.shields.io/badge/Comments-Live-00824b?style=flat)&nbsp; ![Collab Planned](https://img.shields.io/badge/Collab-Planned-5f3ddb?style=flat) |
| **v0.6 – v1.0+** | Suggestions, locks, passwords, access history, Nextcloud/WebDAV, Google Drive (`drive.file` once domain funded), optional suggestion-only AI (`1.1`) | ![Planned](https://img.shields.io/badge/Status-Planned-5f3ddb?style=flat) |

---

## Sponsors, Contributors &amp; Donations

> [!NOTE]
> **Privacy shouldn't require owning servers at home — and Zuno shouldn't require subscriptions to fund servers.**
> Zuno Docs is built independently by [@SoujanyaDasRoy](https://github.com/SoujanyaDasRoy) with no venture backing or paywalled files, and will survive and grow strictly through **contributors, sponsors, and donations**.

Even if you don't own a home NAS or enterprise cloud, your privacy stays possible — via browser storage, Dropbox, or a free `10 GB` personal Cloudflare R2 / Backblaze B2 bucket. Community support is what unlocks and sustains the shared pieces for everyone:

- **Verified public domain** — unlocks public **Google Drive (`drive.file`)** and unlimited **Dropbox (`app_folder`)** sync for everyone, not just test allowlists.
- **Community VPS / Oracle server** — runs the zero-document front desk (sign-in, device sessions, and optional live collaboration / guest-link relays).
- **More cloud &amp; enterprise storage integrations** — expands and maintains adapters across S3, WebDAV, Google Drive, and NAS workflows.

**Star &amp; share** the repo &nbsp;&bull;&nbsp; **Contribute** bug reports, translations, and PRs (once `LICENSE` + CLA open) &nbsp;&bull;&nbsp; **Sponsor / donate** *(links coming soon)*

---

## License &amp; Contributing

Zuno Docs is planned under **AGPL-3.0** ([gnu.org/licenses/agpl-3.0.html](https://www.gnu.org/licenses/agpl-3.0.html)) — a standalone `LICENSE` file and contributor agreement will be added before opening public PRs. All bundled dependencies use permissive open-source licenses (`MIT`, `ISC`, `BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `OFL-1.1`). Read [`CLAUDE.md`](CLAUDE.md) and run `npm test` before making changes; product &amp; engineering specs live in [`docs/`](docs/).
