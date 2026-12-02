<!-- Upstream-owned: every update replaces this file whole (UPDATING.md §1). Don't edit it in a
     fork — what you want to write here goes in themes/<brand>.md or SKILL.fork.md. -->

# Customizing slaydy — and still getting updates

The rule that makes updates painless: **everything slaydy ships is replaceable; everything
yours lives in files an update never touches.**

```
UPDATED (replace byte-for-byte, never edit)     YOURS (an update never touches these)
─────────────────────────────────────────       ─────────────────────────────────────
runtime.js                                      SKILL.fork.md        your skill's name, description, standing orders
runtime.css                                     themes/<yours>.css   your brand: tokens + any CSS
SKILL.md · LAYOUTS.md · BRANDING.md             themes/<yours>.md    your brand's voice AND its rules
build.sh · standalone.py                        themes/default       which theme (or surface) to use
themes/base-light|base-dark.css (stock)         fonts/               your font files
                                                images/              your mark, ornaments, art
                                                custom.css           bespoke graphics (optional)
                                                custom.js            bespoke behaviour (optional)
                                                custom/              the same, as a folder (optional)
                                                skeleton.html        your deck.html shell: links, fonts, body attrs
                                                styles/              your taste, your styles, the samples
                                                styles/default       one style to use without asking (optional)
                                                outputs/             other outputs than HTML: Slides, pptx (optional)
```

Taking an update = overwriting the left column with the new release. If the folder is a git
clone, `git pull` does it. Nothing on the right is ever part of a release, so nothing merges.

`UPDATING.md` has the mechanics: syncing a fork from upstream, re-installing the skill, and
refreshing the runtime inside decks that already exist.

## What the runtime promises you

The layout classes, text primitives, and `data-*` attributes documented in `LAYOUTS.md` are a
**stable contract**. Releases add classes and attributes; they don't rename or remove them, and
they don't change what existing markup means. That is why decks generated last year and your
customizations both survive a runtime update.

## Layer 0 — the skill's identity: `SKILL.fork.md`

Claude picks a skill by its `description:`; two installs with the same one compete, and the
loser is whichever you happen to want. So a branded install needs its own name and its own
description — and `SKILL.md`, where those live, is upstream's and gets replaced. Editing it
loses the edit on the next update; patching it from `build.sh` with a regex breaks the first
time upstream rewords the line. Both have happened.

`SKILL.fork.md` is the file that is yours. It has the shape of a `SKILL.md` head — frontmatter,
then markdown — and `./build.sh` composes the shipped `SKILL.md` from it and upstream's body:

```markdown
---
name: acme-decks
description: Generate editable, Acme-branded HTML slide decks and revise existing ones. Use whenever the user wants slides, a deck, a presentation, a keynote, a pitch, a talk — "make me a deck", "put this in slides". Also use to revise an existing deck.html this skill generated.
---

**This install is brand-locked to Acme.** Always copy `themes/acme.css`, `fonts/` and
`images/`; link `acme.css` as `id="theme"`; never set `data-themes`; never ask which theme.
Read `themes/acme.md` before writing a slide — it overrides the defaults below.
```

What happens at build:

- **Frontmatter merges by key.** Every key you write replaces upstream's; keys you leave out
  come through from upstream. Keep each value on one line, as upstream does — skill loaders
  are not all full YAML parsers. `description:` is required — leaving it out ships upstream's,
  which says "slaydy", which is the bug this file exists to fix. Say the brand in the first
  clause, and keep the trigger phrases (they are what makes "make me a deck" land here). Add
  a format's trigger words only when the fork has an output module for it ("Outputs").
- **`name:` is the build's name** — `./build.sh` uses it for `dist/<name>/`, the zip, and the
  frontmatter, all the same. They have to agree: Claude Code keys a local skill on its folder,
  Claude Desktop's upload reads `name:` out of `SKILL.md` — a zip whose frontmatter still says
  `slaydy` installs and matches as slaydy there, whatever the folder was called. An argument overrides it (`./build.sh acme-decks-beta`) so a trial
  build can sit beside the real install; nothing else changes.
