<!-- Upstream-owned: every update replaces this file whole (UPDATING.md §1). Brand-specific
     layout preferences and custom layouts are documented in themes/<brand>.md, not here. -->

# Layout contract

This is the model-facing reference. When generating a deck, emit **only** `<section class="slide slide--X">` blocks
using the classes below. Never write CSS or JS — `runtime.css` and `runtime.js` are fixed assets.

Canvas is 1280×720. Every slide is `<section class="slide slide--TYPE" data-title="short label">`.
Add `data-bare` to hide the footer (use on title, section dividers, end card).

**Never type a separator character.** No `·`, `•`, `|`, `—` or `/` joining two phrases —
in a `.meta` line, an `.eyebrow`, a `.chip`, a caption, anywhere. A hand-typed middle dot is
the single loudest tell that a deck was generated. `.meta` takes bare `<span>`s and the
runtime draws the divider between them (em dash by default, see `data-sep`); everywhere else,
write two sentences, use a `<b>` tag for a division, or let the whitespace do the work.

---

**Headings and eyebrows are optional on every layout.** Leave them out when the content speaks for
itself, and keep `data-title` on the section (`guides/compose.md`).

## Text primitives (usable inside any layout)

Sizes in px on the 1280 canvas, by the deck's `data-use`: presented / both / read.

