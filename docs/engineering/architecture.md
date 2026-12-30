# Architecture options for Zuno Docs

**Status:** under discussion. Researched 2026-12-24.

**Decided 2026-12-24:** readable content may pass through a Zuno server for documents the owner chooses to share, and is never stored there. This allows Model C in section 3 for shared documents. Unshared documents don't pass through Zuno's servers.

**Decided 2026-12-24:** for people who share, Zuno may keep a key to their storage, so shared documents open while they are offline. The key must not reach their unshared documents.

**Decided 2026-12-24:** guests without an account can view shared documents, and comment if the owner turns that on. Editing requires an account.

**Decided 2026-12-25:** Zuno is one app, split into modules with rules about what each may use. The server that comes later is one program too. You asked me to choose; section 11 has the reasons.

**Decided 2026-12-28 (`DEC-20261228-04`, `2026-12-28T18:53:28+05:30`):**
- **Status:** Approved *(clarifies guest sharing alongside offline-first sync)*
- **Context:** Keeping guest access for people without a cloud storage account ([prd.md](../product/prd.md) §3.3) while adopting an offline-first, user-owned storage architecture ([offline-first-handoff.md](offline-first-handoff.md)).
- **Decision:** Keep guest **view** and optional **comment** access (no cloud account required) via a **transient Subduction WebSocket relay** hosted on Zuno's own Hono server.
- **Reasoning:** Preserves `prd.md` §3.3 without forcing guests onto S3 buckets, Dropbox, or Google Drive, and keeps self-hosting to a single server program.
- **Consequences:** The relay holds shared document data in **RAM only** while active — it is never the authoritative document store or a persistent disk copy. Plaintext passes through relay memory until an audited end-to-end encryption layer (e.g. future Keyhive) is ready. Unshared documents never pass through the relay.