- **The body lands right under the title,** before upstream's "Decks are HTML" — the first
  thing read after the frontmatter. Upstream's §3–§4 tell the model to follow it over their own
  defaults, so this is where "always both themes" and "never ask" go. Two to ten lines.
  Anything about *how the deck reads* belongs in `themes/<yours>.md`, not here — and nothing
  about *which files to copy or link* belongs anywhere in prose: the copy rule in `SKILL.md`
  §3 takes everything the install ships, and `skeleton.html` (below) carries the wiring.

**`skeleton.html` — the wiring, as a file, not as instructions.** A deck is branded only if
every stylesheet, script, font and `<body>` attribute is linked, in order. Asking the model to
work that out from a folder listing is the single most common way a correct install still
produces a generic deck. So ship the answer: copy the skeleton out of `LAYOUTS.md`, add your
links — `custom.css`, `custom/*.css`, or whatever your layer is called, after the theme;
scripts after `runtime.js` — replace the Google Fonts line with your own font `<link>`s or
nothing at all when `@font-face` in the theme carries them, set `data-logo`, and set
`data-themes` only if the install deliberately offers several surfaces. Generation copies the
file exactly and fills in the title, brief and slides. It is yours, it ships, no update
touches it — and when upstream changes the skeleton (a new `<meta>`, say), `UPDATING.md`'s
changelog is where you learn to port the change.

**What ships is the repo minus the dev files.** Everything in the folder goes into
`dist/<name>/` except the demo deck and its exports (top-level `.html`), the repo docs
(top-level `.md` other than the four contract docs), shell scripts, dot-files and dot-folders,
`dist/`, and whatever a fork-owned `.skillignore` lists (gitignore-style, one pattern per
line). So a brand layer ships whatever it is called — `custom/`, `brand/`, `assets/`, an
export wrapper in Python — and the build prints what it shipped so you can see a stray file
before it leaves. Name anything non-standard in the standing orders so the model copies it.

**Leave out what your install doesn't offer.** A brand fork with no styles of its own has no look
to choose, so it can list in `.skillignore`:

```
/guides/look.md
/styles/
/stylekit/
/preview.py
```

The docs mark each passage that only makes sense with one of those present
(`<!-- needs: guides/look.md -->` … `<!-- /needs -->`), and the build drops the passage when
the file did not ship, printing what it pruned. The shipped `SKILL.md` then never routes an agent
to the look question, the taste board or a style, which matters most for smaller models. What
makes a deck composed rather than templated (`guides/compose.md`, the critique in
`guides/verify.md`) is never pruned. A fork whose brand has styles (`BRANDING.md` §6b) keeps
`guides/look.md` and `styles/`, and may still drop `stylekit/` if it trains no taste.

Upstream's own build is the degenerate case: no `SKILL.fork.md`, so the repo's `SKILL.md`
ships as is. Install from `dist/<name>/`, never from the repo folder — the folder's `SKILL.md`
is upstream's generic one and registers as "slaydy".

## Layer 1 — brand tokens (covers most needs)

`themes/<yours>.css` restyles every layout at once through nine variables plus `@font-face`.
Colors, typefaces, corner radius, the gradient wash (`--wash-opacity: 0` for corporate).
See `BRANDING.md`. This is the right tool for "make it look like us".

**Quick tweaks.** Most restyles of the stock look are three lines in a copy of the theme:

- **Colour:** `--accent` in `base-light` recolours emphasis, the cover and the dividers at once.
  In `base-dark`, set the fill as `--accent-ground` and the text emphasis as `--accent`: the same
  hue made bright enough to hold 4.5:1 on the dark ground, kept saturated, never a pastel tint.
