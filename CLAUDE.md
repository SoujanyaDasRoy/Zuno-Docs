# Zuno Docs

Open-source, web-based document editor and workspace: Notion-style blocks plus word-processor-grade pages over one document, with live collaboration, offline editing and an asset library. Not a clone of Notion or Google Docs.

**Where it stands:** Phase 0. The front end runs and keeps documents only in the browser, but parts of it are dead or missing ([FRONTEND.md](FRONTEND.md)). There is no server yet, so no sign-in, sync or sharing. The backend is planned but not approved.

**Next step:** finish the front end, one part at a time, in the order of [FRONTEND.md](FRONTEND.md). The backend comes after it (decided 2026-12-25): the owner looks over [BACKEND.md](BACKEND.md), then lesson 1, saving the project with Git. Until that lesson this folder isn't a Git repository. It syncs with OneDrive, which can get in Git's way, so settle that first.

## Notes, and when to read them

| Note | When to read it |
|---|---|
| [PRD.md](PRD.md) | Before working on a feature: read its section (`§` numbers). It is the source of truth. If this file disagrees, the PRD wins; fix this file |
| [ROADMAP.md](ROADMAP.md) | Before starting anything new: its release, what to decide first, and when it counts as done |
| [FRONTEND.md](FRONTEND.md) | Before changing a screen: everything that is dead, stuck or missing, what it has to do instead, and the order. When a line is finished, change it to **Works** |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Before touching storage, sync, accounts or sharing. Only its "Decided" lines are decided |
| [BACKEND.md](BACKEND.md) | Before building a backend feature. It is long: read sections 1 to 8, then search for the feature's name. A proposal |
| [docs/backend-plan.html](docs/backend-plan.html) | To show the owner a feature as pictures they can play. BACKEND.md is the original: change it first, then the same words here |
| [STACK.md](STACK.md) | Before adding or choosing a tool. Only TypeScript, React and Framer Motion are decided; nothing else is chosen or ruled out. Section 11 lists what the app uses today |
| [MONETIZATION.md](MONETIZATION.md) | When a paid edition comes up. A proposal: don't build paid features, license checks or usage limits |

- In the PRD, "must", "should" and "required" are requirements. "Potential", "could" and "to consider" are candidates: confirm them before building.
- Build only what the current stage covers. If a request belongs to a later one, say so first.
- Never settle an open question silently in code. Ask, then record the answer in the note that asked it. Open questions are in PRD §25, under "Decide first" in the roadmap, in ARCHITECTURE section 9 and in BACKEND section 8. Examples: storage providers, sign-in providers, when Zuno says "saved", permission levels, ownership transfer, custom fonts, AGPL "3 only" or "or later".

## Working with the owner

- The owner is learning while Zuno gets built. Use plain words, explain a technical term the first time, and draw it when a picture says it better.
- Give a recommendation with every question, and ask the most important one first.
- **Build the backend together, one lesson at a time,** in the order of BACKEND section 7. Wait for the owner before starting the next one.
  1. Show what it does and why, with a picture, and agree on it.
  2. Build the smallest piece that does something they can see.
  3. Let them run it, change something and break it on purpose.
  4. Go over the new words together, then update "Next step" above.

## How to work

Adapted from [andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) (MIT). These favor caution over speed; use judgment on trivial tasks.

- **Think before coding.** State your assumptions. If a request has several readings, show them instead of picking one silently. If something is unclear, stop, name it and ask. If a simpler way exists, say so.
- **Simplicity first.** Write the least code that solves the problem: no unrequested features or options, and no abstractions for single-use code. If 200 lines could be 50, rewrite them.
- **Handle what really happens here.** Lost connections, sync conflicts, crashes mid-save and damaged imports always need handling. Errors that can't happen don't.
- **Surgical changes.** Every changed line traces to the request. Match the style around it. Remove what your own change left unused, and mention older dead code instead of deleting it.
- **Work toward a check.** Turn the task into something that can pass or fail. For a bug, first write a test that shows it. For several steps, give a short plan with a check for each, and keep going until they pass.

## Rules that must never break

Breaking one of these is a bug, whatever is being built.

**Data preservation (§14, §15, §24)**
- Never silently lose or overwrite user content. This outranks automatic conflict resolution.
- Edits save locally first and sync after reconnecting, with sync status visible.
- Merge automatically when safe. Otherwise keep both versions and let users compare, choose or combine them.
- Restoring an old version keeps the current one and the rest of the history.
- Deleted documents stay recoverable in the Recycle Bin for 30 days.

