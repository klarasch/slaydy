# Block

A consumer brand system. Three saturated fields (yellow, cobalt and coral) used as solid blocks,
never as tints, with heavy, friendly display type set at wordmark size. Square corners, tight
gutters, lots of colour and no decoration. It reads as a brand people want to wear.

- **Fits:** launches, consumer products, all-hands, recruiting, community and education decks;
  rooms you want to smile and remember.
- **Not for:** a board pack, a security review, a sensitive message.
- **Vibe:** a consumer launch campaign; a kids' hardware brand; wayfinding in a museum shop.
- **Fonts:** Bricolage Grotesque, extra bold, for headlines and figures; Instrument Sans for
  text.
  `<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the colour field. The cover and every divider are one solid yellow field, the
  words set at wordmark size.

## Treatments

- **Cover:** the yellow field (the style paints it), the title at 1.35× display, emphasis in
  cobalt.
- **Section dividers:** the yellow field, a heavy number, the name at 1.5× display.
- **Cards:** three solid tiles, yellow, cobalt and coral, the number at headline size.
- **Compare:** two halves with no gap: the plain side light grey, the argued side yellow.
- **Lists:** big display numbers in the accent, set right in their column, no rules.
- **Stats:** one coloured field per figure.
- **Timeline:** a faint hairline, each step a solid square in one of the three colours.
- **Bento:** grey cells, the accent cell cobalt.

## Rules

Allowed:
- A key milestone on a timeline: `data-key` on its `.step`, drawn larger and in the accent.
- `data-ground="accent"` on the hero number; `data-ground="ink"` (cobalt in dark,
  ink in light) on the close.
- `data-scale` `l` and `xl` freely.

Never:
- `data-ground` on the cover: the style paints it.
- pastel tints of the three colours, rounded corners or shadows.
- more than three colours on a slide, or a fourth colour anywhere.
- body text on a field narrower than a card.

## Tweaks that stay inside it

- Fields: `--block-1`, `--block-2` and `--block-3` can be any three saturated colours, each with
  an ink (`-fg`) that holds 4.5:1 on it. Keep one of them light enough to carry the cover.
- Display face: another heavy grotesk with character (Funnel Display, Archivo Black).