- **Font:** `--font-display` for headlines and big numbers, `--font-body` for everything else.
  Setting only `--font-display` gives the deck a second typeface for its headlines.
- **Serif:** the runtime and every stock theme and style set `--font-serif` to the display
  face, so quotes stay sans. A look that wants a serif for quotes sets `--font-serif` to it,
  and loads the font. No serif loads unless something names one.

`themes/<yours>.md` is the other half, and it is not limited to tone. It is the per-brand
instruction override: anything you would be tempted to change in `SKILL.md` for this brand —
"ask light or dark before generating", "never use `quote`", "every deck carries both
surfaces" — goes here, and generation reads it before writing a slide. Rules for the *install*
rather than the brand (which files to copy, what the skill is called) go in `SKILL.fork.md`.
If neither file can express what you need, that is a gap in `SKILL.md`: report it upstream
rather than editing the vendored copy, which loses the edit on the next update.

A brand with several surfaces — `acme-dark.css`, `acme-light.css` — keeps one voice file at
`themes/acme.md`: the lookup reads `<name>.md` **and** every hyphen-prefix of it, so
`acme-dark` finds both `acme-dark.md` (what differs on that ground) and `acme.md` (the brand).
Don't name the shared file after one surface. Before this rule existed, one fork's shared
voice file, named after the brand while its stylesheets were named per surface, was never
read on any run — and nothing reported it.

## Styles — `styles/`

A style is how a deck composes, not only its colours: cards as boxes, ruled columns or open
text; compare as two panels, a diff or two halves; dividers filled, plain or with a giant
numeral. On a stock install the skill makes each deck's look from three things here
(`SKILL.md` §4): **`styles/TASTE.md`**, the taste it has learned; the **sample styles**, one
folder each, worked examples to use, mix and borrow from; and **styles it drafts** for a deck
when the taste or the user's words call for something no sample has. Upstream's eight samples
(`styles/INDEX.md`) are a starting point. A fork trains its own taste and keeps its own styles
(`stylekit/GUIDE.md`, "Training taste").

A style is a folder of four files:

| file | what it holds | rules |
|---|---|---|
| `style.md` | name, a paragraph on the look, **Fits**, **Not for**, **Vibe** (described, never a named brand to copy), **Fonts** (with the exact Google Fonts `<link>`), **Signature**, **Treatments**, **Variants** (optional), **Rules**, **Tweaks** | keep the section names: the skill and `preview.py` read them |
| `light.css`, `dark.css` | tokens only, on `:root`, as a theme (`BRANDING.md` §1) | always both; each passes `slaydy.audit()`. A brand's style may leave them out (`BRANDING.md` §6b) |
| `style.css` | the treatments: CSS for how layouts compose in this style | every selector starts `[data-look="<name>"]`; colours from tokens only |

The contract for `style.css`, which every sample and every drafted style follows, and why it is
safe across updates:

- **Scope everything** under `[data-look="<name>"]`. The deck carries that attribute on
  `<body>`; a deck without it renders the plain layouts, and two styles can never collide.
- **Restyle layouts, not content.** Use the layout classes `LAYOUTS.md` documents, which are a
  stable contract, and the variants below.
- **Colours from tokens** (`var(--fg)`, `var(--accent)`, `var(--ink-ground)`…), so `T` flips the
  pair and `data-ground` keeps working. When an element gets its own fill, re-declare the
  tokens its children read on that element (`--fg`, `--muted`, `--accent`), the way the
  runtime's grounds do.
- **Leave alone** a slide with `data-ground` (`:not([data-ground])`), and the user's
  `data-list` choice (`:not([data-list])`), so explicit markup still wins.
- **Declare no tokens with `var()` on `body`**: a custom property resolves where it is
  declared, so `--x: var(--fg)` on `body` keeps the body's ink inside a ground. Declare it on
  `.slide` and `.slide > *` instead, or write the property on the element.
