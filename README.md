<div align="center">
  <img src="public/icon.svg" alt="Zuno Docs logo" width="88" height="88" />
  <h1>Zuno Docs</h1>
  <p><strong>Block-based Canvas &amp; print-ready Pages over one document — owned by you, from browser to enterprise buckets.</strong></p>

  <p>
    <a href="https://www.gnu.org/licenses/agpl-3.0.html"><img src="https://img.shields.io/badge/License-AGPL--3.0-c6fe1e?style=for-the-badge&labelColor=00160d" alt="License: AGPL-3.0" /></a>
    <img src="https://img.shields.io/badge/Storage-Local--First%20%C2%B7%20BYO%20Cloud-00824b?style=for-the-badge&labelColor=00160d" alt="Local-First and BYO Cloud" />
    <img src="https://img.shields.io/badge/Modes-Canvas%20%2B%20Pages-1259e6?style=for-the-badge&labelColor=00160d" alt="Canvas and Pages" />
    <img src="https://img.shields.io/badge/RTL-Arabic%20%C2%B7%20Urdu%20%C2%B7%20Hebrew-5f3ddb?style=for-the-badge&labelColor=00160d" alt="RTL Support" />
  </p>

  <p>
    <a href="#-how-zuno-works--tech-stack">Stack</a> &nbsp;&bull;&nbsp;
    <a href="#-usage-plan-consumers--enterprises">Consumer &amp; Enterprise Guide</a> &nbsp;&bull;&nbsp;
    <a href="#-features">Features</a> &nbsp;&bull;&nbsp;
    <a href="#-storage-matrix">Storage Matrix</a> &nbsp;&bull;&nbsp;
    <a href="#-getting-started">Getting Started</a> &nbsp;&bull;&nbsp;
    <a href="#-sponsors-contributors--donations">Support</a>
  </p>
</div>

<!-- Replace with an app screenshot under docs/screenshots/ once captured. -->

> [!IMPORTANT]
> **One document, two editing modes, zero vendor lock-in.**
> Draft freely on an open **Canvas**, flip to **Pages** for paper sizes, margins, headers, footers, and clean white PDF output — while storing every document on your own device, S3-compatible bucket, Dropbox, Nextcloud, or NAS.

---

## 🛠️ How Zuno Works &amp; Tech Stack

Most tools force you to choose between quick block workspaces and real paginated documents — and then lock all your files inside their cloud database. Zuno combines **Canvas** and **Pages** in one editor while letting Zuno's server act strictly as a **front desk** (OAuth identity, device sessions, and future guest links — never file storage).

| Layer | Technologies Used | Purpose |
|---|---|---|
| **Frontend UI** | <img src="https://cdn.simpleicons.org/typescript" width="15" height="15" alt="TypeScript" /> **TypeScript 7** &nbsp; <img src="https://cdn.simpleicons.org/react" width="15" height="15" alt="React" /> **React 19** &nbsp; <img src="https://cdn.simpleicons.org/vite" width="15" height="15" alt="Vite" /> **Vite 8** | Fast client workspace, responsive desktop/mobile layout, accessible theming |
| **Rich-Text Engine** | <img src="https://cdn.simpleicons.org/prosemirror/8b5cf6" width="15" height="15" alt="ProseMirror" /> **Tiptap 3 + ProseMirror** | Canvas blocks, paginated layout measurement, merged tables, LaTeX (`Temml`), code blocks, `.docx`/Markdown I/O |
| **Sign-In &amp; Front Desk** | <img src="https://cdn.simpleicons.org/hono" width="15" height="15" alt="Hono" /> **Hono 5** &nbsp; <img src="https://cdn.simpleicons.org/postgresql" width="15" height="15" alt="PostgreSQL" /> **PostgreSQL 17** &nbsp; <img src="https://cdn.simpleicons.org/prisma/38bdf8" width="15" height="15" alt="Prisma" /> **Prisma 7** | Better Auth (<img src="https://cdn.simpleicons.org/google" width="13" height="13" alt="Google" /> Google, <img src="https://cdn.simpleicons.org/github/8b949e" width="13" height="13" alt="GitHub" /> GitHub, <img src="https://cdn.simpleicons.org/discord" width="13" height="13" alt="Discord" /> Discord), active device sessions, never storing documents |
| **Frontend Hosting** | <img src="https://cdn.simpleicons.org/cloudflarepages" width="15" height="15" alt="Cloudflare Pages" /> **Cloudflare Pages** | `$0` static hosting with unlimited bandwidth |
| **Sync Engine (Planned)** | **Automerge 3 CRDT** | Offline-first multi-device sync mailbox + transient WebSocket relay for shared docs |

