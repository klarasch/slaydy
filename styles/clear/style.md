# Clear

The house default: a product company's deck done properly. Inter set semibold and tight on white
or near-black, hairline-bordered panels with soft corners, quiet greys and one electric blue. Nothing
decorates; the type and the spacing carry it. It reads as precise, current and easy to trust.

- **Fits:** most decks. Product and engineering reviews, strategy, all-hands, customer and investor
  decks, workshops; any room, unless the content asks for a louder look.
- **Not for:** a launch that has to shout, or a brand-led consumer story (`block`, `poster`).
- **Vibe:** a well-run software company's launch deck: crisp, quiet, exact, a little dark-mode at heart.
- **Fonts:** Inter for everything, Geist Mono for small numbers.
  `<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the label chip. Eyebrows and the divider number sit in a hairline pill.

## Treatments

- **Cover:** the ink ground (near-black, or near-white in a dark deck), the title at 1.3× display,
  bold and tight; only the highlighted words take the blue. No rule anywhere.
- **Section dividers:** the plain ground, the number in a chip over a big semibold name.
- **Cards:** hairline panels on a light grey, soft corners, a small mono number.
- **Compare:** two hairline panels; the argued side outlined and headed in blue.
- **Lists:** faint hairlines, mono numbers set right in their column.
- **Stats:** semibold figures, faint dividers.
- **Timeline:** a hairline with small solid dots.

## Rules

Allowed:
- A key milestone on a timeline: `data-key` on its `.step`, drawn larger and in the accent.
- `data-ground="ink"` on the close and one hero slide: near-black in light decks,
  near-white in dark ones.
- `data-ground="accent"` (blue) on at most one slide.
- `data-scale` `l` and `xl` on statements and numbers.

Never:
- `data-ground` on the cover: the style paints it.
- heavy lines or fills behind text other than the panels and one ground.
- more than one accent moment per slide.

## Tweaks that stay inside it

- Accent: one saturated colour that holds 4.5:1 on white and on near-black (blue, green, red). Never a pastel.
- Font: Geist, or another neo-grotesk with an optical display size.