- **No JavaScript.** Styles are CSS keyed off tokens and attributes. A treatment that needs
  script is a runtime feature, or a fork's own layout (Layer 4). A style may steer a brand's own
  script through a custom property it sets, which that script reads (`BRANDING.md` §6b).
- **Sans by default.** A style names its fonts; a serif only where the taste or the user asks.

### Variants — more layouts without new runtime

A style can add compositions of its own on top of the stock layouts: `data-variant="<word>"` on a
slide's `<section>`, restyled only by that style:

```css
[data-look="grid"] .slide--cards[data-variant="index"] .cards { grid-template-columns: 1fr; }
[data-look="grid"] .slide--cards[data-variant="index"] .card { flex-direction: row; gap: 40px; }
```

The markup stays a stock layout, so it edits, saves, budgets and lints as one, and a deck in
another style falls back to the plain layout. List each variant in the style's `style.md` under
**Variants**, with the layout it varies and what content it is for; the skill uses it like any
other composition choice. A shape that no stock layout's markup can carry is a figure
(`SKILL.md` §7) or a layout of a fork's own (Layer 4), not a variant.

### Taste — `styles/TASTE.md`

What this install designs to: **Always**, **Never**, a line per layout naming the treatment to
build from, type, colour and references. The skill reads it before every look decision; its
**Never** lines beat any style's rules. It is written from the taste board
(`preview.py --board`, `stylekit/GUIDE.md`, "Training taste") and from what the user says about decks, and it is yours to
edit by hand. Upstream ships the maintainer's house taste; a fork rewrites it.

### Reviewing and curating

- **See everything:** `python3 preview.py --catalogue [style …] --png sheet.png` renders
  `stylekit/sample.html` (every treated layout) in each style, light and dark. `--ground light`
  halves it. Edit `sample.html` to try your own content.
- **Mark it:** `python3 preview.py --board <folder>` makes the taste board, one picture per
  layout per style, with Love / Fine / No and a note on each (`stylekit/GUIDE.md`, "Training taste").
- **Remove** a style: delete its folder and its row in `styles/INDEX.md`.
- **Add** one: copy the closest folder, rename it (and the `[data-look]` scope), change the four
  files, add its row. Check it on the sample in both grounds, with `slaydy.audit()` clean on each.
- **Pin** one: write its name into `styles/default` and the skill stops asking about the look.
- **Replace** upstream's samples in a fork: delete the ones you don't want. Updates never add,
  change or remove anything in `styles/`; to take a new upstream sample, copy its folder.

## Layer 2 — theme CSS beyond the tokens

A theme file is a full stylesheet loaded **after** `runtime.css`, so it may contain any CSS,
not just the nine variables: a patterned `.slide__wash`, a different `.slide--section`
treatment, SVG background art as data-URIs, extra `@keyframes`. Any background layer added this
way that fades — alpha varying across the element — prints with a seam in most PDF viewers
unless it ships a flattened print variant; see BRANDING.md's "PDF export: seams, not weight" for
the mechanism and the fixes. Two rules keep it update-safe:

- **Override, don't fork.** Restyle the runtime's selectors from your theme; never copy a block
  out of `runtime.css` and edit it there.
- **Prefix your own classes** (`.acme-…`) so a future runtime class can't collide with them.

## Layer 3 — custom.css / custom.js (bespoke graphics and behaviour)

For things that aren't a "theme" — a hand-drawn arrow sprite, a physics animation on the title
slide, confetti on the end card. Ship `custom.css` and/or `custom.js` in the skill folder;
generation copies them into each deck and links them after the theme and after `runtime.js`
(`guides/build.md`).

