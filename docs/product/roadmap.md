# Zuno Docs Roadmap

**Status:** approved 2026-12-23. **Current stage:** Phase 0, finishing the front end first ([what works so far](#started-early-the-front-end), [what is left](../engineering/frontend.md)).

This splits [prd.md](prd.md) into releases. The PRD says *what* Zuno is; this file says *when* each part arrives. `§` numbers refer to PRD sections.

## Release order

| Version | Theme | What a user can newly do | Stage |
|---|---|---|---|
| Phase 0 | Decide and prove | Nothing yet: decisions and throwaway prototypes | Internal |
| **0.1** | Write | Write documents online or offline and keep them in storage they own | Private alpha |
| **0.2** | Organize and find | Run a large personal workspace and recover old versions | Public alpha |
| **0.3** | Rich content | Add images, tables, code, equations and diagrams | Public alpha |
| **0.4** | Pages | Turn the same document into a paged one and export PDF or DOCX | Public alpha |
| **0.5** | Collaborate | Share, edit together and comment | Beta |
| **0.6** | Control | Suggest changes, lock, protect and audit documents | Beta |
| **0.7** | Academic and technical | Write papers with citations, cross-references and charts | Beta |
| **0.8** | Files and storage | Bring in most file types and choose from more storage services | Beta |
| **1.0** | Stable | Rely on Zuno for everyday work | Stable |
| 1.1 | AI assistant | Get optional writing help | Stable |
| 1.2 | Extensions and API | Build on Zuno | Stable |
| 1.3 | Zuno ecosystem | Use Zuno Sheets data and shared assets | Stable |

No dates: they depend on who is building and for how many hours a week.

### Why this order

- **Saving and syncing come first.** Offline editing, version history and live collaboration all rest on how a document is stored and merged. Retrofitting that means rewriting the editor and migrating everyone's documents.
- **Storage connections come first too.** Zuno hosts no files (§3.4), so without a place to save there is no product.
- **Rich content comes before pages.** Images and tables are the hard part of splitting a document into pages, so they need to exist first.
- **Pages come before sharing.** One document with two modes is what sets Zuno apart, and one person can benefit from it alone.
- **Suggestions come before AI.** AI edits must appear as suggestions (§12.4), so AI reuses that feature.
- **AI comes after 1.0.** This proves the product is complete without it (§1.2).

### Alternatives considered

- **Collaboration first (0.5 before 0.3 and 0.4):** better if the first users are teams. Permissions and security arrive before the editor is strong enough to attract those teams.
- **Pages first (0.4 right after 0.1):** reaches the main differentiator sooner. Page layout would need rework once images and tables arrive.

## Rules for every release

- It is useful on its own, not a half-finished step toward the next one.
- It works on desktop, tablet and mobile, in light and dark themes, by keyboard and with a screen reader.
- Documents from every earlier release still open with nothing missing.
- No known bug that loses user content. This blocks release, always.
- Decisions listed under "Decide first" are made and recorded in the PRD before building starts.
- New ideas go to a later version unless something of equal size moves out.

## Phase 0: Decide and prove

[backend.md](../engineering/backend.md) breaks every backend feature down in pictures and suggests an answer to most of the questions below. Nothing in it is decided yet.

**Decide first**
- Architecture: how the main parts work together, above all how shared documents reach other people. Options and open questions are in [architecture.md](../engineering/architecture.md).
- The rest of the tech stack. It can't depend on services that only one cloud vendor offers, because self-hosting is supported. On hold until the architecture is settled; [stack.md](../engineering/stack.md) holds the research so far.
- "AGPL version 3 only" or "or later" (§25 G), before the repository goes public.
- How one workspace holds several people (§25 D). Sharing, company sign-on and any per-user pricing depend on it.
- What Zuno's own service may keep (§25 B). Recommended: account details, storage connections and sharing permissions only, never document content.
- What happens when a file is changed, moved or deleted directly in the user's storage (§25 B).
- Saving (§25 C). Recommended: save locally on every change, sync in the background.

**Decided 2026-12-23**
- Zuno hosts no files; users keep them on their device, in connected cloud storage or on their own server (§3.4).
- Self-hosting is supported (§22).
- One account per workspace, with several signed in at once and switchable (§3.1).
- Multiple languages and right-to-left text from the first release (§19).

**Decided 2026-12-24**
- Shared documents may pass through a Zuno server in readable form but are never stored there; unshared ones don't pass through it (§3.4).
- Zuno may keep a storage key for people who share, which must not reach their unshared documents (§3.4).
- AGPL-3.0 license (§22). Add the license file before the repository goes public.
- Contributor license agreement (§22). Its text must be ready before accepting any outside code.
- Guests can view, and comment if the owner allows it. Editing requires an account (§3.3).

**Decided 2026-12-25**
- How the app looks in light and dark, including dark document pages in the dark theme (§20).
- The front end is built with TypeScript and React, and things move with Framer Motion ([stack.md](../engineering/stack.md)).
- Zuno is one app, split into modules ([architecture.md](../engineering/architecture.md), section 11).
- The front end is built now, before the rest of Phase 0 is finished.
- The front end gets finished first, with no dead button, page or setting. The backend comes after it ([frontend.md](../engineering/frontend.md)).

**Decided 2026-12-28 / 2026-12-29**
- Sign-in (`0.1`): Google, GitHub, and Discord internally (`better-auth`, identity scopes only).
- Frontend hosting (`0.1`): **Cloudflare Pages** (`$0`, unlimited static traffic, no credit card, sponsors/donations allowed).
- Storage (`§25 B`, `DEC-20261229-02`): **S3-compatible object storage** (Cloudflare R2, AWS S3, Google Cloud Storage S3-interop, MinIO, Backblaze B2) + **Dropbox (`app_folder`)** + **Local/NAS Folder Picker** in `0.1` alongside browser IndexedDB; **self-hosted Docker `server/files`** in `0.2`; **Nextcloud / WebDAV** in `0.8`; **Google Drive (`drive.file`)** publicly once community support funds a verified domain *(Testing mode for ≤100 testers meanwhile)*. OneDrive, Box, Apple iCloud Drive, and Proton Drive are excluded.

**Prototype, then throw away**
1. Two devices edit one document offline, then sync through ordinary cloud storage with no Zuno server holding the file, and no text is lost. This is the riskiest part of the plan.
2. One document shown as Canvas and as pages, including a table that spans two pages.
3. A very long document that still types smoothly, on a mid-range phone too.
4. A storage key that opens a shared document while its owner is offline, but can't open the same person's unshared ones (§3.4). Sharing arrives in 0.5, but this affects how 0.1 saves documents.

**Done when:** each decision is recorded, and each prototype either works or has changed the plan.

### Started early: the front end

Built 2026-12-25 at your request. It follows the approved screens, which belong to releases 0.1 to 0.5, so it has pieces of all five and finishes none of them. Documents are kept only in the browser it runs in.

| Release | Works now | Still missing |
|---|---|---|
| **0.1** | Writing on the Canvas, the / menu, Markdown shortcuts, moving and converting blocks, folders inside folders, right-to-left text, saving at every change, old versions, Recycle Bin, light and dark, phone and tablet layouts, opening and downloading Markdown | Signing in, choosing where documents live, sync between devices, opening Zuno without a connection |
| **0.2** | Tags, stars, recents, a sidebar of your own, search with filters and commands, version history, links and backlinks, pages inside pages, descriptions and facts of your own, your own templates, text size and high contrast | Several accounts, documents on your own server |
| **0.3** | Pictures you can resize, crop and replace, sound and video, files on a card, an asset library, tables with joined and coloured cells, coloured code in many languages, equations, writing in the Markdown source | Diagrams |
| **0.4** | Switching between Canvas and Pages, paper size and margins, headers, footers and page numbers, page breaks, text and tables that continue on the next page, text beside a picture, fonts, sizes, colours and line spacing, outline, table of contents, printing and PDF, Word files and web pages in and out | New sections with their own page setup |
| **0.5** | Comments with replies, for one person | Everything else. The Share window only shows how it will look |

Buttons for missing features are already in place where the approved design has them, and say that the feature isn't built yet. [frontend.md](../engineering/frontend.md) lists every one, and the order in which they get finished. That takes screens from releases 0.1 to 0.6 forward, but a release only counts as finished when its backend works too.

**Temporary choices.** The app needed an answer to these questions, but none of them is decided. Phase 0 can change each one.

- **Saving:** at every change, on this device. This is the approach recommended above.
- **Two tabs changing one document:** joined when different parts changed. Otherwise both versions are kept as separate documents.
- **Pictures on other websites:** stay there. If that site removes one, it disappears from the document.

**What this means for the prototypes:** 1 and 4 are untouched and still come first for anything about storage or sharing. The app now answers 2, with a table that spans two pages. For 3, a 100-page document types smoothly on a computer; a real phone still has to be tried ([stack.md](../engineering/stack.md), section 11).

## 0.1: Write

- Sign in with one provider (§3.2).
- Choose where documents live: on this device (IndexedDB or local/NAS folder), in S3-compatible object storage (Cloudflare R2, AWS S3, GCS, MinIO, Backblaze B2), or in Dropbox `app_folder` (§3.4). Warn clearly that documents kept only in the browser are lost if its data is cleared.
- Canvas editor: headings, paragraphs, lists, task lists, basic code blocks, links and core formatting (§7.2, §7.5, §8.3).
- Slash menu, Markdown typing shortcuts, and dragging, nesting and converting blocks (§7.1, §7.6, §7.7).
- Create a blank document or one from Markdown (§4.5). Export Markdown, so alpha users can always take their work out.
- Sidebar with nested folders; one primary location per document (§4.1, §5.1, §5.2).
- Right-to-left and mixed-direction text (§19).
- Local saving, offline editing, automatic sync through the user's storage and visible sync status (§14.1). Documents kept only on one device don't sync.
- When one person's devices conflict and can't merge safely, both versions are kept (§14.2).
- Recycle Bin with 30-day recovery (§17.1).
- Light and dark themes, responsive layout and basic touch editing (§18.1, §18.2, §20).
- Version snapshots recorded in the background, so history exists when 0.2 displays it.

**Not yet:** images, tables, search, sharing.

**Done when:** a new user writes a document without help; closing the browser mid-sentence loses nothing already typed; editing offline on two devices keeps both sets of changes; and disconnecting storage, or deleting a file there, never destroys work without warning.

## 0.2: Organize and find

**Decide first:** saved search filters or not (§25 E).

- Store documents on the user's own server (§3.4).
- Stay signed in to several accounts and switch between them (§3.1).
- Pages inside pages, tags, starred documents, recents and custom sidebar sections (§4.2, §4.3, §4.4, §5.1, §5.3).
- Links between documents, with backlinks (§5.5).
- Global search, with an index kept on the user's device, over titles, content, tags, folders and properties, with combinable filters (§6.1, §6.2).
- Command palette (§6.3).
- Document properties, including custom ones (§17.3).
- Version history: view, compare and restore (§15).
- Personal templates (§17.2).
- Adjustable text size and high-contrast mode (§18.4).

**Done when:** a user finds any document in a workspace of several thousand within seconds, and restoring an old version keeps the newer one.

## 0.3: Rich content

**Decided 2026-12-26:** a copy of a document uses the same files as the original (§25 C).

- Images with resizing and captions; embedded audio and video (§8.5).
- Tables, including merged cells. Pasted spreadsheet data becomes a table (§8.6, §8.7).
- Code highlighting and language selection (§8.1).
- Inline and block equations in LaTeX (§8.2).
- Diagrams from Mermaid source, with preview (§8.4).
- Markdown source view (§7.1).
- Basic asset library: browse, search, preview and reuse (§11.1, §11.2, §11.5).

**Done when:** a technical document using every block type survives reload, sync, offline editing and version restore, and removing an image from a document leaves it in the library.

## 0.4: Pages

**Decide first:** custom font uploads (§25 A). Decided 2026-12-26: how formatting works in both modes, and that printed pages are always white (§25 F).

- Paginated mode, and switching at any time without losing content (§7.3, §7.4).
- Automatic pagination, page and section breaks, margins, headers, footers and page numbers (§7.3, §9).
- Detailed typography and the font library (§7.5, §19).
- Image cropping, text wrapping and positioning (§8.5).
- Outline and automatic table of contents (§9).
- PDF export and printing; DOCX import and export (§10.1, §10.7).

**Done when:** switching modes back and forth repeatedly leaves a complex document unchanged, and a set of real DOCX files imports and exports with its structure intact.

## 0.5: Collaborate

**Decide first:** permission levels, which permissions folders pass down, what happens when access is revoked, and ownership transfer (§25 D). Also how live editing and shared links reach a document in the owner's storage, including when that storage is unreachable (§25 B).

- Share documents and folders by invitation or link; guest viewing, and guest commenting when the owner allows it (§3.3, §13.1, §13.2, §13.3).
- Live co-editing with names, pictures and cursors (§13.4).
- Threaded comments (§13.5).
- In-app notifications for invitations, access changes and mentions (§13.7).
- Conflict review between people: compare, choose, combine and discuss (§14.2).
- Recycle Bin behavior for shared documents and folders (§17.1).
- Search filter by author (§6.2).
- Access events recorded from now on, for display in 0.6 (§16.4).

**Done when:** several people edit one document at once, one of them offline, with nobody's work lost; and an independent review finds no way to reach a document without permission.

## 0.6: Control

**Decide first:** how password protection works (§16.2). The file sits in storage Zuno doesn't control, so a password only protects it if the file itself is encrypted.

- Suggestion mode with accept and reject (§13.6).
- Locking for documents, sections and blocks (§16.1).
- Document passwords (§16.2).
- Download, print and copy restrictions, described honestly as deterrents (§16.3).
- Access history (§16.4).
- Shared team templates (§17.2).

**Done when:** locks hold during live editing and after offline edits sync, and the interface says plainly that anyone who can open the stored file directly can bypass locks and copy restrictions.

## 0.7: Academic and technical

- Footnotes, endnotes, citations, bibliographies and cross-references (§9).
- APA, MLA, Chicago and IEEE styles (§9).
- Visual equation editor (§8.2) and visual diagram builder (§8.4).
- Charts from pasted or CSV data (§8.7).
- TEX and BIB import (§10.6).

**Done when:** a full research paper can be written, renumbered by moving sections, and exported to PDF and DOCX with its references correct.

## 0.8: Files and storage

**Decide first:** how Zuno permissions map to connected storage permissions, and whether files Zuno didn't create are indexed (§25 B, §25 E).

- Remaining document formats (§10.1), and import or preview for the other file types (§10.2 to §10.6). Publish a table saying which formats can be edited, imported or only previewed.
- **Nextcloud / WebDAV** open-protocol storage connectors (and **Google Drive `drive.file`** once verified domain funding unlocks public OAuth), always connected separately from sign-in (§3.1, §3.2, §3.4).
- Search and filtering across connected storage (§6.1, §6.2).
- Asset metadata: view, edit and protect (§11.3, §11.4).
- More sign-in providers (§3.2).

**Done when:** every listed format does what the published table says, and a workspace can move from one storage service to another with nothing lost.

## 1.0: Stable

No major new features. This release earns trust.

- Customizable toolbars, shortcuts and layout (§18.3).
- Speed targets met for long documents, large workspaces and large libraries (§23.1, §23.4).
- Security and accessibility audits, with findings fixed (§18.4, §23.3).
- Backup and restore tested on real data (§23.2).
- Self-hosting guide, contribution guidelines and community governance (§22).

**Done when:** all ten success criteria in §26 are met.

## After 1.0

- **1.1 AI assistant (§12):** writing actions on selected text, assistant panel, translation. Off means fully off. Every edit arrives as a suggestion.
- **1.2 Extensions and API (§22):** public API, extension system, third-party integrations. Decide the extension design and API scope first (§25 G).
- **1.3 Zuno ecosystem (§21):** embed and link Zuno Sheets content, share assets between products. Depends on Zuno Sheets existing.
- **Enterprise edition (proposed, no version yet):** paid tools for organizations, described in [monetization.md](monetization.md). Start only after its demand test passes.

**Unscheduled:** tree-based organization, until its meaning is settled (§5.4); document summarization (§12.5); activity digests and email notifications (§13.7).
