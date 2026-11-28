# Grid

Swiss typography. Bold, tight headlines in black on white; every column hangs from a heavy
rule instead of sitting in a box; one red, used for numbers. Square corners throughout. It
reads as decisive and organised.

- **Fits:** strategy, plans and roadmaps, operating reviews, consulting-style recommendations,
  architecture and process decks; audiences who like structure.
- **Not for:** a warm, personal talk or a playful workshop.
- **Like:** Müller-Brockmann's grid posters; a Swiss railway timetable; Vignelli's subway map.
- **Fonts:** Inter Tight bold for headlines, Inter for text.
  `<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the section numeral. Each divider sets its number huge in red, the name under a
  heavy rule, on the plain white ground.

## Treatments

- **Cover:** white ground, title bottom-left, the meta line under a 4px ink rule.
- **Section dividers:** plain ground; the number at nearly 2.5× display size in red; the name
  under a heavy rule.
- **Cards:** three columns, each opened by a 4px ink rule; the number in red at headline size.
- **Compare:** two ruled columns with hairlines between items. The argued side's rule and
  heading turn red.
- **Lists:** red numbers at the size of the text, hairlines between items.
- **Stats:** a heavy rule over each figure, no dividers between them.
- **Timeline, bento, table:** ruled columns instead of dots, fills or tints.
- **Eyebrows:** bold uppercase in ink, slightly tracked.

## Rules

Allowed:
- `data-ground="ink"` on the cover, the close, and at most one hero slide.
- `data-scale` and `data-anchor` freely on the hero slides; `xl` suits a short statement.

Never:
- `data-ground="accent"`: red is for numbers and one argued side, never a fill.
- a ground on a section divider: the numeral is the divider.
- red text other than numbers, the argued side and headline emphasis.
- images with rounded frames or drop shadows.

## Tweaks that stay inside it

- Accent: a strong primary that holds 4.5:1 on white and on near-black: red, a deep blue,
  a signal green. One at a time.
- Font: another neo-grotesk (Helvetica Now, Neue Haas, Inter, Arial as a fallback). Never a
  serif or a rounded face.
