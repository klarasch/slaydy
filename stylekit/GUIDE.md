# Styles guide

The procedures behind `SKILL.md` §4 that only some decks need. Read the part you need when it
comes up: the five previews, a described look, a drafted style, an extra touch, or training a
taste. Nothing here is needed for a deck in a sample or default style.

## Show me 5 previews

The one case where the brief takes a second exchange, because the user
asked to see before choosing.

1. Write `deck.html` with only the cover and the first content slide of the outline, in the
   skeleton, set up in the first look you offered (below), and copy the install as `guides/build.md` says.
2. Pick five looks: the ones you offered and the next best samples for the room. A drafted style
   counts as one: put its folder at `styles/<name>/` in a scratch copy of this skill's folder and
   run the copy's `preview.py`. Run `python3 <skill folder>/preview.py <deck folder>/deck.html
   <five style names>`. It writes `_preview.html` beside the deck: one row per look, the cover
   and the content slide on the light ground and then the dark. It is one self-contained page.
3. Show it. In Claude Code add `--png <deck folder>/_preview.png` and show the image (in the
   desktop app, send the file; in a terminal, give its path and the page's). With the `Artifact`
   tool, publish `_preview.html` as an artifact, no capabilities needed, and give the link.
   Otherwise hand over the page itself.
4. Ask one open question in text, not the question tool: "Which one, and anything you'd
   change?" They answer in their own words ("the third, but warmer", "Grid's cards with Folio's
   colours"). Apply it, drafting a style when the answer mixes or changes treatments, and build
   the deck. Render the previews again only when they ask to see the change first.
5. Delete `_preview.html` and the image before building the share file. A remark about what they
   like or don't is taste: note it for the hand-off ("Training taste" below).

## A look the user describes

When a sample is close and only its colours or fonts are off,
use it and change its **Tweaks** in the deck's copies of `light.css` and `dark.css`. Anything
more (another way to draw cards, a divider no sample has, a feel from a site or a screenshot)
is a drafted style. A site, a deck, a screenshot or a brand is a description too: take colours,
fonts, shapes and how it composes from it, as `BRANDING.md` §8 extracts them, as inspiration,
never a copy. Say in one line what you made ("Index's rows, with oxblood and a
serif cover").

What a user may describe, all optional: kinds of decks they like, colours, fonts, an extra touch
they imagine, a deck or a site they admire. Take whatever they give and fill the rest from the
taste profile; never ask for the parts they left out.

## Drafting a style

A drafted style is written to the contract every sample follows
(`CUSTOMIZING.md`, "Styles"), so it is never worse-built than one:

1. Start from the sample nearest the taste or the description and copy its four files into the
   deck folder: `themes/<name>-light.css`, `themes/<name>-dark.css`, `styles/<name>.css`, and
   `styles/<name>.md` (its description, rules and what it took from where). Pick a short name of
   its own, never a sample's.
2. Change what the taste or the description asks for, in tokens first, then in `styles/<name>.css`:
   any layout's treatment, borrowed from another sample or new. Scope every rule under
   `[data-look="<name>"]`, take colours from tokens, and leave slides with `data-ground` and the
   deck's `data-list` alone, as the contract says.
3. A treatment that needs a layout the runtime doesn't have is a **variant**: a stock layout with
   `data-variant="<word>"` on its `<section>`, restyled under
   `[data-look="<name>"] .slide--<layout>[data-variant="<word>"]` (`CUSTOMIZING.md`, "Variants").
   A shape no stock layout can carry is a figure (`SKILL.md` §7), not a style.
4. Check it as §6 does, in both grounds: `slaydy.audit()` clean, then the contact sheet. Say in
   the hand-off what you made and that it can be kept (§4, "After the deck").

## Fonts

Plain, modern sans serifs unless the taste profile or the user asks otherwise. A serif
only when asked for or in a style made for one (`folio`): contemporary, normal width, at its
display size. Never a condensed or hairline display face; the change is
`--font-display` (and `--font-serif`, which quotes use) in both token files, plus the font in the
deck's font link.

## Extra touches

A touch is one visual idea beyond the style, made for this deck: a background, a way of
accenting, a shape, a rhythm. It is not a content treatment (a photo, a screenshot, a chart is
content, and the layouts carry it). Use it on a pattern the audience can feel (the cover and every
divider, or every key figure), never on every slide. Suggest one when the content invites it, in
the look question's "Made for this deck" line, or take the one the user imagines; "none" is
always fine and often best.

Build it as custom content under a `data-style` hook (`LAYOUTS.md`, "Custom content"), colours
from tokens so `T` still flips it, and opaque in print: a translucent or gradient background
seams in PDF viewers (`BRANDING.md` §1b), so give it a flat print fallback. A starter list:

- **Bespoke illustration:** one drawn motif from the topic (a route, an orbit, a product's
  outline) in the style's line and colour, on the cover and the dividers. Never clip-art.
- **A background idea:** a single oversized letter, numeral or shape cropped by the slide edge;
  a fine grid or ruled paper on the dividers; a field split diagonally.
- **An accent style:** how emphasis looks across the deck, beyond the style's own: words outlined
  instead of filled, a hand-drawn underline or circle, a marker stroke, a box around a figure.
- **A recurring shape that moves:** one circle, bar or bracket that sits in a new place on each
  divider, so the deck has a visible thread.
- **A colour progression:** each section its own field colour from one family, so the room
  knows where it is.
- **A typographic gesture:** the cover's title set as a composition, figures in outline type,
  one word enormous and cropped.
- **One kinetic moment,** at `bespoke` only: a morph or a word-by-word build on the claim that
  matters.

## Training taste

For a person, or a brand team, who wants decks to look like *them*:

1. **Show the board.** `python3 <skill folder>/preview.py --board <scratch folder> [styles…]`
   renders every layout of `stylekit/sample.html` in each style named (default: all of `styles/`)
   and writes a review page, `index.html` and its `img/`. It needs a local Chrome. With the
   `Artifact` tool, publish the folder with capabilities `{db: {}, user: {}}` and give the link;
   otherwise open the page for them. They mark each treatment Love, Fine or No, add a note, judge
   each style as a whole, and answer three questions in their own words.
2. **Read the marks.** From the artifact: the `feedback` collection, one document per mark
   (`<style>-<nn>`, `style-<style>`, `words-always`, `words-never`, `words-refs`, each
   `{vote, note}`). Without one, they paste the page's "Copy all feedback" text.
3. **Write the taste.** Turn the marks into `styles/TASTE.md` statements, section by section:
   loves become **By layout** lines naming the sample to build from ("Cards: ruled columns, as in
   grid"), a layout with nothing loved gets none, consistent Nos become **Never** lines, their own
   words go in as they said them. Show the draft before writing it.
4. **Make their styles.** Draft one to three styles from the taste ("Drafting a style" above),
   each a folder in `styles/`, and render them with `preview.py --catalogue` for a second look.
   A brand's styles keep the brand's look where it differs from the samples' (`SKILL.md` §4,
   "Rules and taste"); in a fork with a `skeleton.html` the catalogue shows them in the brand.
   Samples they dropped leave the fork's `styles/`; the rest stay as material.
5. **Keep learning.** After any deck, a remark about what they like or don't is offered for
   `TASTE.md` (§4, "After the deck"). A board can be run again at any time with new samples.
Where it lands follows the setup runbook (`BRANDING.md` §8): a fork of their own, or in chat a new
skill zip.