**Storage (§3.4)**
- Zuno never stores or hosts users' files, including assets and version history. They live on the user's device, in cloud storage the user connects, or on the user's own server.
- Content of a shared document may pass through a Zuno server while people use it, but is never stored there. Unshared documents never pass through it.
- Zuno's service may keep a storage key only for people who share, and that key must not reach their unshared documents.
- If a feature seems to need a Zuno-hosted copy of document content, stop and ask.
- Files can be changed, moved or deleted outside Zuno. Handle that without losing work.
- People can host Zuno themselves, so don't depend on a service that only one cloud vendor offers.

**Accounts, access and security (§3, §13, §16, §23.3)**
- The server checks every request for who may do what. Hiding a button protects nothing.
- Signing in with a provider is separate from granting access to that provider's storage.
- Each workspace has its own account, with its own settings and storage connections. Several accounts can be signed in at once and switched between.
- Guests (no account) can view shared documents, and comment only if the owner turns it on. They can never edit.
- Editor access on a folder applies to the documents and subfolders inside it. Other inheritance is undecided.
- Keep these apart: sharing permissions, read-only access, edit locks (document, section or block) and document passwords.
- Download, print and copy restrictions are deterrents. Never present them as guaranteed protection.
- The project's own keys and passwords go only in `.env`, which Git ignores: never in code, notes, tests, logs or anything the browser downloads.

**One document, two modes (§7)**
- Canvas and Paginated show the same document. Switching never duplicates it or discards content.
- Canvas is the default: an infinite, vertically flowing block document, *not* a free-position design canvas.
- The document model is structured rich content. Markdown is an input method and an optional source view, not the storage format.

**Organization (§5) and languages (§19)**
- A document has exactly one primary location. Tags, not multiple folders, organize across folders.
- Internal links produce backlinks.
- Right-to-left and mixed-direction text work everywhere text appears.

**Assets (§11)**
- Library assets exist independently of documents. Removing an image from a document doesn't delete the asset.
- Never silently change embedded metadata. Keep original and user-added metadata distinguishable.
- Show missing metadata as unavailable; never infer it. GPS and other sensitive fields respect access permissions.

**AI (§12)**
- Everything works with AI turned off.
- AI edits appear as suggestions the user can accept, reject or edit first. They never overwrite text directly.

**License (§22)**
- Zuno is AGPL-3.0. Don't merge outside code unless its author has signed the contributor license agreement.
- Check a library's license before adding it. Ask before using GPL, AGPL or a non-open-source license; it could rule out a commercial edition later.

## Quality bar (§18, §23, §24)

- **Simple first:** a new user can start writing without a tutorial. Advanced controls appear when needed; Canvas controls stay minimal.
- **Fast:** startup, typing and navigation stay responsive with long documents, large workspaces and large assets.
- **Accessible:** keyboard-only use, screen readers, adjustable text size, high contrast.
- **Every screen size:** mobile and tablet layouts are designed for touch, not squeezed desktop ones.
- **Both themes:** light and dark, in the look chosen in §20. Content comes before decoration.
- **Modular:** new features don't make the editor's core more complex.

## Out of scope

- Spreadsheet formulas and calculations: they belong to the separate Zuno Sheets (§8.6, §21). Tables and charts in documents are in scope.
- Task management beyond checklists (§8.3), document summarization (§12.5), and email notifications as an initial requirement (§13.7).
- Full editing of every listed file format. Say for each one: native editing, import and conversion, or attachment and preview (§10).

## Commands

Tested with Node.js 24.

- `npm install`: once, after a fresh copy.
- `npm run dev`: run the app at http://localhost:5280. The port is fixed because the browser keeps documents per address.
- `npm test`: check the types, then run every test. For one file: `node --test src/library/library.test.ts`.
- `npm run build`: make the version to publish, in `dist/`.

Before calling a change finished, run `npm test`. If it changes a screen, also look at that screen in both themes and at phone width.

## Where the code is

One app in `src`, split into modules. `.claude/rules/front-end.md` says what each module may use. It should load by itself when you open a file in `src`; if it didn't, read it before changing anything there.

Keep this file under 150 lines. A rule that matters for only one part of the code goes in `.claude/rules/`, with `paths` at the top.
