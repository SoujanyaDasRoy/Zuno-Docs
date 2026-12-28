<div align="center">
  <img src="public/icon.svg" alt="Zuno Docs logo" width="84" height="84" />
  <h1>Zuno Docs</h1>
  <p><strong>Block-based Canvas &amp; print-ready Pages over one document — local-first and user-owned.</strong></p>

  <p>
    <a href="https://www.gnu.org/licenses/agpl-3.0.html"><img src="https://img.shields.io/badge/License-AGPL--3.0-c6fe1e?style=flat&labelColor=00160d" alt="License: AGPL-3.0" /></a>&nbsp;
    <img src="https://img.shields.io/badge/Local--First-BYO_Cloud-00824b?style=flat&labelColor=00160d" alt="Local-First BYO Cloud" />&nbsp;
    <img src="https://img.shields.io/badge/Modes-Canvas_%2B_Pages-1259e6?style=flat&labelColor=00160d" alt="Canvas and Pages" />&nbsp;
    <img src="https://img.shields.io/badge/Scripts-RTL_Ready-5f3ddb?style=flat&labelColor=00160d" alt="RTL Ready" />
  </p>

  <p>
    <a href="#preview">Preview</a> &nbsp;&bull;&nbsp;
    <a href="#tech-stack">Stack</a> &nbsp;&bull;&nbsp;
    <a href="#consumer--enterprise-storage">Storage Guide</a> &nbsp;&bull;&nbsp;
    <a href="#features">Features</a> &nbsp;&bull;&nbsp;
    <a href="#getting-started">Quick Start</a> &nbsp;&bull;&nbsp;
    <a href="#sponsors--community">Support</a>
  </p>
</div>

---

## Preview

| Canvas Mode (Light) | Pages Mode (Dark) |
|---|---|
| ![Zuno Docs Canvas Mode](docs/assets/preview-canvas.png) | ![Zuno Docs Pages Mode Dark](docs/assets/preview-pages-dark.png) |

Draft on an open **Canvas**, then switch to **Pages** for rulers, headers, footers, page numbers, and crisp white PDF output — without duplicating files.

---

## Tech Stack

Zuno's server acts only as a **front desk** (sign-in &amp; active devices). It never stores user documents.

```mermaid
flowchart LR
  device["<b>Your Device</b><br/>Editor · Search · IndexedDB"]:::blue
  cloud["<b>Your Storage</b><br/>S3 (AWS / R2 / GCS / MinIO / B2) · Dropbox · Nextcloud · NAS"]:::green
  server["<b>Zuno Front Desk</b><br/>Hono + Postgres + Better Auth (zero files stored)"]:::violet

  device <-->|"Files &amp; assets"| cloud
  device <-->|"Sign-in &amp; devices"| server

  classDef blue fill:#dbeafe,stroke:#1259e6,color:#0f296b
  classDef green fill:#dcfce7,stroke:#00824b,color:#003d22
  classDef violet fill:#ede9fe,stroke:#5f3ddb,color:#2e1a6b
```

