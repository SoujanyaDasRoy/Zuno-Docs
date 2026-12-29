# Backend plan for Zuno Docs

**Status:** a proposal, written 2026-12-25. None of it is built yet, and nothing in it is decided unless it says so. [prd.md](../product/prd.md) holds what is decided.

The *backend* is the part of Zuno that you don't see: the server, and everything that saves, syncs and shares. This note says how it could work, feature by feature, and in which order we build it together.

How to read this:

- **The drawings** go from top to bottom. Follow the numbers. Each arrow starts at whoever is speaking, and each place keeps its colour.
- **Drawings that show up as code** mean that your viewer can't draw them. GitHub and Obsidian can. The [picture page](../assets/backend.html) shows the same plan in any browser, with steps you can play. If the two ever differ, this note counts.
- **"My suggestion"** and "I" mean Claude, who wrote this plan. You decide.
- New words are explained in [section 11](#11-new-words). `§` numbers point to [prd.md](../product/prd.md).

**Contents**

- [1. The idea](#1-the-idea)
- [2. What runs where](#2-what-runs-where)
- [3. The server](#3-the-server)
- [4. Your storage](#4-your-storage)
- [5. Who may do what](#5-who-may-do-what)
- [6. What still works when something breaks](#6-what-still-works-when-something-breaks)
- [7. The lessons, in order](#7-the-lessons-in-order)
- [8. What you decide, and when](#8-what-you-decide-and-when)
- [9. Suggested tools](#9-suggested-tools)
- [10. What I checked](#10-what-i-checked)
- [11. New words](#11-new-words)
- [Every feature, step by step](#every-feature-step-by-step)
  - **0.1 Write:** [Sign in](#sign-in), [Connect your storage](#connect-your-storage), [Save and sync](#save-and-sync), [Two devices, one document](#two-devices-one-document), [Folders, tags and titles](#folders-tags-and-titles), [Recycle Bin](#recycle-bin), [Version history](#version-history), [Open without internet](#open-without-internet)
  - **0.2 Organize and find:** [Several accounts](#several-accounts), [Your own server](#your-own-server), [Search](#search), [Links and backlinks](#links-and-backlinks), [Templates](#templates)
  - **0.3 Rich content:** [Pictures, sound and video](#pictures-sound-and-video), [Asset library](#asset-library)
  - **0.4 Pages:** [Opening and exporting files](#opening-and-exporting-files)
  - **0.5 Collaborate:** [Share with a person](#share-with-a-person), [Share a folder](#share-a-folder), [Share by link, and guests](#share-by-link-and-guests), [Edit together live](#edit-together-live), [Names and cursors](#names-and-cursors), [Comments](#comments), [Notifications](#notifications), [Taking access away](#taking-access-away), [Choosing between two versions](#choosing-between-two-versions), [Handing a document over](#handing-a-document-over)
  - **0.6 Control:** [Suggestions](#suggestions), [Locks](#locks), [Document passwords](#document-passwords), [Copying, printing, downloading](#copying-printing-downloading), [Access history](#access-history)
  - **0.8 Files and storage:** [More storage services](#more-storage-services), [Moving to another storage](#moving-to-another-storage), [Picture details](#picture-details), [More ways to sign in](#more-ways-to-sign-in)
  - **1.0 Stable:** [Trying to break in](#trying-to-break-in), [Running it for real](#running-it-for-real)
  - **1.1 AI assistant:** [Writing help (AI)](#writing-help-ai)
  - **1.2 Extensions and API:** [For other programs](#for-other-programs)
  - **1.3 Zuno ecosystem:** [Together with Zuno Sheets](#together-with-zuno-sheets)

## 1. The idea

**Zuno's server is a front desk, not a bookshelf.** It knows who people are and who may open what. Documents stay on your devices and in storage that you own.

```mermaid
flowchart TD
  me["<b>Your device</b><br>Writing, searching, joining changes"]:::blue
  st["<b>Your storage</b><br>All documents, pictures and old versions"]:::orange
  sv["<b>Zuno's server</b><br>Knows who you are and who is on each guest list. Keeps no documents"]:::violet
  ot["<b>Other people</b><br>See only what you share with them"]:::pink
  me <-->|"Your documents"| st
  me <-->|"Who you are"| sv
  st <-.->|"Shared documents only"| sv
  sv <-.->|"Shared documents only"| ot
  classDef blue fill:#dce8ff,stroke:#1264ff,color:#0b3c99
  classDef orange fill:#ffe1c9,stroke:#d8620b,color:#83400f
  classDef violet fill:#e4defe,stroke:#7a5af8,color:#493695
  classDef pink fill:#fcdaf2,stroke:#dc2ea8,color:#8a236b
```

The dotted paths open only when you share something.

| When you are | This happens |
|---|---|
| Writing alone | Your device saves straight to your storage. The server only signs you in and renews your key. It never sees a word. |
| Without internet | You keep writing. Changes wait on your device, and go out by themselves when the internet is back. |
| Sharing a document | Only the shared document passes through the server's memory, on its way to the people you invited. It is never kept there. |

## 2. What runs where

**39 of 62 parts of Zuno never need the server.** Each part sits where its work is done.

| Where | Parts | Which ones |
|---|---|---|
| **On your device** | 27 | [Open without internet](#open-without-internet), [Search](#search), [Links and backlinks](#links-and-backlinks), [Opening and exporting files](#opening-and-exporting-files), [Writing help (AI)](#writing-help-ai). Without any backend: writing and blocks, the / menu, Markdown shortcuts, light and dark, right-to-left text, command palette, recents, text size and contrast, tables, code blocks, equations, diagrams, Markdown source, pages and page breaks, headers and footers, fonts and spacing, outline, footnotes, citations, cross-references, charts, your own toolbars and shortcuts |
| **Your storage is needed too** | 12 | [Save and sync](#save-and-sync), [Two devices, one document](#two-devices-one-document), [Folders, tags and titles](#folders-tags-and-titles), [Recycle Bin](#recycle-bin), [Version history](#version-history), [Templates](#templates), [Pictures, sound and video](#pictures-sound-and-video), [Asset library](#asset-library), [More storage services](#more-storage-services), [Moving to another storage](#moving-to-another-storage), [Picture details](#picture-details), [Together with Zuno Sheets](#together-with-zuno-sheets) |
| **Zuno's server is needed** | 23 | [Sign in](#sign-in), [Connect your storage](#connect-your-storage), [Several accounts](#several-accounts), [Your own server](#your-own-server), [Share with a person](#share-with-a-person), [Share a folder](#share-a-folder), [Share by link, and guests](#share-by-link-and-guests), [Edit together live](#edit-together-live), [Names and cursors](#names-and-cursors), [Comments](#comments), [Notifications](#notifications), [Taking access away](#taking-access-away), [Choosing between two versions](#choosing-between-two-versions), [Handing a document over](#handing-a-document-over), [Suggestions](#suggestions), [Locks](#locks), [Document passwords](#document-passwords), [Copying, printing, downloading](#copying-printing-downloading), [Access history](#access-history), [More ways to sign in](#more-ways-to-sign-in), [Trying to break in](#trying-to-break-in), [Running it for real](#running-it-for-real), [For other programs](#for-other-programs) |

## 3. The server

### One small program, with a room for each job

The building grows by a floor with some releases. For the first one it has only four rooms.

```mermaid
flowchart BT
  subgraph f1["0.1 Built first"]
    direction LR
    web["Front door"]:::violet ~~~ people["Reception"]:::violet ~~~ keys["Key cabinet"]:::violet ~~~ db[("Notebook")]:::violet
  end
  subgraph f2["0.2 Only on your own server"]
    files["Bookshelf"]:::orange
  end
  subgraph f3["0.5 When sharing starts"]
    direction LR
    sharing["Guest list"]:::violet ~~~ live["Live rooms"]:::violet ~~~ shelf["Runner"]:::violet ~~~ notices["Bell"]:::violet ~~~ visits["Visitor book"]:::violet
  end
  subgraph f4["1.2 After 1.0"]
    api["Counter for programs"]:::violet
  end
  f1:::frame ~~~ f2:::frame ~~~ f3:::frame ~~~ f4:::frame
  classDef orange fill:#ffe1c9,stroke:#d8620b,color:#83400f
  classDef violet fill:#e4defe,stroke:#7a5af8,color:#493695
  classDef frame fill:none,stroke:#8a8a8a
```

| From | Room | Folder | What it does |
|---|---|---|---|
| 0.1 | **Front door** | `server/web` | Takes every request and runs it past the five checks. |
| 0.1 | **Reception** | `server/people` | Sign-in, accounts and signed-in devices. |
| 0.1 | **Key cabinet** | `server/keys` | Swaps and renews storage keys. Keeps one only for people who share. |
| 0.1 | **Notebook** | `server/db` | The database. No other room opens the file. |
| 0.2 | **Bookshelf** | `server/files` | Stores documents, but only on a server that you run yourself. |
| 0.5 | **Guest list** | `server/sharing` | Answers one question: may this person do this, here? |
| 0.5 | **Live rooms** | `server/live` | One room for each open document. Memory only. |
| 0.5 | **Runner** | `server/shelf` | Fetches shared documents from their owner's shelf and brings them back. |
| 0.5 | **Bell** | `server/notices` | Invitations, changed access and mentions. |
| 0.5 | **Visitor book** | `server/visits` | Who opened what, and when. |
| 1.2 | **Counter for programs** | `server/api` | Lets other programs in, each with a key of its own. |

- Only the notebook opens the database. Other rooms ask it.
- Only live rooms hold text, in memory, and only while a shared document is open.
- A test checks these rules, as one already does for the front end.

### Every request walks through the same five doors

```mermaid
flowchart TD
  ask(["A request arrives"]):::blue --> d1["<b>1. Who are you?</b><br>Looks at the pass"]:::violet
  d1 -->|"an old pass"| n1["Please sign in again"]:::pink
  d1 --> d2["<b>2. Does it make sense?</b><br>Right form, right size"]:::violet
  d2 -->|"broken, or giant"| n2["I don't understand this"]:::pink
  d2 --> d3["<b>3. May you do this, here?</b><br>Asks the guest list"]:::violet
  d3 -->|"a stranger tries an address"| n3["Not found"]:::pink
  d3 -->|"a commenter changes a word"| n4["Not allowed"]:::pink
  d3 --> d4["<b>4. Do it</b><br>The only door that changes anything"]:::violet
  d4 --> d5["<b>5. Write it down</b><br>Visitor book and bell"]:::violet
  d5 --> ok(["Done and saved"]):::green
  classDef blue fill:#dce8ff,stroke:#1264ff,color:#0b3c99
  classDef violet fill:#e4defe,stroke:#7a5af8,color:#493695
  classDef pink fill:#fcdaf2,stroke:#dc2ea8,color:#8a236b
  classDef green fill:#ccf7e5,stroke:#009656,color:#005632
```

### One document, seen from both sides

```mermaid
flowchart LR
  a["<b>In your storage</b><br><br>Night reading room<br><br>The library stays open until ten from 3 March. Bring a lamp and something quiet to read.<br><br>Meera: Who has the key?"]:::orange
  b["<b>On Zuno's server</b><br><br>Id: k3x9...<br>Owner: you<br>Guest list: Meera, editor<br>Link: fingerprint 9f2c..., read only<br>Last visit: Meera, opened, 14:02"]:::violet
  a ~~~ b
  classDef orange fill:#ffe1c9,stroke:#d8620b,color:#83400f
  classDef violet fill:#e4defe,stroke:#7a5af8,color:#493695
```

### Everything the database remembers

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 14, "padding": 8}}}%%
flowchart LR
  t0["<b>A person</b><br>Zuno id, name, email, picture"]:::blue
  t0 --- t00["<b>Ways to sign in</b><br>which service, and the id there"]:::violet
  t0 --- t01["<b>Signed-in devices</b><br>which device, last used"]:::violet
  t0 --- t02["<b>Storage connection</b><br>which service; a locked key only for people who share"]:::violet
  t0 --- t03["<b>Notices</b><br>what kind, from whom, which id, read or not"]:::violet
  t0 --- t04["<b>Program keys</b><br>a fingerprint and what it may do, from 1.2"]:::violet
  t1["<b>A shared document or folder</b><br>id, owner"]:::pink
  t1 --- t10["<b>Members</b><br>who, and their role"]:::violet
  t1 --- t11["<b>Links</b><br>fingerprint, what it allows, end date"]:::violet
  t1 --- t12["<b>What is inside</b><br>ids only, for shared folders"]:::violet
  t1 --- t13["<b>Switches</b><br>guest comments, copying, printing, downloading"]:::violet
  t1 --- t14["<b>Visitor book</b><br>who, what, when"]:::violet
  classDef blue fill:#dce8ff,stroke:#1264ff,color:#0b3c99
  classDef violet fill:#e4defe,stroke:#7a5af8,color:#493695
  classDef pink fill:#fcdaf2,stroke:#dc2ea8,color:#8a236b
```

**What it never holds:** text, titles, comments, pictures, folder names, tags, what you search for, passwords, keys to private documents.

## 4. Your storage

### Two shelves, and the server gets a key to only one

When you share a document, Zuno moves it to the shared shelf. A break-in at Zuno could then reach that shelf, but not the private one.

```mermaid
flowchart LR
  me["<b>Your devices</b>"]:::blue
  subgraph st["Your storage"]
    a["<b>Private shelf</b><br>Room budget, Diary, Letter to Tomas"]:::orange
    b["<b>Shared shelf</b><br>Night reading room.<br>Also reachable while you are offline"]:::orange
  end
  st:::frame
  sv["<b>Zuno's server</b><br>No key to the private shelf"]:::violet
  ot["<b>People you invite</b><br>Never get a key. They ask the server, and it asks the guest list"]:::pink
  me <--> a
  me <--> b
  b <--> sv
  sv <--> ot
  classDef blue fill:#dce8ff,stroke:#1264ff,color:#0b3c99
  classDef orange fill:#ffe1c9,stroke:#d8620b,color:#83400f
  classDef violet fill:#e4defe,stroke:#7a5af8,color:#493695
  classDef pink fill:#fcdaf2,stroke:#dc2ea8,color:#8a236b
  classDef frame fill:none,stroke:#8a8a8a
```

### Inside one document, each writer has a file of its own

Nobody ever writes in someone else's file, so nobody can overwrite anybody. Every device reads them all and joins them.

```mermaid
flowchart LR
  a["Laptop"]:::blue --> fa["Changes from the laptop"]:::orange
  b["Phone"]:::blue --> fb["Changes from the phone"]:::orange
  c["Live room, only when the document is shared"]:::violet --> fc["Changes from the live room"]:::orange
  fa & fb & fc --> all["<b>One joined copy</b><br>So the document opens quickly. Older versions are kept next to it"]:::orange
  classDef blue fill:#dce8ff,stroke:#1264ff,color:#0b3c99
  classDef orange fill:#ffe1c9,stroke:#d8620b,color:#83400f
  classDef violet fill:#e4defe,stroke:#7a5af8,color:#493695
```

### When two devices change the same document

Both start from the same three lines: "Night reading room", "Opens on 3 March." and "Meera has the key."

|  | Laptop, offline | Phone, offline | Back online |
|---|---|---|---|
| **Different places** | Changes the first line to "Reading room at night" | Adds "Bring a lamp." | Both are in. You don't have to do anything |
| **The same sentence** | "Opens on 3 March **at eight**." | "Opens on 3 March **for a week**." | "Opens on 3 March at eight for a week." Joined, and marked: please check how this line reads |
| **One deletes, one changes** | Deletes "Meera has the key." | Changes it to "Meera and Tomas have a key." | Not safe to join. Both are kept until you choose |

## 5. Who may do what

Each role can do a little more than the one before.

|  | Guest | Viewer | Commenter | Editor | Owner |
|---|---|---|---|---|---|
| Read | With a link | ✓ | ✓ | ✓ | ✓ |
| Comment and reply | If the owner allows it | If the owner allows it | ✓ | ✓ | ✓ |
| See who else is here |  | ✓ | ✓ | ✓ | ✓ |
| Suggest changes |  |  | ✓ | ✓ | ✓ |
| Change the text |  |  |  | ✓ | ✓ |
| Accept or reject suggestions |  |  |  | ✓ | ✓ |
| Choose between two versions |  |  |  | ✓ | ✓ |
| Share, and take access away |  |  |  |  | ✓ |
| Lock, set a password, limit copying |  |  |  |  | ✓ |
| See the access history |  |  |  |  | ✓ |
| Delete, or hand over |  |  |  |  | ✓ |

- **Decided:** guests have no account, comment only if the owner allows it, and never edit. An Editor of a folder is an Editor of everything inside it.
- The rest is my suggestion. The owner is the person whose storage the document lives in.

## 6. What still works when something breaks

| What you want to do | No internet | Zuno's server is down | Your storage is down | Zuno closes for good |
|---|---|---|---|---|
| Write in your documents | ✓ Works | ✓ Works | ✓ Works | ✓ Works |
| Search | ✓ Works | ✓ Works | ✓ Works | ✓ Works |
| Sync your own devices | Waits | Waits | Waits | ✗ **Stops** |
| Edit together live | Waits | Waits | ✓ Works | ✗ **Stops** |
| Open a shared document for the first time | Waits | Waits | Waits | ✗ **Stops** |
| Sign in on a new device | Waits | Waits | ✓ Works | ✗ **Stops** |

- "Waits" means that nothing is lost. Changes stay on your device and go out later.
- If Zuno's server is down, your own devices keep syncing until their one-hour key runs out.
- If Zuno closes for good, your files are still in your storage. The code is open, so you or someone else can run the server and carry on.

## 7. The lessons, in order

One small lesson at a time. Each one ends with something you can see working, and goes like this:

```mermaid
flowchart LR
  a["I draw how it works"]:::blue --> b["You try<br>a small piece"]:::pink --> c["We build<br>the rest together"]:::orange --> d["We break it<br>on purpose"]:::yellow --> e["You tell it<br>back to me"]:::violet
  classDef blue fill:#dce8ff,stroke:#1264ff,color:#0b3c99
  classDef orange fill:#ffe1c9,stroke:#d8620b,color:#83400f
  classDef violet fill:#e4defe,stroke:#7a5af8,color:#493695
  classDef pink fill:#fcdaf2,stroke:#dc2ea8,color:#8a236b
  classDef yellow fill:#ffefb7,stroke:#a17600,color:#5f4d10
```

| Part |  | Lesson | What we build | What you see at the end | New words |
|---|---|---|---|---|---|
| **Warm up**. Practice. We throw this code away. | 1 | **Save points** | Put the project under Git. | You break something on purpose and get it back. | Git, commit |
|  | 2 | **Hello, server** | A tiny program that answers your browser. | You open an address, and your own program replies. | server, request, port |
|  | 3 | **A notebook** | A database with one list. | You add a name and restart the program. The name is still there. | database, query |
| **Prove the risky parts**. Prototypes 1 and 4 from the roadmap. | 4 | **Two devices** | Two copies of one document, joined through ordinary storage. | You type in both with the internet off. Turn it on, and both texts are there. | CRDT, sync |
|  | 5 | **Two shelves** | A key that opens shared documents only. | The same key opens one file and is refused at the other. | token, scope |
| **0.1 Write**. Here the real server starts. | 6 | **Sign in** | Reception, and the first three tables. | You sign in on two browsers and sign one out from the other. | OAuth, session |
|  | 7 | **Your storage** | The key cabinet and the first translators. | Your files stay in your S3 bucket, Dropbox folder, or NAS. | API, encryption |
|  | 8 | **Save and sync** | Documents, folders and tags on all your devices. | You type on the laptop and read it on the phone. | queue, conflict |
|  | 9 | **Safety net** | Recycle Bin, old versions, opening offline. | You delete, go offline, restore, and nothing is missing. | snapshot, service worker |
| **0.2 to 0.4**. Mostly work on the device. | 10 | **More than one home** | Several accounts, and your own server. | Zuno runs on your own computer, with your documents on its disk. | self-hosting |
|  | 11 | **Finding things** | Search, backlinks and templates. | Five thousand test documents, and the right one in a second. | index |
|  | 12 | **Pictures and files** | Uploads, the library, Word and PDF. | You pull the plug during an upload, and it carries on. | hash, parser |
| **0.5 Collaborate**. The biggest step. It gets the most tests. | 13 | **The guest list** | People, folders, links and guests. | You try to break in as a stranger, and fail everywhere. | authorization, role |
|  | 14 | **A live room** | Typing together, with cursors. | Two windows, one document, and you see both cursors move. | WebSocket, memory |
|  | 15 | **Around the room** | Comments, bell, visitor book, choosing versions, handing over. | A guest leaves a comment, and your bell rings. | event, validation |
| **0.6 Control** | 16 | **Suggest, lock, protect** | Suggestions, locks, passwords, limits, access history. | You open a protected file straight from Drive and see only scrambled text. | encryption, audit log |
| **0.8 and 1.0** | 17 | **More places** | Nextcloud / WebDAV, community-funded Google Drive, moving workspaces, more sign-ins. | You move a whole workspace, and nothing is missing. | adapter, migration |
|  | 18 | **For real** | A real address, backups, a security check. | You delete the database and bring it back from last night's copy. | container, HTTPS |
| **After 1.0** | 19 | **Beyond** | AI, other programs, Zuno Sheets. | A tiny program of your own talks to Zuno. | API, model |

## 8. What you decide, and when

You don't have to answer these now. I ask each one when we get there. When you decide, the answer and the date go in the last column. An empty one is still open.

### Before 0.1

| Question | My suggestion | Your answer |
|---|---|---|
| What may the server keep? | Only the lists shown in [section 3](#3-the-server). Nothing else without asking you. |  |
| Should a stored document open in other apps, such as Word? | No. Zuno's own format keeps everything, and export makes Word, PDF or Markdown files. |  |
| What has to keep working if Zuno's server goes away? | Everything you write on your own, as in [section 6](#6-what-still-works-when-something-breaks). |  |
| What if a file is changed or removed outside Zuno? | Compare fingerprints, never overwrite, and ask before letting anything go. |  |
| When does Zuno say "Saved"? | Only after your storage has confirmed it. |  |
| Which tools do we build the server with? | The ones listed in [section 9](#9-suggested-tools). | **Decided 2026-12-28 (`DEC-20261228-01` to `DEC-20261228-05`):** core backend in **TypeScript + Node.js 24 + Hono 5**; database in **PostgreSQL + Prisma** *(supersedes SQLite)*; Sign-In & Sessions in **`better-auth@1.7.32`** (`server/people/auth.ts`, DB tables migrated); optional future AI service (`1.1`) in **Python + FastAPI**. `Zod` is included via Better Auth and added to Zuno routes as they need validation; CRDT remains `Proposed` pending browser/OAuth verification. |
| [Sign in](#sign-in): Which sign-in comes first? | Google. It stays a separate question from storage, as the PRD asks. | **Decided 2026-12-28 (`DEC-20261228-05`; updated `2026-12-29`):** Support **Google, GitHub, and Discord** internally (identity scopes only — separate from storage permissions; Microsoft sign-in replaced by Discord for v0.1; Apple & email alerts deferred; one account per browser; 30-day rolling + 90-day hard cap; no auto-linking). Google tested live. GitHub and Discord have keys in `.env` since 2026-12-29; nobody has signed in with them yet. |
| [Connect your storage](#connect-your-storage): Which storage comes first? | Google Drive. I expect most people to have it already, and this permission needs only Google's lightest review. | **Decided 2026-12-29 (`DEC-20261229-02`, updates `DEC-20261229-01`):** Support **S3-compatible** object storage (**Cloudflare R2** `$0` tier, **AWS S3**, **Google Cloud Storage** S3-interop, **MinIO**, **Backblaze B2**), **Dropbox (`app_folder`)** (≤50 public users in dev mode), and **Local/NAS Folder Picker** first in `0.1` alongside IndexedDB — **no Zuno custom domain required**. Frontend hosts on **Cloudflare Pages** (`$0`, no credit card); `0.1` backend deployment evaluates **Leapcell + Neon Postgres** vs. **Cloudflare Workers + Hyperdrive + Neon** (`$0`, no credit card), with **Oracle Cloud Always Free** reserved once steady traffic/sponsors warrant it. |
| [Two devices, one document](#two-devices-one-document): Which tool joins the changes? | Yjs, if it passes prototype 1. Otherwise Automerge. | **Updated 2026-12-28 (`Proposed`, POC 0–4 + 6 passed in Node):** **Automerge 3.6 + Repo 3.0 + Subduction 3.0** passed POC 1b (adapter fixes), POC 2 (rejected `@manuscripts/track-changes-plugin`), POC 3 (conflict review), POC 4 (two-transport design: live Subduction WS relay + async immutable SHA-256 cloud change-envelope mailbox; **RxDB Drive/OneDrive rejected**), and POC 6 (`fast-check` fault suite, 5 concrete production rules recorded in [architecture.md](architecture.md)). Still untested: browser IndexedDB, Playwright UI, and real cloud OAuth. Do not combine Yjs and Automerge. |
| [Folders, tags and titles](#folders-tags-and-titles): Where do folder names and titles live? | In your storage. The server can't leak names that it doesn't have. |  |
| [Version history](#version-history): How many old versions stay? | All of them for two days, then one a day for a month, then one a week. | **As suggested.** Decided 2026-12-26. A version with a name always stays. |
| [Open without internet](#open-without-internet): How long may you work without signing in again? | No limit for documents that are already on your device. |  |

### Before 0.2

| Question | My suggestion | Your answer |
|---|---|---|
| [Your own server](#your-own-server): How does the app reach your server? | You open Zuno at your server's address. Connecting the public Zuno site to it can come later. |  |
| [Search](#search): Should people be able to save a search? | Yes. It is only a name and its filters, kept in the workspace file. |  |

### Before 0.3

| Question | My suggestion | Your answer |
|---|---|---|
| [Pictures, sound and video](#pictures-sound-and-video): Does copying a document copy its pictures? | No, both point at the same one. A stored picture never changes, so nobody notices. | **No,** for every kind of file. Decided 2026-12-26. Replacing a file in one document leaves the other as it is. |

### Before 0.5

| Question | My suggestion | Your answer |
|---|---|---|
| Which rules must be impossible to get round? | Opening, commenting and editing: the server enforces them. Copying and printing: only discouraged. |  |
| Whose storage holds a team's documents? | One that belongs to the team, not to an employee who may leave. |  |
| How does one workspace hold several people? | Start with shared folders, which need nothing new. A workspace that belongs to a team can come later. |  |
| [Recycle Bin](#recycle-bin): What if the owner deletes a shared document? | Sharing pauses. Restoring it lets the same people back in. |  |
| [Share with a person](#share-with-a-person): How does the server reach shared documents, but never private ones? | Two separate connections, one for each shelf. Prototype 4 tests it first. |  |
| [Share a folder](#share-a-folder): Who owns a document that an editor adds to your folder? | You, the folder's owner. |  |
| [Edit together live](#edit-together-live): What does "never stored" mean exactly? | Memory only: never on disk, in logs or in backups. | **Partly decided 2026-12-28 (`DEC-20261228-04`):** guest view/comment uses a **transient Subduction WebSocket relay** on Zuno's Hono server (RAM only, never authoritative or persistent storage). Plaintext passes through memory until future audited E2E encryption. |
| [Taking access away](#taking-access-away): What happens to changes someone made offline, before knowing they were removed? | They aren't added. That person keeps them as a copy. |  |
| [Handing a document over](#handing-a-document-over): Can a document be handed over? | Yes, if the new owner accepts. |  |

### Before 0.6

| Question | My suggestion | Your answer |
|---|---|---|
| [Suggestions](#suggestions): May people who can only comment also suggest? | Yes. Nothing changes without an editor's OK. |  |
| [Document passwords](#document-passwords): Is "forgotten means lost" acceptable? | Yes, with a clear warning. Anything softer means that Zuno could read it too. |  |
| [Access history](#access-history): How long is it kept? | One year. It says who was where and when, so it shouldn't live forever. |  |

### Before 0.8

| Question | My suggestion | Your answer |
|---|---|---|
| Does sharing in Zuno also share the file in your cloud bucket or Dropbox? | No. Guest lists stay in Zuno, and nobody is added to the underlying bucket or folder itself. |  |
| [More storage services](#more-storage-services): Which services come next? | Ask the first testers what they use. My guess: OneDrive, then Dropbox. | **Decided 2026-12-29 (`DEC-20261229-02`):** **Self-hosted Docker `server/files`** (`0.2`), **Nextcloud / WebDAV** (`0.8`), and **Google Drive (`drive.file`)** publicly once community sponsors/donations fund a verified domain *(Testing mode for ≤100 testers meanwhile)*. OneDrive, Box, Apple iCloud Drive, and Proton Drive are excluded. |

### Before 1.1

| Question | My suggestion | Your answer |
|---|---|---|
| [Writing help (AI)](#writing-help-ai): Who pays for the AI? | Each person uses their own key, so it costs Zuno nothing to run. | **Decided 2026-12-29 (BYOK, `1.1`):** Each user brings their own API key (**BYOK**) or local model (e.g., Ollama). Browser-direct works for Ollama/CORS gateways; because `OpenAI`, `Gemini`, and `Anthropic` block direct browser CORS, hosted deployments can use a stateless RAM-only CORS pass-through (Cloudflare Pages Function/Worker, zero key/text logging, explicit consent) while full RAG/citations run in the optional Docker **Python + FastAPI** container (`server/ai` on self-hosted/Oracle/VPS). |

### Before 1.2

| Question | My suggestion | Your answer |
|---|---|---|
| [For other programs](#for-other-programs): What comes first? | The written-down file format, then the API, then extensions. |  |

## 9. Suggested tools

Suggestions only. All of them are free, and none of them blocks a paid edition later. [stack.md](stack.md) has the research behind them.

| Job | Suggestion | Why | License |
|---|---|---|---|
| Language | **TypeScript** | The same as the app, so you learn one language and both sides can share rules. | Apache-2.0 |
| Runs the server | **Node.js 24** | Already on your computer. The tests use it too. | MIT |
| Answers requests | **Hono 5** | Small, and not tied to one cloud company. | MIT |
| Checks what comes in | **Zod 4** | Door two: right form, right size. | MIT |
| Sign-in | **Better Auth 1.7.32** *(Decided `DEC-20261228-05`)* | Google, GitHub, and Discord built into Zuno's server + PostgreSQL (identity-only scopes, no external auth vendor). Owned by Vercel since July 2026 under MIT. | MIT |
| Database | **PostgreSQL + Prisma** *(Decided `DEC-20261228-03`, supersedes SQLite)* | Multi-user/multi-server ready, typed queries, managed migrations; self-hostable via Docker Compose. | PostgreSQL License, Apache-2.0 |
| Joins changes | **Automerge 3.6 + Repo 3.0 + Subduction 3.0** *(Proposed, POC 0–4 + 6 passed in Node)* | Single CRDT engine candidate with minimal Zuno adapter fixes (POC 1b) and 5 `fast-check` production rules (POC 6). Earlier Yjs and RxDB Drive/OneDrive candidates are superseded/rejected. | MIT |
| Live rooms / guest relay | **Subduction WebSocket relay** *(Decided `DEC-20261228-04`)* | Transport 1 of 2: transient RAM-only relay on Zuno's Hono server for live peers and guests without cloud accounts (replaces Hocuspocus candidate). | MIT |
| Async offline cloud sync | **Immutable change-envelope mailbox** *(Proposed, POC 4 passed)* | Transport 2 of 2: content-addressed SHA-256 Automerge change files (`schemaVersion: 1`) in S3-compatible buckets / Dropbox `app_folder` / WebDAV (and future Google Drive) folders; multi-account safe. RxDB Drive/OneDrive rejected. | Ours (on Automerge) |
| Search | **MiniSearch 7** | Runs on the device. | MIT |

## 10. What I checked

| What I read | So | Source |
|---|---|---|
| Google's smallest Drive permission covers only files that you open with an app or share with it. | Zuno can't see the rest of your Drive. | [Google: Drive permissions](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) |
| OneDrive can limit an app to a single folder *(dropped `DEC-20261229-01` due to portal verification friction)*. | Kept on file as reference; Zuno uses Dropbox + Nextcloud/WebDAV in `0.8` instead. | [Microsoft: app folder](https://learn.microsoft.com/en-us/graph/onedrive-sharepoint-appfolder) |
| Dropbox can do the same, and wants to approve an app soon after its first 50 users. | Apply early. | [Dropbox: developer guide](https://www.dropbox.com/developers/reference/developer-guide) |
| A Google account made for a program can't own any files. | Zuno gets no Google account of its own. It uses a second connection from each person who shares. | [Google: Drive errors](https://developers.google.com/workspace/drive/api/guides/handle-errors) |
| Google ends a renewal key after six months without use, or after 7 days while an app is in "testing". | Connecting again has to be one easy click. | [Google: OAuth](https://developers.google.com/identity/protocols/oauth2) |
| All users of one app share 1,000,000 "units" a minute. A save costs 50, a check for news 100. | Save in batches. By my arithmetic, about 2,000 people can write in the same minute if each saves every 10 seconds and checks every 30. | [Google: Drive quotas](https://developers.google.com/workspace/drive/api/guides/quotas) |
| From 1 April 2027 Google charges apps that sign up for more than its standard limits. Staying within them costs nothing. | No cost while Zuno is small. People who host Zuno themselves get limits of their own. | [Google: pricing](https://developers.google.com/workspace/guides/quota-pricing) |
| A server that only swaps keys for the browser is a known, documented pattern. | We don't have to invent our own. | [RFC 10017, section 6.2](https://www.rfc-editor.org/rfc/rfc10017.html) |
| The top risk in the OWASP list for APIs: forgetting to check permission for each single item. | One function that every request has to ask, and a robot that tests it. | [OWASP: API security](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/) |
| Hocuspocus can refuse a connection, or make it read-only. | Viewers get a line that only listens. | [Hocuspocus: authentication](https://tiptap.dev/docs/hocuspocus/guides/authentication) |
| In Yjs, splitting a paragraph deletes its second half and puts in a copy. Words that someone else adds there at that moment can end up in the wrong place. | Prototype 1 comes before the real server. | [Yjs: known problems](https://github.com/yjs/y-prosemirror/blob/master/CAVEATS.md) |
| Vercel bought Better Auth in July 2026 and says that it stays open source under MIT. | Still usable. Worth watching. | [Vercel: announcement](https://vercel.com/blog/vercel-acquires-better-auth) |

**What I couldn't confirm:**

- Whether Google treats two registrations of Zuno as two separate apps. The two shelves depend on it. Prototype 4 will show.
- Whether joining changes keeps every word in our cases. Prototype 1 will show.
- How quick live rooms are and what they cost. Nothing has been built or measured yet.
- Which AI services accept requests straight from a browser.

## 11. New words

| Word | What it means |
|---|---|
| **adapter** | a small translator, so two parts that speak differently can work together |
| **API** | a list of things that one program lets other programs ask for |
| **audit log** | a list of who did what and when, which can only be added to |
| **authorization** | checking what someone may do, once you know who they are |
| **cache** | a copy kept close by, to be quicker or to work offline |
| **commit** | one save point in Git, with a note about what changed |
| **conflict** | two changes that can't simply be joined |
| **container** | a program packed with everything it needs, so it runs the same everywhere |
| **cookie** | a small note from a server, which the browser keeps and shows each time |
| **CRDT** | a way of storing changes so that copies changed apart can always be joined |
| **database** | lists kept in order on disk, so programs can look things up quickly |
| **deterrent** | something that discourages, but doesn't prevent |
| **diff** | the difference between two versions |
| **encryption** | scrambling something so that only the right key makes it readable |
| **event** | a short message that something happened |
| **Git** | a tool that remembers every saved state of a project |
| **hash** | a file's fingerprint: the same file always gives the same short code |
| **HTTPS** | an encrypted line between a browser and a server |
| **id** | a code that stays the same even when the name changes |
| **index** | a list of words and where they appear, as at the back of a book |
| **inheritance** | what is allowed for a folder is also allowed for what is inside |
| **memory** | what a program knows while it runs. Switch it off, and it is gone; what is on disk stays |
| **metadata** | facts about a document or picture, such as its title, date or place |
| **migration** | moving stored data to a new place or shape, without losing any |
| **model** | the program behind an AI service |
| **OAuth** | signing in or giving permission through another service, without sharing your password |
| **parser** | the part that reads a file and works out what is in it |
| **port** | the numbered door on a computer where a program listens |
| **query** | a question to a database |
| **queue** | things waiting to be done, in order |
| **rate limit** | at most so many tries a minute |
| **request** | one question from a browser to a server |
| **revoke** | to take a permission back |
| **role** | a name for a set of permissions, such as Viewer or Editor |
| **scope** | how much access an app asks for |
| **self-hosting** | running the program on your own computer instead of using someone else's |
| **server** | a program that waits for questions and answers them |
| **service worker** | a small helper in the browser that can answer when there is no network |
| **session** | the time in which the server remembers that it is you |
| **snapshot** | a complete copy from one moment |
| **soft delete** | marking something as deleted instead of erasing it |
| **sync** | making several copies the same again |
| **token** | a key that a program carries, and that usually runs out |
| **transaction** | several changes that happen together or not at all |
| **validation** | checking that what comes in is what it claims to be |
| **WebSocket** | a line between browser and server that stays open, so both can speak at any time |

# Every feature, step by step

The releases come from [roadmap.md](../product/roadmap.md). To find a feature, search for its name or use the list at the top. 0.7 has no part here, because footnotes, citations and charts need no backend.

## 0.1 Write

### Sign in

You prove who you are with an account you already have. Zuno never sees that password. (PRD §3.2)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(255,216,75,.2)
    participant go as Google
  end
  me->>sv: "Continue with Google"
  sv->>me: Go to Google, and take this one-time ticket
  me->>go: You type your password here, not in Zuno
  go->>me: Back to Zuno, with a one-time code
  me->>sv: The code and the ticket
  sv->>go: Who does this code belong to?
  go->>sv: Name, email and picture. Nothing else
  sv->>me: You're in. Here is your pass
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A pass that scripts on the page can't read. | Nothing. | Name, email, picture, and which devices are signed in. |

**We build it in this order:**

1. Register Zuno with Google: its name, and the address people come back to.
2. Make three tables: people, sign-ins, sessions.
3. Build the trip to Google and back. The one-time ticket stops anyone from slipping in a code of their own.
4. Give the browser its pass as a protected cookie that ends after 30 days without use.
5. List the signed-in devices, each with a sign-out button.
6. Give every person a Zuno id of their own, so other ways to sign in can be added later.
7. Add "Delete my account". It removes everything the server knows about you. Your documents stay in your storage.

| What can go wrong | What Zuno does |
|---|---|
| Someone steals a pass | Sign that device out, and its pass stops working at once. |
| Google can't be reached | People who are signed in stay signed in. New sign-ins wait. |
| You lose your Google account | What is on your devices stays there. From 0.8 you can add a second way in beforehand. |

**You decide:** Which sign-in comes first? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Two devices show the same account, and signing one out leaves the other alone.

**New words:** OAuth, cookie, session.

### Connect your storage

A second, separate question: may Zuno keep its own files in your Drive? It can't see anything else there. (PRD §3.4)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  me->>st: May Zuno keep its own files here?
  st->>me: Yes. Here is a one-time code
  me->>sv: Please swap this code for keys
  sv->>st: The code, and proof that I am Zuno
  st->>sv: A one-hour key and a renewal key
  sv->>me: Both. The renewal key is locked, and I keep no copy
  me->>st: Makes a "Zuno" folder
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The one-hour key, and the renewal key inside a lock that only the server can open. | A Zuno folder that you can see. | Which service you connected. No key, unless you share (0.5). |

**We build it in this order:**

1. Ask for the smallest permission there is: only files made with Zuno, or picked by you.
2. Do the swap on the server, because it needs Zuno's own secret.
3. Lock the renewal key and hand it back. Once an hour the browser returns it, the server fetches a fresh one-hour key, and then forgets both.
4. Write one part of the app, `storage`, with five actions: list, read, write, remove, what's new. **S3-compatible** (R2, AWS S3, GCS, MinIO, Backblaze B2) and **Dropbox (`app_folder`)** fill it in first for `0.1`, followed by Docker `server/files` (`0.2`), Nextcloud/WebDAV (`0.8`), and public Google Drive once a verified domain is funded.
5. Offer "only on this device" too, with a clear warning that clearing the browser erases it.

| What can go wrong | What Zuno does |
|---|---|
| You disconnect Zuno in Google's settings | Zuno notices, keeps working on the device and offers to connect again. |
| The renewal key ends | Google ends one after six months without use, or after 7 days while Zuno is still in "testing". One click connects again, and nothing is lost. |
| Your Drive is full | Changes stay on your device, marked as waiting, and Zuno says why. |

**You decide:** Which storage comes first? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** The next day Zuno saves to Drive without asking again, and the server's database holds no key.

**New words:** API, token, scope.

### Save and sync

Every change is safe on your device at once, and in your storage a few seconds later. (PRD §14.1)

**Today:** Saving on this device and joining two open tabs already work.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(18,100,255,.14)
    participant ph as Your phone
  end
  me->>me: You type. Saved on this device at once
  me->>st: Seconds later: adds to its own file
  st->>me: Got it. Now Zuno shows "Saved"
  ph->>st: Anything new?
  st->>ph: Yes, this piece
  ph->>ph: Joins it with its own copy
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A full copy of your documents, and a list of changes still to send. | For each document: one file of changes per device, and one joined copy. | Nothing. |

**We build it in this order:**

1. Prototype 1 first: two devices and ordinary storage, with no server in between.
2. Store documents in a form that can be joined. This replaces today's "one whole document per save".
3. Keep the list of unsent changes in the browser's database, so it survives a crash.
4. Let each device write only its own file. Then two devices can't overwrite each other.
5. Look for news when Zuno opens, when you come back to it, and every 30 seconds in between.
6. Show one of four states: Saved, Saving, Waiting, Needs you.
7. Now and then, write one joined copy, so a long document still opens quickly.

| What can go wrong | What Zuno does |
|---|---|
| The browser closes in the middle of a save | The list of unsent changes is still there next time, and sending goes on. |
| Storage says "too many requests" | Zuno waits and tries again, a little longer each time. All Zuno users share one allowance at Google, so it also saves in batches. |
| A file is damaged or removed in Drive | Every file has a fingerprint, so Zuno notices. Your device offers to put its own copy back. |

**Finished when:** Closing the browser in the middle of a sentence loses nothing that was typed.

**New words:** sync, queue.

### Two devices, one document

You change one document on a laptop and a phone, both without internet. Both sets of changes survive. (PRD §14.2)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Laptop
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(18,100,255,.14)
    participant ph as Phone
  end
  me->>me: No internet: changes the title
  ph->>ph: No internet: adds a paragraph
  me->>st: Back online: sends its file
  ph->>st: Back online: sends its file
  st->>ph: The laptop's changes
  st->>me: The phone's changes
  me->>me: Joins both: new title and new paragraph
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Its own copy, with everything joined. | Both devices' files, side by side. | Nothing. |

**We build it in this order:**

1. POC 1b / 3 / 4 / 6 (done on isolated branches): verified Automerge 3.6 adapter fixes, causal conflict review, immutable cloud change-envelope mailbox, and `fast-check` fault tests (5 production rules captured in [architecture.md](architecture.md)). Still untested: browser IndexedDB, Playwright UI, and real cloud OAuth.
2. Give every block an id that never changes.
3. After each join, check: did both sides change one block, and did one of them split, move or delete it?
4. If so, keep both versions and tell you.
5. Build the screen that shows two versions side by side.

| What can go wrong | What Zuno does |
|---|---|
| Both change the same sentence | All the words stay. Zuno points at the paragraph, so you can check how it reads. |
| One deletes what the other changed | Both versions are kept until you choose. |
| A phone was offline for months | Its changes should still fit, because the joined copy remembers where every old piece was. Prototype 1 has to show it. |

**You decide:** Which tool joins the changes? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** In every test, each typed word ends up in the right place, or you are shown both versions.

**New words:** CRDT, conflict.

### Folders, tags and titles

The sidebar looks the same on all your devices, and Zuno's server never sees what is in it. (PRD §5, §17.3)

**Today:** Folders, tags, stars and pages inside pages work on one device.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(18,100,255,.14)
    participant ph as Your phone
  end
  me->>me: You make a folder called "Taxes"
  me->>st: Adds it to the workspace file
  ph->>st: Anything new?
  st->>ph: A folder called "Taxes"
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A copy of the list. | One workspace file: folders, tags, stars and titles. | Nothing. |

**We build it in this order:**

1. Keep the whole sidebar in one small workspace file, joined in the same way as a document.
2. Let each document carry its own title and folder too, so the list can be rebuilt.
3. Settle clashes: if two devices move one document, the later move wins. It never ends up in two places.
4. After each join, check that no folder sits inside itself.
5. 0.2: pages inside pages, your own sidebar sections, custom properties and settings such as text size travel the same way.

| What can go wrong | What Zuno does |
|---|---|
| The workspace file is lost | Zuno rebuilds it from the documents. |
| One device removes a folder while the other adds to it | The new document moves up one level, like everything else that was in there. Removing a folder never deletes what is inside. |

**You decide:** Where do folder names and titles live? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Rename, move or star something on the phone, and the laptop shows the same.

**New words:** metadata.

### Recycle Bin

A deleted document waits 30 days. Restoring puts it back where it was. (PRD §17.1)

**Today:** Works on one device, with "Delete for good" for people who don't want to wait.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(18,100,255,.14)
    participant ph as Your phone
  end
  me->>st: Marks it "deleted", with the date
  st->>ph: It moves to the bin here too
  ph->>st: Within 30 days: "Restore"
  me->>st: After 30 days: removes it for good
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The document, until it is removed. | The document and the date. | Nothing. |

**We build it in this order:**

1. Put the date in the synced document, so that every device agrees.
2. When Zuno opens, look for documents that have been in the bin for more than 30 days.
3. Before removing one for good, look once more whether another device restored it.
4. Remove its version history along with it. Its pictures stay in the library.
5. 0.5: only the owner can delete a shared document. Others can only leave it.

| What can go wrong | What Zuno does |
|---|---|
| Nobody opens Zuno for two months | Nothing is removed while Zuno is closed. It simply waits longer. |
| Deleted on the phone, edited on the laptop | The edit wins, and the document comes back. |
| You delete the file directly in Drive | If a device still has a copy, Zuno asks whether to put it back or let it go. |

**You decide:** What if the owner deletes a shared document? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Delete on one device, restore on another: same folder, tags and comments.

**New words:** soft delete.

### Version history

Zuno remembers how a document looked before. Going back never erases the newer text. (PRD §15)

**Today:** Works on one device.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  me->>st: You pause: keeps this moment
  me->>st: Later: keeps another
  st->>me: The list: when, and who changed it
  me->>me: Compares two, in one text
  me->>st: Restore: the old text becomes the newest version
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The versions you looked at. | All versions, next to the document. | Nothing. |

**We build it in this order:**

1. From 0.1, keep a version after ten quiet minutes, before a restore, and when you name one.
2. Save each as a small file next to the document.
3. 0.2: the screen with a list, a preview, compare and restore.
4. Compare in one text, so it fits a phone too: new words underlined, removed words crossed out, each with a sign as well as a colour. Two versions side by side come with [Choosing between two versions](#choosing-between-two-versions).
5. Thin out old automatic versions. Named ones always stay.

| What can go wrong | What Zuno does |
|---|---|
| The history takes a lot of space | Settings show how much, and let you thin it out sooner. |
| Restoring was a mistake | The newer version is still in the list. |

**Decided 2026-12-26:** all old versions stay for two days, then one a day for a month, then one a week. A version with a name always stays.

**Finished when:** Restoring an old version keeps the newer one, and both can be opened.

**New words:** snapshot, diff.

### Open without internet

Zuno itself opens on a plane, not only the document that was already open. (PRD §14)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  sv->>me: First visit: the whole app
  me->>me: Keeps a copy of the app
  me->>me: No internet: opens from that copy
  sv->>me: Later: a newer version, in the background
  me->>me: Switches to it the next time you open Zuno
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The app and your documents. | Nothing. | The newest app, the same for everyone. |

**We build it in this order:**

1. Add a small helper to the browser that answers when the network can't.
2. Fetch updates quietly and switch only at the next start, never in the middle of a sentence.
3. Let people add Zuno to their home screen.
4. Never block writing because the sign-in can't be checked.

| What can go wrong | What Zuno does |
|---|---|
| Safari clears sites you haven't used for a while | Zuno warns you and suggests the home screen, which is exempt. |
| An update is broken | The older version stays until the new one has started properly once. |

**You decide:** How long may you work without signing in again? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** With the internet off, Zuno opens, and a document written then reaches your storage later.

**New words:** service worker, cache.

## 0.2 Organize and find

### Several accounts

Personal and work, both signed in. You switch with one click, and they never mix. (PRD §3.1)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  me->>sv: Signs in to a second account
  sv->>me: A second pass, next to the first
  me->>me: A separate drawer for each account
  me->>sv: Each tab says which account it means
  sv->>sv: Checks that account's pass
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A separate database for each account. | Each account connects its own storage. | A session for each account on each device. |

**We build it in this order:**

1. Let one browser hold several passes.
2. Give each account its own database in the browser.
3. Put a switcher in the sidebar, and open links in the right account.
4. Sign out of one account, or of all of them.

| What can go wrong | What Zuno does |
|---|---|
| Two tabs use two accounts | Each tab keeps its own. The server checks the pass that belongs to it. |
| The computer is shared | Signing out can also remove that account's documents from the device, once everything has been sent. |

**Finished when:** Two tabs, two accounts, and a search in one never finds anything from the other.

**New words:** session.

### Your own server

You run Zuno on your own computer or at work. It is the same program, with a bookshelf added. (PRD §3.4, §22)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Your server
  end
  box rgba(255,139,55,.18)
    participant s2 as Its disk
  end
  me->>sv: You sign in, at your own address
  me->>sv: Saves a change
  sv->>s2: Writes it to disk
  sv->>me: Got it
```

| Stays on your device | Stays in your storage | Stays on your server |
|---|---|---|
| A working copy, as always. | Your server's own disk is the storage. | Accounts and documents, because this server is yours. |

**We build it in this order:**

1. Add a `files` room to the server. It is switched on only in copies that people run themselves.
2. Give it the same five actions as Google Drive, so the app can't tell the difference.
3. Let people open Zuno at their server's own address. That avoids the blocks browsers put between websites.
4. Make a first-start page: create the first account, choose a folder.
5. Let people sign in there with a name and password, so nobody has to register anything with Google. Only a fingerprint of the password is kept.
6. 0.5: sharing works without a second key, because server and storage are in the same place.

| What can go wrong | What Zuno does |
|---|---|
| Its address isn't encrypted (no HTTPS) | Browsers then switch off some parts, such as opening without internet. The instructions include setting this up. |
| That computer is switched off | Everyone keeps writing on their own device and catches up later. |
| Its disk breaks | That is why it comes with a backup guide. See "Running it for real". |

**You decide:** How does the app reach your server? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Someone who has never run a server gets it going with one page of instructions.

**New words:** server, port, self-hosting.

### Search

Finds any document in seconds. What you look for never leaves your device. (PRD §6)

**Today:** Search with filters, also for facts of your own, works by looking through every document.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  st->>me: New and changed documents
  me->>me: Adds their words to a list, like a book's index
  me->>me: You search: looks in the list, not in every document
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The index. It can always be rebuilt. | Nothing extra. | Nothing. |

**We build it in this order:**

1. Replace today's search with an index that is kept on the device.
2. Update it one document at a time, in the background.
3. Combine filters: folder, tag, dates, type and properties. Author from 0.5.
4. Test with Urdu and Arabic, and with languages that don't put spaces between words.
5. 0.8: also look through files that Zuno didn't make, if you pick them.

| What can go wrong | What Zuno does |
|---|---|
| A new phone hasn't fetched everything | It finds titles first, and says how many documents are still to come. |
| A document has a password | Its text is left out of the index. |

**You decide:** Should people be able to save a search? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Any document among several thousand is found within seconds.

**New words:** index.

### Links and backlinks

Link to a document, and that document shows who points at it. (PRD §5.5)

**Today:** Links work on one device, and so does the list of documents that link here.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant d1 as "Night reading room"
  end
  box rgba(18,100,255,.14)
    participant d2 as "Room budget"
  end
  d1->>d2: You add a link
  d2->>d2: Notes who points here
  d2->>d1: "Linked from": one click goes back
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A small list of which document points where. | The links, inside the documents. | Nothing. |

**We build it in this order:**

1. Links point at a document's id, so renaming never breaks one. This works today.
2. Make a list of who points where, and refresh it when a document changes.
3. Show it below the document.
4. 0.5: in shared documents, leave out anything the reader may not open.

| What can go wrong | What Zuno does |
|---|---|
| A link would reveal a private title | Other people only see backlinks from documents they may open. |
| The document was deleted | The link stays, says "In the Recycle Bin" and offers to restore it. |

**Finished when:** Rename a document, and every link and backlink still works.

**New words:** id.

### Templates

A document marked as a pattern. Using it makes a fresh copy. (PRD §17.2)

**Today:** Three built-in templates, and templates of your own, work on one device.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  me->>st: "Save as template"
  me->>me: "New from template": copies it
  me->>st: Saves the copy as a new document
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A copy. | Templates are ordinary documents with a mark. | Nothing, unless a team shares them (0.6). |

**We build it in this order:**

1. Add a "template" mark, so nothing new has to sync.
2. Copy the text with new ids, without comments or history.
3. Rename, duplicate, delete and group them.
4. 0.6: a shared folder of templates becomes a team's set.

| What can go wrong | What Zuno does |
|---|---|
| You change a template | Documents already made from it stay as they are. |

**Finished when:** Changing a document made from a template never changes the template.

**New words:** id.

## 0.3 Rich content

### Pictures, sound and video

Each file is stored once, however often you use it. (PRD §8.5)

**Today:** Pictures, sound and video work on one device.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(18,100,255,.14)
    participant ph as Your phone
  end
  me->>me: Takes the picture's fingerprint
  me->>st: Do you already have this one?
  me->>st: If not: sends it, piece by piece
  st->>me: Complete
  st->>ph: Fetched when the document is opened
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Small previews, and pictures you used lately. | Every original, once. | Nothing. |

**We build it in this order:**

1. Name each file by its fingerprint. The same file gets the same name, so it is stored once.
2. Send big files in pieces. A lost connection then goes on instead of starting again.
3. Make small previews on the device. Fetch the full size only when it is needed.
4. Play sound and video while they load.
5. Say the size limit before sending, not after.

| What can go wrong | What Zuno does |
|---|---|
| The picture hasn't arrived yet | Your other device shows its shape, its caption and "still coming". |
| You remove it from one document | Others keep it, and it stays in the library. |
| Storage is full | The picture stays on your device, marked as waiting. |

**Decided 2026-12-26:** copying a document doesn't copy its files. Both documents use the same one, and replacing it in one leaves the other as it is.

**Finished when:** A document with pictures survives reload, sync, offline editing and going back to an old version.

**New words:** hash.

### Asset library

All your pictures and files in one place, and where each is used. (PRD §11)

**Today:** Works on one device.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  me->>me: Lists every file, and where it is used
  me->>st: You open one: asks for the original
  st->>me: The original, unchanged
  me->>me: Use it again: adds only its fingerprint
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The list and the previews. | The originals, and a list with names, sizes and dates. | Nothing. |

**We build it in this order:**

1. Keep the list in the workspace file: name, type, size, date, fingerprint.
2. Find out where each file is used by looking through the documents.
3. Browse, search, filter and preview.
4. Deleting a file shows where it is still used, and goes through the Recycle Bin.

| What can go wrong | What Zuno does |
|---|---|
| The list and the files don't agree | Zuno compares them and repairs the list. It never deletes a file to make them match. |
| You share a document | Others get the pictures in that document, not your library. |

**Finished when:** Removing a picture from a document leaves it in the library.

**New words:** hash.

## 0.4 Pages

### Opening and exporting files

Word, PDF, Markdown and others are converted on your device. Nothing is sent away to be converted. (PRD §10)

**Today:** Works on one device. Word files, web pages, Markdown and plain text go in. All of them come out again, and PDF too.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(255,216,75,.2)
    participant fi as Your file
  end
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(18,100,255,.14)
    participant d1 as Zuno document
  end
  fi->>me: You drop in a Word file
  me->>me: Reads it, without freezing the page
  me->>d1: Builds headings, tables and pictures
  me->>me: Says what it couldn't bring along
  d1->>fi: Export: makes a new file
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| All the work happens here. | The original file, in the library. | Nothing. |

**We build it in this order:**

1. 0.4: Word in and out, and PDF through the browser's print window.
2. Do the work in the background, so the page stays quick.
3. Keep the original in the library, in case the conversion isn't perfect.
4. 0.7: TEX and BIB. 0.8: the rest, with a public list that says edit, convert or preview.

| What can go wrong | What Zuno does |
|---|---|
| The file is broken or huge | It stops safely and says why. Your workspace isn't touched. |
| No browser can convert the format | You can attach and preview it. Sending private files to a converter on Zuno's server would break our own rule. |
| A file is made to do harm | Limits on size and depth, and nothing inside it is ever run. |

**Finished when:** A set of real Word files goes in and comes out with its structure intact.

**New words:** parser.

## 0.5 Collaborate

### Share with a person

You choose a person and what they may do. All your other documents stay out of reach. (PRD §13.1 to §13.3)

**Today:** The Share window shows how it will look.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>st: Moves this document to the shared shelf
  me->>sv: Guest list: Meera may edit "k3x9"
  sv->>ot: Bell: a document was shared with you
  ot->>sv: Open k3x9, please
  sv->>sv: On the guest list? Yes
  sv->>st: Fetches it, with the key to the shared shelf
  sv->>ot: Passes the document on
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Your own copy. | The document, now on the shared shelf. | Its id, its owner and Meera's role. No title and no text. Also a locked key to your shared shelf. |

**We build it in this order:**

1. Prototype 4 first: a key that opens the shared shelf and nothing else.
2. Ask for that second connection the first time somebody shares.
3. Make two tables: shares and members.
4. Write one function, `may(person, action, document)`. Every request has to ask it.
5. Invite by email address, and accept with an account. Zuno sends no email at first, so you pass the invitation on yourself.
6. Give the same answer whether or not that address has an account, so nobody can fish for names.
7. Build "Shared with me". Titles are fetched when you look, never stored.
8. Write tests that try to get in without permission, at every address the server has.

| What can go wrong | What Zuno does |
|---|---|
| You are offline | It still works. That is what the key is for. |
| You keep documents only on this device | Zuno asks you to connect storage first. Other people need somewhere to fetch it from. |
| Someone guesses an address | The guest list says no. The answer is "not found", so they can't even tell that it exists. |
| Your storage can't be reached | Zuno says so. Whoever has the document open keeps writing, and saving waits. |
| Someone breaks into Zuno's server | Shared documents are in danger. Private ones aren't: no key for them is there. |

**You decide:** How does the server reach shared documents, but never private ones? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** An independent check finds no way to open a document without permission.

**New words:** authorization, role.

### Share a folder

Everyone on a folder's guest list gets what is inside, now and later. (PRD §13.1)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>sv: Meera may edit folder "f7"
  me->>st: Moves what is inside to the shared shelf
  me->>sv: These ids are inside f7
  me->>me: Later you drag one more in: "Meera will see this. OK?"
  me->>sv: This one is inside f7 too
  ot->>sv: Open it, please
  sv->>sv: Not on its own list. On its folder's list? Yes
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Folder names, as always. | The documents, on the shared shelf. | Which ids are inside which shared folder. No names. |

**We build it in this order:**

1. Make a table that says which ids are inside which shared folder.
2. Teach `may()` to look at the document first, then at each folder above it.
3. An Editor of a folder can edit everything inside it, subfolders too. This is decided.
4. Ask before a private document goes into a shared folder.
5. Moving a document out takes the folder's people away from it.

| What can go wrong | What Zuno does |
|---|---|
| Someone is a viewer here and an editor there | The stronger role counts. |
| An editor adds a document to your folder | It is saved in your storage, so the folder has no holes when they leave. |
| A folder holds 2,000 documents | They move in batches with visible progress, and it can go on after a break. |

**You decide:** Who owns a document that an editor adds to your folder? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** A document added to a shared folder next month is open to the same people, without sharing it again.

**New words:** inheritance.

### Share by link, and guests

Anyone with the link can read, without an account. They can comment only if you turn that on. (PRD §3.3, §13.2)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as A guest
  end
  me->>sv: Make a link for k3x9
  sv->>me: Here it is. I keep only its fingerprint
  ot->>sv: Someone opens the link
  sv->>sv: Same fingerprint? Still switched on?
  sv->>st: Fetches k3x9
  sv->>ot: Read only
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The link, so you can copy it again. | The document, on the shared shelf. | The link's fingerprint, what it allows and when it ends. |

**We build it in this order:**

1. Put a long random secret in the link, after the #. Browsers leave that part out when they ask for a page, so it stays out of logs.
2. Offer read, or read and comment. Add an end date and an off switch.
3. Give a guest a short pass for this one document.
4. Keep guest comments off until the owner turns them on. Names are typed, and shown as "Guest".
5. Let the owner remove guest comments, and limit how many can arrive in a minute.
6. Ask search engines not to list shared pages.

| What can go wrong | What Zuno does |
|---|---|
| The link travels further than you wanted | Switch it off or make a new one. The old one stops at once. |
| Spam | Comments are limited, off by default and easy to remove. |
| Someone shares something harmful | Visitors can report a link, and whoever runs the server can switch it off. The file stays with its owner. |
| A guest wants to edit | They are asked to make an account. Guests never edit. This is decided. |

**Finished when:** A stranger with the link can read, and can do nothing else unless you allowed it.

**New words:** hash, rate limit.

### Edit together live

Everyone types in the same document, and sees the others within a second. (PRD §13.4)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>sv: Opens a line that stays open
  ot->>sv: Meera too. The guest list is checked
  sv->>st: First one in: fetches the document
  me->>sv: You type "Hello"
  sv->>ot: "Hello"
  sv->>st: Seconds later: saves
  sv->>me: Everyone sees "Saved"
  sv->>sv: Last one out: saves, then forgets everything
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A full copy of your own. | The document. | The open document, in memory only, for as long as someone has it open. |

**We build it in this order:**

1. Make a room for each open document: who is in it, and its text.
2. Check the guest list at the door, and again whenever it changes.
3. Give people who may only read a line that only listens.
4. Save to the owner's storage a few seconds after the last change, and at least every 30 seconds.
5. Never write text to disk, logs or error reports. A test checks this.
6. Move a document into its room without a gap when it becomes shared.
7. Set limits: people in a room, size of a change, changes per second.

| What can go wrong | What Zuno does |
|---|---|
| The server restarts | Every browser still has the text. They connect again and send what is missing. |
| The owner's storage is down | Typing goes on. Zuno shows "Waiting for storage" instead of "Saved". |
| Meera is on a train | Those changes wait on Meera's device and are joined later, as with your own two devices. |

**You decide:** What does "never stored" mean exactly? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Several people edit at once, one of them offline, and nobody's work is lost.

**New words:** WebSocket, memory.

### Names and cursors

You see who is here, and where they are typing. (PRD §13.4)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>sv: My cursor is here
  sv->>ot: Your cursor, with your name and colour
  ot->>sv: Closes the document
  sv->>me: Meera's cursor disappears
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Nothing. | Nothing. | Nothing. It passes cursors on and forgets them. |

**We build it in this order:**

1. Show everyone who is here, with picture and name.
2. Send cursor positions over the same open line, at most ten times a second.
3. Show the name next to each cursor, so colour is never the only clue.
4. Drop anyone who has been silent for 30 seconds.
5. Show people without an account as "Guest".

| What can go wrong | What Zuno does |
|---|---|
| The connection drops | The cursor goes after 30 seconds, instead of staying forever. |
| Fifty people are here | The nearest cursors are shown, and a number for the rest. |

**Finished when:** A cursor appears within a second, and disappears when its owner leaves.

**New words:** WebSocket.

### Comments

Notes beside the text, with replies. People who may only comment can't touch the text. (PRD §13.5)

**Today:** Comments and replies work for one person.

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  ot->>sv: About these words: "Who has the key?"
  sv->>sv: May Meera comment? Is it only a comment? Yes
  sv->>me: Shows it beside the text
  sv->>st: Saves it with the document
  me->>sv: You reply, or mark it as done
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A copy. | Comments, with the document. | Nothing, once it has been saved. |

**We build it in this order:**

1. Today a comment is a mark inside the text. Change that: a comment remembers its place, and the text stays as it is.
2. Send comments as a kind of message of their own. The server writes them in, so commenters never send changes to the text.
3. Reply, mark as done, open again, and delete your own. Owners can delete any.
4. Write @name to mention someone, which rings their bell.

| What can go wrong | What Zuno does |
|---|---|
| The words are deleted | The comment stays and quotes the old words. |
| A changed copy of the app sends an edit as a "comment" | The server takes only a comment's text, so there is nothing to slip in. |
| One marks it as done while another replies | The reply opens it again. |

**Finished when:** Someone who may only comment can't change a single letter, even with a changed copy of the app.

**New words:** validation.

### Notifications

A bell for invitations, changed access and mentions. Nothing for ordinary edits. (PRD §13.7)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>sv: Mentions Meera in a comment
  sv->>sv: Notes who, what kind and which id
  sv->>ot: The bell rings, or waits until Meera opens Zuno
  ot->>sv: Read
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Nothing. | Nothing. | Kind, people, document id and time. No title and no text. Removed after 90 days. |

**We build it in this order:**

1. Make a table for notices.
2. Start with three kinds: invited, access changed, mentioned.
3. Send them over the open line, or hand them over at the next start.
4. Group repeats: "Meera mentioned you 3 times".

| What can go wrong | What Zuno does |
|---|---|
| Meera loses access before reading it | The notice disappears too. |
| Someone mentions 200 people | Only people on the guest list can be mentioned, and only so many in a minute. |

**Finished when:** An invitation shows up within a second if Zuno is open, and at the next start if it isn't.

**New words:** event.

### Taking access away

You cross someone off the guest list, and the door closes at once. (PRD §25 D)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>sv: Take Meera off k3x9
  sv->>sv: Crossed off the guest list
  sv->>ot: Closes Meera's line at once
  ot->>sv: Later: changes made offline
  sv->>ot: Not accepted. They stay in a copy of your own
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Nothing new. | The document, unchanged. | The guest list without Meera, and a line in the visitor book. |

**We build it in this order:**

1. Tell open rooms about every change to the guest list, at once.
2. Remove the copy on Meera's device the next time it connects, unless it holds unsent changes.
3. Offer unsent changes as a document of Meera's own.
4. Say it honestly: what someone has read or copied can't be taken back.

| What can go wrong | What Zuno does |
|---|---|
| That device never connects again | The old copy stays there. No app can prevent that. |
| Meera still gets in through a folder or a link | Zuno shows every way in before you remove someone. |

**You decide:** What happens to changes someone made offline, before knowing they were removed? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Someone who is removed while typing can't send one more letter.

**New words:** revoke.

### Choosing between two versions

When two people's changes can't be joined safely, both stay until someone chooses. (PRD §14.2)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  ot->>ot: Offline: rewrites a paragraph
  me->>sv: Meanwhile you delete it
  ot->>sv: Back online: here is my version
  sv->>sv: Can't be joined safely. Keeps both
  sv->>me: Two versions, side by side
  me->>sv: Keeps one, the other, or a mix
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Both versions, until someone chooses. | Both. After the choice, the other one stays in the history. | Nothing. |

**We build it in this order:**

1. Reuse the screen from "Two devices, one document", with names added.
2. Show the difference word by word, with signs as well as colour.
3. Let people talk about it in a comment before choosing.
4. Note who chose, in the version history.

| What can go wrong | What Zuno does |
|---|---|
| Nobody chooses | Both stay. Nothing is thrown away because time has passed. |
| Two people choose at once | The first choice counts. The second person sees it and can change it. |

**Finished when:** No test ends with somebody's words gone and nobody told.

**New words:** conflict, diff.

### Handing a document over

Someone else becomes the owner, and the document moves into their storage. (PRD §25 D)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  box rgba(255,139,55,.18)
    participant s2 as Meera's storage
  end
  me->>sv: Meera should own k3x9
  sv->>ot: Do you accept? It will live in your storage
  st->>sv: Document, pictures and history
  sv->>s2: The same, piece by piece
  s2->>sv: Every fingerprint matches
  sv->>sv: Meera is the owner now. Same guest list
  me->>st: Your old copy goes to the Recycle Bin
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A copy, if you stay on the guest list. | Nothing, after 30 days in the bin. | The new owner. The id stays the same, so links still work. |

**We build it in this order:**

1. Ask the new owner first, and check that there is room.
2. Copy, compare, then switch. Never move.
3. Keep the same id, guest list and comments.
4. Make the old owner an editor.

| What can go wrong | What Zuno does |
|---|---|
| It stops halfway | Nothing has changed yet. It goes on from the last piece. |
| The new storage fills up | It stops, and you stay the owner. |

**You decide:** Can a document be handed over? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Every link still works, and at no moment does the document have no owner.

**New words:** transaction.

## 0.6 Control

### Suggestions

Someone proposes a change. The text stays as it is until you accept. (PRD §13.6)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  ot->>sv: Suggests: "big" becomes "large"
  sv->>me: Shown on top of the text, not in it
  me->>sv: "Accept"
  sv->>sv: May you accept? Yes. Now the word changes
  sv->>st: Saves it, with both names
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A copy. | Suggestions, beside the text. | Nothing. |

**We build it in this order:**

1. Make a suggestion a small record: where, what goes, what comes, by whom.
2. Draw it over the text. The text itself isn't touched.
3. Accept, reject, change it first, or accept all.
4. Build Zuno's minimal suggestion/review bridge on `prosemirror-changeset` + Automerge hex `author` IDs (`@manuscripts/track-changes-plugin` was rejected in POC 2; Yjs 14 is superseded if Automerge passes POC 6).
5. Leave suggestions out of exports, unless asked.

| What can go wrong | What Zuno does |
|---|---|
| The words underneath change | The suggestion is marked "look again" instead of landing in the wrong place. |
| Two suggestions overlap | Accepting one shows the other again, on the new text. |

**You decide:** May people who can only comment also suggest? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Rejecting every suggestion leaves the document exactly as it was.

**New words:** diff.

### Locks

Freeze a document, a section or one block, so nobody changes it by accident. (PRD §16.1)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>sv: Lock this section
  sv->>ot: A small lock appears
  ot->>sv: A change inside the locked part
  sv->>sv: Which blocks does it touch? A locked one
  sv->>ot: Not accepted. Your words are kept aside
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| A copy. | Which blocks are locked, and by whom. | Nothing. |

**We build it in this order:**

1. Let a lock name block ids: the whole document, a heading and what is under it, or one block.
2. Try each change on a spare copy in the room, and see which blocks come out different.
3. Owners can lock and unlock. Editors can if the owner allows it.
4. Show "locked" and "read only" differently. They are two separate things.
5. Say plainly that whoever can open the file in the owner's storage can get round a lock.

| What can go wrong | What Zuno does |
|---|---|
| Meera changed it offline, before it was locked | That version is kept beside the locked one, like any clash. |
| The person who locked it has left | The owner can always unlock. |

**Finished when:** Locks hold during live editing, and after offline changes arrive.

**New words:** validation.

### Document passwords

The document is scrambled with a password. Without it nobody can read it, not even Zuno. (PRD §16.2)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>me: The password becomes a key that scrambles the text
  me->>st: Saves only scrambled text
  ot->>sv: Opens it
  sv->>ot: Scrambled text. The server can't read it either
  ot->>ot: Types the password. Readable on this device only
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The key, while the document is open. | Scrambled text, pictures, comments and history. | Scrambled pieces, for a moment. Never the password. |

**We build it in this order:**

1. Turn the password into a key with a slow, well-tested recipe that browsers already have.
2. Scramble text, pictures, comments and history. The title stays readable, so you can find it.
3. Say it before the password is set: a forgotten one can't be reset.
4. Changing the password scrambles everything again.
5. Let someone independent check this part before release.

| What can go wrong | What Zuno does |
|---|---|
| The password is forgotten | Nobody can open the document any more. That is the price of real protection. |
| One block should be locked | The server can't check what it can't read. In these documents only the whole document can be locked. |

**You decide:** Is "forgotten means lost" acceptable? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** A copy of the file taken straight from Drive shows nothing readable except its title.

**New words:** encryption.

### Copying, printing, downloading

You can switch these off for other people. It slows copying down; it can't stop it. (PRD §16.3)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>sv: No downloads, printing or copying
  ot->>sv: Download, please
  sv->>ot: No. The button is hidden too
  ot->>ot: A photo of the screen still works
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Nothing. | Nothing. | Three switches for each shared document. |

**We build it in this order:**

1. Add three switches per document, for everyone except the owner.
2. Refuse downloads on the server. Hide the buttons and block copying in the app.
3. Put this next to the switches: "This discourages copying. It can't prevent it."

| What can go wrong | What Zuno does |
|---|---|
| Someone uses a changed copy of the app | They can copy whatever they can see. That is why Zuno calls it a deterrent. |

**Finished when:** Nowhere does Zuno promise more than this can do.

**New words:** deterrent.

### Access history

The owner can see who opened, changed or downloaded a document, and when. (PRD §16.4)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  ot->>sv: Opens k3x9
  sv->>sv: Visitor book: Meera, opened, 14:02
  me->>sv: Who has been here?
  sv->>me: The list. Only the owner gets it
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Nothing. | Nothing. | Who, what, which id and when. Never what was written. |

**We build it in this order:**

1. 0.5: start writing it down, so the history isn't empty when 0.6 shows it.
2. Make a table that can only be added to.
3. Write one line per visit, not one per key press.
4. Show: opened, edited, downloaded, printed (if the browser tells us), shared, access changed.
5. Say on the screen that opening the file directly in Drive isn't recorded.

| What can go wrong | What Zuno does |
|---|---|
| A guest came by | Shown as "Guest". A typed name proves nothing. |
| The list grows forever | Lines older than a year are removed. |

**You decide:** How long is it kept? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Every opening through Zuno has exactly one line in the book.

**New words:** audit log.

## 0.8 Files and storage

### More storage services

Nextcloud / WebDAV, S3-compatible buckets, Dropbox, and future domain-verified Google Drive. The app always asks for the same five things. (PRD §3.4)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant g1 as Google Drive
  end
  box rgba(255,139,55,.18)
    participant g2 as Nextcloud / WebDAV
  end
  box rgba(255,139,55,.18)
    participant g3 as Dropbox
  end
  me->>g1: "Write", said Google's way
  me->>g2: "Write", said WebDAV's way
  me->>g3: "Write", said Dropbox's way
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| One small translator for each service. | The same Zuno folder, wherever it is. | Which service you connected. |

**We build it in this order:**

1. Write one translator per service for the same five actions.
2. Run one set of tests on all of them: two devices, slow line, full storage, file removed behind Zuno's back.
3. Find out how each one tells apps about changes.
4. Repeat prototype 4 for each. Dropbox gives every app a folder of its own, and Nextcloud/WebDAV uses a user-selected Zuno folder, fitting the two shelves.
5. Apply for Dropbox's free production approval early. It is needed within two weeks after 50 users.
6. Support NAS users via OS-mounted folders in Chrome/Edge, self-hosted Docker (`server/files`) on the NAS, or Nextcloud/CORS-proxied WebDAV (Synology/QNAP built-in WebDAV lacks browser CORS headers out of the box).

| What can go wrong | What Zuno does |
|---|---|
| A service changes its rules or closes | Only its translator changes, and you can move to another storage. |

**You decide:** Which services come next? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** Every service passes the same tests.

**New words:** adapter.

### Moving to another storage

Your whole workspace moves, and the old copy stays until you say so. (Roadmap 0.8)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(255,139,55,.18)
    participant st as Old storage
  end
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant s2 as New storage
  end
  st->>me: Everything, piece by piece
  me->>s2: The same pieces
  s2->>me: Every fingerprint matches
  me->>me: Switches over
  me->>st: Old copy: stays until you remove it
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| How far it got. | Old and new, both complete, until you clean up. | The new connection. |

**We build it in this order:**

1. Copy, compare, then switch. The same recipe as handing a document over.
2. Remember how far it got, so it can go on after a break.
3. Send whatever you wrote in the meantime in a last round.
4. Keep ids and sharing. The server only learns about the new connection.

| What can go wrong | What Zuno does |
|---|---|
| It stops halfway | The old storage is still the real one. It goes on from the last piece. |
| The new storage is too small | Zuno compares the sizes before it starts. |

**Finished when:** A whole workspace moves, and nothing is missing.

**New words:** migration.

### Picture details

Camera, date and place, and your own notes. The picture file itself is never changed. (PRD §11.3, §11.4)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant ot as Meera's device
  end
  me->>me: Reads camera, date and place from the file
  me->>st: Your notes go on a separate card
  me->>st: When shared: a copy without the place
  st->>sv: Only that copy
  sv->>ot: Only that copy
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| What it read from the file. | The original, your card, and the copy for sharing. | Nothing. |

**We build it in this order:**

1. Already in 0.5: leave the place out of shared pictures, unless you choose to show it.
2. Read the three common kinds of details: EXIF, IPTC and XMP.
3. Show two lists: "From the file" and "Added by you".
4. Write "Not available" when something is missing. Never guess.

| What can go wrong | What Zuno does |
|---|---|
| A photo would tell strangers where you live | The shared copy has no place in it. |
| The details are damaged | Zuno shows what can be read, and says that the rest can't. |

**Finished when:** The original file is the same before and after, to the last byte.

**New words:** metadata.

### More ways to sign in

Add a second way in to the same account, such as Microsoft. (PRD §3.2)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(255,216,75,.2)
    participant go as Microsoft
  end
  me->>sv: I'm signed in. Add Microsoft too
  sv->>go: The same trip as with Google
  go->>sv: This is Microsoft person 88
  sv->>sv: One Zuno account, two doors
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Nothing. | Nothing. | Which sign-ins belong to which person. |

**We build it in this order:**

1. Add a second row for the same person in the sign-ins table.
2. Link only while the person is signed in. Never join two accounts because the email address matches.
3. Don't let anyone remove their last way in.

| What can go wrong | What Zuno does |
|---|---|
| Someone makes a Microsoft account with your email address | It opens nothing. Only ways in that you linked yourself count. |

**Finished when:** Both ways lead to the same workspace.

**New words:** OAuth.

## 1.0 Stable

### Trying to break in

A robot tries every door it shouldn't get through, before every release. (PRD §23.3)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(238,70,188,.14)
    participant ro as Test robot
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  ro->>sv: As a stranger: open k3x9
  sv->>ro: Not found
  ro->>sv: As a viewer: change a word
  sv->>ro: Not allowed
  ro->>sv: As an editor: change a word
  sv->>ro: Done
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Nothing. | Nothing. | Nothing. The tests use made-up people. |

**We build it in this order:**

1. From 0.1 on: test every address the server has, with each role and with nonsense.
2. Add a test that fails if someone adds an address without a permission check.
3. Limit tries per minute for sign-in, links and comments.
4. Never write keys, links or document text to logs.
5. 0.5: ask someone independent to look at it. 1.0: a full security check, with everything it finds fixed.

| What can go wrong | What Zuno does |
|---|---|
| A new feature forgets the check | The test fails before it can be released. |

**Finished when:** An independent check finds no way in.

**New words:** authorization, rate limit.

### Running it for real

The server at a real address: a safe connection, a nightly backup and easy updates. (PRD §22, §23.2)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Browsers
  end
  box rgba(122,90,248,.17)
    participant dr as Front door
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(122,90,248,.17)
    participant db as Database file
  end
  box rgba(0,216,125,.15)
    participant bk as Backup
  end
  me->>dr: Arrives over an encrypted line
  dr->>sv: Passes it on
  sv->>db: Accounts and guest lists
  db->>bk: A copy every night, kept somewhere else
  bk->>db: Practice: put last night's copy back
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Your documents, as always. | All documents, as always. | One database file, and a few secrets in its settings. |

**We build it in this order:**

1. Pack the server as one container, so it runs the same everywhere.
2. Keep secrets in a settings file that never goes into Git. Add an example file without real values.
3. Set up the encrypted line, a health check, and updates that can be undone.
4. Back up every night, and practise restoring.
5. Write a self-hosting guide that a beginner can follow.

| What can go wrong | What Zuno does |
|---|---|
| The database is lost | Every document is still in its owner's storage. Last night's copy brings accounts and guest lists back. |
| An update goes wrong | Go back to the copy made just before it. |
| The secret that locks the keys leaks | Make a new one. Everyone connects their storage again, once. |

**Finished when:** Someone else gets it running with the guide alone, and a restored backup works.

**New words:** container, HTTPS, self-hosting.

## 1.1 AI assistant

### Writing help (AI)

Optional help with grammar, tone and translation. It only ever makes suggestions. (PRD §12)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,216,75,.2)
    participant ai as AI service
  end
  me->>me: You select text and press "Fix grammar"
  me->>ai: Only that text, straight from your device
  ai->>me: A new wording
  me->>me: Shown as a suggestion. You decide
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| Your key to the AI service. | Nothing, until you accept. | Nothing. |

**We build it in this order:**

1. Keep it off until you turn it on. Off means no button and no request.
2. Use your own API key (**BYOK**, kept on your device) or a local model on your computer (such as Ollama with `OLLAMA_ORIGINS` set).
3. Because `OpenAI`, `Gemini`, and `Anthropic` block direct browser CORS calls, add either (a) a stateless RAM-only edge pass-through (e.g., Cloudflare Pages Function, keeping no key or text) for hosted convenience with explicit user consent, or (b) the optional Docker **Python + FastAPI** service (`1.1`) for self-hosters, Oracle VPS deployments, and workspace-wide RAG/citation search.
4. Show clearly what text leaves the device before the first request.
5. Bring every answer in as a suggestion, using the feature from 0.6.

| What can go wrong | What Zuno does |
|---|---|
| A provider blocks direct browser CORS (`OpenAI`, `Gemini`, `Anthropic`) | Route only through the user's explicit stateless edge pass-through (RAM only) or their Docker FastAPI service — never store keys or text on Zuno's server. |
| A document contains hidden orders for the AI | The AI can only propose words. It can't share, delete or open anything. |
| The answer is wrong | Nothing has changed until you accept it. |

**You decide:** Who pays for the AI? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** With AI off, no test can find a request to an AI service.

**New words:** API, model.

## 1.2 Extensions and API

### For other programs

Developers can build on Zuno, with only the permissions you give. (PRD §22)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Your device
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(122,90,248,.17)
    participant sv as Zuno's server
  end
  box rgba(238,70,188,.14)
    participant pr as Another program
  end
  me->>sv: Makes a key for "Backup tool": read only
  pr->>sv: What may I see?
  sv->>pr: These ids
  pr->>st: Reads the files, with permission from you
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The key, shown to you once. | Files in a form that is written down for everyone. | The key's fingerprint, and what it may do. |

**We build it in this order:**

1. Publish how Zuno's files are built, so any program can read them.
2. Open the server's own lists: accounts, sharing, notices. It can't offer documents that it doesn't have.
3. One key per program, with limits and an off switch.
4. Run extensions in a closed box in the browser. Each permission is asked for.

| What can go wrong | What Zuno does |
|---|---|
| A program misbehaves | Switch off its key. Nothing else is affected. |
| A new version of Zuno breaks old programs | The old way keeps working for an announced time. |

**You decide:** What comes first? My suggestion is in [section 8](#8-what-you-decide-and-when).

**Finished when:** A small example program, written only from the documentation, works.

**New words:** API.

## 1.3 Zuno ecosystem

### Together with Zuno Sheets

A table from Zuno Sheets inside a document, and one library for both. (PRD §21)

```mermaid
%%{wrap}%%
sequenceDiagram
  autonumber
  box rgba(18,100,255,.14)
    participant me as Zuno Docs
  end
  box rgba(255,139,55,.18)
    participant st as Your storage
  end
  box rgba(0,216,125,.15)
    participant sh as Zuno Sheets
  end
  sh->>st: Saves a table
  me->>st: Shows that table in a document
  sh->>st: The numbers change
  st->>me: The document shows the new ones
```

| Stays on your device | Stays in your storage | Stays on Zuno's server |
|---|---|---|
| The last numbers, for when you are offline. | Documents, tables and one shared library. | One account for both. |

**We build it in this order:**

1. Use the same account, storage connection and library.
2. Agree on one way to point at a table, as with a link to a document.
3. Keep the last numbers in the document, so it still opens offline.

| What can go wrong | What Zuno does |
|---|---|
| Someone may see the document but not the table | They see the last numbers with their date, if you allow it. |

**Finished when:** A picture added in one app can be used in the other, without a second copy.

**New words:** id.
