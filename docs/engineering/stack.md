# Tech stack for Zuno Docs

**Decided 2026-12-25:** the front end is built with TypeScript and React, and things move with Framer Motion.

**Decided 2026-12-28 (`DEC-20261228-01`, `2026-12-28T11:18:50+05:30`):**
- **Status:** Approved
- **Context:** Choosing the backend language while keeping the owner's future AI-engineering goals and Zuno's self-hosting / offline-collaboration needs in mind.
- **Decision:** Build the core backend (`0.1–1.0`) in **TypeScript**, and build the future optional AI service (`1.1`) separately in **Python with FastAPI** (off by default, not built yet).
- **Reasoning:** One language across frontend and core backend simplifies type sharing, self-hosting, and future JS/TS collaboration tooling (Yjs/Automerge/Hocuspocus). Isolating AI into an optional Python/FastAPI service enforces Zuno's rule that everything works with AI turned off, while giving clean Python/AI experience later.
- **Alternatives considered:** Building the entire backend in Python/FastAPI (stronger single-stack AI focus, but adds cross-runtime friction with JS/TS CRDT/live-room tools and frontend type sharing).
- **Consequences:** Core backend runs TypeScript/Node/Hono/PostgreSQL/Prisma (`DEC-20261228-02/03`); auth uses `better-auth@1.7.32` (`DEC-20261228-05`); CRDT/live rooms remain `Proposed`. For `1.1` optional BYOK AI: browser calls local models (`Ollama`) or CORS-enabled gateways directly; providers blocking browser CORS (`OpenAI`, `Gemini`, `Anthropic`) require either a stateless RAM-only edge pass-through (Cloudflare Pages Function / Worker, stores zero keys or text) or the optional Docker `Python + FastAPI` AI service (self-hosted / Oracle / VPS — also handles workspace RAG, embeddings, and citation workflows).

**Updated 2026-12-28 (`DEC-20261228-02`, `2026-12-28T11:20:20+05:30`):**
- **Status:** Approved (minimal backend foundation set up)
- **Decision:** Set up the core server foundation with **Node.js 24**, **Hono 5** (MIT), and **@hono/node-server 2.2** (MIT) in `server/`. Do **not** install `Zod`, SQLite drivers, auth libraries, or CRDT libraries until the feature that actually uses them.
- **Consequences:** `server/app.ts`, `server/index.ts`, `server/app.test.ts`, and `.env.example` exist (`GET /api/health` on port `5281`). `Zod` and `SQLite` (`node:sqlite` built-in vs `better-sqlite3`) are next; auth and CRDT/live rooms remain open.

**Decided 2026-12-28 (`DEC-20261228-03`, `2026-12-28T11:47:12+05:30`):**
- **Status:** Approved *(supersedes the SQLite server-database suggestion in `DEC-20261228-02`, §1, and `backend.md` §9)*
- **Context:** Selecting Zuno's server database and data-access layer for front-desk tables (users, linked sign-in providers, sessions, storage connections, sharing permissions, share links, folder contents, switches, notifications, access logs, future API keys). User document content remains in user-owned storage.
- **Decision:** Use **PostgreSQL** with **Prisma** (Apache-2.0, AGPL-3.0 compatible) for the server database (`server/db`).
- **Reasoning:** Fits Zuno's long-term multi-user and multi-server direction (`0.1–1.0+` and potential Enterprise edition), handles concurrent writes cleanly, stays self-hostable via Docker Compose (`app` + `postgres`), and provides typed queries and managed schema migrations alongside strong production/resume alignment.
- **Alternatives considered:**
  - *SQLite (Superseded):* simpler single-file self-hosting with no extra process, but hits single-machine write/scaling limits if hosted Zuno grows past one server.
  - *PostgreSQL + plain SQL (`pg`):* fewer dependencies and direct SQL control with no code-generation step; owner prefers Prisma for typed queries and migrations.
- **Consequences:** Database access stays isolated inside `server/db`. Self-hosting docs will use Docker Compose. Prisma packages, schema, and migrations are added once PostgreSQL (or Docker) is installed locally. `Zod` (first validated route), auth, and CRDT/live rooms remain open.