---

## 🧭 Usage Plan: Consumers &amp; Enterprises

Whether you're a student writing privately on one laptop, an everyday user wanting phone + PC sync for `$0`, or an enterprise team keeping everything inside your own cloud buckets, Zuno adapts to your setup.

### 👤 For Regular Consumers (`$0`)

| How you use Zuno | Where your files live | PC + Phone sync? | What happens when you close tabs / shut down PC |
|---|---|---|---|
| <img src="https://cdn.simpleicons.org/googlechrome" width="16" height="16" alt="Browser" /> **Zero-Setup Browser Mode** *(Live today)* | Browser **IndexedDB** on your SSD | Single device *(export ZIP backups anytime)* | **Data stays safe.** Reopen the same browser tomorrow and everything loads back. *(Cleared only if you use Incognito, wipe site data, or leave Apple Safari unopened for 7 days.)* |
| <img src="https://cdn.simpleicons.org/files" width="16" height="16" alt="Local Folder" /> **PC Folder / Synced Drive Folder** *(v0.1)* | A real folder on your computer *(Chrome/Edge)* | PC-to-PC if you pick a desktop Drive/Dropbox folder | Survives even if you clear browser history. Backed directly by files on your disk. |
| <img src="https://cdn.simpleicons.org/dropbox" width="16" height="16" alt="Dropbox" /> **Dropbox (`app_folder`)** *(v0.1)* | Isolated Zuno folder inside your Dropbox | **Yes — PC, Mac &amp; Phone** | Syncs across devices automatically without exposing the rest of your Dropbox. |
| <img src="https://cdn.simpleicons.org/cloudflare" width="16" height="16" alt="Cloudflare R2" /> <img src="https://cdn.simpleicons.org/backblaze" width="16" height="16" alt="Backblaze B2" /> **Free Personal Bucket (`R2` / `B2`)** *(v0.1)* | Your own **Cloudflare R2** (`10 GB` free) or **Backblaze B2** (`10 GB` free) | **Yes — PC, Mac &amp; Phone** | Rich-text documents are tiny kilobytes — `10 GB` holds **hundreds of thousands of documents** for `$0`, encrypted in your own bucket with full cross-device sync! |
| <img src="https://cdn.simpleicons.org/docker" width="16" height="16" alt="Docker" /> <img src="https://cdn.simpleicons.org/truenas" width="16" height="16" alt="NAS" /> **Home NAS (`Docker` / `WebDAV`)** *(v0.2 / v0.8)* | Your own **Synology / QNAP / TrueNAS** | **Yes — every browser &amp; phone** | Private LAN/VPN workspace on your own drives, with zero third-party cloud accounts. |

> [!TIP]
> **Don't have a home NAS or enterprise cloud?** Connect **Dropbox** or a free **`10 GB` Cloudflare R2** bucket — both give regular consumers true laptop + phone sync for **`$0`** without managing servers at home.

### 🏢 For Enterprises, Universities &amp; Teams

| Deployment &amp; Storage | Providers Covered | Why IT &amp; Teams Choose It |
|---|---|---|
| **S3-Compatible Object Storage** *(v0.1)* | **AWS S3** · <img src="https://cdn.simpleicons.org/googlecloud" width="15" height="15" alt="Google Cloud Storage" /> **Google Cloud Storage** *(S3 HMAC)* · <img src="https://cdn.simpleicons.org/cloudflare" width="15" height="15" alt="Cloudflare R2" /> **Cloudflare R2** · <img src="https://cdn.simpleicons.org/minio" width="15" height="15" alt="MinIO" /> **MinIO** · <img src="https://cdn.simpleicons.org/backblaze" width="15" height="15" alt="Backblaze B2" /> **Backblaze B2** | **1 connector covers every major cloud.** Files stay inside your organization's own IAM/bucket policies (`AwsClient` / presigned URLs), cross-platform across Windows, macOS, Linux, and mobile. |
| **Self-Hosted Docker (`server/files`)** *(v0.2)* | <img src="https://cdn.simpleicons.org/docker" width="15" height="15" alt="Docker" /> **Docker Compose** on internal VPS, bare metal, or corporate NAS | Single-stack internal deployment (`Hono + Postgres + disk storage`). Zero data leaves your corporate network. |
| **Private Institutional Cloud** *(v0.8)* | <img src="https://cdn.simpleicons.org/nextcloud" width="15" height="15" alt="Nextcloud" /> **Nextcloud &amp; WebDAV** | Integrates cleanly with existing university, government, and European sovereign Nextcloud setups. |