**A brand layer is usually a folder, not two files.** Past the confetti stage the layer splits
into concerns — surfaces, gradient, icons, media, layouts — with different reasons to change,
and the assets they reference (a font, an icon set, ornaments) have to travel with them. Ship
a `custom/` folder: every `custom/*.css` is linked in name order after the theme, every
`custom/*.js` in name order after `runtime.js`, and the folder is copied whole into each deck
so `url(fonts/x.woff2)` inside it keeps resolving. Number the files (`10-surfaces.css`,
`20-icons.css`) if order matters. `custom.css` / `custom.js` stay valid as the one-file case,
and load first. `./build.sh` ships the folder; `standalone.py` and the Download-copy export
inline everything it references.

**Lazy-loaded assets.** Both exporters inline what the markup and the stylesheets reference.
An asset your script `fetch()`es at display time is invisible to them and dangles in the
single file. Before reaching for a hook, stop it being invisible: write the set the deck uses
to a real file behind a real `<script src>` (an icon bundle, a data file) at generation or
export time, and the exporters inline it like any other script. Where the set genuinely isn't
knowable until display, each exporter has one hook, and a brand that needs one needs both:

- In the browser (Download copy), the `slaydy:serialize` event below.
- In `standalone.py`, a `standalone_hook.py` of yours beside it (or one folder down, such as
  `brand/standalone_hook.py`). It defines `hook(folder, html)` and returns JavaScript that
  runs before the runtime, or `{"js": …, "css": …}`: usually the assets your script would
  fetch, assigned to a global it reads first. The file is yours; no update touches it.

```python
# standalone_hook.py
import json
from pathlib import Path

def hook(folder: Path, html: str) -> str:
    icons = {f.stem: f.read_text() for f in (folder / "brand" / "icons").glob("*.svg")}
    return "window.BRAND_ICONS = " + json.dumps(icons) + ";"
```

The runtime emits events for you to hook:

```js
// custom.js — runs in every deck this install generates
const deck = document.querySelector(".deck");
deck.addEventListener("slaydy:slidechange", ({ detail: { index, slide, dir } }) => {
  if (slide.matches(".slide--end")) launchConfetti(slide);
});
deck.addEventListener("slaydy:step", ({ detail: { index, step, slide } }) => {
  // fired on each progressive-reveal keypress
});
```

`detail.slide` is the live DOM node — decorate it freely, but mark anything you inject with
`data-gen` so the save routine strips it (the runtime removes all `[data-gen]` nodes before
writing `deck.html`; without it your injected DOM gets baked into the saved file).

Beyond events, `window.slaydy` is the extension API:

```js
const { options, serialize, snapshot, toast } = window.slaydy;

// Declare every data-* option your code uses. The axis that matters is
// authored vs derived: DERIVED options are computed at display time and
// stripped from every save — without the declaration they get baked into
// deck.html and read as authored on the next load.
options.declare({ name: "data-surface", derived: true });

// AUTHORED options declared with `values` (or type: "flag") are validated
// at boot — a typo like data-veil="med" warns in the console instead of
// failing silently — and appear in the edit-mode "Options" panel
// automatically, next to the runtime's own Transition and Bare controls.
// `when` (a selector matched against the slide, or a predicate taking it)
// gates the row to slides where the option actually does something; an
// optional `onchange(slide)` runs after the panel applies a change.
options.declare({ name: "data-veil", label: "Veil", values: ["soft", "dense"],
                  when: ".slide--section",
                  hint: "Scrim strength over the brand gradient." });

// An option that lives on an element inside the slide: `on` is a selector,
// and the panel sets it on the first match. The row only shows on slides
// that have one.
options.declare({ name: "data-tone", on: ".panel", label: "Tone", values: ["calm", "loud"] });

// Validation runs once, after every script on the page has loaded, so a
// brand value is never reported as a typo just because brand.js came second.

// Undoable edits: push the current deck state BEFORE mutating, and your
// change lands on the same ⌘Z stack as the runtime's own edits.
snapshot();
icon.remove();

// Talk to the user through the runtime's own message UI.
toast("⌫ to delete");
```

(`slaydy.transient` — the raw derived-attribute Set behind the registry —
is still exported; `transient.add("data-x")` equals declaring `{ derived: true }`.)

