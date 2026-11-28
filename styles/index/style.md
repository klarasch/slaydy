# Index

A design studio's case-study index. White or true black, big tight headlines, and every label in
small mono capitals, bracketed like a catalogue number. Parallel things are full-width rows
between hairlines, not boxes. One green, used rarely. It reads as edited, confident and current.

- **Fits:** strategy and product reviews, investor updates, agency and studio pitches, design
  crits, research readouts; any room that respects restraint.
- **Not for:** a party, a kids' product, a deck that has to shout across a hall.
- **Vibe:** an independent brand studio's case-study index; a museum wall label; edited, never busy.
- **Fonts:** Instrument Sans for headlines and text, Geist Mono for every label.
  `<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the index row. Cards, lists and timelines are rows that run the slide's full
  width, `[01]` in mono, then the title, then the line, between faint hairlines.

## Treatments

- **Cover:** the ink ground (black, or white in a dark deck), a huge tight title at 1.3× display,
  the emphasis in green, the meta line in mono capitals, no rule.
- **Section dividers:** the plain ground, `[02]` in mono over a hairline at the top, the name
  enormous at the foot.
- **Cards:** index rows: number, title and line side by side, faint hairlines between.
- **Compare:** two columns under faint hairlines, headings as mono labels; the argued side's label
  inverts to a solid ink tag.
- **Lists:** index rows with a mono number.
- **Stats:** big figures in medium weight, mono captions, a hairline over each.
- **Timeline, bento, table:** faint hairlines, mono labels, no fills; the bento's accent cell is the
  one solid block.
- **Eyebrows:** mono capitals after a small solid square.

## Rules

Allowed:
- A key milestone on a timeline: `data-key` on its `.step`, drawn larger and in the accent.
- `data-ground="ink"` on the close and on one statement or number; `data-ground="accent"`
  (green) on at most one slide.
- `data-scale` `l` and `xl` on statements and numbers.

Never:
- `data-ground` on the cover: the style paints it.
- tinted panels, rounded corners or shadows.
- icons in cards: the bracketed number does that job.
- more than one green moment per slide.

## Tweaks that stay inside it

- Accent: one saturated colour that holds 4.5:1 on white and on black (green, cobalt,
  signal red). Change `--accent`, `--accent-ground` and `--ink-ground-accent` together.
- Fonts: another contemporary grotesk (Geist, Inter Tight, Host Grotesk) with any clean mono.
