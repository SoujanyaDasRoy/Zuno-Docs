# Zuno Docs --- Engineering Handbook

Open-source, web-based document editor and workspace: Notion-style
blocks and word-processor pages over a single document, with offline
editing, an independent asset library, and planned collaboration. Not a
clone of Notion or Google Docs.

**Standard:** *Deliver the required product behavior with the least
unnecessary code and complexity. Every addition must justify its
existence. Keep the implementation as simple as possible without
compromising correctness, data integrity, security, performance,
accessibility, or maintainability.*

> **Start every task here:** Read this file completely before planning
> or editing on every user request. Never rely on memory of its rules.
> (If a tool auto-loads `CLAUDE.md`, still follow every section below;
> if not, open and read it first.)

------------------------------------------------------------------------

## 1. Current State & Working Notes

-   **Stage:** Phase 0 --- frontend Parts 1--3 are complete, plus most
    of Part 4 and the two-version compare screen from Part 5 (50/68
    items in
    [docs/engineering/frontend.md](docs/engineering/frontend.md)); 18
    items remain, nearly all waiting for the server or the storage
    design. The owner builds the backend themself.
-   **Persistence today:** Frontend is browser-only (IndexedDB +
    `localStorage` for small UI preferences). Backend in `server/` has
    Hono 5 + **PostgreSQL 17 (Docker) + Prisma 7.10.1** set up on port
    `5281` with Better Auth tables (`users`, `sessions`, `accounts`,
    `verifications`, `rate_limits`).
-   **Repository:** Git `main` tracks `origin`
    (`SoujanyaDasRoy/Zuno-Docs`) with `0.1` Auth and updated storage/hosting
    decisions merged and pushed. Offline-first POCs 0--4 + 6 passed on
    isolated local `poc/*` branches (never merged to `main`; browser
    IndexedDB, Playwright UI, S3 CORS, and real cloud OAuth remain
    untested). The folder sits under a `OneDrive` path, though the owner
    confirmed OneDrive is not syncing; do not enable sync for this
    folder without moving the repo first.
-   **Current focus:** `0.1` Sign-In & Sessions backend is complete
    and merged to `main` (`better-auth@1.7.32` with Google, GitHub, and
    Discord on Postgres, `DEC-20261228-05`; safe `/api/me` and
    `/api/sessions` routes hiding `session.token`; real socket IP
    capture; `vite.config.ts` `/api` proxy + `src/library/auth.ts`
    client bridge). The frontend for it is merged (`DEC-20261229-03`):
    public home page `/`, `/sign-in/`, `/sign-up/`, the app at `/app/`,
    and the account in the bottom-left corner. On branch
    `feat/landing-page`, not committed yet (`DEC-20261229-05` to `-07`, `DEC-20261230-01`):
    new home page (React, written into the HTML by the build), `/privacy/` and `/terms/` (drafts), light theme by
    default, the app only opens with an account, an empty start with a
    short tour, and the first part of the Inbox (documents with two
    versions). Signing in moves no documents. The local
    `.env` has keys for all three; only Google was ever signed in with
    for real, before these pages existed.
    **Hosting & storage (`DEC-20261229-02`):** static
    frontend on **Cloudflare Pages** (`$0`, no credit card; build with
    `npx vite build`, folder `dist`, Node 24 from `.node-version`,
    optional `SITE` for the link picture); `0.1`
    backend finalists **Leapcell + Neon Postgres** vs. **Cloudflare
    Workers + Hyperdrive + Neon** (`$0`, no card); `0.1` storage =
    IndexedDB + local/NAS folder picker + **S3-compatible** (Cloudflare
    R2, AWS S3, GCS, MinIO, Backblaze B2) + **Dropbox (`app_folder`)**;
    `0.2` Docker `server/files`; `0.8` Nextcloud/WebDAV; **Google Drive
    (`drive.file`)** publicly once community support funds a verified
    domain. **Next:** finalize storage/sync architecture design, then
    build storage/sync. The AGPL-3.0 text is in `LICENSE`; outside
    code still waits for the contributor license agreement.