| Layer | Technologies | Role |
|---|---|---|
| **Frontend** | <img src="https://api.iconify.design/logos/typescript-icon.svg" width="18" height="18" align="absmiddle" alt="TypeScript" />&nbsp;**TypeScript 7**<br/><img src="https://api.iconify.design/logos/react.svg" width="18" height="18" align="absmiddle" alt="React" />&nbsp;**React 19**<br/><img src="https://api.iconify.design/logos/vitejs.svg" width="18" height="18" align="absmiddle" alt="Vite" />&nbsp;**Vite 8** | Responsive desktop &amp; mobile workspace |
| **Editor** | <img src="https://api.iconify.design/simple-icons/prosemirror.svg?color=%238b5cf6" width="18" height="18" align="absmiddle" alt="ProseMirror" />&nbsp;**Tiptap 3 + ProseMirror** | Canvas, pagination, merged tables, LaTeX (`Temml`), `.docx`/Markdown |
| **Front Desk** | <img src="https://api.iconify.design/logos/hono.svg" width="18" height="18" align="absmiddle" alt="Hono" />&nbsp;**Hono 5**<br/><img src="https://api.iconify.design/logos/postgresql.svg" width="18" height="18" align="absmiddle" alt="PostgreSQL" />&nbsp;**PostgreSQL 17**<br/><img src="https://api.iconify.design/simple-icons/prisma.svg?color=%2338bdf8" width="18" height="18" align="absmiddle" alt="Prisma" />&nbsp;**Prisma 7** | Better Auth sessions (<img src="https://api.iconify.design/logos/google-icon.svg" width="16" height="16" align="absmiddle" alt="Google" />&nbsp;Google, <img src="https://api.iconify.design/simple-icons/github.svg?color=%238b949e" width="16" height="16" align="absmiddle" alt="GitHub" />&nbsp;GitHub, <img src="https://api.iconify.design/logos/discord-icon.svg" width="16" height="16" align="absmiddle" alt="Discord" />&nbsp;Discord) |
| **Hosting** | <img src="https://api.iconify.design/logos/cloudflare-icon.svg" width="18" height="18" align="absmiddle" alt="Cloudflare Pages" />&nbsp;**Cloudflare Pages** | `$0` static hosting (unlimited bandwidth) |

---

## Consumer &amp; Enterprise Storage

### Regular Consumers (`$0`)

| Option | Cross-Device | How your data is kept |
|---|---|---|
| <img src="https://api.iconify.design/logos/chrome.svg" width="18" height="18" align="absmiddle" alt="Browser" />&nbsp;**Browser Storage** | Single device | Saved in local **IndexedDB** *(Live today)*. Persists across tab closes &amp; restarts *(export ZIP backups; avoid Incognito/clearing site data)*. |
| <img src="https://api.iconify.design/flat-color-icons/folder.svg" width="18" height="18" align="absmiddle" alt="Local Folder" />&nbsp;**Local Folder** | PC-to-PC *(with desktop sync)* | Pick any disk or synced Drive folder in Chrome/Edge *(v0.1)*. Survives browser wipes. |
| <img src="https://api.iconify.design/logos/dropbox.svg" width="18" height="18" align="absmiddle" alt="Dropbox" />&nbsp;**Dropbox** | **PC, Mac &amp; Phone** | Isolated `app_folder` sync *(v0.1, up to 50 public users with no domain)*. |
| <img src="https://api.iconify.design/logos/cloudflare-icon.svg" width="18" height="18" align="absmiddle" alt="Cloudflare R2" />&nbsp;**R2 / B2 Bucket** | **PC, Mac &amp; Phone** | Free `10 GB` **Cloudflare R2** / **Backblaze B2** tier *(v0.1)* holds **100k+ rich-text docs** at `$0`. |
| <img src="https://api.iconify.design/simple-icons/truenas.svg?color=%230095D5" width="18" height="18" align="absmiddle" alt="NAS" />&nbsp;**Home NAS** | **All devices** | Private **Synology / QNAP / TrueNAS** via Docker (`v0.2`) or WebDAV (`v0.8`). |

> [!TIP]
> No home server? Use **Dropbox** or a free **`10 GB` Cloudflare R2** bucket for `$0` PC + phone privacy.

### Enterprises &amp; Teams