Two more hooks round out the contract:

- **`slaydy:serialize`** fires on `.deck` with `{ root, inline, view, waitUntil }` before the
  save's strip pass. `root` is the cloned document — mutate it, not the live DOM. `inline` is
  true for the single-file export, which is your cue to bake in anything your code normally
  fetches from the folder (an icon bundle, say); `waitUntil(promise)` holds the save open for
  that async work. `view` is true for Export → View-only copy: strip anything of yours a
  reader shouldn't get (the runtime already drops speaker notes, change requests, the brief and
  HTML comments). Note the export also inlines relative `url()` refs inside every linked
  stylesheet, so CSS-referenced assets need no handling at all.
- **`data-runtime="print"`** — chrome you mount with `data-runtime` is stripped from saves
  *and* hidden in print. The `"print"` value keeps it visible in the PDF while still keeping
  it out of saved files.

## Every extension point, in one place

The only other way to learn a hook exists is to grep `runtime.js`, which is how one fork
came to implement an asset-baking hook locally after upstream had already shipped it.

| hook | what it is for | shape |
|---|---|---|
| `SKILL.fork.md` | the install's name, description, standing orders | frontmatter + markdown, Layer 0 |
| `themes/<brand>.md` | the brand's voice and behaviour rules, read before every slide | markdown, Layer 1 |
| `themes/default` | which theme, or which surface, to use without asking | one line |
| `styles/<name>/` | a style: tokens for both grounds, treatments, variants, rules | folder, "Styles" |
| `styles/default` | the one style to use without asking | one line |
| `data-look` | switches a style's treatments on, deck-wide | `<body>` attribute |
| `data-variant` | a style's own composition of a stock layout | `<section>` attribute, "Variants" |
| `styles/TASTE.md` | the taste every look stays inside | markdown, "Taste" |
| `outputs/<name>.md` | another output than the HTML deck (Google Slides, pptx), offered in the brief | markdown, "Outputs" |
| `custom.css` `custom.js` `custom/` | CSS after the theme, JS after the runtime, assets alongside | files, Layer 3 |
| `--slide-bg` `--section-fg` | a slide's ground; the divider's text colour when its fill isn't the accent | CSS tokens |
| `--wash-base` `--wash-opacity` | what the gradient wash flattens against in print; `0` turns it off | CSS tokens |
| `--deck-pad` | windowed inset around the deck, `1` for edge-to-edge | CSS token |
| `--sep`, `--marker-*`, `--code-*`, `--font-*` | meta divider glyph, list markers, code colours, typefaces | CSS tokens, `BRANDING.md` |
| `slaydy:slidechange` `slaydy:step` | react to navigation and progressive reveal | events on `.deck` |
| `slaydy:serialize` | rewrite the save/export clone; `inline` says which; `waitUntil` holds it open | event on `.deck` |
| `slaydy.options.declare()` | per-slide `data-*` options: derived ones stripped on save, valued ones get a UI; `on: "<selector>"` puts one on an element inside the slide | JS |
| `slaydy.layouts.add()` `.remove()` | offer your own layouts in the Add-slide picker, retire stock ones | JS, Layer 4 |
| `slaydy.transitions.add()` | a transition of your own, listed in the Transition control | JS + CSS, Layer 4 |
| `--deck-shadow` `--edit-ring` | the deck's drop shadow in a window; the colour of edit-mode rings | CSS tokens |
| `slaydy.snapshot()` `slaydy.toast()` | undoable extension edits; the runtime's message UI | JS |
| `slaydy.serialize({ inline })` | the deck as a string, folder-relative or single-file | JS |
| `data-gen` `data-runtime` `data-runtime="print"` | mark injected DOM so saves strip it; keep print-only chrome | attributes |
| `standalone_hook.py` | add to the single-file bundle what the Python export can't see | Python, Layer 3 |
| `lint.json` | tell the lint about your own markup: inline custom properties, a layout's unit class | JSON, Layer 4 |
| `data-style` `data-custom` | per-slide styling hook; hand-over the runtime leaves alone | attributes, `LAYOUTS.md` "Custom content" |