### Documentation map (read before acting)

  ----------------------------------------------------------------------------------------------------------------------------
  File                                                                                     When to read it
  ---------------------------------------------------------------------------------------- -----------------------------------
  [docs/product/prd.md](docs/product/prd.md)                                               Before working on a feature (read
                                                                                           its `§` section). **Source of
                                                                                           truth** --- if this file disagrees,
                                                                                           `docs/product/prd.md` wins; fix
                                                                                           this file.

  [docs/product/roadmap.md](docs/product/roadmap.md)                                       Before starting new scope: release
                                                                                           order, "Decide first" items, and
                                                                                           done criteria.

  [docs/engineering/frontend.md](docs/engineering/frontend.md)                             Before changing a screen: completed
                                                                                           vs. dead/stuck/missing items.
                                                                                           Update finished rows to **Works**.

  [docs/engineering/architecture.md](docs/engineering/architecture.md)                     Before touching storage, sync,
                                                                                           accounts, sharing, or module
                                                                                           boundaries. Only **Decided** lines
                                                                                           are approved.

  [docs/engineering/backend.md](docs/engineering/backend.md)                               Before backend work (read §1--§8,
                                                                                           then search by feature name).
                                                                                           Currently a **proposal**, not
                                                                                           approved.

  [docs/assets/backend.html](docs/assets/backend.html)                                     Interactive visual walkthrough of
                                                                                           `docs/engineering/backend.md`. When
                                                                                           changing backend plan text, update
                                                                                           `docs/engineering/backend.md`
                                                                                           first, then mirror it here.

  [docs/engineering/stack.md](docs/engineering/stack.md)                                   Before adding or selecting
                                                                                           libraries. Approved stack decisions
                                                                                           and compatibility matrix live
                                                                                           there; §11 lists what the app
                                                                                           currently uses.

  [docs/engineering/offline-first-handoff.md](docs/engineering/offline-first-handoff.md)   Full offline-first architecture
                                                                                           handoff, reuse audit, and POC 0--6
                                                                                           gates (working proposal; nothing
                                                                                           adopted before POCs pass).

  [docs/product/monetization.md](docs/product/monetization.md)                             Only when discussing a paid
                                                                                           edition. Proposal only --- do not
                                                                                           build paid features, license
                                                                                           checks, or usage limits.

  [.claude/rules/front-end.md](.claude/rules/front-end.md)                                 Before editing anything under
                                                                                           `src/` (module-specific editor,
                                                                                           CSS, and safety rules live there
                                                                                           --- do not duplicate them here).
  ----------------------------------------------------------------------------------------------------------------------------

### Working with the owner

-   The owner is learning while building Zuno. Use plain words, define
    new technical terms the first time they appear, and use diagrams
    when clearer than prose.
-   Include a clear recommendation with every question. Ask the single
    most important question first.
-   For meaningful backend, architecture, data-flow, or security
    changes, explain what problem is being solved, how the pieces
    communicate, why the chosen approach is appropriate, and what
    important alternatives were rejected. Keep explanations
    proportional; do not turn routine changes into lectures.
-   Build the backend one small milestone at a time following the
    sequence in
    [docs/engineering/backend.md](docs/engineering/backend.md) §7,
    waiting for the owner before advancing:
    1.  Show what it does and why (with a diagram), and agree on it.
    2.  Build the smallest piece with visible output.
    3.  Let the owner run it, change something, and break it on purpose.
    4.  Review the new concepts together, then update **Current State**
        above.

------------------------------------------------------------------------

## 2. Core Engineering Philosophy

1.  **Human-first code.** Optimize for a developer reading, debugging,
    and modifying the code without AI assistance. Make control flow
    obvious, responsibilities clear, names meaningful, and related logic
    co-located. Avoid indirection that forces jumping across many files
    to trace a simple action.
2.  **Minimum complexity, maximum value.** Deliver the required behavior
    with the least unnecessary code and logic. If straightforward code
    achieves the same result and quality as a more elaborate
    implementation, choose the straightforward version. Complexity must
    provide a concrete benefit to correctness, reliability, security,
    performance, accessibility, or maintainability.