| class | use | size |
|---|---|---|
| `.eyebrow` | small uppercase kicker in the label face (`--font-label`: mono in the base themes, the brand's own in a brand), accent-coloured — wrap a number/tag in `<b>` for a neutral division: `<b>03</b> Layouts`. Never join eyebrow parts with a separator character | 20 / 18 / 16 |
| `.display` | hero headline | 104 / 92 / 72 |
| `.h1` | slide headline | 64 / 56 / 44 |
| `.h2` | sub-headline | 44 / 40 / 32 |
| `.h3` | card title | 32 / 28 / 24 |
| `.lead` | supporting sentence, muted, max 22ch | 34 / 30 / 24 |
| `.body` | paragraph, muted | 28 / 24 / 20 |
| `.caption` | footnote in the label face | 20 / 18 / 16 |
| `.serif` | switch to the display serif (quotes) | — |
| `.accent` / `.dim` | colour a `<span>` | — |
| `<strong>` | emphasis — accent-coloured in titles (`.display`/`.h1`/`.h2`/`.h3`, already 600 so weight would do nothing), semibold (600) in body text. Context decides rendering, one tag. In edit mode, ⌘B toggles it on the selection. `.accent` still applies explicit color regardless of context — reach for `<strong>` for "this word matters," `.accent` for "this word is this color" | — |
| `<a href>` | link — keeps the text colour, underlined in the accent; a click opens it instead of advancing. In edit mode, pasting a URL makes one: over selected words they become the link, at a caret the URL goes in without `https://`, over a link it re-points it. Give it `target="_blank" rel="noopener"` | — |
| `.chip` | pill-shaped tag | 13px |
| `.stack .stack--sm/md/lg` | vertical flow with gap | — |
| `<code>` | inline mono | — |

---

## Density budgets — hard limits

Type is sized by arithmetic for a 1280×720 canvas, and the scale is set by `<body data-use>`
(`guides/brief.md`). Over these numbers a slide overflows, and in a deck with `data-use` nothing
shrinks to rescue it. These are ceilings, not targets: aim under them. Cut words, split the
slide, or mark one slide `data-density="dense"` (it takes the read column) — you cannot change
type sizes, only what you write. Words unless marked.

| layout | element | presented | both | read |
|---|---|---|---|---|
| `title` | headline | 8 | 8 | 10 |
| | eyebrow, meta | 6 words, ≤ 4 spans | same | same |
| `section` | name | 4 | 4 | 5 |
| `statement` | `.display` | 8 | 9 | 10 |
| | `.lead` | 16 | 18 | 26 |
| any other layout | `.h1` headline | 6 | 8 | 10 |
| `bullets` | items, words in all (one item ≤ 1.5× its share) | 4, 32 | 5, 45 | 5, 70 |
| | headline | 7 | 8 | 10 |
| `agenda` | items × words | 8 × 5 | 10 × 6 | 12 × 7 |
| `cards` | exactly 3: `.h3`, `.body` | 3, 10 | 4, 14 | 5, 26 |
| `bento` | 5 cells: `.h3`, `.body` (a wide or tall cell: twice) | 3, 4 | 3, 6 | 4, 16 |
| | a `.stat__num` cell | 6 characters | 6 characters | 6 characters |
| `stats` | exactly 3: `.stat__num` characters, `.body` | 5, 9 | 6, 11 | 7, 18 |
| `number` | `.stat__num` characters, `.lead` | 6, 16 | 7, 18 | 7, 26 |
| `compare` | 2 cols: `.h3`, items and words in all per col | 3, 3 / 21 | 3, 4 / 28 | 4, 4 / 44 |
| `table` | columns × body rows × words per cell | 4 × 4 × 3 | 5 × 4 × 3 | 5 × 5 × 3 |
| | header words | 2 | 2 | 3 |
| `timeline` | steps: `.caption`, `.h3`, `.body` | 3–4: 2, 3, 8 | 3–5: 3, 3, 9 | 3–6: 3, 4, 12 |
| `callout` | pins, note words in all, headline | 5, 40, 5 | 5, 50, 6 | 6, 60, 8 |
| `callout-full` | pins, note words in all, headline | 4, 28, 4 | 5, 40, 5 | 5, 60, 6 |
| `split` | `.split__body` paragraphs and list items in all, headline | 26, 7 | 44, 8 | 85, 10 |
| | `split__figure`: a `.stat__num` and its line | 6 characters, 8 | 6 characters, 8 | 7 characters, 10 |
| `quote` | quotation, attribution | 26, 10 | 30, 12 | 40, 14 |
| `full` | headline, `.lead` | 7, 16 | 8, 18 | 10, 26 |
| `image` | `.credit`, or omit it | 10 | 12 | 14 |
| `gallery` | 2–4 images, headline | 7 | 8 | 10 |
| `code` | lines × characters | 10 × 60 | 12 × 68 | 14 × 76 |
| `chart` | bars (a line: 24 points), `.chart__note` words | 8, 14 | 10, 24 | 12, 40 |
| `end` | `.display`, `.lead` | 7, 16 | 8, 18 | 10, 26 |

A deck without `data-use` was written for the older, smaller type and keeps its older budgets
(`standalone.py`, `_LEGACY`). Write every new deck with `data-use`.

---

## Layouts

### `slide--title` — opener
```html
<section class="slide slide--title" data-bare data-title="Cover">
  <p class="eyebrow">Kicker</p>
  <h1 class="display">Headline with an <span class="accent">accent</span>.</h1>
  <div class="meta"><span>Author</span><span>Date</span></div>
</section>
```

### `slide--section` — divider, fills with the accent colour unless the style draws it otherwise
The number and the name are the divider. An eyebrow only if it says something the name doesn't
(never the word "Section").
```html
<section class="slide slide--section" data-bare data-title="Section: X">
  <p class="index">02</p>
  <h2 class="display">Name</h2>
</section>
```

### `slide--statement` — one big idea
`.eyebrow` + `.display` (≤17ch wide) + optional `.lead`.

### Size and position on the hero layouts — `data-scale`, `data-anchor`
On `title`, `section`, `statement`, `quote`, `number`, `end` and `full`, two attributes on the
`<section>` vary the composition without any CSS:

- `data-scale="s|l|xl"` sizes the big text (the `.display`, the quotation, the hero figure):
  .75, 1.3 or 1.7 times the default. `l` wants about two-thirds of the budget's words; `xl`
  is for a few words, a name or one figure; on `number`, a figure of about four characters
  (`$38`, `61%`): `$48.2M` takes `l`.
- `data-anchor` places the content: `top-left`, `top`, `top-right`, `left`, `center`,
  `right`, `bottom-left`, `bottom`, `bottom-right`. Centre and the middle row centre the text.

Vary them so the big slides are not all one size in one place: across a talk, and in a `deck`
from `polished` up (`guides/compose.md`, "Compose, don't list"). A `template` deck leaves them off.
Both are in the Options panel.

### `slide--quote`
`<blockquote class="serif">` + `<figcaption>` with optional `<img class="avatar">` and `.caption`.

### `slide--bullets` — auto-numbered, hairline-separated. Max 5 items.
The exception, not the default: at most one content slide in six (`guides/compose.md`). A list that is
really a sequence is a `timeline`, two sides are `compare`, three parallel things are `cards`.
```html
<div class="stack stack--sm"><p class="eyebrow">…</p><h2 class="h1">…</h2></div>
<ul><li>One sentence.</li>…</ul>
```

### `slide--agenda` — two-column index. Max 10 items.
`<ol><li><span class="t">Title</span><span class="n">01</span></li>…</ol>`

### `slide--split` — image bleeding off the left edge + text
Add `is-flipped` to put the image on the right.
```html
<figure class="media split__media"><img src="images/x.png" alt=""></figure>
<div class="split__body">…eyebrow, h1, body, chip…</div>
```

**With a graphic instead of a photo** — `<figure class="split__figure">` in place of the
`split__media` slot. It sits inside the padding like the text (it never bleeds), takes the
column's full height and centres what it holds. `is-flipped` puts it on the right, text on the
left. It holds one of:

- a drawn figure: `<figure class="split__figure" data-custom="name"><svg viewBox="0 0 540 480">…`.
  The column is about 540 wide, so draw it that wide (not the 1112 of `slide--figure`), and the
  label sizes in the figure's CSS stay true on the slide. Same drawing rules as any figure
  ("Figure patterns" below); a taller-than-wide picture suits the column best.
- a chart: `<figure class="chart split__figure" data-chart="column" …>` with its `<table>`,
  exactly as on `slide--chart`. Four to six bars or a short line; the headline beside it says
  what it shows, so there is no `.chart__note`.
- one figure: `<p class="stat__num">` (add `accent` for the deck's accent moment) and an
  optional `<p class="body">` under it saying what it counts, in a few words.

An optional `<figcaption>` under a drawn figure or chart is the source.

**A list in the text column** — two to four short points instead of a paragraph:
`<ul><li>…</li></ul>` inside `.split__body`, after the headline (and an optional one-line
`.body`). It reads `data-list` like `bullets` and `compare` (dots unless set); there are no
hairlines. List items count toward the `split` word budget like paragraphs.
```html
<section class="slide slide--split is-flipped" data-title="Reopen rate">
  <figure class="split__figure"><p class="stat__num accent">61%</p><p class="body">of tickets reopened within a week</p></figure>
  <div class="split__body"><p class="eyebrow">Support</p><h2 class="h1">Closing a ticket isn't fixing it</h2><p class="body">…</p></div>
</section>
```
Use it where the graphic needs its explanation beside it: a diagram and what it means, a number
and why it matters, a short chart and the argument it backs. A graphic that needs the full
width is `slide--figure` or `slide--chart`; a number that is the whole point is `slide--number`.

### `slide--callout` — annotated image: numbered pins keyed to notes
For design walkthroughs, screenshot reviews, anatomy-of-X slides. Pins pair with the
notes by DOM order — first pin ↔ first note — and number themselves via CSS counters,
so never write the numbers. `style="left:…%;top:…%"` on `.pin` is the **only** inline
style a deck may carry (percentages of the media box). The image is letterboxed, never
cropped. In edit mode pins drag; double-clicking the image adds a pin + note pair.
```html
<section class="slide slide--callout" data-title="Checkout redesign">
  <figure class="media callout__media">
    <img src="images/checkout.png" alt="">
    <i class="pin" style="left:22%;top:31%"></i>
    <i class="pin" style="left:64%;top:58%"></i>
  </figure>
  <div class="callout__body">
    <p class="eyebrow">Kicker</p>
    <h2 class="h2">Headline goes here</h2>
    <ol class="callout__notes">
      <li>Nav collapses to a single action.</li>
      <li>Price updates inline, no modal.</li>
    </ol>
  </div>
</section>
```
`data-reveal` on the `ol` walks the notes one per keypress (pins stay visible).
Add `is-flipped` on the section to put the image on the right.
If the user supplied no screenshot yet, emit the empty slot and pins near where
they described the features — they can drop the image in and drag the pins.

### `slide--callout-full` — full-screen annotated image
The image fills the slide (letterboxed, never cropped); the notes float in a
glass box. Same pin rules and edit gestures as `callout`. Add `callout__box--left`
to dock the box on the left — pick the side the image leaves emptiest.
```html
<section class="slide slide--callout-full" data-bare data-title="…">
  <figure class="media callout__media">
    <img src="images/dashboard.png" alt="">
    <i class="pin" style="left:28%;top:32%"></i>
    <i class="pin" style="left:56%;top:60%"></i>
  </figure>
  <div class="callout__box">
    <h3 class="h3">Headline goes here</h3>
    <ol class="callout__notes"><li>…</li><li>…</li></ol>
  </div>
</section>
```

### `slide--cards` — exactly 3 cards
`.cards > .card` each with `.num`, `.h3`, `.body`.

### `slide--bento` — 3×2 tile mosaic
Headline stack, then `.bento` with 5 cells: the first spans two columns. A cell holds
`.h3` + `.body`, or a `.stat__num` + `.body`, or (with `cell--media`) a single image.
`cell--accent` fills one cell with the accent colour — use at most one.
```html
<div class="stack stack--sm"><p class="eyebrow">…</p><h2 class="h1">…</h2></div>
<div class="bento">
  <article class="cell cell--wide"><h3 class="h3">Lead idea</h3><p class="body">…</p></article>
  <article class="cell"><p class="stat__num">42</p><p class="body">…</p></article>
  <article class="cell"><h3 class="h3">…</h3><p class="body">…</p></article>
  <article class="cell"><h3 class="h3">…</h3><p class="body">…</p></article>
  <article class="cell cell--accent"><h3 class="h3">…</h3><p class="body">…</p></article>
</div>
```
Variants: `cell--tall` (spans both rows — pair it with four normal cells),
`cell--media` (cell is one edge-to-edge image: `<article class="cell cell--media"><figure class="media"></figure></article>`).

### `slide--stats` — exactly 3 figures
`.stats > .stat` each with `.stat__num` and `.body`.

### `slide--number` — one hero figure, nothing else
```html
<p class="eyebrow">Kicker</p>
<p class="stat__num" data-animate="count">~3,000</p>
<p class="lead">One sentence putting the number in context.</p>
```

### `slide--compare` — two panels side by side (before/after, us/them)
```html
<div class="stack stack--sm"><p class="eyebrow">…</p><h2 class="h1">…</h2></div>
<div class="compare">
  <article class="col"><h3 class="h3">Before</h3><ul><li>…</li></ul></article>
  <article class="col col--accent"><h3 class="h3">After</h3><ul><li>…</li></ul></article>
</div>
```
Put the option you are arguing for in the `col--accent` panel; when neither side is argued
(two risks, two teams), leave both plain. A panel can hold a
`<figure class="media">` instead of the list — before/after screenshots side by side —
and the slot takes the leftover height of the column.

### `slide--table` — a matrix of short cells
Pricing tiers, feature grids, RACI. Rows are hairline-separated with no vertical rules;
the first column reads as the row label. `data-key="N"` on the `<table>` tints the Nth
column end to end — use it for the option you are recommending, at most one per table.
Cells hold a few words, a figure, or a `.glyph` icon (`✓`/`✗` marks in a feature grid);
they are not paragraphs. In edit mode Enter adds a row, Backspace clears an empty one.
```html
<div class="stack stack--sm"><p class="eyebrow">…</p><h2 class="h1">…</h2></div>
<table data-key="3">
  <thead><tr><th>Plan</th><th>Starter</th><th>Team</th><th>Scale</th></tr></thead>
  <tbody>
    <tr><td>Seats</td><td>3</td><td>25</td><td>Unlimited</td></tr>
    <tr><td>SSO</td><td>—</td><td>✓</td><td>✓</td></tr>
  </tbody>
</table>
```
`<tbody data-reveal>` steps the table one row at a time.

### `slide--chart` — a table the runtime draws as a chart
You write the numbers; the runtime draws them, and redraws them when the user edits the table in
edit mode. Kinds: `column` (a few categories or periods), `bar` (ranked categories, long names),
`line` (a trend, one or more series). The first column is the labels; for `column` and `bar`
the second column is the values; for `line` every further column is a series, named by its
header. `data-key="N"` draws row N (column, bar) or series N (line) in the accent and quiets
the rest: point it at the thing the headline is about. `data-unit="%"` is appended to plain
numbers; a cell like `$4.2M` or `12 days` is shown as written. A `<figcaption>` is the source.
```html
<section class="slide slide--chart" data-title="Churn after pricing">
  <h2 class="h1">Churn fell 4 points after the pricing change</h2>
  <div class="chart__row">
    <figure class="chart" data-chart="column" data-unit="%" data-key="4">
      <table>
        <thead><tr><th>Quarter</th><th>Churn</th></tr></thead>
        <tbody><tr><td>Q1</td><td>8.1</td></tr><tr><td>Q2</td><td>7.9</td></tr>
               <tr><td>Q3</td><td>6.2</td></tr><tr><td>Q4</td><td>4.1</td></tr></tbody>
      </table>
      <figcaption>Source: billing data, 2026</figcaption>
    </figure>
    <div class="chart__note"><p class="stat__num accent">−4 pts</p><p class="body">The drop came the quarter the new plans shipped.</p></div>
  </div>
</section>
```
`.chart__note` is optional: the takeaway, beside the chart. Use real numbers only; never
invent data to fill a chart.

### `slide--figure` — a headline and one wide figure
The home for a custom diagram (`SKILL.md` §7) or any one picture that needs the whole width: a
headline stack, then a `<figure>` that takes the rest of the slide, with an optional
`<figcaption>` for the source or the takeaway.
```html
<section class="slide slide--figure" data-title="Checkout architecture">
  <h2 class="h1">Every payment goes through one queue</h2>
  <figure data-custom="arch" aria-label="…"><svg viewBox="0 0 1112 420">…</svg><figcaption>Source: …</figcaption></figure>
</section>
```
Budget: the headline (`.h1`), and labels inside the figure at the deck's label size or larger.

### Figure patterns — what a drawn figure is for
A figure is how a `polished` or `bespoke` deck shows a relationship a layout can't (`SKILL.md`
§3, "Compose, don't list", and §7). The ones a business deck needs most, each one idea:

| the content | draw it as |
|---|---|
| a process with branches, a hand-off between teams | boxes left to right, arrows between, the branch dropping below; the step the headline is about in the accent |
| a cycle, a feedback loop | four to six nodes on a circle, arrows along it, the one that breaks the loop marked |
| a hub: one owner, platform or customer and what depends on it | the hub as one solid accent circle with a soft halo, four to six nodes around it as icon tiles with labels on their outer side, light dotted curves between |
| a funnel, a drop-off | stacked bars narrowing, the number on each, the biggest drop in the accent |
| options on a range (cheap to costly, manual to automated) | one horizontal line, a tick and a label per option, the recommended one in the accent with its label larger. Only on a dimension the user's material states; without one, the options in a row with the recommended one raised |
| a 2×2 | two axes with their poles labelled at the ends, items placed as dots with short labels, the quadrant that matters tinted |
| a roadmap in space | three lanes (now, next, later) as columns or rows, items as pills inside them |
| an architecture | the system's parts as boxes, grouped in tinted regions, the request path as one accented line |
| a business in its buckets (segments, product lines, cost centres) | a block per bucket sized or labelled by its number, grouped under its parent, each family in its own colour |

How to draw one:

- An inline `<svg>` inside `<figure data-custom="name">`, with `viewBox="0 0 1112 420"`. The
  figure renders 1112 wide, so one unit is one canvas pixel and a font size in the CSS is the
  size on the slide, as long as the viewBox fits the slot's height. A taller viewBox (or a
  two-line headline, or a `<figcaption>`, above a 420-high one) makes the figure fit by height
  and scales every label down with it: keep to about 400 high with a caption, 360 under a
  two-line headline.
