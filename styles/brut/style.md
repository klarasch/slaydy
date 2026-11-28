# Brut

Neo-brutalist and a little cheeky. Hard 2px outlines, offset shadows with no blur, a lime
highlight, mono labels in pill outlines. Words that matter sit on a tilted lime sticker, as if
someone slapped them on. It reads as made by a person, with a sense of humour.

- **Fits:** design and creative talks, hackathons, internal demos, workshops, student
  lectures, indie product launches; rooms that enjoy a bit of attitude.
- **Not for:** a board, a bank, a customer escalation.
- **Like:** Gumroad's site; a zine; a laptop lid covered in stickers; a risograph flyer.
- **Fonts:** Space Grotesk for headlines and text, Space Mono for labels and figures.
  `<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">`
- **Signature:** the sticker. `<strong>` in a headline becomes a lime label, tilted a few
  degrees, with an ink outline and a hard shadow. Stickers lean left and right in turn, slide by slide.

## Treatments

- **Cover:** warm paper ground, the meta line under an ink rule, the sticker on the key words.
- **Section dividers:** lime ground, ink type, the number on a tilted ink tag.
- **Cards:** outlined boxes with a hard ink shadow; the number on a lime tag.
- **Compare:** two outlined boxes with hard shadows; the argued side on lime.
- **Lists:** a lime square with an ink outline per item, ink rules between.
- **Stats:** outlined boxes, figures in bold mono.
- **Timeline:** an ink line with lime square markers. **Table:** outlined, a lime head row.
- **Eyebrows:** mono capitals in an outlined pill.

## Rules

Allowed:
- `data-ground="ink"` on the close and at most two statements; `data-ground="accent"`
  (violet) on at most one hero slide.
- `data-scale` and `data-anchor` freely; a tilted sticker the user adds fits right in.

Never:
- more than one sticker in a headline, or one longer than three words: it is a spice, and a
  sticker never wraps.
- stickers outside headlines: not in body text, lists or captions.
- soft shadows or gradients anywhere.

## Tweaks that stay inside it

- Highlight: `--hi` can be any bright colour that takes black type at 4.5:1 (lime, yellow,
  cyan, pink); `--hi-fg` stays the ink.
- Accent: `--accent` is the second colour, used for grounds and links.
- Sticker tilt: keep it between 1 and 4 degrees; past that it reads as a mistake.