---

## 🧩 Features

- **🎨 Dual-Mode Canvas &amp; Pages:** Toggle seamlessly between flowing **Canvas** blocks and fixed-measurement **Pages** over one live document — draggable margin rulers, headers, footers, page numbers, outline panel, auto Table of Contents, and white-paper PDF printing even in dark mode.
- **📝 Rich Technical Writing:** `/` slash menu, Markdown shortcuts &amp; source view, resizable/mergeable/coloured tables that split cleanly across pages, syntax-highlighted code blocks with copy, and inline/block LaTeX equations via **Temml**.
- **🖼️ Assets, Import &amp; Export:** Independent Asset Library (images with resize/crop/text wrap, inline audio/video, attachment cards), `.docx` / Markdown / HTML / plain-text import with receipts, `.docx` / PDF / HTML / ZIP export, automatic word-diff Version History, and 30-day Recycle Bin.
- **🌍 Accessibility &amp; Multilingual RTL:** Light, dark, system, and high-contrast themes; scalable UI chrome; customizable keyboard shortcuts; nested folders, tags, custom document properties, backlinks, full-text search; and first-class Arabic, Urdu, and Hebrew RTL support.

<details>
<summary>⌨️ <b>Quick writing &amp; navigation shortcuts</b></summary>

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

## 🔒 Storage Matrix

```mermaid
flowchart LR
  device["🖥️ <b>Your Device</b><br/>Editor, search &amp; offline IndexedDB"]:::blue
  cloud["☁️ <b>Your Storage</b><br/>S3 (R2 / AWS / GCS / MinIO / B2) · Dropbox · Nextcloud · NAS"]:::green
  server["🪪 <b>Zuno Front Desk</b><br/>Hono + Postgres + Better Auth<br/><i>Sign-in &amp; sharing lists only — zero files kept</i>"]:::violet

  device <-->|"Your documents &amp; assets"| cloud
  device <-->|"Identity &amp; active devices"| server

  classDef blue fill:#dbeafe,stroke:#1259e6,color:#0f296b
  classDef green fill:#dcfce7,stroke:#00824b,color:#003d22
  classDef violet fill:#ede9fe,stroke:#5f3ddb,color:#2e1a6b
```

