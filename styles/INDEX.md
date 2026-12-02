# Styles

How decks look on this install. Three things live here (`SKILL.md` §4, `CUSTOMIZING.md`,
"Styles"):

- **`TASTE.md`**, the taste every look stays inside, learned from the user's marks and words.
- **Sample styles**, one folder each, worked examples to use as they are, mix or borrow from.
- Styles **drafted** for a deck or trained from a taste or brand, kept as folders beside them.

```
styles/<name>/
  style.md    what it is, who it fits, what it is like, its fonts, signature, variants and rules
  light.css   tokens for the light ground   ┐ always both: T flips between them
  dark.css    tokens for the dark ground    ┘
  style.css   treatments: how cards, compare, lists, sections, stats, the cover and the
              dividers render, as CSS scoped to <body data-look="<name>">
```

The procedures (previews, drafting, extra touches, training a taste), the taste board and the
sample deck live in `stylekit/`, which updates bring; `styles/` itself is content and never
updated.

A style changes composition, not only colour: boxed cards against ruled columns against open
ones, a filled divider against a plain one with a huge numeral. Its **rules** (in `style.md`) and
the taste's **Never** lines are the guardrails; the skill follows them like a brand's own rules.

## The samples

Upstream's eight, quieter first. `clear` is the default the house taste names for most decks. They are material for your own taste, not a
menu: drop any you never want, and the board (`preview.py --board`) shows which treatments to
keep.

| style | in a line | fits |
|---|---|---|
| `clear` | The house default: Inter semibold, hairline panels, quiet greys, one electric blue, an ink cover | most decks |
| `index` | A studio's case-study index: mono bracket labels, full-width hairline rows, one green | strategy, investor updates, studio pitches, crits |
| `grid` | Swiss: bold type, everything hangs from heavy rules, red numerals | plans, roadmaps, operating reviews, recommendations |
| `ink` | Dark first: hairline frames, light figures, electric blue accent, crop marks | finance, fundraising, board, premium keynotes |
| `spec` | Plex sans and mono, dashed outlines, `[01]`, compare as a diff, a block cursor | engineering, architecture, developer tools, incidents |
| `block` | Three saturated colour fields as solid tiles, heavy wordmark type | launches, consumer products, all-hands, recruiting |
| `folio` | A contemporary magazine: a display serif set big, italic emphasis, a magenta field | brand, culture, creative and storytelling decks |
| `poster` | Black weight, solid ink and orange blocks, giant cut numerals | launches, kick-offs, pitches, conference talks |

Every style but `folio` is sans serif. Serifs belong to a style made for one: contemporary,
normal width, set at their display size. Never a condensed display serif.

## Curating it

Yours to edit, add to and empty.

- **Remove a style:** delete its folder and its row above.
- **Edit a style:** change its files. Keep the tokens in `light.css`/`dark.css` (both, always),
  the composition in `style.css`, and the rules in `style.md`. Run the sample decks in both
  grounds and `slaydy.audit()` after (`CUSTOMIZING.md`, "Styles").
- **Add a style:** copy the closest folder, rename it, and change it. Write the `style.md`
  sections in the same order; the skill reads them.
- **Save a deck's look as a style:** when a user tweaks a style for a deck and wants it again,
  the tweaked copy becomes a new folder here (`guides/look.md`, "After the deck").

## Reviewing it

Look at the catalogue the way decks will use it, then change it:

1. **Every style on every layout.** `python3 preview.py --catalogue --png catalogue.png` renders
   `stylekit/sample.html` (one of each treated layout) in every style, light and dark, into
   `_catalogue.html` and a PNG. Name styles to see only those; `--ground light` halves the page.
   Edit `sample.html` to try your own content, or keep your own at `styles/sample.html` (a
   brand's copy); `--sample <file>` takes any. With a `skeleton.html` in the install, the sample
   is rendered inside it, in the brand.
2. **On a real deck.** `python3 preview.py <deck>/deck.html index grid ink --slides 1,3,5` puts
   any slides of a deck you made into the styles you name.
3. **Change one thing at a time** in the style's files, then run step 1 again for that style.
   A look that only changes colour belongs in **Tweaks**; a different way of composing (cards,
   compare, dividers) is a change to `style.css` or a new style.
4. **Check the rules.** In a deck, open it, run `slaydy.audit()`, press `T`, run it again: no
   overflow and nothing under 4.5:1 on either ground.

The **Rules** and **Tweaks** sections are where you decide how far a deck may drift: what a
user can ask for inside a style (another accent, another sans), and what it never does.