3.  **Every addition must justify its existence.** Every new file,
    function, variable, type, interface, class, abstraction, dependency,
    configuration option, condition, fallback, and significant block of
    code must serve a meaningful purpose. If removing it would not
    meaningfully reduce product capability or engineering quality, do
    not add it --- or remove it during review.
4.  **Minimum necessary logic.** Solve simple problems simply. Avoid
    unnecessary branches, redundant validation, intermediate passes,
    duplicate transformations, speculative generalization, and defensive
    guards for impossible states. Do not add processing stages or
    elaborate algorithms when a direct implementation is sufficient.
    Every branch and step must earn its place.
5.  **Meaningful architecture, not architecture for its own sake.** Do
    not measure quality by file count, patterns, abstraction layers, or
    how sophisticated the design looks. Avoid premature abstractions,
    empty service layers, unnecessary repositories, factories, adapters,
    wrappers, dependency-injection machinery, excessive component
    splitting, or generic frameworks for single use cases. A single
    implementation does not automatically need an interface or
    abstraction. Introduce these only when multiple real
    implementations, meaningful isolation, reuse, or a demonstrated
    maintenance need justifies them. Follow the repo's existing modular
    layout without expanding it mechanically.
6.  **Keep related code together.** Do not create files just to hold a
    tiny single-use helper, type, constant, or function. Keep closely
    related logic together unless separation makes responsibilities
    clearer, enables genuine reuse, or prevents an existing file from
    becoming difficult to navigate. Do not split code merely to satisfy
    an architectural convention.
7.  **Familiar syntax over clever syntax.** Use the simplest familiar
    JavaScript and TypeScript syntax that gets the job done. Avoid
    unnecessary generics, conditional or mapped types, complex utility
    types, type gymnastics, functional-programming tricks, clever
    shorthand, nested ternaries, and cramped one-liners when ordinary
    functions, objects, types, and `if` blocks communicate the same
    thing. Use accurate types; do not weaken type safety just to make
    code shorter.
8.  **Readability, formatting, and comments.** Keep indentation
    consistent and add blank lines between logical sections so code
    looks neat and airy, not clustered. Keep functions focused and
    nesting shallow. Write concise, helpful comments explaining *why*
    (purpose, security constraints, non-obvious quirks) --- neither
    cryptic nor long essays. Do not add comments that merely restate
    obvious code. Keep docs aligned with reality.
9.  **No hypothetical engineering.** Do not build generic systems,
    extension points, fallback layers, compatibility machinery, or
    configuration for imagined future requirements. Solve the actual
    approved requirement. Preserve a clear path for future change where
    practical, but do not pay for flexibility that is not currently
    needed.
10. **Quality is not line-count minimization.** Fewer lines are not
    automatically better. Keep additional code when it meaningfully
    protects data, security, correctness, accessibility, performance, or
    maintainability. The goal is to eliminate *unnecessary* complexity,
    not essential safeguards.

------------------------------------------------------------------------

## 3. Mandatory Development Workflow

Scale effort to the task --- keep trivial fixes lightweight, and apply
every step for meaningful changes. Do not manufacture complexity in the
workflow: a small, well-understood change does not need a lengthy plan,
new documentation, or approval for routine implementation details. Ask
only when a genuine requirement or consequential decision is unclear:

**Understand → Inspect → Analyse → Plan → Implement → Verify → Review**

1.  **Understand** the exact requirement; surface ambiguities and ask
    rather than guessing silently.
2.  **Inspect** the existing code, tests, and governing docs
    (`docs/product/prd.md`, `.claude/rules/front-end.md`, decision
    records).
3.  **Analyse** dependencies, callers, data flows, workarounds, and
    potential regressions across modules.
4.  **Plan** the simplest safe change with a concrete pass/fail check
    (for bugs, reproduce with a failing test first when practical).
5.  **Implement** only changes traceable to the request. Leave unrelated
    code alone; report older dead code instead of silently deleting it.
6.  **Verify** new and affected existing behavior: type-check, relevant
    tests, `npm test`, builds when relevant, and visual checks across
    light/dark themes and phone widths for UI work.
