# Spec

An engineering document. IBM Plex in sans and mono, dashed outlines, bracketed numbers, `//`
comment labels, and comparisons drawn as a diff: minus lines on one side, plus lines on the
other. Section dividers are the terminal.

- **Fits:** engineering reviews, architecture and platform talks, API and developer-tool
  launches, incident reviews, technical workshops; rooms that read code.
- **Not for:** sales, leadership storytelling, anything for a non-technical audience.
- **Vibe:** an RFC rendered nicely; a terminal; a type specimen; a well-written README.
- **Fonts:** IBM Plex Sans for headlines and text, IBM Plex Mono for labels, numbers and
  emphasis.
  `<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">`
- **Signature:** the cursor. The cover and every divider end their title in a solid block
  cursor in the accent.

## Treatments

- **Cover:** the ink ground (a terminal), the title at 1.2× display ending in the block cursor,
  the meta line in mono, no rule.
- **Section dividers:** the ink ground (a terminal), a `// 02` index in the accent, and the
  cursor.
- **Cards:** dashed outlines, the number as `[01]` in mono.
- **Compare:** a diff. The plain side lists its items with `−` in grey; the argued side is
  outlined solid in the accent and lists them with `+`. Items in mono.
- **Lists:** a mono arrow in the accent, dashed rules.
- **Stats, number:** figures in mono inside dashed cells.
- **Timeline:** a dashed line with square markers. **Table:** mono cells, dashed rules.
- **Eyebrows and emphasis:** eyebrows are `// comments`; `<strong>` in a headline switches to
  the mono face.

## Rules

Allowed:
- A key milestone on a timeline: `data-key` on its `.step`, drawn larger and in the accent.
- `data-ground="ink"` on the close, and on a code slide that should look like a
  terminal.
- `code` slides as often as the content needs them.

Never:
- `data-ground` on the cover: the style paints it.
- `data-ground="accent"`: the accent is for text and outlines.
- `data-scale="xl"`: the style is a document, not a poster.
- icons in cards: the bracketed number does that job.
- a statement slide without content to back it: Spec decks argue with evidence.

## Tweaks that stay inside it

- Accent: a terminal colour holding 4.5:1 on both grounds (green, amber, cyan, a blue).
- Fonts: another sans and mono pair from one family (Geist and Geist Mono, JetBrains Mono with
  Inter).
