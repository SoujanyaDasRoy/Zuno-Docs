---
paths:
  - "src/**/*"
---

# The front end

`src/modules.test.ts` fails if a module uses one it may not. docs/engineering/architecture.md, section 11, has the reasons.

| Folder in `src` | What it holds | May use |
|---|---|---|
| `library` | Documents, files, old versions, folders and tags: types, saving, merging, search. `disk.ts` alone touches the browser's database; `library.ts` alone changes the workspace | nothing |
| `ui` | Buttons, menus, dialogs, icons, colours (`ui.css`), movement (`motion.ts`), theme and text size (`look.ts`), shortcuts (`keys.ts`) | nothing |
| `home`, `editor`, `assets`, `search`, `share`, `settings` | One screen each | `library`, `ui` |
| `app` | Sidebar, menus, addresses; puts the screens together | all of the above |
| `site` | The public pages. `/` is plain HTML (`index.html`, `site.css`), and so is `404.html`; `/sign-in/` and `/sign-up/` are one page (`gate.tsx`). Nothing uses this folder | `library`, `ui` |

- Save through `save`, `edit` or `typed` in `library.ts`, never straight to the database. They notice when another tab changed the same document.
- Colours come from variables in `ui.css`, which has values for both themes. A hue such as `c-blue` sets the shades of a folder or tag.
- Movement comes from `ui/motion.ts` and must respect the reduced-motion setting.
- Letters are sized in `rem`, so they follow the text size people choose. The document's own text uses `--px`, which stays fixed on printed pages.
- Whatever adds something to a document runs `after` (`editor/lines.ts`) first, so it never replaces what is selected. Tiptap takes a picture's caption for a line of text; `editor/figure.ts` keeps it from becoming a heading or a list.
- A page starts at the same word at every zoom, on every screen and on paper. So pages are measured at one fixed size (`atOneSize` in `editor/pages.ts`), never at the size on the screen.
- Features the design shows but the app doesn't have yet call `soon('…')`. Replace that call when you build one.
- Never open a web page, an SVG or an XML file in a tab: a script in it could read every document. `viewType` in `library/files.ts` says what may open. Everything else is only downloaded.
- `scrollIntoView` and `scrollTo` give back a promise in new browsers, which React takes for a clean-up function. In an effect, write `void` in front of them.
- `library/sample.ts` is the made-up workspace for people who choose examples on the Welcome screen.
- When two versions can't be merged, the second becomes a document with `twin` set. `library/compare.ts` joins them again: `settled` makes the text from someone's choices, and no choice may lose a word.
- `public/offline.js` lets Zuno open without internet. `vite.config.ts` puts the list of files in it. It never touches `/api`, and an open tab keeps the files of its own version. It is off while developing.
- `public/_headers` says what pages may load once they are on Cloudflare: scripts only from files of our own, so never write one inside a page. The dev server doesn't send these rules. Check anything new that loads or runs with a build that has them.
- Printing from the browser's menu uses the rules at the end of `app/app.css`; Ctrl+P in a document uses `editor/Print.tsx`.
- Tests are `*.test.ts` files that Node runs directly. Imports of values need the `.ts` ending there, and `.tsx` files can't be loaded, so keep logic worth testing in `.ts` files.