**Decided 2026-12-29 (`DEC-20261229-03`, `2026-12-29T13:38:12+05:30`):**
- **Status:** Approved *(you asked for the pages and for the account in the corner; the addresses are Claude's choice, and can change until launch)*
- **Context:** Zuno opened straight into the app. Nothing said what it is, and there was no way to sign in. The app can't be the page that explains Zuno: it needs JavaScript, and what it shows is private.
- **Decision:** Four pages at one web address: `/` says what Zuno is, `/sign-in/` and `/sign-up/` let people in, and the app moves from `/` to `/app/`. The home page is plain HTML and CSS. Signing in only says who you are; it moves no documents. The corner at the bottom left shows the account's name, email and picture.
- **Reasoning:** Search engines and slow phones get a finished page at once. Browsers keep saved documents per web address, not per page, so moving to `/app/` loses nothing, and old links are sent on.
- **Alternatives:** Next.js for everything: a rewrite, while the documents are in the browser, where a server can't see them. The app on an address of its own, such as `app.…`: browsers would treat it as another site, and the documents saved so far would seem gone.
- **Consequences:** Choose the web address before launch, because changing it later leaves people's documents at the old one. Zuno's server has to answer at that same address, under `/api`. The browser loads an account's picture from Google, GitHub or Discord. Whether people may write without an account was answered later the same day (`DEC-20261229-05`).

**Decided 2026-12-29 (`DEC-20261229-05`, `2026-12-29T18:39:48+05:30`):**
- **Status:** Approved *(you asked for it: "when will they sign in?", and a clean start without made-up content. How the door behaves is Claude's choice)*
- **Context:** The app opened for anyone, and offered a workspace full of examples. So nobody had a reason to make an account, and the first thing people saw wasn't theirs.
- **Decision:** `/app/` opens only for someone who is signed in. A new visitor goes to `/sign-up/`. Someone who signed out sees how many documents wait in this browser, and can still download them. Everyone starts empty, with a short tour. Examples from before today went to the Recycle Bin once, with Undo.
- **Reasoning:** It follows [prd.md](../product/prd.md) §3.1 (each workspace has an account). Documents still never leave the browser.
- **Alternatives:** Writing first and an account later: fewer steps, but you turned it down. Hiding the documents of a signed-out person without a way to download them: they could be locked out of their own words if the server were gone.
- **Consequences:** Without Zuno's server nobody new gets in, so putting only the pages online (part A in [frontend.md](frontend.md#putting-zuno-online)) shows just the home page. Someone who signed in before still gets in without internet, because the browser remembers the account. Each time the app loads, its tab comes back into view or the internet returns, it asks the server again (added 2026-12-30), so signing out on another device closes open tabs too. The door closes the screens; it does not encrypt what the browser holds. Still open: two people who sign in on the same browser see the same documents. That belongs to the storage design.

**Decided 2026-12-29 (`DEC-20261229-06`, `2026-12-29T18:39:48+05:30`):**
- **Status:** Approved *(you asked for the new layout, movement, a theme switch, and the legal pages. Their wording is a draft by Claude, not legal advice)*
- **Context:** The home page had too much text, no visible way to sign in and no proper footer.
- **Decision:** The home page follows the layout of an ordinary product website and plays a short recording of the real app. A small script (`src/site/home.ts`) adds movement and the theme switch; without it the page is still complete. `/privacy/` and `/terms/` are two more plain pages. This replaces "The home page is plain HTML and CSS" in `DEC-20261229-03`. *(How the page is built is superseded by `DEC-20261230-01`.)*
- **Alternatives:** Building the page in React: slower to open, and empty without JavaScript.
- **Consequences:** The recordings show the app as it looked on 2026-12-29, so they need to be made again when it changes much. Before launch, both legal pages need the name and contact address of whoever runs Zuno, and someone who knows the law should read them.

**Decided 2026-12-30 (`DEC-20261230-01`, `2026-12-30T08:27:52+05:30`):**
- **Status:** Approved *(you asked for the landing page in React and TypeScript. Writing it into the HTML while building is Claude's choice)*
- **Context:** The home page was plain HTML with a small script, while the rest of Zuno is React. Icons, the theme switch and the walking sheet existed twice.
- **Decision:** The home page, and the bar and footer of `/privacy/` and `/terms/`, are React components in `src/site`. The build writes their finished HTML into the pages, and React then takes over in the browser. This supersedes how `DEC-20261229-06` builds the page, not how it looks.
- **Reasoning:** One way to build every screen, and one copy of each shared part. The words still arrive at once, for search engines and for people without scripts.
- **Alternatives:** Plain HTML: lighter, but two ways of working. React only in the browser: an empty page until it has loaded. Next.js: does the same, but means moving the whole app.
- **Consequences:** The page loads more code: about 110 kB zipped. What it shows first can't depend on the browser.

## Offline-First Sync Direction (2026-12-28 — Proposed, Gated by POC 0–4)

Detailed research lives in [offline-first-handoff.md](offline-first-handoff.md) and exact package compatibility in [stack.md](stack.md). **No CRDT code is installed yet** (`package-lock.json` contains zero `yjs`, `hocuspocus`, `automerge`, or `rxdb` packages; earlier Yjs/Hocuspocus mentions were markdown proposals only).

- **Working direction (`Proposed`, gated):** Retain **Tiptap 3** (`src/editor/`), **Node `node --test`**, and **Hono + PostgreSQL + Prisma** (front-desk metadata only). Evaluate **Automerge 3.6 + Repo 3.0 + Subduction 3.0** as the single CRDT engine — **never combine Yjs and Automerge**.
- **Storage vs. transport (two-transport design, POC 4):** Use Subduction's IndexedDB adapter for local collaborative document persistence, *not* a cloud folder (never treat S3/Dropbox/Drive/WebDAV as a transactional Subduction `StorageAdapter`). Sync uses **two distinct transports**:
  1. **Live/online peers & guests (`DEC-20261228-04`):** `SubductionBackend` + `WebSocketNetworkAdapter` via Zuno's transient Hono relay (RAM only, never authoritative/persistent storage).
  2. **True async offline cloud folders (`DEC-20261229-02` — S3-compatible buckets [R2, AWS S3, GCS, MinIO, Backblaze B2] & Dropbox `app_folder` in `0.1`; Nextcloud/WebDAV in `0.8`; Google Drive `drive.file` once domain-verified):** an **immutable, SHA-256-verified Automerge change-envelope mailbox** (`schemaVersion: 1`, `docId`, `msgId`, `sha256`, `changeBase64` via `A.getAllChanges`/`A.applyChanges`). `rxdb` Drive/OneDrive replication plugins are **Rejected** for multi-account shared-folder sync (beta, single-account oriented, revision/timestamp conflict handling).
- **Reuse vs. custom build:** Reuse existing CRDT, diff (`prosemirror-changeset` already installed at `2.5.0`), schema/validation (`Zod`), provider APIs, and test tooling (`fast-check`, Playwright, MSW). Zuno builds only: (1) versioned schema & Tiptap `SchemaAdapter`, (2) cloud mailbox transport bridge, (3) semantic conflict classifier & review bridge, (4) author-to-range attribution mapping, (5) permission/revocation UX, and (6) `fast-check` domain fault tests.
- **`Doc` field classification (`Decision D`, from `src/library/types.ts` — `Proposed`):**
  - *Collaborative Automerge doc:* `body`, `title`, `comments[]`, `about`, `facts[]`, `paper`, `heads`.
  - *Shared library metadata (decide: library doc vs. DB):* `folder`, `parent`, `tags`, `template`, `from`, `binned`, `author`, `created`.
  - *Personal / device-local (outside Automerge):* `opened`, `view`, `star`.
  - *Derived / replaced:* `rev`, `edited`, `by`.
  - *Separate binary/asset store (never inside CRDT text):* `pictures` blobs and asset `notes`.
- **POC gates before adoption:** **POC 0** (`poc/automerge-editor`, **PASS with caution**: zero duplicate PM packages, WASM OK in Node 24 & Vite 8; `subduction@3.0.0` pulls pre-release `0.29.0-automerge-repo-niceties.3`) → **POC 1 + 1b** (`poc/automerge-editor`, `b1ab4f0` + `c025368`, **PASS with adapter fixes**: 3 upstream `@automerge/prosemirror@0.3.0` bugs fixed in `poc/automerge-adapter-fix.test.ts`, 2/2 passed) → **POC 2** (`poc/track-changes`, `295c854`, **REJECT `@manuscripts/track-changes-plugin@2.4.0`**, **PASS** with `prosemirror-changeset@2.5.0` + Automerge 3.6 hex `author` IDs) → **POC 3** (`poc/conflict-review`, `9e25d7b`, **PASS**, 5/5 passed) → **POC 4** (`poc/cloud-transport`, `019a014`, **PASS — simulated folder**, 4/4 passed; **RxDB Drive/OneDrive Rejected** for multi-account sync) → **POC 5** (Keyhive alpha isolation, deferred) → **POC 6** (`poc/fault-tests`, `7ffd1f6`, **PASS — Node `fast-check@5.0.1`**, 8/8 passed across 500 random docs + 500 chaotic cloud-sync runs + 300 conflict runs + 200 splice runs; **5 concrete production requirements surfaced**: (1) adjacent `bulletList`/`taskList` blocks merge into one list wrapper on span round-trip — zero items lost; (2) table IDs must be actor/UUID-prefixed, never sequential `t1`/`t2`; (3) same-cell edits need per-cell Automerge rich text or `getConflicts` surfacing, not wholesale `cell.content` replacement; (4) block text must use `A.splice`/rich text, never whole-string assignment, and `authorsSince` must scan change `actor` → Zuno `author` for multi-author branches; (5) revocation status must be tracked per flush, not left sticky on `'paused-revoked'`). **Still untested before production adoption:** browser `IndexedDBStorageAdapter`, Playwright multi-context offline UI, browser S3 CORS + `aws4fetch` signing, and real Dropbox / WebDAV / Google Drive OAuth + quotas.

Everything else is open. [backend.md](backend.md) shows in pictures how all of it could work, feature by feature, and suggests an answer to each question in section 9. None of those answers is decided unless marked **Decided**.

*Architecture* means the main parts of Zuno, what each one is responsible for, and how they work together. It says nothing about which programming tools to use; that question is on hold, apart from the front end ([stack.md](stack.md)).

How to read this:

- Statements with a link come from that source. "Decided" means you decided it, in [prd.md](../product/prd.md).
- **My reading** marks my own reasoning, which you can disagree with.
- Section 9 lists the questions for you, in the order I suggest taking them.

## 1. What is already fixed

| Decided or required | What it forces |
|---|---|
| Zuno never stores users' files (§3.4) | The main copy lives somewhere Zuno doesn't control |
| Files live on the device, in connected cloud storage or on the user's server (§3.4) | Zuno must work with several kinds of storage that behave differently |
| Editing works offline (§14) | Every device needs its own full working copy |
| Nothing is silently lost (§14.2) | Zuno needs a merging method and a way to keep both versions |
| People edit together live (§13.4) | Changes must reach others within about a second |
| Guests without an account can open shared documents (§3.3) | Someone with no access to the owner's storage must still get the content |
| Zuno can be self-hosted (§22) | Every part Zuno runs must also be able to run elsewhere |

**The central tension:** the last few rows want a server in the middle, and the first row limits what that server may hold. Most of this document is about that.

## 2. Parts every design needs

```
  Your device                        Outside your device
 ┌──────────────────────┐
 │ Editor               │        ┌──────────────────────┐
 │ Document rules       │        │ Storage you chose    │
 │ Working copy         │ <────> │ documents, images,   │
 │ Search               │        │ version history      │
 │ Sync                 │        └──────────────────────┘
 └──────────────────────┘
      ^          ^               ┌──────────────────────┐
      │          └─────────────> │ Account service      │
      │                          │ who you are          │
      v                          └──────────────────────┘
 ┌──────────────────────┐
 │ Sharing path         │ <────> Other people's devices
 │ (section 3)          │
 └──────────────────────┘
```

**My reading:** for one person working alone, the sharing path isn't needed. Their device talks straight to their storage, and Zuno's servers never touch the content. The open question is how *other people* get in.

## 3. The main question: how do shared documents reach other people?

### Model A: storage only

Everyone reads and writes the same place in the owner's cloud storage. Zuno runs no sharing service.

- **Example:** the note app Joplin syncs through [a server such as Nextcloud or WebDAV](https://joplinapp.org/help/dev/spec/sync). It uploads changes within seconds but [checks for others' changes every few minutes](https://joplinapp.org/help/apps/conflict).
- **Good:** the simplest and most private. It keeps working if Zuno disappears.
- **Bad:** no live editing. Everyone needs an account with the owner's storage service.

### Model B: storage plus a blind messenger

The document stays in storage. While people are editing, their changes also pass through a Zuno service, scrambled so that Zuno can't read them.

- **Example:** draw.io does this for diagrams in Google Drive and OneDrive. Changes are [encrypted in the browser and held in memory for at most 5 minutes](https://www.drawio.com/trust/privacy-attestation/), and draw.io doesn't have the keys. Excalidraw also [relays encrypted messages](https://plus.excalidraw.com/blog/building-excalidraw-p2p-collaboration-feature) through a server that can't read them.
- **Good:** live editing, and Zuno never sees content.
- **Bad:** Zuno can't check what it can't read, so finer rules such as comment-only or locked sections rely on each person's app behaving honestly. If nobody else is online, a guest needs another way to get the document.

### Model C: storage plus a trusted go-between

The owner lets Zuno's service open their shared documents. Other people connect to Zuno, which reads and writes the owner's storage for them.

- **Example:** Microsoft's web Office works in a similar shape with other companies' storage. The [storage side keeps the file and decides who may do what](https://learn.microsoft.com/en-us/microsoft-365/cloud-storage-partner-program/rest/concepts), and the editor works through it.
- **Good:** fits the PRD's sharing features best. Guests need nothing, the owner can be offline, and roles are enforced in one place.
- **Bad:** Zuno handles readable content while people work and holds a key to the owner's storage. A break-in could expose shared documents. Privacy becomes a promise, not something the design guarantees.

### Model D: the owner's own server

A person or company runs Zuno's sharing service themselves. It can also store the documents.

- **Example:** Relay, an add-on for Obsidian, lets teams [run the document server themselves](https://docs.relay.md/how-relay-works/what-relay-can-see/) while Relay handles sign-in and permissions. Relay sees some details, such as folder names, but not the notes. Actual Budget keeps everything on [the device and a server the user chooses](https://actualbudget.org/docs/getting-started/sync/).
- **Good:** full features and full privacy.
- **Bad:** most people won't run a server.

### Compared with the PRD

"Partly" is explained above or below the table.

| Need | A: storage only | B: blind messenger | C: go-between | D: own server |
|---|---|---|---|---|
| Live editing | No | Yes | Yes | Yes |
| Guest without any account | Partly | Partly | Yes | Yes |
| Opens while the owner is offline | Yes | Yes, with storage access | Yes | Yes |
| Collaborators can use different storage services | No | Partly | Yes | Yes |
| Comment-only, locks and similar rules enforced | No | No | Yes | Yes |
| Complete access history | No | Partly | Mostly | Mostly |
| Zuno can't read shared content | Yes | Yes | **No** | Yes |
| Sharing survives Zuno being down | Yes | Saving does, live editing doesn't | No | Depends on its setup |
| What Zuno must run | Least | Little | Most | Least |

- **Guests in A and B** depend on the storage service offering public links. Anyone with such a link may be able to open the file without going through Zuno.
- **Access history in C and D** misses anyone who opens the file directly in the storage service.

### Two shapes that don't stand alone

- **Direct connections between devices.** Someone must be online for anyone else to get the document, and many networks block it. One [vendor estimates](https://www.forasoft.com/learn/video-streaming/articles-streaming/turn-bandwidth-calculator) that 15 to 25 percent of connections need a server anyway.
- **Zuno storing scrambled copies.** [CryptPad](https://docs.cryptpad.org/en/user_guide/security.html) and [Anytype](https://sync.any.org/access-control/) work this way, and it solves many problems. It is still Zuno storing users' files, which you ruled out. I list it only so you know it exists.

### These can be combined

**My reading:** personal documents can use A in every case. The real choice is what happens once a document is shared: B, C or a choice between them, with D available to anyone who runs a server. Offering two models means building and testing two.

## 4. A warning from another product

MindMup kept users' maps in Google Drive and relied on a Google service for live editing. [Google shut that service down](https://workspaceupdates.googleblog.com/2017/11/committed-to-storage-apis-retiring.html), and MindMup [moved collaboration to its own servers](https://www.mindmup.com/help/news/drive-integration-changes/).

**My reading:** treat each storage service as a plain place to keep files. If Zuno depends on one service's special features, that company can break it.

## 5. What storage services allow

| Topic | What I found | Why it matters |
|---|---|---|
| Google Drive, limited access | Granted [per user and per file](https://discuss.google.dev/t/google-drive-sheets-api-with-drive-file-scope-on-shared-folder-files/402266), according to a Google developer forum answer. Sharing a folder doesn't let Zuno see new files in it for the other person | A and B may not work on shared Drive folders without wider access |
| Google Drive, wide access | If content passes through a server, needs a [security assessment every year](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) by an approved company | Cost and delay |
| Being told about changes | [Google](https://developers.google.com/workspace/drive/api/guides/push) and [Microsoft](https://learn.microsoft.com/en-us/graph/change-notifications-delivery-webhooks) send notices only to a public server. [Dropbox](https://dropbox.tech/developers/low-latency-notification-of-dropbox-file-changes) lets an app wait for changes | Without a server, Zuno must keep checking, which is slower |
| Preventing accidental overwrites | [Amazon S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html) and [Dropbox](https://dropbox.github.io/dropbox-sdk-js/global.html) can refuse a save if the file changed meanwhile. For Google Drive, I found only an [open question](https://discuss.google.dev/t/drive-api-v3-supported-if-match-contract-for-media-only-file-replacement/410305) | Zuno can't rely on the storage service to stop overwrites |
| Folder permissions | In Google Drive they [pass down and can't normally be reduced](https://developers.google.com/workspace/drive/api/guides/manage-sharing) on an item inside | Zuno's folder rules may not match the storage service's |
| A user's own Nextcloud | Websites on another address [are blocked by default](https://github.com/nextcloud/server/issues/3131); a fix is in review | "Connect my server" may need a setup step or a Zuno component on that server |
| Servers on a home network | Chrome [asks permission](https://developer.chrome.com/blog/local-network-access) before a website may connect to one | An extra step for home users |

**My reading of the first row:** in Model C, Zuno acts with the *owner's* access, so files that collaborators add would be created by the owner's connection and should stay visible to it. That needs testing.

## 6. How a document is stored

| Option | Good | Bad |
|---|---|---|
| **One file per document,** replaced on each save | Easy to move, copy and back up | Two devices saving at once can overwrite each other, unless Zuno detects it |
| **A folder per document,** where each device [writes only its own files](https://tonsky.me/blog/crdt-filesync/) | No two devices ever touch the same file | Many small files, easy to damage by hand, and affected most by Google's per-file limit |
| **An ordinary file** (Word or Markdown) plus a Zuno file beside it | Opens in other apps | The ordinary format can't hold everything Zuno supports, and the two can drift apart |

Whichever is chosen, history has to be settled too. Keeping every change forever makes files grow. Trimming old changes makes it harder to merge a device that has been offline for months.

## 7. Merging offline edits

| Option | How it feels | Cost |
|---|---|---|
| **Keep both, user chooses** | Joplin [moves your version to a conflict folder](https://joplinapp.org/help/apps/conflict) when both sides changed | Simple and safe, but frequent interruptions |
| **Merge automatically** with a data format designed for it | Usually invisible | More complex. Splitting and moving blocks at the same time can still merge badly ([stack.md](stack.md), section 3) |
| **A server decides the order** | Smooth while online | Needs a server that reads content, so only C or D. Long offline work still needs one of the others |

PRD §14.2 asks for the second, falling back to the first. **My reading:** that combination is right, and what's left open is how Zuno detects an unsafe merge.

## 8. Where the PRD conflicts with itself or stays silent

1. **Access history (§16.4) against user-owned storage.** Zuno can't record someone opening a file directly in Google Drive. The history can only cover opens through Zuno.
2. **Revoking access.** Removing someone can't erase what their device already downloaded. The PRD doesn't say what happens to edits they made offline before learning they were removed. Researchers working on [access control without a central server](https://www.inkandswitch.com/keyhive/notebook/) treat this as a hard problem, and their code is [marked not ready for production](https://github.com/inkandswitch/keyhive).
3. **Passwords (§16.2).** To protect a file in someone else's storage, a password must scramble the file itself. Then a forgotten password can't be reset, and nothing without the password can search the document.
4. **Shared images (§11).** An image in the owner's library must also be readable by everyone the document is shared with, but not the rest of the library.
5. **Folders, tags, stars and recents.** The PRD doesn't say whether these live in the user's storage or in Zuno's account service. Document titles can be private information, so this is a privacy choice.
6. **Backlinks.** A shared document could reveal the title of a private one that links to it.
7. **Recycle Bin (§17.1).** Zuno promises 30 days, but someone can delete the file for good directly in their storage.
8. **Search (§6).** Searching document text on Zuno's servers would mean keeping copies of it. That points to searching on the device, which must first download everything it searches.
9. **Company documents (§25 D).** If a team's documents live in an employee's storage, they may be lost when that person leaves.
10. **Sign-in while offline.** Users need an account, but the PRD doesn't say how long Zuno works without reaching the account service, or what happens to their documents if Zuno closes down.

## 9. Questions to discuss, in order

Each answer narrows the next ones.

1. ~~May readable content pass through a Zuno server for documents the user chooses to share, if it is never stored?~~ **Yes, decided 2026-12-24.**
2. ~~May Zuno keep a key to the owner's storage, so shared documents open while the owner is offline?~~ **Yes, if it can't reach unshared documents. Decided 2026-12-24.** How to do that is open; see "The storage key" below.
3. **What counts as "stored"?** See "Never stored" below.
4. ~~What may a guest without an account do?~~ **View, and comment if the owner allows it. Decided 2026-12-24.** See "Guests" below.
5. **Where do folders, tags and titles live:** the user's storage or Zuno's account service?
6. **Should a document open in other apps,** or is a Zuno format with good export acceptable?
7. **Which rules must be impossible to bypass,** and which only need to discourage people?
8. **Whose storage holds a team's documents?**
9. **What should still work if Zuno's servers go away?**

### The storage key

For Zuno to open a shared document while its owner is offline, its service must keep a key to the owner's storage. That key may open more than the shared document.

Google's limited access covers [the files a person made with Zuno or picked for it](https://developers.google.com/workspace/drive/api/guides/api-specific-auth). **My reading:** a key kept for one shared document could therefore open every Zuno document in that Google Drive, including private ones. Zuno would promise not to open them, but a break-in could expose them.

| Option | Shared documents open when the owner is offline | If Zuno is broken into |
|---|---|---|
| **Keep a key only for people who share** | Yes | Shared documents, and possibly the owner's private Zuno documents, are exposed |
| **Keep that key, and reach private documents another way (chosen)** | Yes | Only shared documents should be exposed. Needs a second storage connection, or scrambled private documents. Neither has been tested |
| **Keep no key** | No. The owner must have Zuno open | Only documents open at that moment |

[stack.md](stack.md), section 4, suggested keeping the key only in the user's browser. That fits the last option but not the first two, so for shared documents the suggestion no longer applies.

**Two ways to protect private documents.** Neither is chosen, and both need testing:

| | How it works | Cost |
|---|---|---|
| **Two connections** | Shared and private documents use separate permissions from the storage service. Zuno's server gets only the shared one | Owners may have to approve access twice. Sharing a document may mean moving it. I haven't confirmed that each storage service keeps the two apart |
| **Scrambled private documents** | Private documents are encrypted on the device, so the key finds only unreadable files | Works with any storage service. Someone who loses their encryption key loses those documents, and the key must reach each of their devices safely |

**My suggestion, added 2026-12-25:** two connections. Zuno would register twice with each storage service: as "Zuno" for private documents and as "Zuno Sharing" for shared ones. [Google](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Microsoft](https://learn.microsoft.com/en-us/graph/onedrive-sharepoint-appfolder) and [Dropbox](https://www.dropbox.com/developers/reference/developer-guide) can each limit an app to its own files. The server would keep only the "Zuno Sharing" key, which then shouldn't open private documents. The cost: people approve a second time when they first share something, and sharing a document moves it. I found no official statement that Google treats two registrations as two separate apps, so prototype 4 in the [roadmap](../product/roadmap.md) has to show it.

### Never stored

Normally nothing needs to wait on Zuno's server: a change arrives, goes to everyone who has the document open, and is saved to the owner's storage. The question is what happens when that storage can't be reached for a while.

| Option | Good | Bad |
|---|---|---|
| **Memory only (proposed).** Content exists in the server's memory while someone has the document open, never on disk, in logs or in backups | A simple promise that can be checked in the open code | While storage is down, unsaved changes exist only on the devices of people who have the document open. A guest who closes the page and clears their browser loses an unsaved comment |
| **Short wait on disk.** Unsaved changes are scrambled and kept, for example for a day, until storage is back | Safer during a long outage | Zuno does hold user content for a time, which weakens "never stored" |

With either option, the app must say "saved" only after a change reaches the owner's storage. Until then it shows the change as waiting.

### Guests

A guest is someone who opens a shared document without a Zuno account. The PRD says accounts exist to [discourage spam and establish ownership](../product/prd.md) (§3.1), and that access history should name the user (§16.4). Zuno can't reliably name a guest.

| Option | Good | Bad |
|---|---|---|
| **View only** | Safest. Nothing anonymous enters a document | Reviewers must sign up to leave one comment |
| **View, and comment if the owner allows it (chosen)** | Easy feedback | Comments can come from anyone who has the link. Owners need a way to remove them |
| **View, comment and edit if the owner allows it** | Least friction. [CryptPad](https://cryptpad.org/) lets people collaborate without an account | Anyone with the link can change the document, and the history can't say who did |

## 10. What I couldn't confirm

- How Google Drive's limited access behaves with shared folders in practice. My source is a forum answer, not official documentation.
- Whether OneDrive can refuse a save when a file's content has changed. Its documentation shows this for file details such as names.
- How draw.io gives the encryption key to each participant.
- Real costs and speeds for any sharing model. None has been built or measured.

## 11. One app or many small ones?

**Decided 2026-12-25:** one app, split into modules. Programmers call this a *modular monolith*.

| Option | What it is | For Zuno |
|---|---|---|
| **One app, split into modules (chosen)** | One program to build and publish. Inside it, each part has its own folder and strict rules about what it may use | Simple to run, and each part can still change on its own |
| **One app without rules** | One program where any code may use any other | Quick to start. Later, a small change can break something far away |
| **Microservices** | Many small server programs that talk over a network | Useful when many teams release separately. Everyone who hosts Zuno themselves would have to run all of them |
| **Micro-frontends** | The same idea for screens: several small web apps joined into one | Heavier pages, and harder to keep one look |

**My reading:** Zuno is built by a very small team, has to be easy to self-host and does most of its work in the browser. Splitting it into separate programs would add work without solving a problem it has.

### The modules

```
                        app                         puts the screens together:
              (sidebar, theme, links)               the only one that knows them all
      │      │       │       │       │       │
     home  editor  assets  search  share  settings  one folder for each screen
      │      │       │       │       │       │
      └──────┴───────┴───┬───┴───────┴───────┘
                 ┌───────┴───────┐
              library            ui                 what every screen needs
           (documents,        (buttons,
            files, saving,     menus, icons,
            merging)           movement)
```

1. `library` and `ui` use no other module.
2. A screen uses only `library` and `ui`, never another screen.
3. Only `app` uses the screens.
4. `site` stands apart: the look of the public home page, and the page to sign in or make an account. It uses only `library` and `ui`, and no module uses it.

[A test](../../src/modules.test.ts) checks these rules whenever `npm test` runs, so the parts can't grow together by accident.

**What this gives us:**

- **Storage can change without rebuilding the screens.** Only [disk.ts](../../src/library/disk.ts) reads and writes saved documents. Google Drive or a person's own server would be added next to it, and the screens would need little more than new wording where they now say "in this browser".
- **The editor stays apart**, as PRD §23.5 asks. New screens don't make it more complex.
- **Nothing is final.** If one part ever needs to be released or hosted on its own, it already sits in its own folder.

The app was built before the questions in section 9 were answered. If the answers change how documents are stored, `library` is the part that changes.
