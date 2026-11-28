# Soft

Friendly and rounded. Tinted tiles in violet, pink and mint, labels in pills, generous corners;
the side being argued is filled with the accent. Warm without being childish.

- **Fits:** onboarding, all-hands, community and education, product walkthroughs for customers,
  people and culture topics; mixed rooms.
- **Not for:** a board pack, a security review, anything that has to look severe.
- **Like:** a modern consumer app's help centre; Notion's illustrations without the
  illustrations; a well-made workshop handout.
- **Fonts:** Plus Jakarta Sans throughout.
  `<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the highlighter. Words that matter in a headline (`<strong>`) sit on a soft
  band of the accent, like a marker stroke, in the headline's own ink.

## Treatments

- **Cover:** pale ground, eyebrow as a pill, highlighter on the key words.
- **Section dividers:** a soft tint of the accent, the number in a round accent badge.
- **Cards:** three tiles, each in its own tint (violet, pink, mint); the number in a white disc.
- **Compare:** the plain side a pale tile, the argued side filled solid with the accent.
- **Lists:** each item its own rounded row.
- **Stats:** each figure on its own tile, in the accent.
- **Timeline, bento:** rounded tiles, no line, no dots.
- **Eyebrows:** pills tinted with the accent.

## Rules

Allowed:
- `data-ground="accent"` on the cover or the close (one of the two), and once more for a hero
  number.
- `data-scale` `l` on statements; `data-anchor` centred or left.

Never:
- `data-ground="ink"`: the style has no hard black moment.
- more than one highlighted phrase in a headline.
- uppercase eyebrows or tracked labels.
- square images: image slots keep the style's rounded corners.

## Tweaks that stay inside it

- Accent: any saturated mid-tone (violet, coral, teal, cobalt) with white text holding 4.5:1
  on it. `--accent-2` sets the second card tint; the third is derived.
- Font: another friendly humanist or geometric sans (Nunito Sans, DM Sans, Manrope).