- Classes on the shapes, and one `<style data-deck>` in `<head>` scoping every rule under
  `[data-custom="name"]`. Colours from tokens only (`var(--accent)`, `var(--fg)`, `var(--muted)`,
  `var(--surface)`, `color-mix(…)`), so the figure follows a theme swap and the `T` key.
- Text at 18px or more in a `presented` or `both` deck, 16px or more in `read`, in
  `var(--font-body)` or `var(--font-mono)`. Labels are short nouns and numbers; a sentence goes
  in the headline or the `<figcaption>`.
- One accent, on the thing the headline is about. Everything else in `--fg` and its mixes, in a
  simple figure.

**Dense figures and colour.** Corporate decks often need more than a simple figure: an
architecture with its zones and fifteen services, a business overview with every bucket and
its number, a capability map. That's fine, and a `both` or `read` deck is where it belongs
(in a `presented` deck, give the slide `data-density="dense"`, or build it in beats). Keep
it legible rather than sparse:

- Group before you add: zones, lanes or parent boxes, each with its name, so a dozen parts
  read as three or four groups.
- Colour by category when the categories matter (teams, environments, product lines,
  owned/bought): one colour per family, the same family the same colour on every slide, and a
  legend or direct labels. The user's own colours (a team's, a brand's product colours) win.
