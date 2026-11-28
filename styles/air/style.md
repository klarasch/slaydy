# Air

Quiet and open. Light headlines on a pale ground, and nothing in a box: cards, comparisons and
figures stand in columns set apart by space, and one teal disc marks the side being argued. It
reads as confident because it doesn't decorate.

- **Fits:** leadership and board updates, strategy, research readouts, design reviews; any room
  that wants calm and clarity more than energy.
- **Not for:** a launch or a pitch that has to be loud; a dense `read` deck, which gets lost in
  the thin type.
- **Like:** a well-kept product changelog; Dieter Rams' rule of as little design as possible.
- **Fonts:** Geist, light for headlines and regular for text; Geist Mono for small numbers.
  `<link href="https://fonts.googleapis.com/css2?family=Geist:wght@200;300;400;500;600&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">`
- **Signature:** weight contrast. Headlines are set light; the words that matter (`<strong>`)
  are set medium, in the same colour. Nothing else is emphasised.

## Treatments

- **Cover:** open ground, title bottom-left, no rule over the meta line.
- **Section dividers:** no fill. A small mono index over a light name, on the plain ground.
- **Cards:** three open columns, no box; a grey mono number.
- **Compare:** two open columns. The argued side (`col--accent`) gets one accent disc by its
  heading and full-strength text; the other side is greyed.
- **Lists:** no rules between items; small grey dots.
- **Stats:** thin figures separated by space, no dividers.
- **Timeline, bento:** a hairline with open rings; cells are open with a hairline on top.

## Rules

Allowed:
- `data-ground="accent"` on at most one slide: the number that matters.
- `data-ground="ink"` on the closing slide.
- `data-scale` `s` and `l`; `data-anchor` anywhere.

Never:
- a ground on the cover or on section dividers: the style draws them on the plain ground.
- more than one `<strong>` phrase in a headline.
- `cell--accent` more than once in a deck.
- `data-scale="xl"`: light type gets thin, not bold, when it grows.

## Tweaks that stay inside it

- Accent: any one colour that holds 4.5:1 on both grounds. Change `--accent`,
  `--accent-ground` and `--ink-ground-accent` together.
- Font: another plain geometric or neo-grotesk sans with a light weight (Inter, Manrope).
  Never a condensed or display face.
