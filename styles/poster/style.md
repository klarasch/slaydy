# Poster

Loud and flat. Extra-bold headlines, solid blocks of ink and orange, square corners,
uppercase kickers. Emphasis in a headline is a solid block, not a colour. It reads as a call
to action.

- **Fits:** launches, kick-offs, sales and fundraising pitches, conference talks, a rally for
  a change; rooms you need to wake up.
- **Not for:** a dense `read` deck, a careful research readout, anything sensitive.
- **Vibe:** a gig poster; a sportswear campaign; a slogan wheat-pasted on a wall.
- **Fonts:** Archivo, extra bold for headlines; black only for the cut numeral.
  `<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800;900&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the cut numeral. Each section divider sets its number about five times
  display size, cropped by the top and right edges of the orange slide.

## Treatments

- **Cover:** the orange field (the style paints it), the title bottom-left at 1.3× display;
  emphasis as an
  inverted block.
- **Section dividers:** orange, the giant cut numeral, the name bottom-left.
- **Cards:** solid ink blocks with a large orange number.
- **Compare:** two halves with no gap: the plain side grey, the argued side solid orange.
- **Lists:** big orange numerals, no rules.
- **Stats:** huge figures over an orange hairline.
- **Timeline:** an ink hairline with square orange markers.
- **Emphasis:** `<strong>` in a headline becomes a solid block in the slide's ink with the
  words in its ground.

## Rules

Allowed:
- A key milestone on a timeline: `data-key` on its `.step`, drawn larger and in the accent.
- `data-ground="accent"` on the hero number; `data-ground="ink"` on the close
  and on at most two statements.
- `data-scale` `l` and `xl` on statements and numbers.

Never:
- `data-ground` on the cover: the style paints it.
- more than about a third of the slides on a ground, dividers included.
- more than one block of emphasis in a headline.
- `data-density="dense"`: if it doesn't fit at poster size, split it.
- small type in a `presented` deck: stay with `presented` or `both`.

## Tweaks that stay inside it

- Accent: any hot colour that takes black type at 4.5:1 (orange, yellow, lime, hot pink).
  Set `--accent-ground`; keep `--accent` a darker shade of it for text on white.
- Font: another grotesk with a black weight (Inter Tight 900, Archivo Black, Familjen
  Grotesk). Never a condensed face.