- **Make the colours glad, not grey.** Mixing a hue toward the text colour, or a thin tint into
  the ground, turns it khaki on white and mud on dark; strokes round every box make it a form.
  Instead, turn hues from the accent at its own lightness and chroma, so they belong to the
  theme and stay vivid, and boost the chroma of every tint so it stays a colour on both grounds:

```css
[data-custom] {
  --p1: var(--accent);
  --p2: oklch(from var(--accent) l c calc(h + 75));
  --p3: oklch(from var(--accent) calc(l + .12) c calc(h + 150));
  --p4: oklch(from var(--accent) calc(l + .08) c calc(h - 110));
}
/* per family, --c is one of --p1…--p4, or var(--fg) for the neutral parts */
[data-custom="biz"] .head  { fill: var(--c); }                      /* one solid block per family, text in --accent-fg */
[data-custom="biz"] .item  { fill: oklch(from color-mix(in oklch, var(--c) 16%, var(--bg)) l calc(c * 2) h); }
[data-custom="biz"] .zone  { fill: oklch(from color-mix(in oklch, var(--c) 8%, var(--bg)) l calc(c * 2) h); }
[data-custom="biz"] text   { fill: color-mix(in oklch, var(--c, var(--fg)) 55%, var(--fg)); }  /* labels in a deep shade of their hue */
[data-custom] rect { rx: 14px; }
```

  Fills, not outlines: soft tinted boxes with no stroke, one solid block per family, and a
  stroke kept for the thing that is different (the request path, an external system). Four
  hues plus neutral is plenty.
- The accent still marks the one thing the headline is about; categories use the other hues.
- Labels never go under the 16px floor. If it won't fit at that size, split it into an
  overview and a zoom-in on the part that matters, and reuse the overview with that part
  highlighted.
- Fill the slot. Draw to its shape (about 1112 × 420 under a one-line headline) and use its
  height: boxes big enough that their labels read in the overview thumbnail. A small diagram
  floating at the top of an empty slot reads as unfinished.
- Leave air: nothing within 24 units of the edge, no label touching a line.

