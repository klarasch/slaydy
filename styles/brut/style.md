# Brut

Neo-brutalist and a little bit nerdy. Hard 2px outlines, offset shadows with no blur, a lime
highlight, mono labels in pill outlines. Words that matter switch to a pixel face on lime. It
reads as made by a person, with a sense of humour.

- **Fits:** design and creative talks, hackathons, internal demos, workshops, student
  lectures, indie product launches; rooms that enjoy a bit of attitude.
- **Not for:** a board, a bank, a customer escalation.
- **Like:** Gumroad's site; a zine; a 1990s game manual; the ksch. decks.
- **Fonts:** Space Grotesk for headlines and text, Space Mono for labels, Pixelify Sans for
  emphasis and figures.
  `<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&family=Pixelify+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">`
- **Signature:** pixel words on lime. `<strong>` in a headline is set in Pixelify Sans on a lime
  backdrop; figures in stats and numbers use the pixel face too.

## Treatments

- **Cover:** warm paper ground, the meta line under an ink rule, pixel words on lime.
- **Section dividers:** lime ground, ink type, the number in the pixel face.
- **Cards:** outlined boxes with a hard ink shadow; the number on a lime tag.
- **Compare:** two outlined boxes with hard shadows; the argued side on lime.
- **Lists:** a lime square with an ink outline per item, ink rules between.
- **Stats:** outlined boxes, figures in the pixel face.
- **Timeline:** an ink line with lime square markers. **Table:** outlined, a lime head row.
- **Eyebrows:** mono capitals in an outlined pill.

## Rules

Allowed:
- `data-ground="ink"` on the close and at most two statements; `data-ground="accent"`
  (violet) on at most one hero slide.
- `data-scale` and `data-anchor` freely; a tilted sticker the user adds fits right in.

Never:
- more than one pixel phrase in a headline, or one longer than three words: it is a spice.
- pixel type in body text, lists or captions.
- soft shadows or gradients anywhere.

## Tweaks that stay inside it

- Highlight: `--hi` can be any bright colour that takes black type at 4.5:1 (lime, yellow,
  cyan, pink); `--hi-fg` stays the ink.
- Accent: `--accent` is the second colour, used for grounds and links.
- Pixel face: Silkscreen or VT323 instead of Pixelify Sans, set in `--font-pixel`.
