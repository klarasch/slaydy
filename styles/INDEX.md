# The style catalogue

The looks a deck may take on a stock install, and the only ones the skill offers (`SKILL.md` §4).
Each style is a folder:

```
styles/<name>/
  style.md    what it is, who it fits, what it is like, its fonts, its signature, and its rules
  light.css   tokens for the light ground   ┐ always both: T flips between them
  dark.css    tokens for the dark ground    ┘
  style.css   treatments: how cards, compare, lists, sections, stats, the cover and the
              dividers render, as CSS scoped to <body data-look="<name>">
```

A style changes composition, not only colour: boxed cards against ruled columns against open
ones, a filled divider against a plain one with a huge numeral. Its **rules** (in `style.md`) are
the guardrails: which grounds it takes where, what it never does. The skill follows them like a
brand's own rules.

## The styles

Cleaner and quieter first.

| style | in a line | fits |
|---|---|---|
| `air` | Light headlines, open columns, nothing boxed; one teal disc marks the argued side | leadership updates, strategy, research, design reviews |
| `grid` | Swiss: bold type, everything hangs from heavy rules, red numerals | plans, roadmaps, operating reviews, recommendations |
| `soft` | Rounded tinted tiles, pill labels, a highlighter under key words | onboarding, all-hands, education, customer walkthroughs |
| `spec` | Plex sans and mono, dashed outlines, `[01]`, compare as a diff, a block cursor | engineering, architecture, developer tools, incidents |
| `broadsheet` | Newspaper grotesk on warm paper, column rules, a masthead double rule | research findings, reports, the quarter in review, `read` decks |
| `poster` | Black weight, solid ink and orange blocks, giant cut numerals | launches, kick-offs, pitches, conference talks |
| `brut` | Hard outlines and offset shadows, lime highlight, pixel-font emphasis | design talks, hackathons, workshops, indie launches |

Every style is sans serif. A serif appears only when the user asks for one, as a tweak
(`--font-display`, `--font-serif` and the font link), never as a default.

## Curating it

The catalogue is yours to edit. The skill offers nothing outside it.

- **Remove a style:** delete its folder and its row above.
- **Edit a style:** change its files. Keep the tokens in `light.css`/`dark.css` (both, always),
  the composition in `style.css`, and the rules in `style.md`. Run the sample decks in both
  grounds and `slaydy.audit()` after (`CUSTOMIZING.md`, "The style catalogue").
- **Add a style:** copy the closest folder, rename it, and change it. Write the `style.md`
  sections in the same order; the skill reads them.
- **Save a deck's look as a style:** when a user tweaks a style for a deck and wants it again,
  the tweaked copy becomes a new folder here (`SKILL.md` §4, "After the deck").

`preview.py` (in the skill's folder) builds a contact sheet of any five styles from one deck's
own cover and content slide. Use it to compare styles while curating as well.
