# Broadsheet

A newspaper page set in a grotesk. Heavy headlines on warm paper, column rules between
parallel things, tracked capital kickers in cobalt, numbered points like a news list. It reads
as reported and argued.

- **Fits:** research findings, market and trend reports, internal newsletters and all-hands
  "the quarter in review", talks that tell a story with evidence; `both` and `read` decks.
- **Not for:** a product demo, a playful workshop, anything that is mostly images.
- **Like:** the front page of a European daily; a Monocle feature; an annual report done well.
- **Fonts:** Schibsted Grotesk throughout (a typeface made for a newspaper house).
  `<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:ital,wght@0,400;0,500;0,600;0,700;0,800;1,700;1,800&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the masthead. The cover and every divider carry a thick-and-thin double rule
  across the top, like a paper's nameplate.

## Treatments

- **Cover:** paper ground, the masthead rule at the top, the meta line under a hairline.
- **Section dividers:** paper ground under the masthead; "Part 02" as a cobalt kicker; the
  name over a hairline.
- **Cards:** newspaper columns with a rule between them; a big heavy numeral in cobalt.
- **Compare:** two columns of text with a column rule; each heading over a heavy underline,
  the argued side's in cobalt.
- **Lists:** heavy numerals without the leading zero, hairlines between items.
- **Stats:** column rules between heavy figures.
- **Timeline:** a thick-and-thin rule, steps divided by column rules, dates as kickers.
- **Quote:** a hanging quotation mark in cobalt. **Emphasis:** `<strong>` in a headline turns
  italic.

## Rules

Allowed:
- `data-ground="ink"` on at most two slides: a hero number or a quote that carries the story.
- `data-anchor` left or top-left on hero slides; `data-scale` `l`.

Never:
- `data-ground="accent"`: cobalt is for kickers and numerals, never a fill.
- a ground on the cover or on dividers: the masthead needs the paper.
- centred headlines, except the closing slide.
- more than one kicker above a headline.

## Tweaks that stay inside it

- Accent: one deep ink colour that holds 4.5:1 on the paper: cobalt, oxblood, forest green.
- Paper: any warm off-white from `#f6f3ec` to `#ece6d8`, with the dark pair kept near-black.
- Font: another news grotesk with an italic and a heavy weight (Public Sans, Libre Franklin).
  A serif only when the user asks for one.
