# The look: taste, styles and the look question

Read when `SKILL.md` §4, "Which install this is", lands on a settled look or a stock install with
styles, **before the brief round**: the look question is one of its decisions.

### Taste and styles

- **`styles/TASTE.md`** is what this install always wants and never wants. Read it before the look
  question. Its **Never** lines are hard rules and beat any style's own; its **By layout** lines
  steer styles you draft.
- **Sample styles** (`styles/INDEX.md`, one folder each) are worked examples: use one as it is, or
  borrow from it.
- **A drafted style** is made for one deck when the taste or the user's words call for a look no
  sample has, under the same contract, and lives in the deck folder until they keep it.

`stylekit/GUIDE.md` holds the procedures: previews, a described look, drafting, extra touches,
training a taste. Read the part you need when it comes up.

### The look question

Read `TASTE.md`, `INDEX.md` and the `style.md` of each sample that could fit. Ask **"How should
the deck look?"** with at most four options, each described in one line for *this* deck:

- **The taste's default** (`TASTE.md` names it), "(Recommended)" unless the content calls for
  something else; with an empty taste, the closest sample.
- **Made for this deck**, a drafted style; its line may name one extra touch you would add
  (`GUIDE.md`, "Extra touches").
- **A second sample**, only when it is a real alternative for this room.
- **Show me 5 previews** (`GUIDE.md`).

Say in the question that they can also describe what they like in their own words: kinds of
decks, colours, fonts, a touch they imagine. The tool's free-text answer carries it; where there
is none, that is the fourth option. Never make them describe anything: it is room, not a step.

### Using a style

A deck in style `<s>`:

- copies `styles/<s>/light.css` and `dark.css` to `themes/<s>-light.css` and `themes/<s>-dark.css`,
  and `style.css` to `styles/<s>.css`. Colour and font tweaks change only the token copies; more
  than that is a drafted style with a name of its own.
- links `themes/<s>-light.css` (or `-dark` for a dark room) as `id="theme"`, then
  `<link rel="stylesheet" href="styles/<s>.css">`, before any `custom.css`; swaps the skeleton's
  font link for the style's **Fonts** line; sets `<body data-look="<s>" data-themes="<s>-light
  <s>-dark">`. When the skeleton already links a style (a brand wires in its default), swap that
  link and `data-look` for the chosen one and keep the rest of the skeleton as it is.
- follows the style's **Rules** like a brand's (they beat `guides/compose.md`'s defaults; `TASTE.md` beats them),
  uses its **variants** where the content suits them, and leaves the cover's ground to the style.
- gets its **signature** from ordinary markup (a `<strong>` in a headline, a section index): add
  nothing. A signature on dividers needs a deck long enough to have them (`guides/compose.md`).
- with no `light.css`/`dark.css` in the style's folder, takes the brand's theme instead
  (`BRANDING.md` §6b).

Every pair passes `slaydy.audit()` on both grounds; a tweaked or drafted one must too (load, run,
press `T`, run again).

### After the deck

Once each, in one line, only when it applies: "Want to keep this style for later decks?" for a
drafted or tweaked style (`BRANDING.md` "A personal look"); and "Want me to remember that for
every deck?" for anything they said about what they like, which goes into `TASTE.md` in their own
slaydy (`GUIDE.md`, "Training taste"). Never on a settled look unless they changed it.
