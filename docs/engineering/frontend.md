# Finishing the front end

**Status:** a list, made 2026-12-25. Parts 1 and 2 (2026-12-26) and part 3 (2026-12-27) are built. Parts 4 to 6 are still to do.

**Decided 2026-12-25:** the front end gets finished first, with no dead button, page or setting. The backend comes after it.

The *front end* is everything you see and click. This note lists every place where it stops, and what has to be there instead.

How to read it:

- **Dead:** it's on the screen, but it does nothing, or only says that it isn't built yet.
- **Stuck:** it works, but then you can't go on, go back or change it.
- **Missing:** it doesn't exist at all.
- "My suggestion" and "I" mean Claude, who wrote this list. You decide.
- `§` numbers point to [prd.md](../product/prd.md).

How I found them: I pressed every button on every screen, at computer and phone size (about 635 clicks), read the code, and compared both with the PRD.

| Part | Dead | Stuck | Missing |
|---|---|---|---|
| [1. Finding your way](#part-1-finding-your-way) | 0 | 0 | 0 |
| [2. Writing and pages](#part-2-writing-and-pages) | 0 | 0 | 0 |
| [3. Files, old versions and templates](#part-3-files-old-versions-and-templates) | 0 | 0 | 0 |
| [4. Getting in, and where documents live](#part-4-getting-in-and-where-documents-live) | 1 | 0 | 6 |
| [5. Together](#part-5-together) | 4 | 2 | 7 |
| [6. Control](#part-6-control) | 0 | 0 | 4 |
| **Left: 24 of 68** | **5** | **2** | **17** |

## The dead ones, in a picture

![Pieces of the screens with a ring and a number on every control that does nothing](../assets/dead-buttons.png)

The picture was made before part 1. Numbers 1 to 5, 14 to 23 and 36 to 38 work now.

## The whole flow

How someone moves through Zuno, and where they get stopped today.

```mermaid
flowchart TB
  welcome["Welcome<br/><b>missing</b>"]:::no --> signin["Sign in<br/><b>missing</b>"]:::no --> where["Where documents live<br/><b>missing</b>"]:::no --> home["Home<br/><b>works</b>"]:::yes
  home --> you["Your menu, Settings<br/><b>works</b>"]:::yes
  home --> find["Folders, tags, search, bin<br/><b>works</b>"]:::yes
  home --> doc["Document in Canvas<br/><b>works</b>"]:::yes
  home --> inbox["Inbox<br/><b>dead</b>"]:::no
  home --> assets["Assets<br/><b>works</b>"]:::yes
  doc --> old["Version history<br/><b>works</b>"]:::yes
  doc --> pages["Pages<br/><b>works</b>"]:::yes --> print["Print and PDF<br/><b>works</b>"]:::yes
  doc --> share["Share<br/><b>dead</b>"]:::no --> guest["Guests, locks<br/><b>missing</b>"]:::no
  classDef yes fill:#1fd47f33,stroke:#0b8a4b,stroke-width:3px
  classDef no fill:#d6003f14,stroke:#d6003f,stroke-width:2px,stroke-dasharray:6 4
```

## The list

The parts are in the order I suggest building them.

### Part 1: Finding your way

**Without the backend:** all of it works for real.

**Built 2026-12-26.** The button "See the code" on the About page waits until Zuno's code has a public home. Checked too: the downloaded ZIP file opens in Windows, a workspace saved by the older version still opens, and a finger can drag the lines of "Your list". The finger was a simulated one, not yet a real phone.

| # | What | Today | What it needs to do |
|---|---|---|---|
| 1 | **Settings** (sidebar, phone menu) | **Works.** | Open a page with [every setting](#what-goes-in-settings). |
| 2 | **Workspace name** (top of the sidebar and phone) | **Works.** | Open a menu to rename the workspace and change its colour. Switching comes with number 49. |
| 3 | **Your name** (bottom of the sidebar) | **Works.** | Open that same menu: you, light or dark, Settings. |
| 4 | **Tags** on a document or a card | **Works.** | Show every document with that tag. |
| 5 | **A document in the Recycle Bin** | **Works.** | Open it to read, with "Put it back" and "Delete for good". |
| 6 | **Who you are** | **Works.** | Your own name and colour or picture, changed in Settings. |
| 7 | **Folders** | **Works.** | Click the name to open it and the arrow to fold it. Move it, and pick a colour. |
| 8 | **Your tags** | **Works.** | A ⋯ menu on every tag. Deleting a tag keeps its documents. |
| 9 | **Recycle Bin** | **Works.** | "Empty the bin". A deleted document no longer offers to be deleted once more. |
| 10 | **A name left empty** (new folder, new tag) | **Works.** | Say what is missing, next to the box. |
| 11 | **A wrong address, or something deleted** | **Works.** | One clear page: what happened, and the way home. |
| 12 | **Search** | **Works.** | Also take you to a folder, a tag or a setting, switch between Canvas and Pages, and filter by the day a document was made (§6.2, §6.3). |
| 13 | **A sidebar of your own** | **Works.** | Choose what it shows and in which order, and add sections (§4.2). |

#### What goes in Settings

| Page | What you can change there | Built in part |
|---|---|---|
| **You** | Your name, colour or picture | 1 |
| **Look** | Light, dark, or the same as your device. Text size. High contrast (§18.4) | 1 |
| **Workspace** | Its name and colour | 1 |
| **Keyboard** | See every shortcut, and change it (§18.3) | 1 |
| **Your data** | How much room Zuno takes in this browser. Download everything. Remove the examples. Delete everything | 1 |
| **About** | Version, licence and source code | 1 |
| **Pages** | Paper size and margins for new documents. Which tools the toolbar shows (§18.3) | 2 |
| **Storage** | Where documents live, and which services are connected (§3.4) | 4 |
| **Accounts** | Who is signed in here. Sign out, or delete an account (§3.1) | 4 |
| **Notifications** | What you want to hear about (§13.7) | 5 |

There is no switch for AI until there is AI. A switch with nothing behind it would be dead too.

### Part 2: Writing and pages

**Without the backend:** all of it works for real.

**Built 2026-12-26** from the approved drawings. Only the Settings page "Pages" had no drawing; it follows the look of the other Settings pages.

Good to know:

- **Printing** uses the browser's own print window. To get a PDF, choose "Save as PDF" there.
- **Pages** start at the same word at every zoom, on every screen and on paper.
- **Formulas** use a maths font your computer already has. On another computer they can look a little different, and now and then move something to the next page.
- **A joined table cell taller than a page** can't be split. On the screen that page gets longer; on paper the cell takes a second sheet, which has no page number.
- **Markdown** has no signs for colours, sizes and comments. Lines you leave alone keep them; a line you change a lot there can lose them.
- **Tried in Chromium only,** the browser inside Chrome and Edge, with a simulated finger. Not yet in Firefox or Safari, or on a real phone.

**Decided 2026-12-26** (§25):

- Printed pages are always white, in the dark theme too. Dark paper wastes ink.
- The fonts, sizes and colours you pick in Pages also show in Canvas, so text never seems to change by itself. Only the paper, margins, headers, footers and page numbers stay in Pages.

| # | What | Today | What it needs to do |
|---|---|---|---|
| 14 | **Print** (⋯ menu, Pages toolbar) | **Works.** | Print clean pages. The same window can save a PDF (§10.1). |
| 15 | **Font** | **Works.** | A short list of free fonts, each shown in its own letters, also for right-to-left writing (§19). |
| 16 | **Text size** | **Works.** | Change the size of the words you selected. |
| 17 | **Text colour** | **Works.** | A few colours that stay readable in both themes. |
| 18 | **Line spacing** | **Works.** | Tight, normal or wide. |
| 19 | **Margins** | **Works.** | Open "Page setup": paper size, upright or sideways, and margins (§7.3). |
| 20 | **The ruler's two triangles** | **Works.** | Drag them to change the margins. |
| 21 | **Header and footer** | **Works.** | Write at the top and bottom of every page, and choose where the page number goes. |
| 22 | **Page break** | **Works.** | Start a new page here. |
| 23 | **Equation** (/ menu) | **Works.** | Type LaTeX, a way to write formulas, and see it drawn as you type (§8.2). |
| 24 | **Pages on a phone** | **Works.** | Real sheets that fit the screen, with the page tools in a panel. |
| 25 | **Tools for one block** | **Works.** | The same tools in Pages and on a phone, there big enough for fingers. |
| 26 | **Moving a list item in** | **Works.** | Both buttons, everywhere. |
| 27 | **Long paragraphs and tables** in Pages | **Works.** | Continue on the next page. |
| 28 | **Outline** (the list of headings) | **Works.** | Open it on any screen. |
| 29 | **Comments** | **Works.** | A panel with open and resolved comments. Change and delete your own. |
| 30 | **The name under a title** | **Works.** | Show who made the document. |
| 31 | **Code** | **Works.** | Pick the language, colour the code, copy it (§8.1). |
| 32 | **Pictures** | **Works.** | A small toolbar: size, crop, side, replace, describe (§8.5). |
| 33 | **Tables** | **Works.** | Set a column's width, join cells and colour them (§8.6). |
| 34 | **Show as Markdown** | **Works.** | Read, copy, download and change it (§7.1). |
| 35 | **Table of contents** | **Works.** | Make one from the headings, with page numbers (§9). |

Equations and coloured code each use a ready-made tool, called a *library*: [stack.md](stack.md#11-what-the-front-end-uses-today) says which.

### Part 3: Files, old versions and templates

**Without the backend:** all of it works for real, kept in this browser.

**Built 2026-12-27** from the approved drawings.

What Zuno does with each kind of file (§10):

| File | What happens |
|---|---|
| Markdown, plain text | Opens as a document you can write in |
| Word (.docx), web page | Zuno makes a document from it. The file itself stays in Assets, unchanged |
| Picture, video, sound | Shows or plays in the document |
| PDF | Stands on a card, and opens in a tab of its own |
| Anything else, also Word files from before 2007 (.doc) | Stands on a card, and can be downloaded |

Good to know:

- **Word files** lose their fonts, colours, headers and footers when you open them here. A receipt beside the document says what came along and what stayed behind.
- **Before you download,** the window says what stays behind in that kind of file, such as comments and your own facts.
- **Old versions** are kept each time nobody has typed for ten minutes, and before one is put back. Comparing shows one text: new words are underlined, removed words are crossed out. Side by side comes with number 56.
- **A deleted file** goes to the Recycle Bin for 30 days. Zuno first shows which documents still use it.
- **Pages inside a document** go to the bin with it, and come back with it.
- **The list of links and pages inside** stands under the text in Canvas. Pages shows only what gets printed.
- **Still waiting:** what a file says about itself, such as the camera and the place of a photo. Assets shows only its kind, size, measurements and date.
- **Tried in Chromium only,** with real Word files going in and out. Not yet in Firefox or Safari, or on a real phone.

**Decided 2026-12-26:**

- All old versions stay for two days, then one a day for a month, then one a week. A version with a name always stays.
- Copying a document doesn't copy its files. Both use the same one, and replacing it in one leaves the other as it is.
- [Mammoth](https://github.com/mwilliamson/mammoth.js) opens Word files and [docx](https://github.com/dolanmiu/docx) saves them. [stack.md](stack.md#11-what-the-front-end-uses-today) has their licences.

| # | What | Today | What it needs to do |
|---|---|---|---|
| 36 | **Assets** (sidebar, phone) | **Works.** | One place for every picture and file: search, filter, look closer, see where it's used, and use it again (§11). |
| 37 | **Version history** (⋯ menu) | **Works.** | Old versions, by day and person. Open one, compare it with today's, and put it back without losing today's (§15). |
| 38 | **Dropping a file that isn't a picture** | **Works.** | A card in the document that opens the file. Sound and video play right there (§8.5). |
| 39 | **Open a file** | **Works.** | Word and web pages too. Any other file becomes a card (§10). |
| 40 | **Download** | **Works.** | Word, PDF, web page and plain text too (§10). |
| 41 | **Templates** | **Works.** | Save any document as a template. Rename, copy and delete your own (§17.2). |
| 42 | **Document details** | **Works.** | Add a description and facts of your own, such as "Due date", and search for them (§17.3). |
| 43 | **Links to this document** | **Works.** | Show which documents link here (§5.5). |
| 44 | **Pages inside pages** | **Works.** | Put a document inside another one (§5.1). |

### Part 4: Getting in, and where documents live

**Without the backend:** 45, 46, 49 and 51 work for real on this device. Signing in and cloud storage are complete screens that [wait for the backend](#until-the-backend-exists). **Hosting decided 2026-12-29:** the static frontend ships on **Cloudflare Pages** (`$0`, unlimited bandwidth, no credit card); sign-in/API backend evaluation targets **Leapcell + Neon Postgres** vs. **Cloudflare Workers + Hyperdrive + Neon** (`$0`, no credit card).

**Decide first:** when Zuno says "Saved" (`storage` and sign-in order updated `2026-12-29`: **S3-compatible** buckets + **Dropbox `app_folder`** + local/NAS folder picker first in `0.1`; **Google Drive `drive.file`** stays in Testing mode for ≤100 testers until verified domain funding). See [backend.md](backend.md#8-what-you-decide-and-when).

| # | What | Today | What it needs to do |
|---|---|---|---|
| 45 | **The "Saved" sign** | **Dead.** Nothing happens. | Open a small panel: where this document is kept, when it was saved, and what still waits to sync (§14.1). |
| 46 | **Welcome** | **Missing.** A new person lands in someone else's made-up library. | Say what Zuno is, ask your name and your workspace's name, and start empty or with examples. |
| 47 | **Sign in and sign out** | **Missing.** | Continue with an account you already have (§3.2). |
| 48 | **Where documents live** | **Missing.** Nothing warns you that clearing the browser's data deletes your documents. | Choose browser storage (with that warning in plain words), local/NAS folder, **S3-compatible** bucket (Cloudflare R2, AWS S3, GCS, MinIO, Backblaze B2), **Dropbox**, or your own server (`0.2` Docker / `0.8` Nextcloud/WebDAV) (§3.4). |
| 49 | **Several accounts** | **Missing.** | Add one, switch, sign out. Each has its own workspace (§3.1). |
| 50 | **When something goes wrong** | **Missing.** | A clear screen for each: no internet, storage full, storage disconnected, a file that's gone (§14.1). |
| 51 | **Opening Zuno without internet** | **Missing.** An open page keeps working, but Zuno can't start. | Start and work without internet. |

### Part 5: Together

**Without the backend:** 56, 57 and 64 work for real. The others are complete screens that [wait for the backend](#until-the-backend-exists).

**Decide first** (§25): what people can be allowed to do, and whether a document can be handed over to someone else. My suggestions: view, comment or edit; and yes, if the new owner accepts.

| # | What | Today | What it needs to do |
|---|---|---|---|
| 52 | **Invite someone** (Share) | **Dead.** Switched off. | Type an email address and choose what they may do. Change it later, or remove them (§13). |
| 53 | **Anyone with the link** (Share) | **Dead.** Switched off. | Make a link, copy it, switch it off again. |
| 54 | **Guests can comment** (Share) | **Dead.** Switched off. | Let people without an account comment. They can never edit (§3.3). |
| 55 | **Inbox** (sidebar, phone) | **Dead.** Says it isn't built yet. | Replies, mentions, invitations and access changes in one list (§13.7). |
| 56 | **Two versions that don't fit together** | **Stuck.** Both are kept, but as two documents that you compare by eye. | Show them side by side: keep one, keep both, or pick piece by piece (§14.2). |
| 57 | **Recents** | **Stuck.** Only shows what was opened or edited. | Also what was commented, shared or put back (§4.3). |
| 58 | **What a guest sees** | **Missing.** | The document without the writing tools. |
| 59 | **No access** | **Missing.** | Say so, and let people ask the owner. |
| 60 | **Sharing a folder** | **Missing.** | The same window, saying that it covers everything inside (§13.1). |
| 61 | **Shared with me** | **Missing.** | A place in the sidebar for other people's documents. |
| 62 | **Mentioning someone** | **Missing.** | Type @ and a name. That person finds it in their inbox. |
| 63 | **Who else is here** | **Missing.** | Faces at the top, and a cursor with a name in the text (§13.4). |
| 64 | **Suggesting changes** | **Missing.** | Write a change that the owner accepts or rejects (§13.6). |

### Part 6: Control

**Without the backend:** locks and passwords work for real in this browser. They only start to matter once other people can open a document.

**Decide first:** is "a forgotten password means a lost document" acceptable? My suggestion: yes, with a clear warning.

| # | What | Today | What it needs to do |
|---|---|---|---|
| 65 | **Locks** | **Missing.** | Protect a document, a section or a block from changes, and take the lock off again (§16.1). |
| 66 | **Document password** | **Missing.** | Ask for it before the document opens (§16.2). |
| 67 | **No downloading, printing or copying** | **Missing.** | Three switches in Share, saying honestly that they only discourage it (§16.3). |
| 68 | **Who did what** | **Missing.** | Who opened, changed, downloaded or shared a document, and when (§16.4). |

## What can wait

Nothing on the screen leads to these, so nothing is dead without them. My suggestion is to leave them in their own release in the [roadmap](../product/roadmap.md): diagrams and charts, footnotes and citations, new sections with their own page setup, camera details of pictures, AI help, and extensions.

## Until the backend exists

Some screens can't do their real work without a server. My suggestion:

- **Build them completely, and let them work inside this browser.** You can invite Meera, choose what they may do and see their name in the list.
- **Never pretend.** One line on the screen says that nobody gets an invitation yet. Zuno never says "Sent" when nothing was sent.
- **Keep the server's future work in one file.** The backend can then take over without changing the screens.

## How we do each part

1. I draw the new screens, light and dark. You say what you'd change.
2. I build them.
3. I press every button again, and you try it. Then its line here says **Works**.

This takes screens from releases 0.1 to 0.6 forward. A release still counts as finished only when its backend works too.

**The front end is finished when:**

- pressing every button on every screen finds none that does nothing or says "isn't built yet";
- every page opens with a click and has a way back;
- all of it works on a phone, with only a keyboard, and in both themes.
