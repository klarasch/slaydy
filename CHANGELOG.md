# Changelog

What changed upstream, newest first. `take-update.sh` prints the entries added since a fork's
last stamp, so write for someone who has a fork and has not read the commits.

Every change to the runtime, the docs a release owns, or the skeleton adds an entry in the same
commit. Each entry says what changed and, under **Forks**, what a fork has to do or may now
delete. "Nothing" is a valid answer and should be written out.

Tags on an entry: **runtime** (runtime.*), **docs** (the contract docs), **skeleton** (the
"Deck skeleton" block in `LAYOUTS.md`, which a fork's `skeleton.html` is copied from: port by
hand; there is no skeleton.html upstream), **attribute** (new or changed `data-*` a deck can
carry), and one kind: **feature** or **fix**. A skeleton entry quotes the line or attribute that
changed, as it reads in that block, and `take-update.sh` prints the block's diff.

The **Forks:** line opens with one word, which the site's changelog page (`site/changelog.html`)
turns into a badge: **nothing** (no fork has anything to do), **check** (only a fork that touches
the named thing has something to do or to delete), **port** (every fork has to act).

---

## 2026-12-03

### UPDATING.md covers the router, the build check and `--dry-run`
**docs, fix**

`UPDATING.md` now lists `guides/` among the files a release replaces, and says that `SKILL.md`
and its guides arrive and ship together. It explains the build's `refs: … resolves` line and
what to do when the build fails, and it documents `--dry-run` and the warning about a held-back
`build.sh`. The runbook settles a skipped `build.sh` before rebuilding. A new note asks a fork's
own files to cite a file and heading rather than a `SKILL.md` § number, since sections move
between releases.

**Forks:** nothing. It's documentation. If your own files cite `SKILL.md` §2, §3 or §4, the
2026-12-02 entry below says where those sections went.

## 2026-12-02

### SKILL.md is a router: generate runs as seven steps, each naming the file it reads
**docs, feature**

`SKILL.md` §2 is now the generate pipeline as a numbered list, and each step names the file to
read at that step: the install's guide, `guides/brief.md` (the brief and its round, from §2),
`guides/build.md` (the folder, the copy list, the skeleton and the share-file build, from §3),
`LAYOUTS.md` then `guides/compose.md` (deck structure, "Compose, don't list", density decisions,
motion, notes and images, from §3), then verify (§6) and hand off (§3, now only the hand-off).
Every route depends on a fact an agent can check (a file, a tool, the mode), which keeps smaller
models on the path. A revision no longer reads the brief or the composing rules unless a note adds
or rewrites a slide. `SKILL.md` is about 300 lines. Lint messages and the contract docs cite the
guides instead of §2 and §3.