```html
<!-- in <head> -->
<style data-deck>
  [data-custom="scale"] .axis { stroke: color-mix(in oklab, var(--fg) 35%, transparent); stroke-width: 2; }
  [data-custom="scale"] .tick { fill: var(--fg); }
  [data-custom="scale"] .pick { fill: var(--accent); }
  [data-custom="scale"] text { fill: var(--fg); font: 500 20px var(--font-body); }
  [data-custom="scale"] .pole { fill: var(--muted); font: 500 18px var(--font-mono); text-transform: uppercase; }
  [data-custom="scale"] .pick-label { fill: var(--accent); font-size: 28px; font-weight: 600; }
</style>

<!-- on the slide -->
<section class="slide slide--figure" data-title="Build or buy">
  <h2 class="h1">Buying the platform is the middle path</h2>
  <figure data-custom="scale" aria-label="Four options from cheapest to most control">
    <svg viewBox="0 0 1112 420">
      <line class="axis" x1="40" y1="220" x2="1072" y2="220"/>
      <text class="pole" x="40" y="290">Least control</text>
      <text class="pole" x="1072" y="290" text-anchor="end">Most control</text>
      <circle class="tick" cx="140" cy="220" r="10"/><text x="140" y="190" text-anchor="middle">Spreadsheets</text>
      <circle class="tick" cx="400" cy="220" r="10"/><text x="400" y="190" text-anchor="middle">SaaS tool</text>
      <circle class="pick" cx="680" cy="220" r="18"/><text class="pick-label" x="680" y="180" text-anchor="middle">Platform</text>
      <circle class="tick" cx="960" cy="220" r="10"/><text x="960" y="190" text-anchor="middle">Build in-house</text>
    </svg>
    <figcaption>Options as costed in the September review.</figcaption>
  </figure>
</section>
```

**Icons in a figure.** A flow, a hub or a set of capabilities reads cleaner with one icon per
node than with words alone. Put each node's icon in a soft rounded tile (a tint of its family's
hue, `rx` about a quarter of the tile), the icon in a deep shade of the same hue, the label under
the tile; the step the headline is about gets the solid accent tile with the icon in
`--accent-fg`. Connect nodes with a light dotted line rather than heavy arrows. The icons come
from the deck's sprite (`LAYOUTS.md`, Icons), drawn with `<use>` so they take the figure's CSS:

```html
<g class="t3"><rect class="tile" x="243" y="94" width="112" height="112" rx="28"/>
  <use class="ic" href="#i-search" x="273" y="124" width="52" height="52"/>
  <text class="ttl" x="299" y="262">Marketplace</text></g>
```
```css
[data-custom="hops"] .ic { fill: none; stroke: color-mix(in oklch, var(--c) 70%, var(--fg)); stroke-width: 1.75;
  stroke-linecap: round; stroke-linejoin: round; }
[data-custom="hops"] .link { stroke: color-mix(in oklch, var(--fg) 22%, transparent); stroke-width: 2; stroke-dasharray: 2 7; stroke-linecap: round; }
```

One icon per node, all from the one set, all the same size; never an icon as decoration
beside a label that already says it.

### Composed slides with stock parts
Before drawing anything, see whether the stock attributes already make the slide a picture.
These need no CSS and work at every tier from `polished` up:

- **A number as a scene:** `slide--number` with `data-scale="xl"`, `data-anchor="bottom-left"`
  and `data-ground="accent"`; the `.lead` says what it means.
- **A quote on a ground:** `slide--quote` with `data-ground="ink"` and `data-anchor="left"`,
  `data-scale="l"` when it is short.
- **A claim off centre:** `slide--statement` with `data-anchor="top-left"` or `bottom-right`
  and `data-scale="l"`, so a run of statements doesn't sit in one place.
- **A screen in context:** `slide--split` or `slide--callout` with `data-frame="browser"` or
  `"phone"` on the `.media`.
- **One thing becoming another** (`bespoke`): the same element with `data-morph` on two
  neighbouring slides: a number that shrinks into the corner of the chart that explains it.

### `slide--timeline` — 3–5 horizontal steps on a hairline
```html
<div class="stack stack--sm"><p class="eyebrow">…</p><h2 class="h1">…</h2></div>
<div class="timeline">
  <div class="step"><p class="caption">Q1</p><h3 class="h3">Milestone</h3><p class="body">One line.</p></div>
  …
</div>
```
A key milestone takes `data-key` on its `.step` (`<div class="step" data-key>`): the deck's style
draws its marker larger and in the accent. One or two per timeline; a deck without a style shows
it as an ordinary step.

### Screenshot frames — `data-frame` on any `.media`
`data-frame="browser"` puts a window bar above the picture; `data-frame="phone"` draws it as a
handset. For product screenshots, on `callout`, `split`, `compare` panels and `gallery`. Pins
on a framed callout image work as before.

### `slide--full` — full-bleed image with a bottom gradient and overlay text
```html
<figure class="media bleed"><img src="images/x.jpg" alt=""></figure>
<div class="overlay">…eyebrow, h1, lead…</div>
```

### `slide--image` — full-screen image, no text
The picture is the slide. Optional `.credit` renders a small caption chip bottom-right.
```html
<section class="slide slide--image" data-bare data-title="…">
  <figure class="media bleed"><img src="images/x.jpg" alt=""></figure>
  <p class="credit">Photo: …</p>
</section>
```

### `slide--gallery` — a grid of 2–4 images
Headline stack, then `.gallery` with `figure.media` children. Three sit in a row by
default; add `gallery--2` for two across, `gallery--4` for a 2×2 grid.
```html
<div class="gallery">
  <figure class="media"><img src="images/a.jpg" alt=""></figure>
  <figure class="media"><img src="images/b.jpg" alt=""></figure>
  <figure class="media"><img src="images/c.jpg" alt=""></figure>
</div>
```

