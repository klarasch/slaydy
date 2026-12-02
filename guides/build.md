# Building the deck

Read at `SKILL.md` §2, step 3, before creating anything: where the deck folder goes, what is copied
into it, the skeleton `deck.html` starts from, and the build and lint that make the share file.

**Set up the folder.** Always create a new output folder named from the topic in kebab-case
(`q3-platform-review/`) next to the user's working files (in Cowork: inside the folder the user
shared with you) — never inside this skill's folder.

**On a chat surface (Claude desktop/web, no folder of the user's in play), put that folder in
scratch space — `/tmp/slaydy/<slug>/` — not in the working directory.** Everything you create
in the working directory is handed to the user as a file. The workspace is yours: `deck.html`,
the runtime, the theme copies, the font. Handing those over is the failure mode this rule
exists to prevent — the user gets `deck.html` alongside the export, opens the wrong one, and
finds a deck that can't export itself. Build in `/tmp`, then write **only** the standalone into
the working directory. One file reaches the user, every time. With the `Artifact` tool (`SKILL.md` §1), the
artifact page stays in `/tmp` too: the link is what reaches the user.

**Copy the install into the deck folder.** List this skill's folder (`ls`), then copy
**everything in it**, byte for byte, except:

- the `.md` docs — they are for you, not the deck
- `formats/`, `guides/` and `outputs/` — also for you
- `standalone.py`, `standalone_hook.py`, `preview.py`, `lint.json` and `skeleton.html` — tools,
  not deck files
<!-- needs: stylekit/ -->
- `stylekit/` — the guide, the taste board and the sample deck: tools, not deck files
<!-- /needs -->
<!-- needs: styles/ -->
- `styles/` — not copied as a folder. The chosen style goes in file by file (`SKILL.md` §4): its
  `style.css` as `styles/<style>.css`, and its `light.css` and `dark.css`, when it has them, as
  `themes/<style>-light.css` and `themes/<style>-dark.css`. A brand's style usually has neither
  and takes the brand's theme, which comes from `themes/` as below
<!-- /needs -->
- `icons/` — not copied as a folder; the symbols a deck uses are embedded into it as a sprite
  (`LAYOUTS.md`, Icons), so they travel inside `deck.html`
- `themes/` — copy only the stylesheet(s) the deck links: the chosen theme, or every surface
  named in `data-themes` (`SKILL.md` §4). Never the `.md` files. A deck in a catalogue style with its own
  token pair takes no file from `themes/`: the pair comes from the style.

Everything else is there because a deck needs it: `runtime.js`, `runtime.css`, `runtime.min.*`
when present, `fonts/`, `images/`, `custom.css`, `custom.js`, `custom/` — and any folder or
file an install added under its own name (`brand/`, `assets/`, an export helper). Do not
decide per file whether the deck "really" needs it; a stylesheet's `url()` references are
invisible to you, and a deck missing one asset renders unbranded without a warning. The build
already left out what a deck never needs. Add any images the user supplied.

Then write `deck.html` — the only file you author — **starting from a skeleton copied
exactly**: `skeleton.html` in this skill's folder if it exists (it is the install's own
wiring — every link and script in order, the fonts, the `<body>` attributes — and it wins),
otherwise the generic deck skeleton in `LAYOUTS.md`. The `.stage > .deck` wrappers, the link
order (runtime.css before the theme), the font links, and the closing `runtime.js` script are
all load-bearing; a deck without them renders black. Without a `skeleton.html`, wire the
extension layer yourself: `custom.css` then every `custom/*.css` in name order after the theme
`<link>`; `custom.js` then every `custom/*.js` in name order after the `runtime.js`
`<script>`; and drop the Google Fonts `<link>` when the theme declares `@font-face` for its
own files.

**Build the share file.** After writing `deck.html`, run:

```
python3 <this skill's folder>/standalone.py <deck folder>/deck.html
```

It writes one self-contained file beside the deck, **named after the deck's `<title>`**
(e.g. `Q3 Platform Review.html`) — runtime, theme, images baked in; markup on top, compacted
runtime at the end — that the user can send as is.
**It also lints the deck and prints what it found.** Every `fix` line is a rule of this file
broken on a named slide: fix it in `deck.html` and run the script again, until it prints no
`fix` lines. Read each `check` line and act on it unless the slide has a reason not to. Never
hand over a deck with `fix` lines open.
**This is the deliverable on every surface except one: in chat, where the `Artifact` tool exists, the published artifact is (`guides/handoff-artifact.md`), and this file only feeds it.** Elsewhere it is the only file you hand the user. The folder
deck (`deck.html` + assets) is your workspace: it keeps revisions cheap (no base64 in context),
diffs small, and picks up runtime fixes — but the user never needs to open it, and opened via
`file://` it can't even export itself. Don't present it as an alternative. **Never inline
assets yourself** — the script exists so base64 never enters your context. If `python3` is
genuinely unavailable, say so and point at the deck's **Download copy** toolbar button instead.