| Stack | Providers | Benefit |
|---|---|---|
| **S3-Compatible** *(v0.1)* | <img src="https://api.iconify.design/logos/aws-s3.svg" width="18" height="18" align="absmiddle" alt="AWS S3" />&nbsp;**AWS S3**<br/><img src="https://api.iconify.design/logos/google-cloud.svg" width="18" height="18" align="absmiddle" alt="Google Cloud Storage" />&nbsp;**Google Cloud Storage** *(S3)*<br/><img src="https://api.iconify.design/logos/cloudflare-icon.svg" width="18" height="18" align="absmiddle" alt="Cloudflare R2" />&nbsp;**Cloudflare R2**<br/><img src="https://api.iconify.design/simple-icons/minio.svg?color=%23C72E49" width="18" height="18" align="absmiddle" alt="MinIO" />&nbsp;**MinIO**<br/><img src="https://api.iconify.design/simple-icons/backblaze.svg?color=%23E21E29" width="18" height="18" align="absmiddle" alt="Backblaze B2" />&nbsp;**Backblaze B2** | **One connector** covers every major bucket with your own IAM rules across desktop &amp; mobile. |
| **Self-Hosted** *(v0.2)* | <img src="https://api.iconify.design/logos/docker-icon.svg" width="18" height="18" align="absmiddle" alt="Docker" />&nbsp;**Docker Compose** | Run `server/files` + Postgres inside your private VPC or NAS. |
| **Private Cloud** *(v0.8)* | <img src="https://api.iconify.design/simple-icons/nextcloud.svg?color=%230082C9" width="18" height="18" align="absmiddle" alt="Nextcloud" />&nbsp;**Nextcloud / WebDAV** | Fits university &amp; sovereign private clouds. |

### Storage Matrix