### `slide--code` — a terminal-window block. Escape `<` as `&lt;`. Max 14 lines.
The runtime highlights the code at boot and paints the `<pre>` as a small terminal window
(title bar, three monochrome rings). Highlighting is a view only — the deck file always
saves as plain text inside the `<pre>`, and edit mode drops back to plain text while typing.

| attribute on `<pre>` | does |
|---|---|
| `data-lang="js\|ts\|py\|sh\|json\|css\|html\|go\|rust\|sql"` | pin the language; omit and it is detected from the source |
| `data-lang="none"` | no highlighting |
| `data-label="server.py"` | caption in the window title bar |
| `data-chrome="none"` | plain filled block, no window bar |

```html
<pre data-lang="py" data-label="pipeline.py">def score(run):
    return round(min(run["speed"], 1.0), 3)</pre>
```

### `slide--end` — centred closing card.

### `slide--blank` — an empty slide
A section with no content, only the footer. A surface for the user's own text boxes, pasted
images and SVG. Don't generate it, except as a scene in the `keynote` format
(`formats/keynote.md`); the user adds it from the add-slide picker. Add `data-bare` to hide the
footer too.
```html
<section class="slide slide--blank" data-title="Blank"></section>
```

### `slide--placeholder` — a slide to be written on a later pass
A section carrying only `data-note` and this class. The runtime renders it as a dashed
outline showing the note text. On the next revise pass, replace it with a real slide.
```html
<section class="slide slide--placeholder" data-title="TBD"
         data-note="a slide on pricing tiers goes here"></section>
```

---

## Motion

All motion is attribute-driven. Never write CSS or keyframes.