## Layer 4 — your own layouts

Add layouts without touching the runtime:

1. Define `.slide--acme-demo { … }` in your theme file or `custom.css`, built **from the
   existing text primitives** (`.h1`, `.body`, `li`, `.caption`…) so edit mode and the overflow
   guard keep working on its text.
2. Document it in `themes/<yours>.md` — that file overrides Claude's defaults, so a line like
   "prefer `slide--acme-demo` (markup: …) for product screenshots" makes generation use it.

3. Offer it in the browser's Add-slide picker from `custom.js`. `html` is the slide's markup
   with placeholder text (a string, or a function returning one); `wireframe` is optional tile
   art, `<i>` blocks positioned in percent like the stock tiles (`class="a"` for accent,
   `class="img"` for an image). Adding a stock key replaces it; `remove()` hides one:

   ```js
   slaydy.layouts.add({ key: "acme-demo", label: "Demo",
     html: `<section class="slide slide--acme-demo" data-title="Demo">…</section>`,
     wireframe: `<i class="img" style="left:0;top:0;width:60%;height:100%"></i>` });
   slaydy.layouts.remove("gallery");
   ```

**Your own transitions.** Register the name, then write the motion in CSS. The runtime puts
`data-tx="<name>"` on both slides in a move: the arriving one gets `.is-entering`, then
`.is-active` a frame later; the departing one gets `.is-leaving`. Both classes stay on for
`--tx-dur` (450ms). Animate the slide's children, not the slide box (a moving box drags its
background across the frame), and keep the departing slide on top, as the stock ones do:

```js
slaydy.transitions.add("acme-swoosh");
```
```css
.slide[data-tx="acme-swoosh"].is-leaving { transition: opacity var(--tx-dur) var(--ease); opacity: 0; }
.slide[data-tx="acme-swoosh"].is-entering > *:not(.slide__chrome):not(.slide__wash):not([data-step]) { transform: translateX(40px); }
.slide[data-tx="acme-swoosh"].is-entering.is-active > *:not(.slide__chrome):not(.slide__wash):not([data-step]) {
  transition: transform var(--tx-dur) var(--ease); transform: none;
}
```

Reduced motion turns every transition, yours included, into `fade`. Thumbnails, the
overview and print switch off `transition` only: if yours uses `animation`, switch it off in
`.thumb__scaler` and `@media print` too.

**Brand art in an image slot.** An empty slot (`.media[data-empty]`) draws its "+ image"
placeholder in CSS, so a brand can swap that for its own art with an option on the slot. No
picker, no library: the author chooses from the Options panel, and uploading a real image
still replaces it, because the slot stops being empty. Without the `onchange` below, art
only shows in a slot with no image yet:

```js
slaydy.options.declare({ name: "data-art", on: ".split__media", group: "Slide", label: "Picture",
  values: ["render", "photo", "none"], hint: "Brand art for the image slot.",
  // picking art swaps out an image already in the slot; the panel snapshots first, so ⌘Z restores it
  onchange: slide => {
    const slot = slide.querySelector(".split__media");
    if (!slot?.hasAttribute("data-art")) return;
    slot.querySelector("img")?.remove();
    slot.dataset.empty = "";
  } });
```
```css
.split__media[data-empty][data-art]::after { content: none; }   /* any choice, "none" included, drops the prompt */
.split__media[data-empty][data-art="render"] { background: url("../assets/render.webp") center / cover; }
.split__media[data-empty][data-art="photo"]  { background: url("../assets/photo.webp") center / cover; }
```

