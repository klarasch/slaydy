# Folio

A contemporary magazine. A display serif at its optical display size, normal width and set big,
with real italics for emphasis; Inter for everything small; white pages, faint hairlines, and one
magenta used as a field for the cover and dividers. Literate without being old-fashioned.

- **Fits:** brand and culture talks, design and creative reviews, storytelling keynotes, research
  with a point of view, anything that should feel authored.
- **Not for:** an engineering review, a dense `read` deck of tables.
- **Vibe:** a contemporary culture magazine; a gallery catalogue; a publisher's spring list.
- **Fonts:** Newsreader at its display optical size for headlines, figures and quotes; Inter for
  text and labels.
  `<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..700;1,6..72,300..700&family=Inter:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** the italic turn. The words that matter in a headline switch to the serif's
  italic, never to a colour.

## Treatments

- **Cover:** the magenta field, the title at 1.4× display, emphasis in italic, no rule.
- **Section dividers:** the magenta field, an italic number over the name.
- **Cards:** three columns under faint hairlines, the number in magenta serif italic.
- **Compare:** two columns under faint hairlines; the argued side's heading in magenta italic.
- **Lists:** serif italic numbers in magenta, set right in their column.
- **Stats, numbers:** big serif figures in light weight.
- **Quote:** the serif in italic, regular weight.
- **Timeline:** a hairline with small ink dots; a key milestone in magenta.

## Rules

Allowed:
- A key milestone on a timeline: `data-key` on its `.step`, drawn larger and in the accent.
- `data-ground="ink"` on the close and on one statement or quote.
- `data-scale` `l` and `xl` on statements and quotes.

Never:
- `data-ground` on the cover: the style paints it.
- emphasis by colour in a headline: the italic is the emphasis.
- the serif for body text, labels or table cells.
- a cream or paper ground.

## Tweaks that stay inside it

- Field and accent: any saturated colour that holds 4.5:1 with white type on it (magenta,
  cobalt, forest green).
- Serif: another contemporary display serif with normal width and an optical size (Source Serif
  4, Literata, Gloock). Never a condensed display serif.
