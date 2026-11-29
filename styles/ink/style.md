# Ink

Private-bank quiet. Medium-weight headlines, hairline frames instead of fills,
figures in light weight, mono capitals for labels, and one electric blue accent. Nothing shouts; the
spacing does the work. It reads as expensive and certain.

- **Fits:** finance, fundraising and board decks, strategy for leadership, premium products,
  keynotes on a dark stage.
- **Not for:** a playful workshop, a kids' product, a crowded `read` deck.
- **Vibe:** a trading firm's identity; a watch catalogue; an annual report on good stock.
- **Fonts:** Host Grotesk for headlines and text, Geist Mono for labels.
  `<link href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300;400;500;600&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the crop mark. The cover, every divider and the close carry printer's marks in
  the four corners, as if proofed for print.

## Treatments

- **Cover:** the ink ground, crop marks, the title at 1.25× display, the meta line in mono
  capitals, no rule.
- **Section dividers:** the ink ground, centred: a mono index in blue over the name.
- **Cards:** hairline frames side by side, the number in mono at the top right.
- **Compare:** two hairline frames; the argued one framed and headed in blue.
- **Lists:** mono numbers in blue, faint hairlines.
- **Stats, numbers:** light-weight figures over mono capitals.
- **Timeline:** a hairline with small open squares. **Bento:** hairline frames.

## Rules

Allowed:
- A key milestone on a timeline: `data-key` on its `.step`, drawn larger and in the accent.
- Open on the light ground; the dark pair is for a dark stage. Dividers take the ink ground (the
  style does it), and so may the close.
- `data-scale` `l` on statements and numbers; `data-anchor` centred or left.

Never:
- `data-ground` on the cover: the style paints it.
- `data-ground="accent"` on more than one slide: blue is a detail, not a field.
- bold headlines, fills behind cards, rounded corners or shadows.
- more than one accent word in a headline.

## Tweaks that stay inside it

- Accent: one metallic or mineral tone that holds 4.5:1 on both grounds (blue, steel blue,
  sage). Light mode takes a darker shade of it.
- Fonts: another restrained grotesk with a light weight (Geist, Inter, Funnel Sans).
