# Morpheus Workspace

A local-first personal desk for pinned browser tools, recent work, notes, and to-dos.
It is a standalone static site with three switchable skins that share the same data
and the same actions:

| Skin | What it is |
| --- | --- |
| **Original** | A paper desk in a black catalogue frame. Paper / Night themes, printed grain, and a personal wallpaper. |
| **Game menu** | A gothic action menu with original static SVG art, ambient motion, and keyboard shortcuts. |
| **Terminal** | An IDE-like workspace: file tree, tabs, editor pane, a working local shell, and five color themes. |

The brand name is **Morpheus**. Nothing is uploaded: there is no account, hosted
storage, analytics, or sync. A workspace uses local storage and IndexedDB on this device and
disappears when site data is cleared.

## Requirements

- Node.js 22.23.4 or newer
- npm

## Develop

```sh
npm install
npm run dev
```

The dev server runs at <http://localhost:4388>.

## Build

```sh
npm run build
```

Static output is written to `dist/`. Preview the production build with:

```sh
npm run preview
```

## Deploy to Cloudflare Pages

Create a **separate** Cloudflare Pages project for this directory. Do not reuse the
homepage project or its build command.

- Framework preset: **Astro** (or None)
- Root directory: `workspace`
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variables: `NODE_VERSION=22.23.4` (Astro 7 requires Node 22.23.4 or newer; the `.nvmrc` file requests the same version)

For a direct upload without Git integration:

```sh
npm run build
npx wrangler pages deploy dist --project-name morpheus-workspace
```

Then attach `workspace.yourdomain.com` (replace `yourdomain.com`) as a custom domain
on that Pages project. The page uses root-relative asset URLs, so it expects to be
served from the root of its own subdomain.

`public/_headers` and `public/robots.txt` are copied into the build. The site is
marked `noindex` on purpose.

## Using the workspace

All three skins expose the same features:

- **Rename** the workspace.
- **Pin tools** with a name and an `http(s)` URL. Opening a pin records a launch.
- **Recent work** shows launches and note edits; open an item again from the list.
- **Notes** with a title and a longer body.
- **To-dos** with add, complete / reopen, and delete.
- **Appearance**: Paper / Night theme for Original, a Terminal color theme, and an
  optional wallpaper image, resized in the browser before it is stored.
- **Switch skins** at any time. The choice is saved with the workspace.

The Original skin uses the Paper / Night theme and wallpaper. The Game skin has one
fixed gothic palette. The Terminal skin has five color themes, selectable from the
picker in its title bar, from Appearance, or with the `palette` command.

### Terminal color themes

| Theme | Notes |
| --- | --- |
| **Morpheus** | The default local teal. |
| **Dark+** | VS Code Dark+ inspired. |
| **Light+** | VS Code Light+ inspired. |
| **Solarized Dark** | Solarized dark base. |
| **Monokai** | Classic Monokai base. |

The terminal theme is stored separately from the Original Paper / Night theme, so
switching one does not change the other.

### Terminal commands

Open the Terminal skin and type `help`. Highlights:

```text
ls                                  workspace summary
view <desk|pins|recent|notes|tasks> switch files
pin "Name" https://example.com      pin a tool
open <n>                            open pinned tool n
note Title | Body                   save a note
notes                               list notes
todo Buy milk                       add a to-do
todos                               list to-dos
done <n>                            toggle to-do n
recent                              list recorded launches and note edits
rename <name>                       rename the workspace
skin <original|game|terminal>       switch interface
theme <paper|night>                 set the Original theme
palette <name>                      set the Terminal color theme
palettes                            list Terminal color themes
clear                               clear the terminal output
```

`Ctrl+\`` focuses the command line. `↑` / `↓` walk command history.

### Game keyboard

- `1`–`6` jump to a section
- `↑` / `↓` move through the section menu
- `Home` / `End` jump to the first / last section
- `Enter` selects

## Storage schema

Local storage key: `morpheus.workspace.v1`. On first load, existing notes and wallpaper are copied into the `content` store of the `morpheus.workspace` IndexedDB database. The app reads back both records before removing those fields from local storage.

```json
{
  "version": 2,
  "name": "My workspace",
  "skin": "original",
  "theme": "paper",
  "terminalTheme": "morpheus",
  "pins": [{ "id": "", "title": "", "url": "", "time": 0 }],
  "tasks": [{ "id": "", "title": "", "done": false, "time": 0 }],
  "visits": [{ "id": "", "pinId": "", "title": "", "url": "", "time": 0 }]
}
```

Records are normalized and bounded on read and write. The store validates URLs
(`http` / `https` only), trims text, caps list sizes, and rejects oversized
wallpapers. Storage errors are surfaced in the shared dialog or toast.

## Project structure

```text
workspace/
├─ public/
│  ├─ art/game-backdrop.svg   original static art (no game assets)
│  ├─ art/paper-grain.svg     locally generated paper texture
│  ├─ favicon.svg
│  ├─ _headers               Cloudflare Pages headers
│  └─ robots.txt
├─ src/
│  ├─ layouts/Base.astro     document shell, boot, handlers
│  ├─ pages/index.astro      the single page
│  ├─ scripts/
│  │  ├─ app.js              boot, skin dispatch, focus, storage sync
│  │  ├─ store.js            localStorage schema and actions
│  │  ├─ ui.js               DOM, dialog, toast, formatting, image resize
│  │  ├─ actions.js          shared user actions and forms
│  │  ├─ terminal-commands.js
│  │  └─ skins/              original.js, game.js, terminal.js
│  └─ styles/                base.css and one stylesheet per skin
├─ astro.config.mjs
├─ .nvmrc                    Node version used by Cloudflare Pages
└─ package.json
```

## Notes on the design

- The Game skin uses only original SVG/CSS art. It does not include Persona,
  Devil May Cry, Dell, or any other third-party logos, artwork, or trademarks.
- The Original skin is an homage to 1996 catalogue typography and colour blocking,
  not a reproduction of Dell artwork. Its paper grain is a locally generated SVG
  texture (`public/art/paper-grain.svg`).
- No video files or remote assets are used. Fonts are system fonts.
- Motion uses CSS only and respects `prefers-reduced-motion: reduce`.
- The older prototype in `../public/workspace/` and the Morpheus homepage skins
  are intentionally untouched.

## Manual test checklist

- [ ] Rename the workspace; the name changes in all three skins and the page title.
- [ ] Pin a tool, open it, and confirm a launch appears in Recent work.
- [ ] Add, edit, and delete a note in each skin.
- [ ] Add, complete, reopen, and delete a to-do in each skin.
- [ ] Upload a wallpaper and switch between Paper and Night.
- [ ] In Terminal, open the color theme picker and choose Light+, then reload.
- [ ] In Terminal, run `palette monokai` and `palettes`.
- [ ] Switch skins, reload, and confirm the last skin and terminal palette are restored.
- [ ] In Terminal, run `help`, `pins`, `note Title | Body`, `todo Buy milk`, and `done 1`.
- [ ] In Game, use `1`–`6`, `↑` / `↓`, `Home` / `End`, and `Enter`.
- [ ] Test at 390px wide, 900px tall, and with the keyboard only.
- [ ] Clear site data and confirm the workspace returns to a clean desk.
