# Composing the deck

Read at `SKILL.md` §2, step 4, after `LAYOUTS.md` and before writing a slide, in every format and
every install: what a deck is made of, which treatment each slide's content gets, what to do when
it will not fit, and what the tier adds. A revision reads it before adding or rewriting a slide.

**Deck structure** (`deck` format; `talk` and `keynote` replace this list with their own).

- Open with `slide--title`. The cover names the deck (what it is, for whom, when: "Q3 business
  review"); it doesn't give the answer away. Action titles start on the first content slide.
- Add `slide--agenda` only if there are more than 8 content slides.
- A `slide--section` divider opens each group of 4–7 content slides, never fewer: a 15-slide
  deck has two, a deck of 10 or under has none.
- Give each content slide the treatment its content calls for (below), and never two `bullets`
  in a row. At most one `stats`, one `number` and one `quote` per 10 slides. (This list is
  the `deck` format's; `talk` and `keynote` pace themselves.)
- Close with `slide--end`.
- One idea per slide. If a slide needs two headlines, it is two slides.

**Compose, don't list.** A deck looks like a template when every slide is a headline over a
block of text. Before any markup, go through the outline and decide, slide by slide, what the
content *is*, then give it the treatment that shows that:

| the content is | template | polished adds | bespoke adds |
|---|---|---|---|
| a process, a flow, a cycle, a funnel | `timeline` | a figure: boxes and arrows, the loop drawn as a loop | the steps built one beat at a time |
| two options, before and after | `compare`, the argued side `col--accent` | screenshots in the panels, `data-frame` | the old state morphing into the new |
| more than two options, or a position on a range | `table` with `data-key` | a figure: a scale with the options placed on it, a 2×2 | |
| a trend, a ranking, a gap between numbers | `chart` keyed to the headline, with a `.chart__note` | | |
| one number that matters | `number` | `data-scale="xl"`, an accent or ink ground | the number as a scene, `data-morph` into the next slide |
| a handful of figures | `stats` | `bento` with one `cell--accent` | |
| a quote, a customer's words | `quote` | on a ground, `data-anchor` off centre | |
| a sequence in time, a roadmap | `timeline` | a figure: now / next / later lanes, time laid out in space | |
| a claim to land | `statement` | `data-scale`, `data-anchor` | `data-continue` across slides |
| three to five parallel things | `cards`, `bento` with icons | | |
| a product, a screen | `callout`, `split` | `data-frame`, `callout-full` | |
| a diagram, a number or a short chart that needs its explanation beside it | `split` with a `split__figure` (`LAYOUTS.md`) | | |
| a decision you need, an ask | `statement` naming the ask, or numbered `cards` for two or three | the deck's one accent moment | |
| an exercise, an instruction to the room | `number` with the time as the figure, or `statement` with the task; never dense | a ground shared by every exercise, so the room learns the pattern | |
| points the speaker walks through | `bullets`, the exception | | |

A table's empty cell means the tier to its left still holds. (Never draw a chart by hand in
SVG: `chart` draws it from the numbers.)

Rough targets, checked on the outline and again in the critique (`SKILL.md` §6):

- **Bullets are the exception:** at most one content slide in six is `bullets`, and a list
  that is really a sequence, a comparison or a set of parallel things becomes that layout.
  The cap is for the `bullets` layout. Two or three short points under a headline beside a
  figure or a number are a `<ul>` in the `split` text column and do not count against it; a
  list there is still a few lines, never a wall.
- **No two neighbouring slides share a composition.** The same layout on the same ground at the
  same scale and anchor is the same composition; change one of them, or the layout. A
  `data-continue` chain is one composition on purpose and counts once.
- **No layout carries more than a quarter of the content slides, or three, whichever is more**
  (in a `talk` or `keynote`, `statement` may). Each drawn figure counts as its own layout. Five timelines in sixteen slides is a template
  with one layout.
- **Every section has at least one slide that is a picture** (a chart, a figure, a `number`,
  a `quote`, a timeline, an image) rather than words under a headline.
- **Grounds and scale go in a pattern or on one moment:** the cover as the look paints it (`SKILL.md` §4),
  the number that matters on the accent, the close on ink. About a quarter of the slides on a ground at most,
  dividers included; past that, the ground stops meaning anything. This counts the grounds the
  markup sets (`data-ground`, a slide's `data-theme`); a ground the style paints by itself is the
  look's pattern and doesn't count.

Not every slide has to be visual; a well-made `split` or `statement` is fine. The target is a
deck where the slides that carry a relationship (a process, a comparison, a trend, a place in
time) show it, and the rest are varied.

**Decoration is off unless it carries something.** An eyebrow earns its place when it tells
the reader where they are (a section number in a long `read` deck, the customer's name on a
pitch) or sorts the slide (a category); a kicker that restates the headline is noise, and a
`presented` deck rarely needs one. The footer follows the use (`LAYOUTS.md`, `data-footer`).
No decorative wash in the base themes.

**Titles are optional, in every format.** Drop the heading and eyebrow when the content speaks for
itself: a diagram, code, a picture, a list the speaker introduces aloud. When a slide does have
one, make it a statement ("We stopped designing in Figma"), not a label ("Our process"), when the
slide argues something; a reference slide (a reading list, the steps of a method) may keep a
plain label. In a `both` or `read` deck, every content slide that argues something keeps its
headline: it is what the reader who wasn't there follows. Always
keep `data-title`: it names the slide in the overview and is never shown on it.

**Density budgets — hard, and set by use.** `LAYOUTS.md`, "Density budgets", has the numbers:
every layout and element, one column per use (`presented`, `both`, `read`). Over them the slide
overflows; the type scale of a deck with `data-use` never shrinks to fit. They are ceilings, not
targets, and the lint counts every slide against them.

**When content will not fit, decide by what the content is, never by shrinking it.**

- **Keep it on one slide when the relationship is the content:** a comparison, a matrix, a
  roadmap, an architecture, a KPI overview, a before and after. People remember those as one
  picture, and splitting them destroys the picture. If it is over budget, give that one slide
  `data-density="dense"`: it takes the read scale and the read budgets. In a `presented` deck,
  about one slide in eight at most; more than that, and the deck is really `both` or `read`.
  Never dense on a slide the room has to act on (an exercise, instructions, a question): those
  stay large, and split instead.
- **Split it when it is a sequence of points** the speaker walks through one after another.
  Five arguments are five slides, or two slides of a few each, not one slide of five.
- **Build it when both are true.** In a `both` deck, a dense slide that is presented gets
  `data-reveal`: it builds step by step in the room, and the PDF, the overview and the
  forwarded file show it complete.
- **A `both` deck reads from the back of the room and on its own.** The forwarded copy has no
  speaker, and nobody wants a prose PDF of it. So: a headline on every content slide that
  states the point ("Churn fell 4 points after the pricing change"), readable in one glance;
  under it, a short supporting line (a `.lead`, a `.chart__note`, a `.caption` with the
  source) or a visual whose labels say what it shows. Never a paragraph, never the "so what"
  only in the notes. Test each slide twice: could the back row get the point in five seconds,
  and could a colleague who missed the meeting follow the deck from the headlines alone? The
  notes hold what you would add out loud.
- **A `read` deck carries its argument on the slide.** Action titles that state the finding
  ("Churn fell 4 points after the pricing change", not "Churn"), a takeaway on every chart and
  table, sources in a `.caption`, an appendix after `slide--end` for the reference material:
  open it with a `section` divider named "Appendix" (exempt from the 4–7 rule) or an
  "Appendix" eyebrow on each slide. Slides after the end card are the appendix to the lint.
  Speaker notes are optional.

**Tier → motion.**

| | template | polished | bespoke |
|---|---|---|---|
| `<body data-transition>` | `rise` | `rise` | `rise` |
| per-slide `data-transition` | — | `wipe` on section dividers | content-tailored (below) |
| `data-reveal` on `ul` / `ol` | — | yes | yes |
| `data-reveal` on `.cards` / `.stats` / `.bento` / `.compare` / `.timeline` / `tbody` | — | yes | yes |
| `data-animate="count"` on `.stat__num` | — | yes | yes |
| `data-kenburns` on full-bleed `figure.media` | — | — | yes |
| `data-morph`, `data-continue`, `data-after`, scene beats | — | — | where a slide earns it (`SKILL.md` §7) |
| `<aside class="notes">` | only if asked | every content slide | every slide, required |

Content-tailored (bespoke): stats and big numbers → `zoom`, section dividers → `wipe`,
quotes → `fade`, full-bleed and full-screen images → `zoom` + `data-kenburns`,
everything else → deck default. Never put `data-reveal`
on an agenda, and never on a slide the audience must absorb at a glance.

**Speaker notes.** Two to four sentences of spoken prompts — what to land, where to pause, the
number to say out loud. Never a transcript. Never a restatement of the slide.

**Images.**

- User supplied files or a folder → use them, relative paths (`images/name.jpg`), one image per
  concept, and put the strongest one on a `slide--full`.
- Nothing supplied → emit empty slots (`<figure class="media split__media"></figure>`). They
  render as click-to-upload targets.
- **Never invent an image path.** A broken image is worse than an empty slot.
- If you author decorative SVG assets, don't bake `feTurbulence` grain into them — printed to
  PDF it rasterizes into megabytes of noise per page. The runtime strips such grain at boot and
  substitutes a screen-only CSS overlay, but SVGs that are clean to begin with also print
  correctly from `file://` pages, where the runtime can't rewrite them.