**Decided 2026-12-28 (`DEC-20261228-04`, `2026-12-28T18:53:28+05:30`):**
- **Status:** Approved
- **Decision:** Keep guest **view** and optional **comment** access (no cloud account required) via a **transient Subduction WebSocket relay** on Zuno's Hono server (RAM only, never authoritative/persistent storage). Plaintext passes through relay memory until future audited E2E encryption (e.g. Keyhive) is ready.
- **Supersedes:** Earlier `Hocuspocus` candidate wording (no Hocuspocus or Yjs package was ever installed in code).

**Decided 2026-12-28 (`DEC-20261228-05`, `2026-12-28T23:40:13+05:30`; updated `2026-12-29T00:09:53+05:30`):**
- **Status:** Approved
- **Context:** Implementing `0.1` Sign-In & Sessions internally inside Zuno's self-hostable Hono + PostgreSQL server while requiring accounts to limit spam, keeping sign-in identity separate from storage permissions, and keeping security code small and reviewable.
- **Decision:** Use **`better-auth@1.7.32`** (MIT) with Prisma/PostgreSQL for internal OAuth sign-in supporting **Google, GitHub, and Discord** *(updated 2026-12-29: replaced Microsoft for v0.1 because Azure/Entra added a developer-account gate)* — identity scopes only; Apple and external email alerts deferred; one account per browser; immediate account deletion; 30-day rolling expiry + 90-day hard lifetime cap; `cookieCache: false`; `accountLinking: { enabled: false }`; atomic database rate limiting.
- **Alternatives considered:** Custom OAuth + PostgreSQL sessions (fewer abstractions, more hand-written security code to maintain across 3 providers); external hosted auth services like Auth0/Clerk (blocked by self-hosting and per-user scaling requirements).
- **Consequences:** Implemented on `feat/auth-sessions`, merged to `main` (`fea3c0c`), and verified against local PostgreSQL for sessions, device revocation, 90-day cap, `delete-user`, and rate limiting. Requires OAuth app keys in `.env` for live provider redirects, and trusted-proxy configuration (`advanced.ipAddress`) before multi-user public deployment behind a reverse proxy.

**Decided 2026-12-29 (`DEC-20261229-02`, updates `DEC-20261229-01`):**
- **Status:** Approved
- **Context:** Google Drive OAuth (`drive.file`) blocks public verification on free shared hosting domains (`*.pages.dev`, `*.vercel.app`) until a custom domain is funded, while both consumer and enterprise users need `$0`, domain-gate-free cross-device sync options today.
- **Decision (Storage & Hosting):**
  - **Storage (`0.1`):** Browser IndexedDB + Local/OS-mounted NAS Folder Picker (`Chrome`/`Edge`) + **1 S3-compatible connector** (covers **Cloudflare R2** `$0` user tier, **AWS S3**, **Google Cloud Storage** S3-interop HMAC, **MinIO**, and **Backblaze B2**) + **Dropbox (`app_folder`)** *(dev mode allows up to 50 public users without manual email allowlists)*.
  - **Storage (`0.2` / `0.8` / Community Milestone):** Self-hosted Docker `server/files` (`0.2`); **Nextcloud / WebDAV** (`0.8`); **Google Drive (`drive.file`)** publicly once community sponsors/donations fund a verified domain *(Testing mode for ≤100 testers meanwhile)*. **Excluded:** Microsoft OneDrive, Box, Apple iCloud Drive, Proton Drive.
  - **Hosting:** Static frontend on **Cloudflare Pages** (`$0`, unlimited bandwidth, no credit card, sponsors/donations allowed). Early `0.1` backend evaluation between **Leapcell + Neon Postgres** vs. **Cloudflare Workers + Hyperdrive + Neon Postgres** (`$0`, no credit card, safe across quiet open-source weeks), with **Oracle Cloud Always Free** (or community-funded VPS) reserved for future `0.5` WebSockets / `1.1` Docker/FastAPI once steady traffic warrants it.
- **Open since 2026-12-29:** Cloudflare's documentation tells new projects to start with Workers instead of Pages. [The plan for putting Zuno online](frontend.md#putting-zuno-online) compares the two and suggests Workers. Pages stays the decision until you answer.
- **Consequences:** All cloud storage integrations still share the single 5-action `storage` interface. Browser direct S3 (`aws4fetch`) and Nextcloud/NAS WebDAV require user bucket/server CORS rules unless proxied via a self-hosted Zuno server (`server/files`). Next architectural design pass: map S3 + Dropbox + Folder sync boundaries cleanly into [architecture.md](architecture.md).

### Offline-First Reuse & Compatibility Matrix (checked 2026-12-28)