| Storage | Covers | Status |
|---|---|---|
| <img src="https://api.iconify.design/logos/chrome.svg" width="18" height="18" align="absmiddle" alt="Browser" />&nbsp;**Browser Storage** | Local `IndexedDB` + full ZIP export | ![Live today](https://img.shields.io/badge/Live_today-00824b?style=flat) |
| <img src="https://api.iconify.design/flat-color-icons/folder.svg" width="18" height="18" align="absmiddle" alt="Local Folder" />&nbsp;**Local / NAS Folder** | PC/mapped folder sync (`Chrome`/`Edge`) | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat) |
| <img src="https://api.iconify.design/logos/aws-s3.svg" width="18" height="18" align="absmiddle" alt="S3-Compatible" />&nbsp;**S3-Compatible** | **AWS S3**, **R2**, **GCS**, **MinIO**, **Backblaze B2** | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat) |
| <img src="https://api.iconify.design/logos/dropbox.svg" width="18" height="18" align="absmiddle" alt="Dropbox" />&nbsp;**Dropbox** | Consumer `app_folder` *(0–50 public users)* | ![Next v0.1](https://img.shields.io/badge/Next-v0.1-1259e6?style=flat) |
| <img src="https://api.iconify.design/logos/docker-icon.svg" width="18" height="18" align="absmiddle" alt="Docker" />&nbsp;**Self-Hosted Docker** | `server/files` on VPS, server, or NAS | ![Planned v0.2](https://img.shields.io/badge/Planned-v0.2-5f3ddb?style=flat) |
| <img src="https://api.iconify.design/simple-icons/nextcloud.svg?color=%230082C9" width="18" height="18" align="absmiddle" alt="Nextcloud" />&nbsp;**Nextcloud / WebDAV** | Institutional &amp; NAS WebDAV (with CORS) | ![Planned v0.8](https://img.shields.io/badge/Planned-v0.8-5f3ddb?style=flat) |
| <img src="https://api.iconify.design/logos/google-drive.svg" width="18" height="18" align="absmiddle" alt="Google Drive" />&nbsp;**Google Drive** | Public `drive.file` once domain funded *(≤100 testers meanwhile)* | ![Community Goal](https://img.shields.io/badge/Community_Goal-8a6500?style=flat) |

---

## Features

- **Canvas &amp; Pages:** Instant toggle over one document; fixed pagination, margin rulers, headers/footers, TOC, and white-paper PDFs.
- **Rich Blocks:** `/` menu, Markdown shortcuts &amp; source view, merged/coloured tables, syntax-highlighted code, and **Temml** LaTeX math.
- **Assets &amp; Recovery:** Reusable Asset Library, image crop/wrap, inline audio/video, `.docx`/Markdown/HTML/ZIP export, word-diff History, 30-day Bin.
- **RTL &amp; Themes:** Light, dark, high-contrast, custom shortcuts, folders, tags, custom properties, backlinks, and Arabic/Urdu/Hebrew support.

<details>
<summary><b>Keyboard &amp; slash shortcuts</b></summary>

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + K` | Search &amp; quick jump |
| `/` · `@` · `$$` | Insert block · Link doc · LaTeX equation |
| `Ctrl/Cmd + Alt + 2` | Toggle heading |
| `Ctrl/Cmd + Shift + 9` | Toggle checklist |
| `Alt + ArrowUp / Down` | Move block |

</details>

---

## Getting Started

```bash
git clone https://github.com/SoujanyaDasRoy/Zuno-Docs.git
cd Zuno-Docs && npm install
npm run dev   # http://localhost:5280
```

<details>
<summary><b>Optional auth backend (<code>server/</code>) &amp; scripts</b></summary>

Copy `.env.example` to `.env`, then start PostgreSQL + the Hono server (`http://localhost:5281`):

```bash
docker compose up -d && npm run db:migrate && npm run dev:server
```

- `npm test` — TypeScript + Node test suite · `npm run build` — production build (`dist/`)
- **Frontend Host:** Cloudflare Pages (`$0`) · **Early `$0` Backend Options:** Leapcell + Neon or Cloudflare Workers + Hyperdrive + Neon.

</details>

---

## Roadmap

| Release | Scope | Status |
|---|---|---|
| **v0.1**<br/>*Write* | Auth &amp; sessions (**live**), Canvas (**live**), **S3-compatible**, **Dropbox**, local/NAS folder, offline CRDT sync | ![In Progress](https://img.shields.io/badge/In_Progress-1259e6?style=flat) |
| **v0.2**<br/>*Organize* | Search, backlinks, versions, templates, high contrast (**live locally**); Docker `server/files` &amp; multi-account | ![Local UI Live](https://img.shields.io/badge/Local_UI_Live-00824b?style=flat) |
| **v0.3**<br/>*Rich Content* | Media, Assets, merged tables, code, LaTeX &amp; Markdown source (**live locally**); Mermaid diagrams | ![Local UI Live](https://img.shields.io/badge/Local_UI_Live-00824b?style=flat) |
| **v0.4**<br/>*Pages* | Canvas/Pages toggle, pagination, headers/footers, PDF &amp; `.docx` I/O (**live locally**); per-section setup | ![Local UI Live](https://img.shields.io/badge/Local_UI_Live-00824b?style=flat) |
| **v0.5**<br/>*Collaborate* | Single-user comments (**live**); sharing, guest links, live co-editing &amp; conflict review | ![Planned](https://img.shields.io/badge/Planned-5f3ddb?style=flat) |
| **v0.6 – v1.0+** | Suggestions, locks, passwords, Nextcloud/WebDAV, Google Drive *(domain funded)*, optional **BYOK AI** (`1.1`, local/stateless relay or Docker FastAPI) | ![Planned](https://img.shields.io/badge/Planned-5f3ddb?style=flat) |

---

## Sponsors &amp; Community

Zuno Docs is built independently by [@SoujanyaDasRoy](https://github.com/SoujanyaDasRoy) under planned **AGPL-3.0** — no VC funding, no paywalled files. Privacy shouldn't require a home server: browser storage, Dropbox, and free `10 GB` R2/B2 buckets work for `$0`. Community support directly funds:

- **Verified public domain** — unlocks public **Google Drive (`drive.file`)** &amp; unlimited **Dropbox**.
- **Community VPS / relay** — powers shared auth sessions &amp; optional live collaboration.
- **More cloud connectors** — expands S3, WebDAV, and NAS support.

**Star &amp; share** &nbsp;&bull;&nbsp; **Contribute** *(PRs open once `LICENSE` &amp; CLA land)* &nbsp;&bull;&nbsp; **Sponsor / donate** *(links coming soon)* &nbsp;&bull;&nbsp; [`docs/`](docs/) · [`CLAUDE.md`](CLAUDE.md)