7.  **Simplify & Review:** Once tests pass, actively challenge the
    implementation. Check whether the same behavior and quality can be
    achieved with fewer files, fewer layers, fewer functions, fewer
    conditions, simpler types, or more direct logic. Remove single-use
    aliases/helpers, redundant options, unnecessary wrappers, duplicate
    transformations, and code that adds no meaningful product or
    engineering value. Do not remove essential safeguards merely to
    reduce line count. If you simplify anything, re-run the relevant
    tests. Check your diff against §8 and §9 before finishing.
8.  **Report** plainly what changed, why the chosen approach is
    appropriate, what was verified, and what remains unverified.

------------------------------------------------------------------------

## 4. Decision History & Context Preservation

Do not settle open product or architecture questions silently in code.
Ask, wait for explicit approval, and record the outcome in the
**existing document that owns that topic** --- do not create a new
decision directory or ad-hoc markdown files unless the owner requests
one.

**Where decisions live today:** - Product, editor, storage, licensing,
and open questions → [docs/product/prd.md](docs/product/prd.md) (§25 and
the owning `§` section) - Release scope and phase gates →
[docs/product/roadmap.md](docs/product/roadmap.md) - Architecture &
sharing models →
[docs/engineering/architecture.md](docs/engineering/architecture.md) (§9
and "Decided" lines) - Backend design choices →
[docs/engineering/backend.md](docs/engineering/backend.md) (§8 "Your
answer" column) - Stack approvals →
[docs/engineering/stack.md](docs/engineering/stack.md)

**Record format for important decisions:** - Unique identifier
(e.g. `DEC-YYYYMMDD-NN` or the owning section reference) - Exact
timestamp with timezone (ISO-8601, e.g. `2026-12-28T10:53:55+05:30` ---
never fabricate historical timestamps; if an older record only has a
date, keep that date as written) - Status (`Proposed` \| `Approved` \|
`Superseded` \| `Rejected`) - Context, Decision, Reasoning, Alternatives
considered, Consequences - Reference to any superseded decision

**Precedence rules:** - The latest **explicitly approved** decision
overrides older conflicting ones. - Never silently delete older
decisions --- mark them `Superseded` and preserve the historical
reasoning. - Keep proposals clearly separated from approved decisions.
Never treat AI suggestions (e.g. lines in `docs/engineering/backend.md`,
`docs/engineering/stack.md`, or `docs/product/monetization.md`) as
approved. - When an approved decision changes, update every affected doc
so they do not contradict each other. Do not write decision records for
routine implementation choices.

------------------------------------------------------------------------

## 5. Change Impact Analysis & Root-Cause Discipline

Before modifying existing code: - Read the actual implementation and
trace its callers, dependents, and data flow --- never assume a change
is isolated to one file. - Understand the current behavior before
changing it. Identify the workflows and contracts that must continue
working. - Check for hidden assumptions and deliberate workarounds
(e.g. why `disk.ts` splits IndexedDB into two databases, or why `newId`
avoids `crypto.randomUUID`). - Look for existing helpers and patterns
before creating new ones. Do not duplicate functionality under a new
name or introduce another layer when the existing code already provides
what is needed. - Preserve existing contracts, stored data shapes, and
backward compatibility with documents saved by earlier versions unless a
migration or breaking change is explicitly approved. - Keep the change
proportional to the request. Do not turn a small fix into a broad
refactor or use it as an excuse to reorganize unrelated code.

When fixing a bug: 1. Reproduce or clearly understand the failure mode.
2. Trace it to its root cause instead of patching symptoms. 3. Inspect
neighboring code for the same pattern. 4. Understand why any existing
workaround exists before replacing it. 5. Apply the smallest safe fix,
check side effects, and verify with a test or clear reproduction check.

Never accumulate chains of temporary workarounds.

------------------------------------------------------------------------

## 6. Non-Negotiable Product Invariants

Breaking any of these is a bug, regardless of task:

-   **Data preservation ([docs/product/prd.md](docs/product/prd.md) §14,
    §15, §24):** Never silently lose or overwrite user content. Local
    edits save first and sync after reconnect with visible status. Merge
    automatically only when safe; otherwise preserve both versions.
    Restoring an old version keeps the current version and history.
    Deleted items remain recoverable in the Recycle Bin for 30 days.
-   **Storage ownership (§3.4):** Zuno never stores or hosts users'
    files, assets, or version history. Data lives on the device, in
    user-connected cloud storage, or on the user's server. Shared
    document content may pass through a Zuno server in use without being
    stored; unshared documents never pass through it. Any server-held
    storage key for sharing must not reach unshared documents. Stop and
    ask if a design seems to require a Zuno-hosted copy. Handle files
    modified, moved, or deleted outside Zuno without data loss. Do not
    depend on single-vendor cloud features (self-hosting is required).
-   **Accounts, access & security (§3, §13, §16, §23.3):** Separate
    sign-in identity from storage permissions. One account per
    workspace; multiple accounts may stay signed in and switch. Guests
    (no account) may view shared docs and comment only when enabled ---
    never edit. Editor access on a folder applies to documents and
    subfolders inside it (other inheritance is undecided). Keep sharing
    permissions, read-only access, edit locks, and document passwords
    distinct. Frame download/print/copy limits honestly as deterrents.
-   **One document, two modes (§7):** Canvas (default vertical block
    flow --- *not* a free-form design canvas) and Pages display the same
    structured rich-content document. Switching never duplicates or
    discards data. Markdown is an input method and optional source view,
    not the storage format.
-   **Organization (§5) & languages (§19):** One primary folder per
    document; tags organize across folders. Internal links produce
    backlinks. Right-to-left and mixed-direction text work everywhere
    text appears.
-   **Assets (§11):** Assets exist independently of documents; removing
    a media block never deletes the asset. Never silently alter embedded
    metadata. Show missing metadata as unavailable --- never infer it.
    Sensitive metadata (e.g. GPS) respects access permissions.
-   **AI (§12):** Every workflow functions with AI disabled. Future AI
    edits arrive strictly as suggestions (accept/reject/edit), never
    direct overwrites.
-   **License & scope (§22):** AGPL-3.0-only; do not merge outside code
    without a signed contributor license agreement. Check every library
    license before adding it --- ask before introducing GPL, AGPL, or
    non-open-source packages. In
    [docs/product/prd.md](docs/product/prd.md), "must/should/required"
    are requirements; "potential/could/to consider" need confirmation.
    Build only what the current stage covers.

**Explicitly out of scope:** Spreadsheet formulas/calculations (separate
Zuno Sheets product, §8.6, §21), task management beyond checklists
(§8.3), document summarization (§12.5), email notifications as an
initial requirement (§13.7), and native editing of every listed file
format (§10 --- state clearly whether each format is edited,
imported/converted, or previewed/attached).

------------------------------------------------------------------------

## 7. Project-Specific Engineering Standards

Only conventions grounded in this repository are listed below.
Backend/server/API standards will be expanded as those layers are
decided and built.

### Frontend & Component Architecture

-   **Stack:** TypeScript 7 (`strict`, `verbatimModuleSyntax`,
    `erasableSyntaxOnly`, `allowImportingTsExtensions`,
    `noUnusedLocals`, `noUnusedParameters`), React 19, Vite 8, Motion,
    Tiptap 3 / ProseMirror, plain CSS.
-   **Module boundaries (enforced by
    [src/modules.test.ts](src/modules.test.ts)):**
    -   `src/library` and `src/ui` import no other module.
    -   Screen modules (`home`, `editor`, `assets`, `search`, `share`,
        `settings`) import only `library` and `ui`.
    -   `src/app` is the only module that wires screens together.
    -   `src/site` (public pages, sign in, sign up) imports only
        `library` and `ui`; no module imports it.
-   **UI primitives:** Custom browser-native components live in
    `src/ui`. Keep styling driven by theme tokens in `src/ui/ui.css`; do
    not hardcode colors. Fragment components only when separation
    improves clarity or reuse.
-   **Editor & layout rules:** Follow
    [.claude/rules/front-end.md](.claude/rules/front-end.md) for
    `editor/` constraints (fixed-size pagination measurement, `after()`
    insertion, `figure.ts` caption guard, `rem` vs `--px`, `void` before
    `scrollTo`/`scrollIntoView`).
-   **Quality bar:** Simple first (progressive disclosure),
    keyboard-only usable, screen-reader accessible, high contrast,
    adjustable text size, reduced-motion safe, touch-friendly
    phone/tablet layouts, and verified in both light and dark themes.

### State Management

-   **No external state library.** Workspace state uses React's
    `useSyncExternalStore` in
    [src/library/library.ts](src/library/library.ts); small shared UI
    signals use [src/ui/shared.ts](src/ui/shared.ts).
-   **All workspace mutations** go through
    [src/library/library.ts](src/library/library.ts), never straight to
    IndexedDB or `localStorage`.
-   `localStorage` holds only small `zuno.*` preferences
    (e.g. `zuno.theme`, `zuno.size`, `zuno.strong`, `zuno.keys`,
    `zuno.tools`, `zuno.you`, `zuno.space`, `zuno.list`, `zuno.started`,
    `zuno.toured`, `zuno.cleared`)
    and the name, email and picture address of the signed-in account
    (`zuno.account`) --- never documents, assets, or tokens.
-   Cross-tab updates propagate via `BroadcastChannel('zuno')`; handle
    races through `rev` checks rather than assuming a single open tab.

### Persistence & Database Design

-   **Today (client-side):** [src/library/disk.ts](src/library/disk.ts)
    is the sole IndexedDB gateway. Keep it isolated so future storage
    adapters plug in without rewriting screens.
    -   Deliberately uses two databases (`zuno`: `docs`, `folders`,
        `tags`, `pictures`; `zuno-more`: `versions`, `notes`) so adding
        stores never blocks tabs running older versions, and note edits
        never rewrite large media blobs.
    -   Saves are per-record with `durability: 'strict'`. `writeDoc`
        enforces optimistic concurrency via `rev`. `onclose` clears the
        cached handle so saves recover after cleared site data.
    -   Generate IDs with `crypto.getRandomValues` (`newId`), not
        `crypto.randomUUID`, so self-hosted HTTP deployments work
        without a secure context.
-   **Server database:** **PostgreSQL 17 + Prisma 7.10.1**
    (`@prisma/adapter-pg`, `pg`, `DEC-20261228-03`; supersedes earlier
    SQLite suggestion). `server/db.ts` is the only file that imports
    `PrismaClient`; `server/generated/` is gitignored and generated via
    `npm run db:generate` (`prisma.config.ts` loads `.env` natively via
    `process.loadEnvFile`). Keep `prisma`, `@prisma/client`, and
    `@prisma/adapter-pg` pinned to matching versions (`7.10.1`
    currently, since `prisma@8.0.1` shipped ahead of
    `@prisma/client@7.10.1`).

### Backend, API, Auth & Authorization *(foundation only)*

-   Core server foundation lives in `server/` (`app.ts` routes, `db.ts`
    Prisma gateway, `index.ts` Node entrypoint, `app.test.ts` tests)
    using **TypeScript + Node.js 24 + Hono 5 + `@hono/node-server` +
    PostgreSQL + Prisma 7.10.1**. Do not add auth, validation, or CRDT
    packages until the feature that needs them is approved
    ([docs/product/prd.md](docs/product/prd.md) §25,
    [docs/engineering/backend.md](docs/engineering/backend.md) §8).
-   Keep it a modular monolith (single deployable program,
    vendor-neutral for self-hosting), keep `server/` and `src/` cleanly
    separated (no importing browser modules from `server/` or server
    modules from `src/`), enforce every authorization check on the
    server, separate identity from storage grants, and keep secrets
    strictly in `.env` (gitignored --- copy from `.env.example`; never
    in code, docs, tests, logs, or client bundles).

### Validation & Error Handling

-   **Validate at real boundaries:** imported files (encoding,
    structure, 200 MB cap in `src/editor/open.ts`), external data,
    user-supplied names, and `viewType` allowlists. Skip redundant
    checks on trusted internal types.
-   **Real failure modes must be handled honestly:** lost connections,
    sync/tab conflicts, storage full/blocked/cleared mid-save, and
    corrupt imports. Never swallow errors silently or display fake
    success (e.g. never say "Sent" or "Saved" when nothing was sent or
    saved).
-   Surface save failures via `stuck` state and retry safely
    (`library.ts`). Catch unexpected errors visibly (`console.error` +
    clear user-facing message explaining what stayed safe).

### Security

-   **Untrusted file rendering:** Never open HTML, SVG, or XML in an app
    tab (scripts could read IndexedDB). Gate previews strictly through
    `viewType` in `src/library/files.ts`; offer everything else as a
    download only.
-   **Referrer & secrets:** Preserve
    `<meta name="referrer" content="no-referrer" />` in all six HTML
    pages (`index.html`, `app/`, `sign-in/`, `sign-up/`, `privacy/`,
    `terms/`) and `404.html`.
-   **Page rules on Cloudflare:** `public/_headers` holds the
    Content-Security-Policy. It allows no inline scripts.
    Never commit `.env`, `*.pem`, `*.db`, tokens, or credentials.

### Performance

-   Keep startup, typing, and navigation smooth on long documents and
    large workspaces (baseline benchmarks in
    [docs/engineering/stack.md](docs/engineering/stack.md) §11).
-   Lazy-load heavy optional libraries (`mammoth`, `docx`, `temml`,
    `lowlight`). Keep metadata/notes separated from binary file blobs.
    Measure before introducing optimizations.

### Testing & Verification

-   **Command:** `npm test` runs
    `tsc && node --test "src/**/*.test.ts" "server/**/*.test.ts"`
    (requires **Node.js 24+**). Single file:
    `node --test server/app.test.ts` or
    `node --test src/library/library.test.ts`.
-   Node runs `.test.ts` files directly without a bundler: value imports
    need explicit `.ts` extensions, and `.tsx` cannot be imported ---
    keep testable logic in `.ts` files.
-   [src/modules.test.ts](src/modules.test.ts) must keep passing; update
    it only when a new top-level module is intentionally approved.
-   For bugs, write a test demonstrating the failure before fixing it
    when feasible.
-   A passing build or `tsc` does not prove workflows work --- verify
    affected flows directly (and for UI changes, check light/dark themes
    and phone width).

### Build & Deployment

-   `npm run dev`: Vite dev server on fixed port **`5280`**
    (`strictPort: true` in [vite.config.ts](vite.config.ts) because
    IndexedDB is origin-scoped). The home page is `/`, the app `/app/`.
-   `npm run dev:server`: Node 24 backend server
    (`--watch --env-file-if-exists=.env`) on port **`5281`** (`PORT`
    override in `.env`).
-   `npm run build`: type-checks `src/`, `server/`, and
    `vite.config.ts`, and emits the frontend bundle to `dist/`
    (gitignored).
-   `npm run preview`: serves `dist/` on port `5280`.
-   Local PostgreSQL runs via `compose.yaml` (`docker compose up -d`); a
    starter `Dockerfile` exists for `server/` (static frontend serving
    and multi-stage `prisma generate` still pending). No deployment
    pipeline exists yet. Keep `node_modules/`, `dist/`,
    `server/generated/`, `.env`, `*.db`, and local agent files out of
    Git (see `.gitignore`).

### Git Workflow

-   Develop each feature, prototype, or fix on a short-lived branch
    (e.g. `feat/auth-sessions`, `fix/empty-note`, `chore/docs`) instead
    of working directly on `main`.
-   Make small, logical commits using clear prefixes (`feat:`, `fix:`,
    `chore:`, `docs:`, `test:`). Pushing a branch is safe anytime for
    backup or review.
-   Keep `main` working and green: merge branches into `main` via a Pull
    Request (even when working solo) only after `npm test` passes and
    affected behavior is verified.
-   Never commit `.env`, secrets, `server/generated/`, `node_modules/`,
    `dist/`, or `*.db`.

------------------------------------------------------------------------

## 8. Final Code Review Checklist

Before reporting a change complete:

-   Is this the simplest implementation that delivers the required
    behavior and quality?
-   Does every new file, function, variable, type, interface, class,
    abstraction, dependency, configuration option, condition, and
    significant block of logic provide a tangible benefit? If not,
    remove it.
-   Could the same result be achieved with fewer files, fewer layers,
    fewer functions, fewer conditions, or more familiar syntax without
    compromising safety or behavior?
-   Did we introduce a pattern or abstraction because the requirement
    needs it, or merely because it looks architecturally sophisticated?
-   Can a human understand it quickly, top to bottom, without jumping
    across unnecessary layers?
-   Are there redundant validations, transformations, fallback paths,
    duplicate logic, or speculative extension points?
-   Did we preserve existing behavior, contracts, and unrelated code?
-   Did we fix root causes rather than adding a workaround?
-   Were relevant tests, type checks, and (for UI) light/dark/mobile
    checks actually run?
-   Are any assumptions or unverified checks stated explicitly?
-   Do affected docs (`docs/engineering/frontend.md`,
    `docs/product/prd.md`, `docs/product/roadmap.md`,
    `docs/engineering/backend.md`) still match the code?

Remove unnecessary complexity before finishing.

------------------------------------------------------------------------

## 9. Common AI-Agent Mistakes & Mandatory Self-Audit

AI agents routinely make predictable mistakes. Check every meaningful
change against this list **before** responding:

1.  **Silent scope creep:** modifying unrelated files, refactoring
    neighboring code, adding unapproved packages/features, or editing
    `main` directly instead of a feature branch.
2.  **Unverified assumptions & silent defaults:** guessing library
    options/versions/behavior instead of inspecting installed packages,
    leaving vendor telemetry enabled, assuming a library hashes tokens
    or enforces timeouts, or inventing requirements.
3.  **Oversized unreviewable diffs:** dumping hundreds of lines across
    many files at once. For real code on `main`/`server/`, keep each
    slice small (\~1--2 files, \~30--80 lines) so the owner can actually
    review it.
4.  **False confidence:** treating `tsc`, a passing build, or happy-path
    tests as proof that security, concurrency, or data preservation
    works. Never hide errors or weaken a test/guard just to make it
    green.
5.  **Security & data-loss shortcuts:** missing ownership checks
    (`userId === currentUser.id`), non-atomic read-then-write
    counters/limits, trusting client-supplied IDs/URLs/headers,
    swallowing errors (`catch {}`), hardcoding secrets, or logging
    tokens.
6.  **Symptom patches:** adding workarounds instead of fixing the root
    cause, or deleting existing workarounds without understanding why
    they existed.
7.  **Doc & state drift:** leaving `CLAUDE.md`,
    `docs/engineering/stack.md`, `backend.md`, or `backend.html`
    contradicting the actual code.
8.  **Complexity inflation:** introducing elaborate logic, unnecessary
    files, extra layers, single-use abstractions, excessive types,
    redundant validation, or long implementations when a simpler
    equivalent would preserve the same quality.
9.  **Codebase bloat:** adding helpers, utilities, configuration,
    dependencies, comments, or duplicated code that contributes little
    or nothing to the product or its engineering quality.

### Mandatory end-of-response Self-Audit (every meaningful change)

End every response that modifies code, config, dependencies, or docs
with a short, plain-English **Self-Audit** covering:

-   **What could go wrong / risks:** real failure modes, edge cases, or
    security tradeoffs not yet closed.
-   **Assumptions & changes made without asking:** call out every silent
    choice (or write `None`).
-   **Consequences if wrong:** what would break, security/data impact,
    and how to undo it.
-   **Verified vs. unverified:** exact commands/tests run (and which
    test fails if a key safety rule breaks) vs. what was not tested yet.
-   **Lines to eyeball:** the 1--2 highest-risk lines or settings the
    owner should inspect personally.
-   **Complexity removed or retained:** identify any unnecessary files,
    abstractions, logic, or code avoided/removed. If complexity was
    retained, briefly explain the concrete benefit it provides.