Details and POC gates: [offline-first-handoff.md](offline-first-handoff.md) and [architecture.md](architecture.md). **No CRDT/sync package below is installed yet** (except `prosemirror-changeset@2.5.0`, already pulled in by Tiptap).

| Component | Version (npm) | License | Status | Verified Notes & Risks |
|---|---|---|---|---|
| Tiptap 3 (`@tiptap/*`) | `3.35.3` (installed) | MIT | **Approved** | Retain existing editor across 72 files in `src/editor/`. |
| `node --test` (Node 24) | Built in | MIT | **Approved** | Retain existing 233-test suite; skip migrating to Vitest. |
| `Hono` + `PostgreSQL` + `Prisma` | `5.0.6` / `17` / `7.10.1` | MIT / PG / Apache-2.0 | **Approved** | Front-desk metadata + future transient relay (`DEC-20261228-02/03/04`). |
| `better-auth` | `1.7.32` (installed) | MIT | **Approved** *(`DEC-20261228-05`)* | Supports Google, GitHub, and Discord internally on Postgres (`cookieCache: false`, atomic DB rate limits, encrypted provider tokens, 90-day hard session cap). Note: `session.token` is stored raw in DB by default; configure `advanced.ipAddress` behind reverse proxies. |
| `prosemirror-changeset` | `2.5.0` (installed; `2.5.1` latest) | MIT | **Proposed** *(POC 2–3 passed)* | Already installed; reuse for character-level diff spans, attribution metadata (POC 2), and causal conflict classification (`overlapping-edit`, `delete-vs-edit`, `split-vs-edit`, skewed-clock safe, non-destructive resolutions in POC 3 `9e25d7b`, 5/5 passed). Caveat: `authorsSince` should map each change's `actor` → Zuno `author` for multi-author branches. |
| `@automerge/automerge` | `3.6.0` | MIT | **Proposed** *(POC 0–4 + 6 passed in Node)* | Single CRDT engine candidate. Requires `vite-plugin-wasm` on Vite 8; Node 24 WASM verified. `author` option is passed to `A.from`/`A.clone` and must be a hex string (POC 2). `A.save`/`A.load` preserves buffered missing-dependency changes across crash/restart (POC 6.6). |
| `@automerge/automerge-repo` | `3.0.0` | MIT | **Proposed** *(POC 0–4 passed)* | Only ~10 days old (2026-12-18). Do not combine with Yjs. |
| `@automerge/automerge-repo-subduction` | `3.0.0` | MIT | **Experimental** *(POC 0, 1, 4, 6 passed)* | Pulls pre-release `@automerge/subduction: 0.29.0-automerge-repo-niceties.3`; pin exact versions. POC 4 (`019a014`, 4/4 passed) verified two-transport design: live `NetworkAdapter` sync via `SubductionBackend` + `syncPolicy: syncAll`, plus **immutable SHA-256-verified Automerge change-envelope mailbox** (`schemaVersion: 1`, `A.getAllChanges`/`A.applyChanges`) for true async offline cloud folders. POC 6 (`7ffd1f6`, 500 chaotic runs) caught a sticky `'paused-revoked'` status bug (must track revocation per flush so re-granting clears status) and confirmed zero lost edits/corrupt applies. Minor teardown warning: `Backend observation ended`. |
| `@automerge/automerge-repo-subduction-storage-indexeddb` | `3.0.0` | MIT | **Proposed** *(browser check pending)* | Peer: `subduction@3.0.0`. **Avoid** legacy `@automerge/automerge-repo-storage-indexeddb@2.6.0-alpha.3` (Repo 2). POC 1/4 used `MemoryStorageAdapter` in Node 24; browser IndexedDB persistence is not yet verified. |
| `@automerge/automerge-repo-subduction-network-websocket` | `3.0.0` | MIT | **Proposed** *(POC 4+)* | Live/online peers & transient guest relay transport (`DEC-20261228-04`); also depends on pre-release `@automerge/subduction`. Separate from the async cloud change-envelope mailbox used when peers are offline. |
| `@automerge/prosemirror` | `0.3.0` | MIT | **Experimental** *(POC 1b passed w/ adapter fixes)* | Matches all installed ProseMirror versions (`model 1.26.0`, `state 1.4.4`, `transform 1.13.1`, `changeset 2.5.0`). POC 1 caught 3 upstream bugs; **POC 1b (`c025368`, 2/2 passed) proved minimal root-cause fixes** re-validated via unmodified `getSchema(zunoExtensions)`: (1) store tables as `doc.tables[id]` (stable row/cell IDs) referenced by a `tableRef` block atom (*caveat:* concurrent edits to the same cell need per-cell Automerge rich text or a conflict check, not wholesale `cell.content` replacement); (2) map block atoms (`horizontalRule`, `file`, `pageBreak`, `contents`, `equation`, `tableRef`) with `isEmbed: false` AND `isAmgBlock: true` (`traversal.js:295` skips markers otherwise; avoids `traversal.js:481-492` stack crash), keeping inline atoms (`hardBreak`, `docLink`, `formula`) at `isEmbed: true`; (3) set `isAmgBlock: true` on the first paragraph when it has custom `lead`/`lines`/`textAlign`. |
| `vite-plugin-wasm` | `3.6.0` | MIT | **Proposed** *(POC 0 passed)* | Officially supports Vite `^8`; verified clean Vite 8 WASM build with `@automerge/automerge@3.6.0`. |
| `zod` | `4.6.7` | MIT | **Proposed** | Add with first validated API/schema boundary. |
| `fast-check` / `@playwright/test` / `msw` | `5.0.1` / `1.66.1` / `3.0.13` | MIT / Apache-2.0 / MIT | **Proposed** *(POC 6 passed for `fast-check`)* | `fast-check@5.0.1` (only dep: `pure-rand`, MIT; pure ESM, `await fc.assert(...)`) passed 8/8 tests in POC 6 (`7ffd1f6`). Playwright multi-context browser offline tests and MSW API mocks still pending. |
| `@manuscripts/track-changes-plugin` | `2.4.0` | Apache-2.0 | **Rejected** *(POC 2 failed)* | Fails at runtime with `Cannot find module '@manuscripts/transform'` (listed in `devDependencies` instead of `dependencies`), duplicates all 6 installed ProseMirror packages, and adds +2 high-severity advisories (4 → 6). Use `prosemirror-changeset@2.5.0` + Automerge 3.6 hex `author` metadata instead. |
| `rxdb` (Drive / OneDrive replication) | `17.8.0` | Apache-2.0 | **Rejected** *(multi-account sync)* | Not installed. Free Apache-2.0 core, **but** beta, single-account cross-device oriented, and uses revision/timestamp conflict handling rather than immutable CRDT mailboxes. Replaced by Zuno's thin SHA-256-verified Automerge change-envelope mailbox (POC 4). |
| `@automerge/automerge-repo-keyhive` | `0.0.0-alpha.53` (`next`: `0.9.0-alpha.3`) | Blank on `latest` / MIT on `next` | **Deferred** *(POC 5 only)* | Alpha, pre-red-team audit. Do not ship in production. |
| `@pasblin/versioned-json` | `0.4.0` | MIT | **Deferred** | Optional migration helper (`zod@^3.20 \|\| ^4`); pre-1.0. |
| `vitest` | `5.1.2` | MIT | **Deferred / Skip** | Redundant with existing `node --test` suite. |
| Yjs + Hocuspocus | — | MIT | **Rejected (if Automerge passes)** | Never combine with Automerge. **No code existed in the repo.** |
| Tiptap Track Changes | Paid/private | Commercial | **Rejected** | Closed-source add-on tied to Yjs collaboration stack. |
| Cloud folder as Subduction `StorageAdapter` | — | — | **Rejected** | Drive/OneDrive/Dropbox lack atomic batches, consistent prefix reads, and CAS. Use `NetworkAdapter` mailbox instead. |

