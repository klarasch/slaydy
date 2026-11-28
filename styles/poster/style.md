# Poster

Loud and flat. Black-weight headlines, solid blocks of ink and orange, square corners,
uppercase kickers. Emphasis in a headline is a solid block, not a colour. It reads as a call
to action.

- **Fits:** launches, kick-offs, sales and fundraising pitches, conference talks, a rally for
  a change; rooms you need to wake up.
- **Not for:** a dense `read` deck, a careful research readout, anything sensitive.
- **Like:** a gig poster; a Nike or Spotify campaign; Barbara Kruger's captions.
- **Fonts:** Archivo, black weight for headlines.
  `<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800;900&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the cut numeral. Each section divider sets its number about five times
  display size, cropped by the top and right edges of the orange slide.

## Treatments

- **Cover:** `data-ground="accent"` (orange, black type), title bottom-left; emphasis as an
  inverted block.
- **Section dividers:** orange, the giant cut numeral, the name bottom-left.
- **Cards:** solid ink blocks with a large orange number.
- **Compare:** two halves with no gap: the plain side grey, the argued side solid orange.
- **Lists:** big orange numerals, no rules.
- **Stats:** huge figures over a thick orange bar.
- **Timeline:** a thick ink bar with square orange markers.
- **Emphasis:** `<strong>` in a headline becomes a solid block in the slide's ink with the
  words in its ground.

## Rules

Allowed:
- `data-ground="accent"` on the cover and the hero number; `data-ground="ink"` on the close
  and on at most two statements.
- `data-scale` `l` and `xl` on statements and numbers.

Never:
- more than about a third of the slides on a ground, dividers included.
- more than one block of emphasis in a headline.
- `data-density="dense"`: if it doesn't fit at poster size, split it.
- small type in a `presented` deck: stay with `presented` or `both`.

## Tweaks that stay inside it

- Accent: any hot colour that takes black type at 4.5:1 (orange, yellow, lime, hot pink).
  Set `--accent-ground`; keep `--accent` a darker shade of it for text on white.
- Font: another grotesk with a black weight (Inter Tight 900, Archivo Black, Familjen
  Grotesk). Never a condensed face.
