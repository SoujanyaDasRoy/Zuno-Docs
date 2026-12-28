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
| `app` | Sidebar, menus, addresses; puts the screens together | everything |

- Save through `save`, `edit` or `typed` in `library.ts`, never straight to the database. They notice when another tab changed the same document.
- Colours come from variables in `ui.css`, which has values for both themes. A hue such as `c-blue` sets the shades of a folder or tag.
- Movement comes from `ui/motion.ts` and must respect the reduced-motion setting.
- Letters are sized in `rem`, so they follow the text size people choose. The document's own text uses `--px`, which stays fixed on printed pages.
- Whatever adds something to a document runs `after` (`editor/lines.ts`) first, so it never replaces what is selected. Tiptap takes a picture's caption for a line of text; `editor/figure.ts` keeps it from becoming a heading or a list.
- A page starts at the same word at every zoom, on every screen and on paper. So pages are measured at one fixed size (`atOneSize` in `editor/pages.ts`), never at the size on the screen.
- Features the design shows but the app doesn't have yet call `soon('…')`. Replace that call when you build one.
- Never open a web page, an SVG or an XML file in a tab: a script in it could read every document. `viewType` in `library/files.ts` says what may open. Everything else is only downloaded.
- `scrollIntoView` and `scrollTo` give back a promise in new browsers, which React takes for a clean-up function. In an effect, write `void` in front of them.
- `library/sample.ts` is the made-up workspace a new browser starts with.
- Tests are `*.test.ts` files that Node runs directly. Imports of values need the `.ts` ending there, and `.tsx` files can't be loaded, so keep logic worth testing in `.ts` files.