**In use, not decided:** the front end also needed an editor, a build tool and fonts. Section 11 lists what it uses today and how hard each part would be to change.

**Status of everything else:** on hold since 2026-12-24. Nothing else here is confirmed or ruled out, including Google Drive as the first storage service. The architecture is discussed first. Researched 2026-12-24. [backend.md](backend.md) suggests tools for the server in its section 9, which are on hold too; section 12 here has what I found while making it.

A *tech stack* is the set of programming languages and ready-made libraries a product is built from. Facts below link to their source. Versions and licenses come from the npm registry (the public library catalog) on the same date. Lines starting with **My view** are judgment.

## 1. Recommendation in short

Build Zuno as a web app in **TypeScript**, with **React** for the interface, **Tiptap** for the editor and **Yjs** for merging edits. Add one small server that handles accounts and never holds documents.

| Part | Choice | License | Needed from |
|---|---|---|---|
| Language | TypeScript, for both app and server | Apache-2.0 | 0.1 |
| Interface | React, built with Vite | MIT | 0.1 |
| Buttons, menus, dialogs | React Aria Components | Apache-2.0 | 0.1 |
| Editor | Tiptap's free packages, built on ProseMirror | MIT | 0.1 |
| Merging edits | Yjs 13, **if it passes the test in section 3** | MIT | 0.1 |
| Saving on the device | IndexedDB, the browser's built-in database | Built in | 0.1 |
| Server | Node.js with Hono | MIT | 0.1 |
| Sign-in | Better Auth | MIT | 0.1 |
| Server database | SQLite, accounts only | Public domain | 0.1 |
| Tests | Vitest and Playwright | MIT, Apache-2.0 | 0.1 |
| Search | MiniSearch, on the user's device | MIT | 0.2 |
| Code, equations, diagrams | CodeMirror, KaTeX, Mermaid | MIT | 0.3 |
| Pages | Built by us | Ours | 0.4 |
| Word files | `docx` to export, Mammoth to import | MIT, BSD-2-Clause | 0.4 |