| Storage Option | Best For | Availability |
|---|---|---|
| <img src="https://cdn.simpleicons.org/googlechrome" width="16" height="16" alt="Browser" /> **Browser Storage** (`IndexedDB`) | Zero-setup writing on one device + ZIP backups | ![Live today](https://img.shields.io/badge/Live_today-00824b?style=flat-square) |
| <img src="https://cdn.simpleicons.org/files" width="16" height="16" alt="Local Folder" /> **Local / OS-Mounted NAS Folder** (`Chrome`/`Edge`) | Surviving browser-data clears + local/mapped drives | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat-square) |
| <img src="https://cdn.simpleicons.org/cloudflare" width="16" height="16" alt="Cloudflare R2" /> <img src="https://cdn.simpleicons.org/googlecloud" width="16" height="16" alt="GCS" /> <img src="https://cdn.simpleicons.org/minio" width="16" height="16" alt="MinIO" /> <img src="https://cdn.simpleicons.org/backblaze" width="16" height="16" alt="Backblaze B2" /> **S3-Compatible** (`AWS S3`, `R2`, `GCS`, `MinIO`, `B2`) | Enterprises &amp; `$0` R2/B2 cross-platform sync | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat-square) |
| <img src="https://cdn.simpleicons.org/dropbox" width="16" height="16" alt="Dropbox" /> **Dropbox** (`app_folder`) | Everyday consumer sync (first 50 public users need no domain) | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat-square) |
| <img src="https://cdn.simpleicons.org/docker" width="16" height="16" alt="Docker" /> **Self-Hosted Docker** (`server/files`) | Full control on your own VPS, server, or NAS | ![Planned v0.2](https://img.shields.io/badge/Planned-v0.2-5f3ddb?style=flat-square) |
| <img src="https://cdn.simpleicons.org/nextcloud" width="16" height="16" alt="Nextcloud" /> <img src="https://cdn.simpleicons.org/truenas" width="16" height="16" alt="NAS" /> **Nextcloud / WebDAV** | Universities, sovereign teams &amp; NAS WebDAV (with CORS) | ![Planned v0.8](https://img.shields.io/badge/Planned-v0.8-5f3ddb?style=flat-square) |
| <img src="https://cdn.simpleicons.org/googledrive" width="16" height="16" alt="Google Drive" /> **Google Drive** (`drive.file`) | Everyday consumers once public domain is funded *(≤100 testers meanwhile)* | ![Community Goal](https://img.shields.io/badge/Community_Goal-8a6500?style=flat-square) |

---

## 🚀 Getting Started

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
<summary>🛠️ <b>All npm commands &amp; hosting notes</b></summary>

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

## 🗺️ Roadmap

| Release | Focus | Status |
|---|---|---|
| **v0.1 · Write** | Sign-in &amp; device sessions, **S3-compatible** (R2/AWS/GCS/MinIO/B2), **Dropbox** (`app_folder`), local/NAS folder picker, offline CRDT sync, Canvas editor, RTL, Recycle Bin | ✅ Auth backend &amp; Editor live · 🔜 S3 / Dropbox sync next |
| **v0.2 · Organize &amp; find** | Self-hosted Docker / NAS storage (`server/files`), multi-account switching, search, backlinks, versions, templates, high contrast | ✅ Workspace live locally · 🗓️ Multi-account &amp; Docker storage |
| **v0.3 · Rich content** | Media, Asset Library, merged-cell tables, code blocks, LaTeX math, diagrams, Markdown source | ✅ Core rich blocks live · 🗓️ Diagrams |
| **v0.4 · Pages** | Dual-mode Canvas/Pages, pagination, headers/footers, PDF &amp; `.docx` import/export | ✅ Live locally · 🗓️ Per-section page setup |
| **v0.5 · Collaborate** | Sharing, guest links, live co-editing, threaded comments, conflict review UI | ✅ Single-user comments · 🗓️ Sharing &amp; live sync |
| **v0.6 – v1.0+** | Suggestions, locks, passwords, access history, Nextcloud/WebDAV, Google Drive (`drive.file` once domain funded), optional suggestion-only AI (`1.1`) | 🗓️ Planned |

---

## 💚 Sponsors, Contributors &amp; Donations

> [!NOTE]
> **Privacy shouldn't require owning servers at home — and Zuno shouldn't require subscriptions to fund servers.**
> Zuno Docs is built independently by [@SoujanyaDasRoy](https://github.com/SoujanyaDasRoy) with no venture backing or paywalled files, and will survive and grow strictly through **contributors, sponsors, and donations**.

Even if you don't own a home NAS or enterprise cloud, your privacy stays possible — via browser storage, Dropbox, or a free `10 GB` personal Cloudflare R2 / Backblaze B2 bucket. Community support is what unlocks and sustains the shared pieces for everyone:

- 🌐 **Verified public domain** — unlocks public **Google Drive (`drive.file`)** and unlimited **Dropbox (`app_folder`)** sync for everyone, not just test allowlists.
- 🖥️ **Community VPS / Oracle server** — runs the zero-document front desk (sign-in, device sessions, and optional live collaboration / guest-link relays).
- ☁️ **More cloud &amp; enterprise storage integrations** — expands and maintains adapters across S3, WebDAV, Google Drive, and NAS workflows.

- ⭐ **Star &amp; share** the repo · 🤝 **Contribute** bug reports, translations, and PRs (once `LICENSE` + CLA open) · ☕ **Sponsor / donate** *(links coming soon)*

---

## 📜 License &amp; Contributing

Zuno Docs is planned under **AGPL-3.0** ([gnu.org/licenses/agpl-3.0.html](https://www.gnu.org/licenses/agpl-3.0.html)) — a standalone `LICENSE` file and contributor agreement will be added before opening public PRs. All bundled dependencies use permissive open-source licenses (`MIT`, `ISC`, `BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `OFL-1.1`). Read [`CLAUDE.md`](CLAUDE.md) and run `npm test` before making changes; product &amp; engineering specs live in [`docs/`](docs/).