`build.sh` now prunes: a passage between `<!-- needs: <path> -->` and `<!-- /needs -->` ships only
when `<path>` shipped. A fork that lists `/guides/look.md`, `/styles/` and `/stylekit/` in
`.skillignore` gets a `SKILL.md` with no route to a look question (`CUSTOMIZING.md`, "Leave out
what your install doesn't offer"). Numbered lists in a pruned file are renumbered, so a dropped
item leaves no gap.

The lint now fixes a `<body data-themes>` entry whose `themes/<name>.css` is missing from the
deck folder: `T` flipped to an unstyled deck, and the share file dropped that theme without a
word. `guides/verify.md` names the Chrome flag the `file://` shortcut needs
(`--allow-file-access-from-files`).

Smaller models tested on this (Haiku, five scenarios) followed the router as well as the earlier
layout on the brief, the deck and the hand-off. The first version lost the verify step and the
install guide's place in the order; both steps now name their file and check their own
condition.

`build.sh` also checks what it shipped: every `guides/`, `formats/` and `LAYOUTS.md` reference in
`SKILL.md`, the guides and the formats must resolve inside `dist/<name>/`, or the build fails and
names the reference. `take-update.sh` warns when it took `SKILL.md` but not a fork-edited
`build.sh`, because a build that copies a fixed file list would ship the router without its guides.

**Forks:** check. Nothing in a fork's own files stops working, but take it in this order:
1. Run `take-update.sh` as usual. It brings in `guides/brief.md`, `guides/build.md` and
   `guides/compose.md`. If it reports `build.sh` as NOT taken, move your edit out (the skill name
   goes in `SKILL.fork.md`) and take upstream's `build.sh` before building. This is the only
   change that can ship a broken skill.
2. Run `./build.sh`. It must print `refs: every … reference … resolves`. If it fails, a
   `.skillignore` line is dropping a guide the steps need.
3. Search your own files (`SKILL.fork.md`, `themes/*.md`, `styles/*.md`, your tools) for
   `SKILL.md` §2, §3 and §4 "Using a style". These now live in `guides/brief.md`,
   `guides/build.md` or `guides/compose.md`, and `guides/look.md`. A stale reference doesn't
   break a build: the agent finds the right place a step later. Repoint it anyway.
4. Run the lint on a deck or two. A new `data-themes … has no themes/<name>.css` fix is a real
   bug the lint used to miss, not a regression: copy the theme in, or drop the name from
   `data-themes`. A fork that still carries upstream's demo `deck.html` sees it for
   `midnight paper mint`. `take-update.sh --prune` removes that deck.
5. Optional, for a brand fork without styles: add the four `.skillignore` lines above. Rebuild and
   check that `dist/<name>/SKILL.md` has no look question.

### SKILL.md split into guides read on the path that needs them
**docs, feature**

`SKILL.md` went from 963 lines to about 630. What only one path uses moved, word for word, into
`guides/`: the three hand-offs (`handoff-folder.md`, `handoff-artifact.md`, `handoff-file.md`),
revising (`revise.md`), the look and styles (`look.md`), brand selection (`brand.md`), rendering
and the critique (`verify.md`), working on the content first (`content-first.md`) and output
modules (`outputs.md`). `SKILL.md` keeps every rule a deck always needs and says, at the point a
path is chosen, which guide to read before going on. The density table in `SKILL.md` is gone; the
one in `LAYOUTS.md`, which had every row and more, is the only one. Section numbers are unchanged.
`standalone.py --artifact` now prints the capabilities to publish with.

**Forks:** check. `take-update.sh` brings `guides/` in. A `SKILL.fork.md` or brand file that
cites `SKILL.md` §4 "Using a style", "After the deck" or "Brand selection", or §3 "hand-off A/B/C",
points at `guides/look.md`, `guides/brand.md` or the `guides/handoff-*.md` files now.

## 2026-12-01

### Clicking through a deck no longer selects text
**runtime, fix**

Outside edit mode a click on a slide moves to the next one, but the slide's text stayed
selectable, so quick clicks highlighted words. Slide text no longer selects outside edit mode.
Custom content (`[data-custom]`) keeps its own selection.

**Forks:** nothing.

### Artifact edits save live, without a reload
**runtime, docs, feature**

In an artifact, edits no longer publish to save. Each changed slide goes into the artifact's
database about a second after the user pauses, with images in its assets, so nothing reloads
and undo survives. Everyone with the deck open sees the edits live, and readers see them too.
Save still publishes: it makes the edits a new version. Two people on the same slide: the last
write wins for that slide, and a slide someone is typing in waits until they leave it.
`standalone.py --artifact` now stamps each build with a version token, and
`standalone.py --apply-edits page.html edits/` folds the saved edits into a page read back from
the host, before `--explode` (SKILL.md §5). Only artifact pages built with the token and
published with `db` take part; a standalone file, a served folder, and an artifact published
before this save as they did.

**Forks:** check. A fork whose SKILL.fork.md repeats the artifact capabilities or the revise
steps takes the new ones from SKILL.md §3 hand-off B and §5.

### Autosave no longer drags you back to the slide you edited
**runtime, fix**

In an artifact, a save reloads the view, and the runtime noted your slide before the upload
started. Move on while it uploaded and the reload put you back. It now restores where you are
when the reload lands, edit mode included. Autosave also waits for 30 seconds without any input
(typing, clicking, scrolling, changing slides) instead of 20 seconds since the last edit, so it
no longer fires while you read the next slide. Leaving edit mode and leaving the page still save
at once.

**Forks:** nothing.

### A list in the split text column
**runtime, docs, feature**
- `slide--split` takes a `<ul>` in `.split__body`: two to four short points beside a figure,
  stat or photo. It reads the same `data-list` markers as `bullets` and `compare` (a dot by
  default, no hairlines). `examples/split-lists.html` shows it.
- `SKILL.md` §3: the one-in-six cap is for the `bullets` layout; a short list in `split` does
  not count against it.
**Forks:** check. A fork whose theme restyles `.split__body` should check that a list in it
still looks right; nothing to port otherwise.

### Checks no longer assume a Chrome path
**docs, fix**
- `SKILL.md` §6 describes the contact sheet and audit by what to produce (the overview
  screenshot and the `slaydy.audit()` JSON) and lets the agent use any browser it can drive:
  headless Chromium-family, Playwright, Puppeteer or the built-in browser. The Chrome command
  stays as an optional shortcut, with no macOS path in it.
- `preview.py` finds a browser (`SLAYDY_BROWSER`, then `PATH`, then Spotlight on macOS) instead
  of a fixed list of paths. With none, it prints the page, size and file to capture by other
  means instead of failing; `--board` still needs one.
- PDF export is unaffected: it is the browser's own print, and the runtime never named a binary.

**Forks:** check. Only a fork whose own docs or scripts copy the §6 Chrome command or the
`CHROME` path list has anything to do: replace it with the same discovery.

## 2026-11-30

### Split with a graphic instead of a photo
**runtime, docs, feature**
- `slide--split` takes `<figure class="split__figure">` in place of the photo slot: a drawn
  diagram (`data-custom` SVG, drawn about 540 wide), a chart (`class="chart split__figure"`),
  or one `.stat__num` with a line under it. It sits inside the padding, takes the column's
  full height and centres its content; `is-flipped` puts it on the right. The photo split is
  unchanged.
- The add-slide picker has a **Split graphic** tile (text left, number right).
- `SKILL.md`'s layout table offers it for a diagram, number or short chart that needs its
  explanation beside it; `LAYOUTS.md` documents it under `slide--split`, with a budget row.

**Forks:** check. A fork that styles `.slide--split` in its theme should check a
`split__figure` slide still looks right; nothing to port otherwise.

### In an artifact, the Share role decides who edits
**runtime, docs, fix**
- A deck opened as an artifact asks the host who is viewing (`user.isOwner()`, `canEdit()`,
  which need no declaration). The owner and people invited as Editor get Edit, Save and
  autosave. Commenters, viewers, visitors on the public link, and anyone the host can't name
  get the view-only deck: no Edit, Save or presenter view; Export keeps PDF, PNG and a
  view-only copy. Before, every viewer saw Save until a publish was refused.
- On the public link the host blocks downloads, so the download items are hidden there and
  D says so instead of failing without a word.
- Download slide as PNG now goes through the host's `downloads` capability in an artifact,
  like Download copy; a plain link download was blocked by the artifact's sandbox.
- Until the host says who is viewing (usually at once), the toolbar shows neither Save nor
  "View only", and E, D and S wait. After an autosave reloads the page, edit mode comes back
  once the role is known.
- PDF in an artifact opens a panel pointing to the host's Share, Export, PDF: the artifact's
  frame ignores `print()`, so the button used to do nothing. Outside an artifact PDF is as before.
- The shortcuts sheet in a view-only deck (a view-only copy, or an artifact the viewer can't
  write) lists only the keys that work there.
- `SKILL.md` §3 hand-off B: step 4 and the hand-off message say who sees what.
- **Forks:** nothing. A fork that copies `SKILL.md` §3 into its own text may take step 4.

## 2026-11-29

### Output modules: a fork can add Google Slides, pptx or any other output
**docs, feature**
- The description no longer says "Not for .pptx or Google Slides files". Upstream still makes
  only HTML decks; with no `outputs/` folder, a request for another format gets one line saying
  so and an HTML deck.
- A fork may add `outputs/<name>.md`: frontmatter with `output`, `gains`, `loses` and `needs`,
  then whatever the module does. `SKILL.md` §2 offers installed modules as an `output` decision
  in the brief round, each with its own trade-off line, checks `needs` before using one, and
  reads the rest of the file only once it is chosen. The module owns its own hand-off.
  `CUSTOMIZING.md` "Outputs" has the contract; `outputs/` is fork-owned (`UPDATING.md` §1) and,
  like `formats/`, never copied into a deck folder.

**Forks:** nothing. To add an output, follow `CUSTOMIZING.md` "Outputs" and add its trigger
words to the description in `SKILL.fork.md`.

### Brands are free: rules and upstream's taste, told apart
**docs, fix**
- `SKILL.md` §4 opens with "Rules and taste": the rules every deck keeps (budgets and no
  overflow, the 16px floor, 4.5:1 contrast, the skeleton, layout classes and scoped CSS, no
  invented facts, no typed separators) and the order that decides everything else: the rules,
  the user's words, the brand, `styles/TASTE.md`, the style, then upstream's taste. Upstream's
  look (a cover on a contrasting ground, dividers on the accent, the ground quota, mono labels,
  pacing, tier motion, the critique's tells such as a closing "Thank you") is named as taste
  there, once. §6's tells now give way to a brand, taste or style that asks for one.
- `LAYOUTS.md`: `.eyebrow`, `.caption` and figure captions are in the label face
  (`--font-label`), not "mono".
- The lint's taste lines are `check`s, never `fix`es, and say so: two bullet slides in a row
  and more than one stats, number or quote per ten slides were fixes. A brand install doesn't
  get them; `lint.json` `"taste": true|false` settles it either way (`CUSTOMIZING.md`).
- `BRANDING.md` §6b: a brand's own look wins over the samples' (a poster cover on its own
  ground, its label face); the skeleton links the brand's default style and sets `data-look`;
  composition goes in the styles, not in unscoped `custom.css` rules; a style can steer the
  brand's script through a custom property it sets (`CUSTOMIZING.md`, "Styles", says so too);
  a style without token files is the normal case. §1: on a ground with no second colour that
  holds contrast, `--accent-ground-accent` is the text colour and emphasis is weight or shape.
- `SKILL.md` §3's copy list takes a style's `light.css`/`dark.css` only when it has them; §4
  says to swap the skeleton's style link and `data-look` when a brand's skeleton already has one.

**Forks:** check. A brand fork may delete what it wrote to argue its own look past upstream's
(notes in `TASTE.md` or `themes/<brand>.md` saying a closing line or a cover ground is allowed),
and a `lint.json` `"taste": false` it added for the same reason. A fork whose `skeleton.html`
has no style link while it has styles should add its default style's link and `data-look`
(§6b). A fork that keeps layout treatments in `custom.css` should move them into its styles.

### `preview.py` dresses a brand's styles in the brand
**docs, feature**
- In an install with a `skeleton.html`, `--catalogue` and `--board` put the sample's slides into
  the skeleton and copy the install's own files beside it (themes, fonts, images, `custom*`,
  any brand folder), so a brand style renders with the brand's theme, fonts, logo and script.
  A stock install renders exactly as before.
- Both take `styles/sample.html` when the install has one (a brand's sample in its own copy),
  or `--sample <file>`. A style without token files shows on the first two surfaces of the
  skeleton's `data-themes`.

**Forks:** check. A fork with a workaround script that renders its sample in its skeleton (AUX's
`tools/catalogue.sh`) can delete it: move its sample to `styles/sample.html` and run
`python3 preview.py --catalogue`.

### `take-update.sh`: one checklist, the skeleton's diff, and no upstream dev files in a fork
**docs, feature**
- Instead of every new changelog line, the script prints one checklist: each entry since the
  fork's stamp whose **Forks:** line says **port** or **check**, with its text, then a count of
  the entries with nothing to do. When an entry is tagged **skeleton**, it prints the diff of
  `LAYOUTS.md`'s "Deck skeleton" block, which is what a fork's `skeleton.html` is copied from.
  The **skeleton** tag above now names that block, and skeleton entries quote what changed.
- It lists upstream's development files a fork still carries (`CHANGELOG.md`, `HANDOFF.md`,
  `CLAUDE.md`, `README.md`, `site/`, `.github/`, `.claude/`, `examples/`, `deck.html`,
  `take-update.sh`), only those byte for byte a version of upstream's, and `--prune` removes
  them with `git rm`. None is needed to take an update: the script and the changelog are read
  from upstream's checkout. `BRANDING.md` §8 makes new forks with `--prune`; `UPDATING.md` §1,
  §2 and the runbook say what a fork doesn't carry.

**Forks:** check. A fork made by `git clone` carries those files: run
`<upstream>/take-update.sh --prune` once and commit the removals with the stamp. Write the fork
its own `README.md` if it wants one.

### Grouped numbers count as one word and count up
**runtime, fix**
- The lint counts "1 480 000 Kč" (spaces, thin or no-break spaces between groups of three) as
  two words, not four, so Czech and French figures fit the budgets they should.
- `data-animate="count"` counts up a number grouped with spaces, apostrophes, commas or points,
  and one with a decimal comma ("1,5 %"), keeping its own format; "1,5" used to count up to 15.
  The lint checks every `data-animate="count"` and says when the runtime can't count it
  ("2024–2026"), and asks for count-up only on numbers it can count.
- The ground quota is now a lint check: more than about a quarter of the slides with a ground
  set in the markup (`data-ground`, a slide's `data-theme`), not the cover, and never a ground
  the style paints itself. It is upstream's taste, so a brand install doesn't get it.
- `slaydy.audit()` counts words the same way.

**Forks:** nothing.

### The overflow audit runs at every tier; no middle dots in the runtime's hints
**runtime, docs, fix**
- `SKILL.md` §6: the `template` tier runs `slaydy.audit()` too (without the screenshot or the
  critique). A template deck overflowed and only the audit caught it.
- The overview's key hints, the presenter's "Next" line and the edit-mode toasts joined their
  parts with "·"; they use commas now.

**Forks:** nothing.

### Work on the content first, when the user wants to
**docs, feature**
- `SKILL.md` §2: the brief round's first question gains a last option, "Work on the content
  first". Picking it gets one coaching message before any markup: one or two questions that
  would change the deck most, what the user could supply slide by slide (numbers, quotes,
  screenshots), and at most one note on the outline's shape. Their reply is applied to the
  outline and the deck is built once. "Go" still one-shots the deck, and built decks are still
  changed only by revision (§5). §10's one-round rule names it as the second exception.

**Forks:** nothing.

### The round's docs agree with each other
**docs, fix**
- `SKILL.md`: §2's look decision defers to §4's look question, and a skipped brief round takes
  the option §4 recommends (the taste's default), not a drafted style. The cover's ground is the
  look's (§3 no longer says "the cover on ink"). `data-themes` lists a look's light and dark pair
  or a brand's surfaces; the old "several themes on offer" case is gone. On a chat surface with
  the `Artifact` tool the artifact page stays in scratch space. §5 puts the standalone exception
  before the artifact case. §4: a brand fork's own styles are offered only when its rules say
  so (as `BRANDING.md` §6b has it), and `themes/default` naming `base-light` settles no look. Stale names (Soft, Broadsheet, `air`) replaced with current samples.
- `UPDATING.md` §1 lists `preview.py` and `stylekit/` as release-owned and `styles/` as the
  fork's. `BRANDING.md` "Chat update" keeps the branded skill's `styles/` instead of upstream's
  samples. References to "Training taste" and "Show me 5 previews" point at `stylekit/GUIDE.md`.

**Forks:** nothing.

### Artifact saves keep the deck's head items
**runtime, fix**
- A page published with `--artifact` opens with head-only tags (title, shell, the brief, font
  links, `style[data-deck]`), so the browser parsed them into `<head>` until the first body
  element, and Save, which republishes `<body>`, dropped them: an autosaved deck lost its fonts,
  its brief and any deck style. `--artifact` and Save now write a `<div hidden data-slaydy-anchor>`
  before the `<!--slaydy-head-->` block, so the block stays in `<body>`. A page published before
  this is repaired on its next save: the runtime takes back what lies between the markers in
  `<head>` (and never the host's own head nodes). `--explode` strips the anchor.

**Forks:** nothing.

## 2026-11-28

### A curated style catalogue replaces the look onboarding
**runtime, docs, skeleton, attribute, feature**
- Styles are samples, not a menu: `styles/TASTE.md` (the house taste upstream) is the taste every look
  stays inside, and §4's look question leads with the style the taste names as its default. Drafted
  styles follow the same contract as the samples and live in the deck folder until kept.
- New attribute `data-variant` on a `<section>`: a style's own composition of a stock layout,
  listed under **Variants** in its `style.md`. No runtime change.
- Every style paints its own cover on a contrasting ground (ink or a colour field) with the title
  bigger and bolder than any other slide; a deck sets no `data-ground` on the cover.
- `data-key` on a timeline `.step` marks a key milestone; styles draw it larger, in the accent.
- `stylekit/` (upstream-owned): `GUIDE.md`, the procedures `SKILL.md` §4 points at only when
  needed (previews, a described look, drafting, extra touches, training a taste), the taste board
  template and the sample deck. `SKILL.md` §4 shrinks to what every deck needs.
- `preview.py --board` renders the taste board (every sample layout in every style, Love / Fine /
  No and a note on each); `SKILL.md` §8 "Training taste" turns the marks into `TASTE.md` and
  drafted styles. Brands train styles too (`BRANDING.md` §6b).
- New `styles/`: eight sample styles (`clear`, the default, then `index`, `grid`, `ink`, `spec`, `block`, `folio`, `poster`),
  each a folder with `style.md` (description, fit, inspiration, fonts, signature, rules, tweaks),
  a `light.css`/`dark.css` token pair, and `style.css`: treatments scoped to
  `<body data-look="<name>">` that change composition, not only colour (cards as boxes, ruled
  columns or open text; compare as panels, a diff or two halves; dividers filled, plain or with
  a giant numeral). `styles/INDEX.md` lists them; the user curates it.
- New attribute `data-look` on `<body>`, always with `<link rel="stylesheet"
  href="styles/<name>.css">` after the theme. The lint fixes one without the other.
- `SKILL.md` §4: the look question offers the taste's default, a style made for the deck, a
  second sample when it fits, and "Show me 5 previews"; the user may also describe a style in
  their own words. Gone: three looks × light
  and dark in one deck's `data-themes`, and the separate "Signature touch" question (each style
  carries its own signature). A style's rules are guardrails, like a brand's. `styles/default`
  pins one style. Saving a look for every deck now saves a style (`BRANDING.md` "A personal look").
- New `preview.py`: a deck's cover and one content slide in up to five styles, light and dark,
  as one self-contained `_preview.html` (and a PNG with `--png`). `--catalogue` renders
  `stylekit/sample.html`, one of every treated layout, in every style, for curating.
- Fonts: sans serif everywhere by default; `folio` is the one serif sample, a contemporary display serif at normal width. The skeleton no longer loads Instrument Serif, and
  `runtime.css` defaults `--font-serif` to the display face. A serif appears only where a theme,
  style or brand names one.

**Forks:** check — a fork whose theme relies on the runtime's old serif default for quotes sets
`--font-serif` itself and loads the font; a fork whose `skeleton.html` loads Instrument Serif
without using it may drop it. `styles/` is not part of a release: `take-update.sh` never copies
it. `preview.py` and `stylekit/` are upstream-owned and come with the update. A stock-look fork that wants the
catalogue copies `styles/` from upstream once; a brand fork may ship its own styles without token files (`BRANDING.md` §6b), or none.
A new brand fork deletes upstream's `styles/` right after cloning (`BRANDING.md` §8): the samples
and the house taste are starters for stock installs, never part of a brand.

### Optical alignment of big type; the Quick Look cover shows for every deck
**runtime, feature, fix**
- `.display`, `.h1` and every `.stat__num` (stats, bento, number slides) are pulled left by
  `--optical-inset` (stock .035em, Geist's average side bearing) and their line box is cut to the cap
  height at the top (`text-box: trim-start cap alphabetic`, tokens `--optical-trim`; a margin
  estimate where unsupported, `--optical-top`). First letters now sit within about 1px of the eyebrow
  above on average (was up to 9px at the 220px hero figure; D, E, P stay ~3px proud, T ~3px shy:
  one constant can't follow the letter, use `style="--optical-inset:.08"` on a slide). The top of the letters meets the top of the
  neighbouring image or column. Nothing is measured or stored; centred and right-anchored slides take no inset.
  Budget fixtures: no new overflow (bento 39 to 27, table 15 to 6 px).
- Quick Look and thumbnails: the no-JS cover rule used `.slide:first-child`, so a deck with its icon
  `<svg>` inside `.deck` previewed as a blank page; it is now `:first-of-type`. A cover with its own
  `--slide-bg` fills the whole thumbnail instead of sitting as a card in the page colour.
- Looked at a baked PNG poster: not needed, the CSS cover already renders in Quick Look (no JS runs
  there), so it would cost 50-150 KB a deck and go stale on edit for little gain.
**Forks:** check. A theme with a serif or other face may set `--optical-inset` (BRANDING.md §1) or
`--optical-trim: normal`; a fork that restyles `.display` margins should look at the new top trim.
Nothing to delete.

### `serve.py`: run a deck from localhost, Save writes `deck.html`
**runtime, docs, feature**
- New `serve.py` serves a deck folder on 127.0.0.1 and flags the page. With the flag the runtime's
  Save (⌘S, D, the toolbar button, now a save icon) rewrites `deck.html` in place and uploads
  pasted images to `images/`. The page reloads when `deck.html` changes on disk and keeps the
  slide and edit mode; a save made after `deck.html` changed elsewhere is refused (409) and
  downloaded as a copy instead. Without the flag nothing changes.
- First save normalises `deck.html`'s formatting (attribute quoting, closing tags); later saves diff
  cleanly. A serialized deck no longer carries an empty `class=""` on `<body>`.
- Export has "Download copy" when serving from `serve.py` or in an artifact, so a saved deck can
  be downloaded straight from the page without asking Claude to rebuild.
- In an artifact, unsaved edits autosave: 20 seconds after the last edit, on leaving edit mode,
  and when the page is hidden; at most once a minute, since each publish is a version and
  reloads the page. `serve.py` saves stay explicit.
- `SKILL.md` §3: hand-off by surface (Claude Code, artifact, plain file), messaging in Claude Code,
  and a step-by-step for versioning with git.

**Forks:** check — `serve.py` is upstream-owned (`take-update.sh` now refreshes it). A fork whose
`SKILL.md` hand-off text predates this gets the new text with the update; nothing to port.

### Save a deck into a Claude artifact (experimental)
**runtime, docs, feature**
- Opened as a Claude artifact, the runtime's Save (⌘S, D, the toolbar button) publishes the deck as
  the next version of the artifact through the host's `artifact` capability, then restores the
  slide and edit mode after the reload. Download copy goes through the `downloads` capability there.
  Outside an artifact nothing changes.
- `standalone.py --artifact` builds the page in the shape a host accepts: head items move into
  `<body>` between `<!--slaydy-head-->` markers, `<html>`/`<body>` attributes into
  `<script id="slaydy-shell">`, which the runtime applies at boot. `--explode` reads that shape back.
- `SKILL.md` §3 (publish) and §5 (revise from the artifact's latest version).

**Forks:** check — a fork that overrides `renderToolbar` or the Save handlers should look at
`saveDeck()`; otherwise nothing.

### The brief's look decisions: made for this deck, and a signature touch
**docs, feature**
- Superseded the same day by "A curated style catalogue replaces the look onboarding" above:
  the three token-only looks and the signature-touch question are gone. Kept for the record.
- `SKILL.md` §4 sets out the brief's look question: **made for this deck** (three token-only
  looks, each a light and dark pair, flipped with `T`), **like something I've seen**, **just
  colour and font**, or **stock**. Every look is a pair; the stock look is the fallback.
- A second decision, **signature touch**: one idea Claude has for this deck, used on a pattern
  (the cover and dividers, the key figures). It is built from existing layouts and attributes
  first, otherwise as deck CSS scoped to a `data-style` hook. No new runtime.
- After a deck with a non-stock look, the skill offers once to keep it as a personal fork
  (`BRANDING.md` §8, "A personal look").

**Forks:** check. A fork whose `SKILL.fork.md` or voice file settles the look keeps doing so;
nothing to change otherwise.

### A colour cover and no pastel accents in the stock look
**runtime, docs, feature**
- The stock cover takes `data-ground="accent"`: the deck opens on a bright ultramarine
  (`#2f3cff`) in light and dark alike (`SKILL.md` §4).
- `base-dark` drops the pastel accents. Fills stay ultramarine; text emphasis, and emphasis on
  ink slides in both themes, is a saturated lime (`#c6ff3d`); `--accent-2` (code) a saturated cyan.
- `--ink-ground-accent` names the emphasis colour on `data-ground="ink"`. Without it the accent is
  mixed toward the ink as before, which turned pastel; both base themes set it.
- An accent word on a section divider took the divider's own fill colour and vanished.
  `--accent-ground-accent` names a second colour for emphasis on the accent fill (dividers,
  `data-ground="accent"`); the base themes use a lime (`#c6ff3d`, 5.5:1 on the ultramarine).
  Without the token a divider keeps its old accent and an accent slide its ink.
- No serif by default: the base themes set `--font-serif` to the display face, so quotes and
  `.serif` stay in Geist. A look that wants a serif sets the token.
- In `base-light`, `--accent` alone recolours emphasis, cover and dividers. Code comments and code
  numbers hold 4.5:1 in both themes.
- `CUSTOMIZING.md` has "Quick tweaks" (colour, display font, serif); `BRANDING.md` §1 lists the
  ground tokens.

**Forks:** check. A fork that kept `base-light`/`base-dark` gets the new colours and the accent
cover; a dark brand theme whose ink slides show a pale accent can set `--ink-ground-accent`, and
any theme whose dividers fill with the accent should set `--accent-ground-accent`.
Nothing breaks if you do nothing.

### Tables, agendas and code windows centre in the room under the headline
**runtime, feature**
- In a deck with `data-use`, `slide--table`, `slide--agenda` and `slide--code` take their own height
  and sit in the middle of the room the headline leaves, as bullets, cards, compare and timeline
  already did. Content taller than the room still starts under the headline and runs down; a code
  window still shrinks and clips. Chart, figure, gallery, stats, split, callout and bento keep
  filling or aligning as before. Decks without `data-use` are unchanged.

**Forks:** nothing. The rule is in `runtime.css`; a fork that overrides these layouts' margins can
delete the override.

### Charts with few bars stay together; icons in figures
**runtime, docs, fix, feature**
- A `bar` or `column` chart with few rows no longer spreads its bars over the whole height or
  width: bars are a little thicker, the gap is at most half a bar, and the group is centred.
- `LAYOUTS.md`: drawn figures may carry an icon per node from the deck's sprite, in soft tinted
  tiles ("Icons in a figure"); the Icons section lists figures as a place for glyphs.

**Forks:** nothing.

### The lint catches a typed middle dot anywhere on a slide
**fix**
- `standalone.py` used to look for typed separators only in `.meta`, eyebrows, chips and
  captions. A `·`, `•`, `∙` or `‧` now fails the lint anywhere a slide shows text: headlines,
  body, labels inside a drawn SVG, `data-title`, `aria-label` and `alt`. Code (`pre`, `code`),
  speaker notes and the user's stickers are exempt.

**Forks:** check. A fork's own layouts or brand rules that put a typed dot on slides will now
fail the lint; render the divider with `data-sep` instead.

### Decks are planned as an outline and composed, not listed
**docs, feature**
- The brief round (`SKILL.md` §2) now proposes the structure first: an outline of 3–6 sections,
  one line per slide with its point and treatment (a layout, a figure, a chart or a scene), and
  the slide count. Then two to four decisions with defaults (use, look, tier, at most one
  content question), asked through the host's question tool (`AskUserQuestion` in Claude Code)
  and in prose only where there is none. Skipped on "just go"; the outline then goes in the
  hand-off.
- `SKILL.md` §3, "Compose, don't list": a table from what the content is (a process, a
  comparison, a number, a quote, a roadmap) to its treatment at each tier, and rough targets:
  bullets at most one content slide in six, no two neighbouring slides with the same
  composition, a picture in every section. Tiers now say what each composes: `template` stock
  layouts used varied, `polished` adds drawn figures, keyed charts, scale, anchor and grounds,
  `bespoke` adds scenes and motion.
- `use=both` means the main points read from the back of the room and the deck can be followed
  alone: a headline that states the point and a short supporting line per slide, no paragraphs,
  no separate reading view.
- `SKILL.md` §6 adds a critique pass for `polished` and `bespoke`: a headless contact sheet of
  the overview grid plus `slaydy.audit()`, six questions per slide, two revision rounds at most.
- `SKILL.md` §7: figures from `polished` up without being asked; the `bespoke` tier is the
  request for scenes. `LAYOUTS.md` adds "Figure patterns" (what to draw for a process, a scale,
  a 2×2, a roadmap, an architecture, with a worked example) and "Composed slides with stock
  parts". No runtime change.
- Figures may be dense and coloured when a corporate deck needs it (an architecture, a business
  in its buckets): group first, one colour per category (`LAYOUTS.md`, "Dense figures and
  colour"). Hues are turned from the accent in oklch at its own lightness and chroma, tints get
  their chroma boosted so they stay colours on light and dark grounds, and boxes are fills
  without strokes; labels take a deep shade of their hue.
- Smaller fixes found by test decks: a pace for review meetings where the room talks (about 15
  slides for 25 minutes), `xl` on `number` holds about four characters, the contact-sheet recipe
  picks its own port, and blank-slide scene text is placed with `position: absolute`
  (`formats/keynote.md` §4).

**Forks:** check. A fork whose `SKILL.fork.md` or brand `.md` tells Claude how to brief, or
prefers bullet layouts, should re-read it against the new §2 and §3; nothing else to do.

### Grounds are theme tokens, so dark decks aren't inverted
**runtime, docs, feature**
- `--accent-ground` / `--accent-ground-fg` set the accent as a fill (section dividers,
  `data-ground="accent"`, the accent bento cell); `--ink-ground` / `--ink-ground-fg` set the
  contrast ground of `data-ground="ink"`. Defaults are the old behaviour (accent; inverted).
- `base-dark` fills with the same saturated cobalt as `base-light`, and its contrast ground is a
  deep cobalt instead of an inverted light slide. Its lifted accent stays for text on dark.
- `--chrome-tracking` sets the footer's letter-spacing; the base themes tighten it to .01em.
- In the stock look the cover takes `data-ground="ink"` (`SKILL.md` §4).
- Section dividers lose the stock "Section" eyebrow; the lint flags an eyebrow that only names
  the slide type (a fix in decks with `data-use`, a check in older ones).

**Forks:** check. A dark brand theme can set `--accent-ground` and `--ink-ground` to keep its
fills saturated; a theme that set nothing renders as before.

### Long sessions may have more than 40 slides
**docs, fix**
- The 40-slide cap is for an hour or less; a longer session (a lecture, a workshop) may run to
  two slides for every three minutes of its brief's `minutes=`. A 3-hour lecture had to drop a
  divider to fit 40.

**Forks:** nothing.

### A layout for one figure; ink slides keep their accent and eyebrows readable
**runtime, docs, feature, fix**
- New layout `slide--figure`: a headline and one figure that takes the rest of the slide, the
  home for the custom diagrams `SKILL.md` §7 now allows.
- On `data-ground="ink"`, the accent is pulled toward the new ink so it keeps contrast, and the
  eyebrow colour is re-resolved (a theme's eyebrow colour was computed against the old ground).
- `SKILL.md`: never dense on a slide the room acts on (exercise, instructions); a reference slide
  may keep a plain label instead of a statement headline.

**Forks:** nothing.

### Looks are a brief question; calmer layouts; diagrams allowed in decks
**runtime, docs, feature**
- On a stock install the look is a brief question: stock, "show me options" (Claude writes three
  token-only themes into the deck folder and `T` flips between them), or the user's references.
  A look they like becomes a skill through a brand setup (§8). No runtime UI for it.
- In a deck with `data-use`, bullets, cards, compare panels and timelines take their own height
  and sit centred under the headline instead of stretching to the footer; stats align their
  figures on one line; icons in cards, bento, stats and compare scale with the type.
- Slides of a `data-continue` chain wrap plainly instead of balanced, so the shared words break
  the same way on every slide and the sentence doesn't reflow as it grows.
- `SKILL.md` §7: a diagram that is the content (architecture, process, funnel, 2×2, org chart)
  may be drawn as a custom figure in any format without being asked. The cover names the deck;
  action titles start on the first content slide.

**Forks:** check. A fork whose theme relied on cards or compare panels filling the slide height
in `data-use` decks can set them back with its own rule.

### Chart labels thin out; continued words easier to read
**runtime, docs, fix**
- A line chart with many points shows every nth category label, so labels never overprint.
- The earlier words of a `data-continue` sentence are drawn at 45% instead of 30%.
- `formats/keynote.md`: `data-continue` carries a line over the 12-word cap. `SKILL.md` §10
  shows what a scoped rule looks like.

**Forks:** nothing.

### Budgets retuned against real copy; appendix after the end card
**docs, fix**
- The per-use budgets were first tuned with long test words (6.6 letters); real slide copy runs
  about 4.6. Retuned at 4.7: more room for cards, stats, timelines, splits, quotes and code;
  less for bento cells, whose tiles overflowed unseen. A wide or tall bento cell gets twice a
  plain cell's words.
- A list's budget is now its total (bullets, compare columns, callout notes): one item may run
  to half as long again when the others are short. Decks without `data-use` keep the old rule.
- A line chart may carry 24 points; the row cap is for column and bar charts.
- Slides after `slide--end` are the appendix: the lint no longer asks for the end card last, and
  an appendix divider is exempt from the 4–7 rule.
- `SKILL.md`: arithmetic on the user's numbers is not invention; a `both` deck keeps its takeaway
  on the slide; the one-stats-per-10 rule is the `deck` format's; an unargued compare leaves both
  panels plain.

**Forks:** nothing.

### Any slide can take the accent or the ink as its ground
**runtime, docs, attribute, feature**
- `data-ground="accent"` paints a slide in the accent with `--accent-fg` text; `data-ground="ink"`
  inverts it. The layout and theme stay; the colours are swapped on the slide's children. Also
  in the Options panel, as Ground.

**Forks:** check. A fork that already uses `data-ground` for something of its own should rename
it, or its slides pick up these colours.

### Magic Move, continuing sentences and timed beats
**runtime, docs, attribute, feature**
- `data-morph="name"` on an element in two neighbouring slides: moving between them, it travels
  from its old place and size to its new one (View Transitions), and the rest cross-fades.
  Falls back to the slide's transition without browser support, with reduced motion, in edit
  mode and in the overview. `--morph-dur` sets the duration.
- `data-continue` on a slide: its headline goes on from the slide before, the earlier words
  drawn dimmed in front (generated, never saved), with a hard cut between.
- `data-after="ms"` on a reveal step or a list's `data-reveal` container: the step reveals itself
  on a clock instead of a keypress.
- The add-slide picker has a Chart template.
- `formats/keynote.md` §4 points scenes at these before custom CSS.

**Forks:** nothing. A fork that animates its own scenes keeps working; it may use the three
attributes instead of its own code.

### Charts from a table, and frames for screenshots
**runtime, docs, attribute, feature**
- New layout `slide--chart`: a `<figure class="chart" data-chart="column|bar|line">` around a
  plain `<table>`. The runtime draws the chart from the table and redraws it when edit mode
  closes, so the numbers stay editable and are the only thing saved. `data-key` puts one bar or
  series in the accent, `data-unit` labels the values, `.chart__note` holds the takeaway.
  Budgets per use in `SKILL.md` §3; the lint knows the layout.
- `data-frame="browser|phone"` on any `.media` frames a screenshot.

**Forks:** check. A fork with its own chart scenes can keep them. A theme can restyle the chart
through `.chart__svg .chart__bar`, `.chart__line`, `.is-key`, `.chart__grid`; a fork-owned
layout list in an extension should add `chart` if it filters layouts.

### Big slides can change size and position
**runtime, docs, attribute, feature**
- `data-scale="s|l|xl"` and `data-anchor="top-left … bottom-right"` on `title`, `section`,
  `statement`, `quote`, `number`, `end` and `full` (`LAYOUTS.md`). The hero text sizes read a
  `--k` multiplier.
- The Options panel offers Size, Position and, in a deck with `data-use`, Dense
  (`data-density="dense"`).
- The dev server (`.claude/serve.py`) takes 128 queued connections instead of 5, which ended
  the random `ERR_CONNECTION_RESET` on `runtime.js` that left a deck unbooted.

**Forks:** check. A theme that sets `font-size` on those layouts' `.display` with its own
selector keeps its size and ignores `data-scale`; read `--k` in it to follow.

### Decoration follows the deck's use, and can be switched off
**runtime, docs, attribute, feature**
- `<body data-footer="none|number|label|full">` sets what the footer shows. Unset, a
  `data-use="presented"` deck has no footer and every other deck keeps label and number.
- `<body data-eyebrows="none">` hides every eyebrow in the deck.
- The footer's two spans now carry `slide__label` and `slide__num`.
- `SKILL.md` §3: an eyebrow only when it tells the reader where they are or sorts the slide.

**Forks:** check. A fork whose theme styles the footer with `.slide__chrome > span:first-child`
can use the new classes. A presented deck from a fork loses its footer unless the fork's
`skeleton.html` sets `data-footer`.

### One neutral base, light and dark, replaces the three stock themes
**docs, feature**
- `themes/base-light.css` (the default, named in `themes/default`) and `themes/base-dark.css`:
  white or near-black ground, one cobalt accent, Geist for headings, text and labels, labels in
  sentence case, borderless cards, no decorative wash. Built to be used as is or restyled.
- `midnight`, `paper` and `mint` moved to `examples/themes/`, which the skill build leaves out.
  The landing page still uses `midnight` from there.
- The skeleton's font link adds Geist and Geist Mono.
- `SKILL.md` §4: a stock install uses `base-light` without asking, `base-dark` for dark requests
  and dark-stage keynotes, and offers both on `T`.
- `slaydy.audit()` now measures contrast in sRGB (`oklab` and `color-mix` included). Three
  runtime colours were raised to pass 4.5:1: the eyebrow on a section divider, body text in an
  accent bento cell, and code punctuation.

**Forks:** check. A fork that still has `themes/midnight.css`, `paper.css` or `mint.css` keeps
them as its own; `take-update.sh` no longer refreshes them, and you may delete any you don't
link. A fork whose brand theme started as a copy of `midnight` needs nothing. A fork's
`skeleton.html` may add Geist to its font link if it uses the base themes.

### Decks say how they will be used, and the type follows
**runtime, docs, skeleton, attribute, feature**
- New brief field `use` (`presented`, `both`, `read`) and `<body data-use>`. Each picks a type
  scale built so nothing on a slide goes under 16px (12pt): presented 28px body and 64px
  headlines, both 24 and 56, read 20 and 44. The sizes are `--t-*` tokens; the table is in
  runtime.css, "type scale". `deck` defaults to `both`, `talk` to `presented` (a lecture or
  workshop to `both`), `keynote` is always `presented`.
- `data-density="dense"` on one slide gives it the read scale: the roadmap, matrix or KPI page a
  presented talk sometimes needs on one slide. The lint allows about one in eight.
- Density budgets are now per use (`SKILL.md` §3, `LAYOUTS.md`), tuned by filling every layout
  to its limit. `SKILL.md` §3 says when content stays on one slide, when it splits, and when it
  builds. The lint checks that the brief's `use=` and the body's `data-use` agree.
- In a deck with `data-use`, an overflowing slide is no longer shrunk to fit (that would break
  the 16px floor); it is flagged.
- `window.slaydy.audit()` returns one row per slide: smallest text, words, overflow, contrast.
- Fixes, in `data-use` decks only: a stats figure lost its 1em paragraph margins, table cells
  are a little tighter.
- A deck without `data-use` renders and lints exactly as before.

**Forks:** check. Nothing changes for existing decks. A fork's `skeleton.html` should add
`data-use` to `<body>` and `use=` to the brief meta. A theme that sets text sizes with selector
overrides can move them to the `--t-*` tokens (set them on `body[data-use="…"]`, not `:root`).
A fork-owned layout should read the `--t-*` tokens too, or it keeps the old sizes.

### Themes can change type and shape, not just colour
**runtime, docs, feature**
- New optional tokens let a theme set heading weight, tracking and size (`--heading-*`), the
  eyebrow style (`--eyebrow-*`), the font for small labels (`--font-label`), the look of
  cards, compare panels and bento cells (`--card-*`, `--cell-*`), image corners
  (`--media-radius`), the section divider's ground and number (`--section-bg`,
  `--section-index-*`), the quote's style (`--quote-style`), and a screen-only film grain
  (`--grain`, `--grain-blend`). The full list is in `BRANDING.md` §1. Each falls back to
  today's value, so a theme that sets none of them renders exactly as before.
**Forks:** check. Nothing breaks, and a fork's theme can adopt the tokens when it wants to. A
theme that restyled cards, eyebrows or the section divider with selector overrides can move
them to tokens and delete the overrides.

## 2026-11-22

### One theme per slide
**runtime, docs, attribute, feature**
- `<section data-theme="name">` paints one slide in another theme from `<body data-themes>`, so a
  deck can mix surfaces for rhythm. It works in the single file, PDF, overview and presenter view,
  has a control in the Options panel, and `T` leaves those slides alone. The lint flags a name that
  isn't listed. Decks without the attribute are unchanged.

**Forks:** check. A brand with several surfaces can use it as is. A theme rule aimed at a layout in
the deck's main theme still reaches a mixed slide (`BRANDING.md` §5): prefer tokens.

### Formats: deck, talk, keynote
**runtime, docs, feature**
- The brief gains `format`. `deck` is today's behaviour and the default, and a brief without the
  field means `deck`. `talk` (technical, content first) and `keynote` (few words, bespoke scenes)
  each have their own file in `formats/`, read only when that format is chosen, so a template
  deck loads nothing extra.
- The lint reads the format: `talk` and `keynote` skip the deck-shaped pacing rules (title and
  end slides, agenda, dividers, reveal prompts), a `keynote` flags slides over 12 words, and a
  scene on a blank slide needs speaker notes.
- A brand's voice file may carry a `## Motion` section, and the theme may set `--ease` and
  `--tx-dur` (`BRANDING.md` §4).
- Headings and eyebrows are optional on every layout, in every format. When a slide has one, it
  should be a statement rather than a label. `bullets`, `agenda`, `cards`, `compare` and
  `timeline` now centre their content when they have no heading; slides with one don't change.
- Fixed: a deck's own `<style data-deck>` could lose to the runtime in a single-file export
  while working in the folder deck. It now wins in both.
- Fixed: `--wash-opacity: 0` now removes the wash in PDFs and on section dividers, as documented.
  Partial values still print as the opaque flattened wash.

**Forks:** check. `take-update.sh` brings in `formats/`. A fork with motion guidelines can add
the `## Motion` section; a fork whose `.skillignore` or standing orders exclude unknown folders
should let `formats/` ship. A theme that sets `--wash-opacity: 0` but relies on its own
`--wash-print` loses that print wash: set the opacity above 0 to keep it.

## 2026-10-30

### View-only copy
**runtime, docs, feature**
- Export → **View-only copy** downloads the deck as one `.html` named `<deck> (view only).html`,
  without speaker notes, change requests, the `slaydy-brief` tag or HTML comments. It opens
  with no edit mode or Download copy; the toolbar says "View only". Links, transitions,
  presenter view, PDF and PNG export still work. It isn't a save: the unsaved dot stays.
- Cropped images still carry the whole original, and anyone can edit an HTML file by hand.
  PDF stays the format for sending outside the company (some mail filters block `.html`).
- `slaydy:serialize` carries `view` so a brand can strip its own private bits too.

**Forks:** check. A brand layer that keeps private content in the deck (its own notes,
internal tags) should drop it from `root` when `view` is true.

### Brand layouts in the picker, brand transitions, options on elements, two chrome tokens
**runtime, docs, feature, fix**
- `slaydy.layouts.add({ key, label, html, wireframe? })` puts a brand's layout in the Add-slide
  picker; `slaydy.layouts.remove(key)` hides a stock one. `CUSTOMIZING.md`, Layer 4.
- `slaydy.transitions.add(name)` adds a transition name: the Transition control lists it and
  validation accepts it. The motion is the brand's CSS on `.slide[data-tx="<name>"]`.
- Option validation now runs once, after every script on the page has loaded. Before, it ran
  before brand scripts, so a brand's own value (a transition name, say) warned on every load.
- `options.declare({ on: "<selector>" })`: an option that lives on an element inside the slide.
  The Options panel sets it on the first match and only shows it where there is one.
- `CUSTOMIZING.md` shows how to put brand art in an image slot (swapping out its image or
  placeholder) with an option on the slot (`on: ".split__media"`) and CSS. No runtime change needed.
- `--deck-shadow` (the deck's drop shadow in a window) and `--edit-ring` (the colour of every
  edit-mode ring) are tokens. Both default to what they were.

**Forks:** check. A fork that re-declared `data-transition` or added its own attribute to dodge
the load-time warning can switch to `transitions.add()`. A fork that overrides the deck
shadow or edit rings in CSS can set the two tokens instead.

### Paste a URL to make a link
**runtime, docs, feature**
- In edit mode, pasting a URL (`https://`, `mailto:`, or a bare `www.`) into text makes an
  `<a href>`: selected words become the link text, at a caret the URL goes in without its
  `https://`, and pasting over part of an existing link re-points it. One undo step. Anything
  that isn't a single URL still pastes as plain text.
- Clicking a link in view mode opens it instead of advancing the slide.
- Links keep the text's colour and underline in `--accent`, at zero specificity
  (`:where(.slide) a[href]`), so a theme's own `a` rule wins. Hand-written links that used to
  show browser blue now follow the text colour. `LAYOUTS.md` lists `<a href>`.

**Forks:** nothing. A theme that wants a different link look styles `a` as usual.

## 2026-10-05

### The lint can be told what a brand's own markup is
**docs, feature, fix**
- A fork-owned `lint.json` beside `standalone.py` declares the inline custom properties its
  layouts read (`"inline_properties": ["--x", "--y"]`), the class it gives a layout's repeated
  unit (`"units": {"bento": "bento-tile"}`, optionally with `min` and `max`), layouts to leave
  alone (`"skip"`), and can turn the lint off (`"enabled": false`). `CUSTOMIZING.md`, Layer 4.
- Safer without any declaration: an inline custom property is a `check` line, not a `fix`, and
  so is a stock layout with none of its stock units inside it ("0 cells", "0 steps"). A real CSS
  property or a theme token set inline is still a `fix`.
- `standalone.py --no-lint` builds without linting.

**Forks:** check. A fork whose layouts use inline custom properties or its own cell and step
classes should add a `lint.json`; until it does, those show up as `check` lines only. Drop any
sentence in `themes/<name>.md` that told Claude to ignore such lint lines.

### A hook for standalone.py, and minified files judged by content
**runtime, docs, feature, fix**
- `standalone.py` has an extension point, the twin of the browser's `slaydy:serialize`: a
  fork-owned `standalone_hook.py` beside it (or one folder down) defines `hook(folder, html)`
  and returns JavaScript, or `{"js", "css"}`, that goes into the bundle ahead of the runtime.
  `--explode` takes it back out, so a rebuild never carries it twice. `CUSTOMIZING.md`,
  "Lazy-loaded assets", has an example.
- `build.sh` and `standalone.py` no longer decide by file time whether `runtime.min.*` are
  current. Each `.min` opens with a stamp of the source it was built from. An update or a clone
  resets file times, which used to send the next build looking for esbuild and could rewrite the
  tracked `.min` files with a different esbuild.
- The esbuild download in `build.sh` gives up after 90 seconds instead of hanging on a registry
  that never answers; the existing `.min` files are kept, as on any other failure.

**Forks:** check. A fork that patched `standalone.py` to inline its own assets can move that
into `standalone_hook.py` and take upstream's file again. After this update `./build.sh` should
print "runtime.min.* are up to date"; if it minifies instead, the fork's `runtime.js` or
`runtime.css` differs from upstream's.

### standalone.py lints the deck
**docs, feature** — Building the share file now checks the deck first and prints what it finds:
the density budgets per layout, deck structure (title first, end last, no two bullets in a
row), speaker notes where the tier requires them, and markup the skill forbids (inline styles,
undeclared `<style>` and `<script>`, typed separators, missing or base64 images, a layout that
is not in the deck's stylesheets). Those are `fix` lines. `check` lines are judgment calls:
divider spacing, an agenda on a short deck, reveals and count-ups. The file is written either
way, and an error inside the lint never fails a build. `standalone.py --lint deck.html` only lints, and exits 1 on any `fix`. SKILL.md §3
and §5 tell Claude to clear the `fix` lines before handing a deck over.

**Forks:** check. A layout a fork adds is known to the lint as soon as its `.slide--<name>` rule
is in a stylesheet the deck links, and it gets no budget checks. An install with its own
`skeleton.html` is not held to the stock shell: its wiring, and any inline `<style>` or
`<script>` the skeleton carries, are accepted as they are. A brand whose voice file allows
something the lint flags (a separator character, say) should say in `themes/<name>.md` that the
line is expected.

## 2026-10-04

### SKILL.md is under 400 lines
**docs, fix**
- The body was 552 lines, over the 500-line cap some skill registries enforce, and a fork
  could only add to it. It is now 392. Reference material moved, text unchanged, into the docs
  SKILL.md already pointed at: the brand setup procedure is now `BRANDING.md` §8, the update
  procedure `UPDATING.md` §6, and the custom-content contract sits in `LAYOUTS.md` "Custom
  content". Section numbers in SKILL.md are unchanged; §7, §8 and §9 are now short pointers.
  No new files.
- Tightened after test runs with smaller models: section dividers open groups of 4–7 content
  slides and never fewer, a new hard rule against invented facts, and a word count after the
  deck is written. The setup runbook now says to compute the `--accent-fg` contrast (4.5:1,
  the brand's dark on a mid-tone accent), how to derive tokens the brand did not supply, gives
  `SKILL.fork.md` as a template, and has `skeleton.html` copied from `LAYOUTS.md` character
  for character.
- `build.sh` no longer ships `site/` (upstream's landing page) inside the skill, where the
  "copy everything" rule carried it into every generated deck folder.

**Forks:** check. Nothing to port. If `SKILL.fork.md` or a brand's `themes/<name>.md` cites the
setup or update steps by their old place in SKILL.md, point it at the new sections. A fork with
its own top-level `site/` folder that must ship should rename it.

### Saving is Download copy, everywhere
**runtime, docs, feature, fix**
- The save dialog on single-file decks and the folder picker with autosave on folder decks are
  both removed. Every deck has one way to keep edits: **Download copy** (`D`, and now `⌘S` /
  `Ctrl+S`, also while typing), a self-contained file named after the deck. It is in the edit bar
  for every deck again, with its own download icon.
- The amber "Unsaved changes — Save…" label and the first-edit toast are gone. Unsaved changes are
  a small dot on Download copy, in view mode too, and its tooltip reads "Unsaved changes —
  download a copy to keep them". Downloading clears it. Leaving edit mode with unsaved changes
  still shows a reminder, now on folder decks as well, and closing the tab still asks.
- `⌘S` used to fall through to the browser's own "Save page as".
- The Delete slide button no longer shows ⌫ as its shortcut. ⌫ deletes a selected sticker or pin,
  never a slide.
- SKILL.md's hand-off, the README and UPDATING.md §5 describe the download only.

**Forks:** check. The dot is `var(--tb-unsaved, var(--accent))`; set `--tb-unsaved` in a theme to
recolour it. Delete any override of `.tb-btn.is-warn`, `.tb-btn.is-status` or `#btn-save`, they
are gone. If `SKILL.fork.md` tells users about Save… or Save as…, reword it to Download copy
(D or ⌘S). Revising is unchanged: `standalone.py --explode` on the downloaded file.

### Changelog entries carry a kind and a fork level
**docs, feature** — Entries are now tagged `feature` or `fix`, and every Forks line opens
with `nothing`, `check` or `port`. `site/changelog.html` renders this file with those as
badges and filters.

**Forks:** nothing. A fork that keeps its own changelog in this format can adopt the same words.

### Slide PNGs include icons and canvas content
**runtime, fix**
- The PNG is drawn from an isolated copy of the slide, so icons that point at a sprite elsewhere in
  the page (`<use href="#i-…">`, list icons, separators, a brand's own sprite) came out blank. The
  symbols a slide references now travel with it.
- A `<canvas>` on the slide is exported with its current pixels instead of blank.

**Forks:** nothing. Video and iframes on a slide still export empty.

### Save falls back to a download where the save dialog is refused
**runtime, docs, fix**
- A standalone deck inside a cross-origin frame (an embedded preview) has a save dialog the browser
  refuses to open. It now offers "Download copy" from the start there, and if the dialog is refused
  anywhere else the click downloads the copy instead of failing with a toast.
- The file is built before the chosen target is opened, so a deck that fails to serialise never
  touches the file being replaced.
- SKILL.md's hand-off example and the README no longer say a single-file deck saves over itself.
  Autosave is unchanged: a deck saved into a folder autosaves, a single-file deck never does.

**Forks:** check. If `SKILL.fork.md` copied the old hand-off line ("pick this file once and it saves over
itself"), reword it: Save… is a one-shot save dialog.

### Overflow guard no longer measures slides in motion
**runtime, fix**
- Since the switch to bounding rects, a slide measured while its content was still animating in
  was read as overflowing: the `rise` offset, a `push` or `zoom` entrance, or an un-revealed step
  resting 10px low. A bottom-anchored slide (the title) could not be shrunk out of it, so it was
  flagged "Too much text" until the next visit. Late web fonts, an image load or a resize landing
  inside the entrance triggered it; a `push` deck hit it on every arrival.
- The guard now fits the arriving slide before its entrance starts, holds any measurement asked for
  mid-transition until the slide has settled, and takes a child's own translation back out.
- Every slide is re-fitted when a web font finishes loading at any point (not only the first
  `fonts.ready`), after a theme switch, and just before printing. Nothing is re-fitted while print
  styles are active, so the PDF carries exactly the fit the screen settled on.
- Printed with speaker notes, the notes under a shrunk slide are no longer shrunk with it.

**Forks:** check. Nothing to port. Drop any workaround that re-measured after a delay. A brand extension that
changes slide layout on its own (injects content, swaps a stylesheet) should dispatch `resize` on
`window` afterwards; that re-fits every slide.

### Saving standalone decks
**runtime, docs, feature, fix**
- Standalone decks: Save… (Chrome/Edge) now opens the ordinary save dialog, suggests the deck's own name
  and remembers the last folder; it writes once and keeps nothing, so nothing autosaves and the opened
  file is only replaced if you pick it and confirm the OS's replace prompt. Other browsers download a
  copy. Until saved, the button reads "Unsaved changes — Save…" in amber, the first edit shows a one-time
  "Changes aren't saved yet" toast with a Save… action, and leaving edit mode repeats it. A download also
  clears the unsaved state. The edit bar now has one save button; the duplicate Download copy there is gone
  (the main bar's Download copy and `D` remain).
- Fix (folder decks too): an edit made while an autosave was writing was marked saved; it now stays dirty
  and saves again. A failed background folder write no longer triggers an unasked download. The fallback
  download is named after the deck instead of `deck-edited.html`.

**Forks:** check. Nothing required, unless you reworded the "Download copy" lines in `SKILL.fork.md`.

### Sticker guides to other objects
**runtime, feature**
- Dragging a sticker now also snaps to the edges and centre of other stickers, and to the edges of the
  slide's text blocks. These guides are blue; margin and centre guides are unchanged. Alt still drags freely.

**Forks:** Nothing.

### Blank split halves
**runtime, docs, attribute, feature**
- `data-clean` now also works on `slide--split`: it hides the image half (empty slot or picture; the
  picture stays in the file) so stickers and text boxes can sit there. Options panel: "Blank canvas".

**Forks:** Nothing.

### Restart in presenter view
**runtime, feature**
- A Restart button (and Shift+R) returns the deck to slide 1 and zeroes the clock, asking first unless it
  is already at the start. `R` still only resets the timer.

**Forks:** check. `Shift+R` in presenter view is now taken.

### Images no longer break in presenter view
**runtime, fix**
- Fix: images pasted into a slot or sticker, and SVGs the runtime de-grains at boot, showed as broken
  icons in presenter view (their `blob:` URLs don't cross windows, and never on `file://`). The deck
  copy sent to the presenter now carries the original path or a data: URI instead.

**Forks:** Nothing.

### `C` copies the current slide as a PNG
**runtime, feature** — A single-key shortcut for the Copy slide as PNG item; listed in the Export menu and
the `?` sheet. Ignored with Cmd/Ctrl/Alt held and while typing.

**Forks:** check. `C` is now taken by the runtime. Rebind it if a brand extension uses it.

### Copy or download the current slide as a PNG; Export menu
**runtime, feature**
- The toolbar's "Export PDF" button is now "Export" and opens a small menu: PDF (the `P` key still
  goes straight to it), Copy slide as PNG, Download slide as PNG.
- The slide is cloned into an SVG `<foreignObject>`, drawn to a canvas at 2x (2560x1440) and encoded.
  The page's CSS (including web fonts and images, as data: URIs) travels with it; `html`/`body`/`:root`
  selectors are retargeted at wrapper divs carrying the same attributes, so themes and `data-theme`
  keep working. Steps are shown revealed, entrance animations are off, editing chrome is dropped.
- Needs to fetch fonts and images: works from a server and from a standalone file. A deck opened
  from `file://` with external assets gets a toast listing what could not be included.
- Chromium first; Safari renders foreignObject less faithfully.

**Forks:** check. Nothing to port, but a fork that overrides `#btn-print` or relabels "Export PDF" should check
it. Styles that depend on selectors other than `html`, `body`, `:root` or the slide's own ancestors
(`.deck`) will not apply inside the image.

### Slide-options dropdowns get their own chevron
**runtime, fix** — `.opt-select` showed the native chevron flush against the right border. It now draws
its own chevron with right padding so the label cannot run under it.

**Forks:** check. Drop any `select` chevron override in the slide-options panel.

### Overflow guard measures with bounding rects
**runtime, fix**
- `overflows()` used `offsetTop`/`offsetHeight`, which current Chrome reports in the element's own
  zoomed units, so the `data-fit` zoom cancelled itself out and slides that overflowed slightly were
  always shrunk to 0.8 and flagged "Too much text". It now uses `getBoundingClientRect()` divided by
  the stage scale.

**Forks:** check. Drop any workaround for the shrink step not working.

### Sticker snapping, behind-text layer, grouped Slide options — `87c77cd`
**runtime, docs, attribute, feature**
- Dragging a sticker snaps its edges and centre to the slide's `--pad` margins and centre lines;
  guide lines show (`data-gen`, never saved). Alt drags freely.
- New `data-layer="back"` on a sticker puts it behind the slide's text (z-index -1). The sticker
  bar has backward / forward / behind-text buttons; `[` and `]` step through a layer, then the text.
  Documented in LAYOUTS.md.
- Slide-options panel: collapsible groups (`group`), "N set" badge, filter box past 8 rows, Reset
  all, `hint` shown as a (?) tooltip, flags as switches, enums of more than three values as a dropdown.
- The presenter now sees sticker nudges and edits (`deckVersion`, per-session id).
- The sticker bar follows the sticker on resize; overview thumbnails follow edit mode.

**Forks:** check. Nothing to port. A brand's own `slide options` rows get the new grouping and hints
for free if they set `group` / `hint`. Check any custom CSS that sets `z-index` on `.sticker`:
back stickers use -1, front use 4.

### Label the sticker bar's delete button — `17ccb2e`
**runtime, fix** — Cosmetic. **Forks:** nothing.

### Fix sticker bar lingering in view mode, presenter missing deck changes, bar tooltips — `ed6a967`
**runtime, fix** — Bug fixes. **Forks:** check. Drop any workaround you carry for the bar staying
visible in view mode.

### Drag to reorder slides, a blank slide, sticker shadow toggle, SVG paste — `bf4e784`
**runtime, feature** — **Forks:** nothing.

### Text boxes in the deck's own type styles, and rotation for stickers — `dc8882d`
**runtime, docs, attribute, feature** — `.sticker.sticker--text` takes one of the deck's type classes and
`data-align`; stickers rotate via `rotate:` in their inline style. See LAYOUTS.md.
**Forks:** port. Make sure your theme defines the type classes text boxes will offer.

### Overview select mode: download a copy without, or with only, the picked slides — `7ce77bc`
**runtime, feature** — **Forks:** nothing.

### Loading cover, and the upstream report's fixes — `70ec072`
**runtime, feature, fix** — **Forks:** nothing.

---

Older history: `git log` in upstream. Entries start here.