None of these licenses blocks AGPL-3.0 or a later commercial edition.

**How sure I am:** confident about everything except merging and pages. Those two are the hard parts of Zuno, and the Phase 0 prototypes exist to settle them.

## 2. Editor

Every option below shows text through the browser. They differ in what they let you build and what they cost.

| Option | License | Verdict |
|---|---|---|
| **Tiptap** | MIT core, paid extras | **Recommended.** A friendlier layer over ProseMirror, actively maintained. Drag handles, slash menus, tables and Markdown are in the free part |
| ProseMirror alone | MIT | The same engine with more work. Tiptap still lets us reach it when needed |
| Lexical | MIT | Good and active, started at Meta. Still at version 0.54. I found fewer building blocks for pages and suggestions |
| BlockNote | [MPL-2.0; some packages GPL-3.0 or paid](https://github.com/TypeCellOS/BlockNote) | Fastest route to a Notion-like editor. Its Word export is one of the GPL packages, which would complicate a commercial edition |
| SuperDoc | [AGPL-3.0 or paid](https://github.com/superdoc-dev/superdoc) | Has real Word-style pages, but is built around Word files, and its license would block our commercial edition |

**Avoid Tiptap's paid extras.** Pages, comments, suggestions and Word conversion are sold separately: [Pages starts on the $149 a month plan, and Track Changes is a $249 a month add-on](https://tiptap.dev/pricing). They aren't open source, so people hosting Zuno themselves couldn't use them freely. We build those features ourselves.

**Right-to-left text:** Tiptap has a [setting that picks the direction automatically](https://tiptap.dev/docs/editor/api/editor), with overrides per block.

**Not tested:** typing on Android phones and screen reader use. I found no reliable evidence for any editor. Both need trying on real devices.

## 3. Merging edits: the biggest risk

Offline editing needs a *CRDT*: a way of storing edits so that copies changed separately can always be combined.

| | Yjs | Automerge | Loro |
|---|---|---|---|
| Downloads a week | 19.7 million | 124,000 | 403,000 |
| Connection to our editor | Stable, widely used | [Beta, by its own description](https://github.com/automerge/automerge-prosemirror) | Version 0.4 |
| Splitting a paragraph while someone else edits it | [Known weakness](https://github.com/yjs/y-prosemirror/blob/master/CAVEATS.md) | [Stores paragraph breaks as markers in the text](https://automerge.org/docs/reference/under-the-hood/rich-text-schema/), which avoids it by design | Not confirmed |
| Full editing history | Only with cleanup turned off | [Always kept](https://automerge.org/blog/automerge-3/) | Kept |

**The problem with Yjs.** Its maintainers document that splitting a paragraph [deletes the second half and inserts a copy](https://github.com/yjs/y-prosemirror/blob/master/CAVEATS.md). Suppose your phone splits a paragraph while your laptop, offline, edits its second half. The laptop's words can end up in the wrong paragraph, and its deletions can be undone. Moving a block likely has the same problem. The same page says that content which no longer fits the document's structure after a merge is dropped. That page covers the newer, unfinished version of the Yjs connection. It says the older one drops content the same way, and I found an [unresolved report of rare text loss](https://discuss.yjs.dev/t/random-rare-data-loss-in-production-with-y-prosemirror/3728) with the older one, though its author wasn't sure of the cause.

This conflicts with Zuno's first rule: never silently lose content. So Yjs alone is not enough.

**My view:** use Yjs, because it is by far the most proven, and add two safeguards that Zuno needs anyway:

1. **Keep every device's edits.** Files of edits are only added, never rewritten, so nothing is gone for good.
2. **Check after each merge.** If both sides changed the same block and one of them split, moved or removed it, keep both versions and show them to the user, as PRD §14.2 requires.

**Phase 0 test:** run the same cases through Yjs and Automerge. Two offline copies split, join, move, convert and delete the same blocks, including inside a table. The check passes if every typed word survives in the right place, or both versions are shown. If the safeguards can't make Yjs pass, use Automerge.

Yjs 14 adds [suggestions and version comparison](https://github.com/yjs/y-prosemirror), but its own page tells most users to stay on 13 for now. Look again before 0.6.

## 4. Storing documents

### Format

Ordinary cloud storage can't merge a file that two devices changed. The [known solution](https://tonsky.me/blog/crdt-filesync/) is that each device writes only its own files, and every device reads them all and combines them.

**What this means for users:** a document in their storage is a small folder of Zuno files, not one Word or Markdown file they can open elsewhere. Exporting stays important, and the interface should say so.

### On the device

A website has limited access to a computer's files:

- **Opening a real folder** works in Chrome and Edge, but [not in Firefox or Safari](https://caniuse.com/mdn-api_window_showdirectorypicker).
- **Safari can delete a site's saved data** after [seven days of Safari use without a visit](https://web.dev/articles/storage-for-the-web). Apps added to the home screen are exempt.

So "on this device" in 0.1 means storage inside the browser, plus asking the browser to keep it, a clear warning and easy export. A real folder can be an extra in Chrome and Edge. A desktop app, using a tool such as [Tauri](https://v2.tauri.app/start/), would remove the limit later. It isn't in the PRD.

### First cloud storage service & hosting (`DEC-20261229-02`)

| | Staying connected | Access & requirements | Status (`DEC-20261229-02`) |
|---|---|---|---|
| **S3-Compatible** *(Cloudflare R2, AWS S3, GCS, MinIO, Backblaze B2)* | User/company enters scoped bucket keys + endpoint (`aws4fetch` / presigned URLs); zero expiration surprises | Scoped bucket key + bucket CORS policy; `$0` tiers on R2/B2 and GCS S3-interop without Google OAuth | **Approved (`0.1` — enterprise & `$0` cross-platform)** |
| **Dropbox** | [Supports browser-only and server OAuth apps](https://developers.dropbox.com/oauth-guide) | Its own `app_folder`. Up to 50 public users in dev mode; [free production approval at 50+ users](https://www.dropbox.com/developers/reference/developer-guide) | **Approved (`0.1` — consumer cloud)** |
| **NAS & Local Folder** *(Chrome/Edge, Docker `server/files`)* | OS-mounted SMB/NFS or synced folder (`showDirectoryPicker`), or self-hosted Docker (`0.2`) | Zero OAuth, zero company review; Docker `server/files` works across all browsers & phones | **Approved (`0.1` folder / `0.2` Docker)** |
| **Nextcloud / WebDAV** | User's own server URL + standard WebDAV / app password | Open protocol, zero gatekeeper fees; requires CORS (`WebAppPassword` or reverse proxy) unless self-hosted | **Approved (`0.8`)** |
| **Google Drive** | Without a server, [re-consent needed when tokens expire](https://developers.google.com/identity/oauth2/web/guides/choose-authorization-model). With a server, usually once | [App-created files only (`drive.file`)](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), standard free review (no CASA), **blocked on shared `pages.dev` without verified domain** | **Deferred publicly (community-funded domain; ≤100 Testing mode meanwhile)** |
| **Microsoft OneDrive** | Browser-only access must be [renewed every 24 hours](https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens) | [Its own app folder](https://learn.microsoft.com/en-us/onedrive/developer/rest-api/concepts/special-folders-appfolder); requires Entra/Partner Center publisher verification | **Deferred / Not planned** |

**Decided (`DEC-20261229-02`):** Prioritize **S3-compatible object storage**, **Dropbox (`app_folder`)**, and **Local/NAS folders** in `0.1`, **self-hosted Docker `server/files`** in `0.2`, **Nextcloud / WebDAV** in `0.8`, and unlock public **Google Drive (`drive.file`)** once community sponsors/donations fund a verified domain. Frontend deploys to **Cloudflare Pages** (`$0`, no credit card); early backend evaluation compares **Leapcell + Neon Postgres** vs. **Cloudflare Workers + Hyperdrive + Neon** (`$0`, no credit card).

**A decision for you:** to avoid Google's repeated clicks, Zuno's server must take part in renewing access. The renewal key can be stored encrypted in the user's own browser instead of on our server. Then a break-in at Zuno wouldn't hand over a stored list of everyone's keys. I recommend that.

## 5. Server

It does four things: serve the app, sign people in, renew storage access and, from 0.5, pass live edits between people.

- **One program and one database file.** Anyone hosting Zuno runs a single container, a packaged program that runs on any machine. SQLite is enough until one machine isn't; Better Auth also supports PostgreSQL if we outgrow it.
- **No cloud vendor's special services,** so self-hosting stays possible.
- **Company sign-on later:** Better Auth has a free [add-on for SAML and OpenID Connect](https://www.better-auth.com/docs/plugins/sso), which suits the possible Enterprise edition.
- **Live editing (0.5):** Hocuspocus, an MIT-licensed server for Yjs, could relay edits. Content would pass through the server's memory, so PRD §25 B must be decided first.

## 6. Pages

There is no good free solution to adopt. A [free Tiptap add-on](https://github.com/hugs7/tiptap-extension-pagination) hasn't changed since March 2025, and in a [ProseMirror forum project](https://discuss.prosemirror.net/t/a-new-text-editor-with-pagination/6667) merged table cells broke the page layout.

**Plan:** keep one document and draw page gaps, headers and footers over it, without storing pages in the document. That is what lets the two modes share a document. Prototype 2 tests it with a table across two pages.

**PDF export:** use the browser's print feature on the pages Zuno has already drawn. The browser's own page numbers and headers [don't work in Firefox or Safari](https://caniuse.com/mdn-css_at-rules_page_bottom-center), so Zuno must draw them.

**Word import will be imperfect.** Mammoth [keeps structure but ignores exact styling](https://github.com/mwilliamson/mammoth.js). If 0.4 needs closer results, we'd write our own importer.

## 7. Why React

- **React:** the largest choice of libraries and tutorials, which matters while you're learning. [React Aria](https://react-aria.adobe.com/) covers keyboard, touch, screen readers and right-to-left layouts, all required by the PRD.
- **Svelte and Solid:** smaller and often faster, but React Aria doesn't support them. The editor does most of the heavy work in any case.
- **Next.js:** made for websites that build pages on a server. Zuno runs in the browser and works offline, so it would add complexity for little gain.

## 8. License traps found

- **Citations (0.7):** the common engine, citeproc, is [CPAL or AGPL](https://github.com/Juris-M/citeproc-js/blob/master/LICENSE). Citation.js says MIT but its style add-on depends on citeproc. Either could complicate a commercial edition. Decide before 0.7.
- **BlockNote's `xl` packages** are GPL-3.0 or paid.
- **CKEditor** uses its own license terms, so check them before considering it.

## 9. What I couldn't confirm

- How each merging library behaves in our exact cases. I read the documentation and ran nothing.
- Whether a very long document stays smooth in Tiptap. Prototype 3 tests this.
- Editor quality on Android and with screen readers.
- How files shared between two people work under Google's limited access. This matters for 0.5.

## 10. If you approve

1. Record the stack in prd.md, roadmap.md and CLAUDE.md.
2. Build prototype 1, the merging test, first. It can change the plan more than anything else.
3. Then prototypes 2 (pages) and 3 (long documents).

## 11. What the front end uses today

Added 2026-12-25, when the front end was built.

| Part | In use | License | Status |
|---|---|---|---|
| Language and interface | TypeScript and React | Apache-2.0, MIT | **Decided** |
| Movement | Motion, the current name of Framer Motion | MIT | **Decided** |
| Editor | Tiptap's free packages | MIT | In use. The hardest to change: documents are saved in its form, so existing ones would need converting |
| Building and running | Vite | MIT | In use. Easy to change |
| Fonts | Geist, Geist Mono, Funnel Display and Noto Nastaliq Urdu, included in the app | OFL-1.1 | Part of the approved design |
| Fonts to choose for your text | [Source Serif 4](https://fontsource.org/fonts/source-serif-4/about), [Atkinson Hyperlegible Next](https://fontsource.org/fonts/atkinson-hyperlegible-next/about), [Caveat](https://fontsource.org/fonts/caveat/about), [Noto Naskh Arabic](https://fontsource.org/fonts/noto-naskh-arabic/about) and [Frank Ruhl Libre](https://fontsource.org/fonts/frank-ruhl-libre), included too | OFL-1.1 | Approved 2026-12-26 |
| Icons | Lucide. The 128 icons Zuno uses are copied into [icons.ts](../../src/ui/icons.ts) | ISC, some MIT | Part of the approved design |
| Home page | HTML and CSS without React, so it shows at once and search engines can read it. Its pictures show the real app | Ours | Built 2026-12-29 |
| Signs of Google, GitHub and Discord | Only on the buttons to sign in, by the rules of [Google](https://developers.google.com/identity/branding-guidelines), [GitHub](https://brand.github.com/foundations/logo) and [Discord](https://discord.com/branding) | Trademarks of those companies, not open source | Built 2026-12-29. Google asks for its own letters, Google Sans, on its button. Until you approve adding them, it shows Geist |
| Menus, dialogs and buttons | Our own, on top of features browsers already have | Ours | In use. Section 1 suggested React Aria, which wasn't needed so far |
| Equations | [Temml](https://github.com/ronkok/Temml). It turns LaTeX into MathML, a form the browser draws by itself. Section 1 suggested KaTeX, which would add its own maths fonts | MIT | Approved 2026-12-26 |
| Colours in code | [lowlight](https://github.com/wooorm/lowlight), which uses [highlight.js](https://github.com/highlightjs/highlight.js/blob/main/LICENSE). Section 1 suggested CodeMirror, a whole editor of its own | MIT, BSD-3-Clause | Approved 2026-12-26 |
| Printing and PDF | The browser's print window, with pages Zuno lays out itself, as section 6 suggested | Built in | In use |
| Word files | [Mammoth](https://github.com/mwilliamson/mammoth.js) opens them, [docx](https://github.com/dolanmiu/docx) saves them. Both load only when you use them. Mammoth brings no fonts and colours along, so Zuno says what stayed behind and keeps the original file in Assets | BSD-2-Clause, MIT | Approved 2026-12-26 |
| Saving | IndexedDB, the browser's own database | Built in | In use until storage is decided |
| Merging | Our own, very careful one: it joins two versions only when different parts changed, such as the title in one and the text in the other. Otherwise it keeps both | Ours | A stand-in. Section 3's test still decides the real one |
| Tests | Node.js's own test runner | Built in | In use |

**Licenses:** I checked every installed package again on 2026-12-27. All are MIT, ISC, Zlib, BSD-2-Clause, BSD-3-Clause, Apache-2.0, OFL-1.1 (the fonts), or one of two that aren't part of the finished app: MPL-2.0 (Lightning CSS, a build tool) and PSF-2.0 (argparse, used only by Mammoth's command-line program). JSZip, which Mammoth and docx bring along, lets you choose between MIT and GPL-3.0. Zuno uses it under MIT. None blocks AGPL-3.0 or a later commercial edition.

**Speed, measured again on 2026-12-26 in Chrome on this computer:** a document of about 100 pages (45,000 words) opens in half a second. At about 300 pages it opens in 2.4 seconds. Typing stays smooth in both views; in Pages at 300 pages, the text moves on to the next page about half a second after a new line. With the computer slowed down four times, to imitate a mid-range phone, the 100-page document opens in 3 seconds, with short hiccups while typing. No real phone has been tried yet.

## 12. Found while planning the backend

Added 2026-12-25. This changes no decision.

- **Better Auth has a new owner.** The company Vercel [announced in July 2026](https://vercel.com/blog/vercel-acquires-better-auth) that it bought Better Auth, and says it stays open source under MIT. **My view:** still usable, and worth watching, because Zuno must not depend on one cloud company.
- **Google limits how much one app may do with Drive.** All users of an app share [1,000,000 "units" a minute](https://developers.google.com/workspace/drive/api/guides/quotas), and one save costs 50. From 1 April 2027 Google [charges apps that sign up for more](https://developers.google.com/workspace/guides/quota-pricing) than the standard limits. Staying within them costs nothing.
- **Node.js now has SQLite built in,** but still calls it a [release candidate](https://nodejs.org/api/sqlite.html), meaning almost finished. The alternative is the library better-sqlite3 (MIT).