To make a render the default, ship it in the layout's markup (`<figure class="media split__media"
data-art="render">` in `layouts.add()`). Both exports and the PNG export inline the `url()`s.

**Tell the lint about them.** `standalone.py` lints every deck it builds, and Claude clears its
`fix` lines before handing a deck over, so a line that is wrong for your markup is an
instruction to damage it. Out of the box the lint is careful with markup it does not recognise:
an inline custom property (`style="--x: 168"`) and a stock layout with none of its stock units
inside it only get a `check` line. Declare them in a `lint.json` beside `standalone.py` and they
are accepted, and counted, outright. The file is yours; every key is optional:

```json
{
  "inline_properties": ["--x", "--y", "--v", "--tl-count"],
  "units": {
    "bento": { "class": "bento-tile", "min": 3, "max": 6 },
    "timeline": "tl-node"
  },
  "skip": ["callout"],
  "enabled": true
}
```

- `inline_properties`: custom properties your layouts read from an inline style. Names only.
  A real CSS property (`color:`, `font-size:`) or a theme token (`--accent`) set inline stays a
  `fix`, declared or not.
- `units`: the class you give a layout's repeated unit (bento cells, timeline steps, cards,
  stats, compare columns) when it is not the stock one, and optionally how many the layout takes.
- `skip`: layouts whose budgets and counts the lint leaves alone entirely.
- `taste`: whether the lint reports upstream's taste (`SKILL.md` §4, "Rules and taste"): two
  bullet slides in a row, more than one stats, number or quote per ten slides, no wipe into
  dividers, more than a quarter of the slides on a ground. Those lines are only ever `check`s.
  Off by default in a brand install, on in a stock one; `true` or `false` settles it.
- `enabled`: `false` turns the lint off for this install. `standalone.py --no-lint` does it for
  one build.

A layout of your own (`slide--<yours>`) needs no entry: the lint knows it from your stylesheet
and applies no budgets to it.

## Outputs — `outputs/`

Upstream makes HTML decks and nothing else. A fork that also wants Google Slides, a .pptx or
any other output adds a module: one markdown file in `outputs/`, plus whatever tools it needs
beside it. The brief offers it (`guides/brief.md`) and the user picks; one skill still covers both.

A module opens with four lines of frontmatter, the only part slaydy reads before it is chosen:

```
---
output: Google Slides
gains: others add slides on the brand's own layouts; lives in Drive
loses: motion, bespoke scenes, the audit; brand fonts become Google Fonts stand-ins
needs: Google Slides and Google Drive connectors
---
```

`gains` and `loses` are what the user sees in the brief, so write them as the trade-off a
person would weigh, in a line each. Everything after the frontmatter is yours: the template
it writes into, its layout map, how it checks fit, how it verifies, and its hand-off (§3 of
`SKILL.md` covers only the HTML deck). It may reuse what the skill already settled (the brief,
the outline, the brand's voice in `themes/<brand>.md`) or ignore it. Upstream never reads past
the frontmatter, ships no module and makes no assumption about how one works, so no update
can break it.

Two things to do in the fork alongside it: add the format's trigger words to the
`description:` in `SKILL.fork.md` ("…, or a Google Slides deck"), so requests for it reach
this skill; and say in the module what to do when its `needs` aren't met.

## What not to do

- Don't edit `runtime.js` / `runtime.css` — your change dies on the next update, or worse,
  keeps you from ever taking one.
- Don't put per-deck `<style>`/`<script>` in `deck.html` — that breaks the revise loop's
  assumption that decks are pure markup.
- Don't restyle the editor chrome (toolbar, popovers) from a theme; it's not part of the
  contract and its class names may change.

## Sharing your customized install

`./build.sh` writes the installable skill to `dist/<name>/` (and a zip) under the name in
`SKILL.fork.md`: commit the folder and distribute as a Claude Code plugin, or drop the build
into a repo's `.claude/skills/`. Everyone who installs it gets your brand, graphics, and
layouts — and you can still pull runtime updates into it from upstream (`UPDATING.md`).