| attribute | goes on | does | tier |
|---|---|---|---|
| `data-transition="fade\|rise\|push\|wipe\|zoom\|none"` | `<body>` | deck-wide default between slides (default `rise`) | any |
| `data-transition="…"` | `<section>` | override for that one slide | polished, bespoke |
| `data-reveal` | `ul`, `ol`, `.cards`, `.stats`, `.stack`, `.bento`, `.compare`, `.timeline`, `.gallery` | reveals children one per keypress | polished, bespoke |
| `data-reveal` | any single element | that element becomes one step | bespoke |
| `data-animate="count"` | `.stat__num` | counts up on entry; a non-numeric prefix/suffix (`$`, `%`, `×`, `+`) is preserved | polished, bespoke |
| `data-kenburns` | `figure.media` | slow zoom while the slide is shown | bespoke |
| `data-after="600"` | a `data-reveal` element, or the container of a list of steps | that step reveals itself 600 ms after the one before it (or after the slide arrives), no keypress; on a container, each child in turn. A keypress still advances | bespoke |
| `data-morph="name"` | any element, on two neighbouring slides | Magic Move: going between the slides, the element travels from its old place and size to its new one while the rest cross-fades. Same name on both slides, once per slide. Falls back to the slide's transition where the browser has no View Transitions, with reduced motion, and in edit mode | bespoke |
| `data-continue` | `<section>` | its headline continues the sentence of the slide before: the earlier words show dimmed in front, with a hard cut between the slides. Chains over several slides. Write each slide's own words only | any |
| `data-reveal-all` | `<section>` | that slide shows its `data-reveal` content all at once — the presenter's per-slide opt-out, also in the edit-mode Options panel | any |
| `data-list="numbers\|dots\|square\|dash\|chevron\|none"` | `<body>` (deck-wide) or one `<section>` | marker style for every list — the `bullets` layout and the `compare` columns read the same token, so setting it on `<body>` makes them match. Unset, each keeps its own default (numbers in `bullets`, a dash in `compare`). Also in the Options panel | any |
| `data-list-text="◆"` | `<body>` or one `<section>` | any glyph as the list marker | any |
| `data-list-icon="check"` | `<body>` or one `<section>` | a sprite icon as the list marker — the id without its `i-` prefix, and the symbol has to be in the deck's sprite. A glyph authored on a single `<li>` still wins for that item | polished, bespoke |
| `data-sep="dash\|en-dash\|slash\|pipe\|colon\|none"` | `<body>` (deck-wide) or one `<section>` | separator drawn between `.meta` items (default: em dash) — also in the Options panel | any |
| `data-sep-text="✦"` | `<body>` or one `<section>` | any string as the separator instead of a named one | any |
| `data-sep-icon="spark"` | `<body>` or one `<section>` | a sprite icon as the separator — the id without its `i-` prefix | polished, bespoke |
| `data-crop="cover\|contain"` | `figure.media` | how the image fills its slot: cover crops, contain letterboxes (default: the layout's own — callout media letterbox, the rest cover). Toggled from the image's edit-mode hover chip | any |
| `data-clean` | `<section class="slide slide--placeholder">` or `slide--split` | placeholder: hide the prompt and dashed frame — a blank canvas for stacking pasted images, which survive saves on a placeholder. Split: hide the image half (empty slot or picture, which stays in the file) so stickers and text boxes can sit there; the text column does not move | any |

Content-tailored transitions (bespoke tier): stats and big numbers → `zoom`, section
dividers → `wipe`, quotes → `fade`, full-bleed and full-screen images → `zoom` with
`data-kenburns`, everything else → deck default.

`data-reveal` costs the presenter a keypress per child. Never put it on a slide the audience
must read at a glance, and never on `agenda`.

---

## Icons

The skill ships an `icons/` folder of 24×24 stroke SVGs. A deck embeds **only the icons it
uses**: copy each file's inner elements into a `<symbol id="i-<filename>" viewBox="0 0 24 24">`
inside one hidden sprite right after `<body>` —

```html
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-zap" viewBox="0 0 24 24"><path d="…"/></symbol>
</svg>
```

— then reference with `<svg class="glyph"><use href="#i-zap"/></svg>`. The sprite is authored
content: it survives saves and travels inside single-file exports for free. To change an icon
later, swap the symbol (and any new `<use>`) in the sprite.

Where glyphs belong (polished/bespoke tier, and only when the deck embeds icons — every slot
degrades to today's rendering when absent):

- `card` — a glyph **instead of** `.num`, before the `h3`
- `bento` `.cell` — same, before the `h3`
- `stats` `.stat` — small glyph before the label (never beside the number)
- `bullets` `li` — a glyph as the li's first child replaces that item's marker
- `compare` `.col` — one glyph before the column's `h3`

- a drawn figure (`slide--figure`) — an icon per node, from the same sprite (below)

Nowhere else — title, section, quote, agenda, timeline stay icon-free.

Available names: alert-triangle, arrow-right, arrow-up-right, award, bar-chart, box, calendar,
check, clock, cloud, code, database, eye, file-text, flag, globe, heart, key, layers,
lightbulb, link, lock, mail, map-pin, message-circle, pie-chart, plus, refresh, rocket,
search, shield, sliders, sparkles, star, target, trending-down, trending-up, user, users, x,
zap.

---

## Speaker notes

```html
<section class="slide slide--bullets" data-title="Pricing">
  …
  <aside class="notes">Land the migration cost before the number. Pause after "free tier".</aside>
</section>
```

Hidden in normal view and in PDF. Shown in presenter view (`S`). Two to four sentences,
written as spoken prompts — not a transcript, not a repeat of the slide.

---

## Deck skeleton — copy this shell exactly

**If the skill folder has a `skeleton.html`, copy that instead** — it is this shell with the
install's own wiring already in it (its fonts, its extension layer, its default style, its
`<body>` attributes), and it takes precedence over everything in this section.

This block is the source a fork's `skeleton.html` is copied from. A change to it is a
**skeleton** change in `CHANGELOG.md`, and `take-update.sh` prints its diff for forks to port.

Every `deck.html` is this file, with slides inside `.deck`. The `.stage > .deck` wrappers
and the closing script are **load-bearing — without them the runtime never starts and the
deck renders black**. Link order matters: `runtime.css` before the theme, so brand tokens
win the cascade. The font links are what the type system expects; omit them and every deck
falls back to system fonts.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Deck title</title>
<meta name="slaydy-brief" content="format=…; use=…; occasion=…; audience=…; minutes=…; tone=…; tier=…">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Inter+Tight:wght@400;500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="runtime.css">
<link rel="stylesheet" href="themes/<name>.css" id="theme">
</head>
<body data-deck-label="Deck label" data-use="both" data-transition="rise">
<div class="stage">
<div class="deck">

  <!-- <section class="slide slide--…"> … one per slide … </section> -->

</div>
</div>
<script src="runtime.js"></script>
</body>
</html>
```

After writing the file, confirm: it contains `<div class="deck">`, the theme `<link>` comes
**after** `runtime.css`, and the last thing in `<body>` is the `runtime.js` script.

A deck in a catalogue style (`guides/look.md`, "Using a style") changes three things in this
shell: the Google Fonts `<link>` becomes the style's own, `<link rel="stylesheet"
href="styles/<style>.css">` goes directly after the theme `<link>`, and `<body>` gains
`data-look="<style>"` and `data-themes="<style>-light <style>-dark"`.

If the install ships an extension layer (`guides/build.md`): `custom.css` and then every
`custom/*.css` in name order go right after the theme `<link>` (and the style's); `custom.js` and then every
`custom/*.js` in name order go right after the `runtime.js` `<script>`, still inside `<body>`.

## Deck-level markup

```html
<body data-deck-label="Q3 Review"
      data-use="both"
      data-transition="rise"
      data-themes="base-light base-dark"
      data-logo="images/logo.svg">
```

- `data-use` — `presented`, `both` or `read`, the brief's use (`guides/brief.md`). It picks the
  type scale and the budgets. `data-density="dense"` on one `<section>` gives that slide the
  read scale.
- `data-footer` — `none`, `number`, `label` or `full`: what the footer shows on every slide.
  Leave it unset: a `presented` deck then has no footer, every other deck has label and number.
  Set it only when the user asks. `data-bare` still hides it on one slide.
- `data-eyebrows="none"` — hides every `.eyebrow` in the deck, for a user who wants them gone
  without rewriting slides.
- `data-deck-label` — the footer label, left of the slide number. Also supplies the logo's
  `alt` text when `data-logo` is set, so keep it even then.
- `data-transition` — deck default, above.
- `data-look` — the catalogue style whose treatments the deck wears (`SKILL.md` §4). It goes
  with the style's stylesheet, `styles/<name>.css`, linked after the theme; the attribute is what
  switches its rules on. Never write it without the stylesheet, and never change it on one slide.
- `data-variant="<word>"` on a `<section>` — one of the deck's style's own compositions of that
  layout, listed under **Variants** in the style's `style.md` (`CUSTOMIZING.md`, "Variants"). The
  markup inside stays the stock layout's; only a word the style lists means anything.
- `data-themes` — space-separated theme names `T` cycles through. **Omit it** on a
  brand-locked install so the deck can't be reskinned away from the brand.
- `data-ground="accent|ink"` on a `<section>` — paints that slide in the accent colour (text in
  `--accent-fg`), or inverts it (ink ground, paper text), keeping its layout. For act openers,
  the one number that matters, a closing line. Works in any theme; also in the Options panel.
  Use it in a pattern or for one moment, never on most slides.
- `data-theme="name"` on a `<section>` — paints that one slide in another theme from
  `data-themes`, for rhythm: a dark deck with a light code slide, a bright section divider.
  `T` changes the deck's default and leaves these slides alone. Also in the Options panel. Use it
  in a pattern (every divider, every demo), not at random, and only across surfaces of one brand.
- `data-logo` — path to the brand mark (see `BRANDING.md`). When set, the runtime renders it
  in the footer in place of `data-deck-label`'s text. Optional — omit it to keep the text label.

In `<head>`:

```html
<meta name="slaydy-brief"
      content="format=deck; use=both; occasion=sales pitch; audience=CTO + platform team; minutes=20; tone=direct; tier=polished">
```

The brief the deck was generated from. Read it on a revise pass to stay consistent with the
original tier and tone. Keep it up to date if the user changes the brief.

---

## Images

- Reference files relatively: `<img src="images/name.png" alt="">`.
- To leave an upload placeholder, emit an empty slot: `<figure class="media split__media"></figure>`.
  It renders a dashed "＋ image" target the user can click, drop onto, or paste into.
- Never invent a path to a file that does not exist. An empty slot is always better than a broken image.
- A `<figcaption>` inside a slot renders a caption in the label face underneath it, and the picture
  shrinks to make room: `<figure class="media"><img src="images/a.jpg" alt=""><figcaption>What it
  shows.</figcaption></figure>`. Keep it to ≤ 12 words. It works wherever a slot has room to give
  — `gallery`, a `compare` panel, `bento` media cells — and is ignored on the slots that run to
  the slide edge (`split`, `full`, `image`) or carry pins (`callout`); those use `.credit` or a
  note instead.

---

## Notes from the user

A slide the user has annotated carries `data-note="…"`. On a follow-up pass, read those
attributes, apply the requested change, and remove the attribute.

---

## Text boxes and rotated stickers — added by the user, never by you

A free-floating text box is a sticker whose body is a paragraph. The user adds one in edit mode
(**Text box** in the toolbar); you will meet them when revising a deck, and you leave them where
they are, like pasted images.

```html
<div class="sticker sticker--text" style="left:12%;top:38%;width:40%;rotate:-6deg"
     data-align="center"><p class="h2">Words</p></div>
```

The paragraph wears one of the deck's own type classes — `display`, `h1`, `h2`, `h3`, `lead`,
`body`, `caption`, `eyebrow` — so a box follows the theme and has no font, size or colour of its
own. `style` carries position and width, plus `rotate` once the user has turned it (stickers
of either kind can be rotated). `data-shadow="off"` on any sticker drops its shadow; pasted SVG
stickers start with it off. `data-layer="back"` on a sticker puts it behind the slide's text instead of in front (the user's "Behind text" button); absent means in front. `data-align` is `center` or `right`; absent means left. Don't
write these when generating a deck; use a layout. To change a box's words in a revision, edit
the `<p>`.

## Custom content — `data-style` and `data-custom`

On the user's explicit request, for a figure that is the content, and for the scenes of a
`bespoke` deck or a `talk`/`keynote` format (`SKILL.md` §7); this section is the full contract.
Both attributes are namespaces the runtime will never define, which is what makes deck-authored
CSS safe across runtime updates.

Wanting the slide to look better is not a request. Reaching for custom code because a layout
almost fits is the exact failure this section exists to prevent, because custom content costs
things the layouts give away free: text inside a hand-over is not editable, a slide that hardcodes
colour ignores a theme swap, and nothing custom maps to a non-HTML export. If a layout nearly
fits, use the layout. If the user asks for something the layouts genuinely cannot express, build
it here, and say once what it costs.

`data-style="<name>"` is a styling hook and nothing more. The slide behaves exactly as it always
did — text editable, reveals working — and the deck's CSS has something to target.

`data-custom="<name>"` hands the subtree over. The runtime does not decorate it, does not make it
editable, does not step it, does not advance the deck when it is clicked, and leaves it the
keyboard while it holds focus. For diagrams and widgets.

```html
<!-- in <head>, one block of each, everything scoped to its hook -->
<style data-deck>
  [data-custom="wardley"] .node { fill: var(--accent); }
  [data-custom="wardley"] .axis { stroke: color-mix(in oklab, var(--fg) 30%, transparent); }
</style>

<!-- on the slide -->
<figure data-custom="wardley">
  <svg viewBox="0 0 900 300" width="100%">
    <line class="axis" x1="60" y1="260" x2="860" y2="260"/>
    <circle class="node" cx="200" cy="70" r="8"/><text class="lbl" x="214" y="66">Deck</text>
  </svg>
</figure>
```

The deck's own CSS and JS live in `<head>`, as one `<style data-deck>` and one
`<script data-deck>`:

- Every selector is scoped under its hook — `[data-style="pink"] …`, `[data-custom="wardley"] …`.
  Never write a rule that targets a runtime class (`.cell`, `.timeline`, `.h1`) on its own. That
  scoping is the entire safety mechanism: the runtime is replaced wholesale on every revise pass,
  and a scoped rule has nothing of the runtime's to collide with.
- Colours come from tokens (`var(--accent)`, `var(--fg)`, `color-mix(…)`) so the slide still
  answers a theme swap — unless the user named a colour, which is theirs to name.
- No relative `url()` in deck CSS. In an SVG, point arrowheads with the attribute
  (`marker-end="url(#arrow)"` on the path), not a CSS `marker-end` rule. Images travel as files, so use an `<img>` or inline SVG;
  `standalone.py` refuses the deck otherwise.
- Script work waits for `DOMContentLoaded`, touches nothing outside its own subtree, and tags
  whatever it generates `data-gen`, so saving the deck does not bake the generated copy in twice.

On a later pass, custom blocks are the user's code. Do not rewrite, reformat, tidy or improve
them. Touch one only when the request is about that slide.

---

## Derived attributes — never write these

The runtime writes these itself. They are diagnostics, not inputs.

- `data-overflow` — the slide still overflows after the runtime shrank it up to 20%. Fix it by
  cutting words back inside the budgets above.
- `data-empty` — on an image slot with no `<img>`.
- `data-standalone` on `<html>` — marks a single-file export (assets inlined). Written by the
  runtime's Single-file export; when revising such a file, touch only slide markup.

---

## Themes

`<link id="theme" href="themes/base-light.css">` — whichever themes exist in `themes/`. The stock
pair is `base-light` and `base-dark`: one neutral look on two grounds. A deck in a catalogue style
links its own pair, copied from `styles/<name>/` (`SKILL.md` §4).
A new brand theme is a copy of one of these with the nine colour tokens changed, plus any of the optional shape and type tokens (`BRANDING.md` §1). See `BRANDING.md`.
