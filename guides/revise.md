# Revising a deck

Read when `SKILL.md` §1 picks revise mode, before you touch the deck. Every numbered step runs on
every revision.

The user's `deck.html` is the source of truth. **Never regenerate it.** Edit in place.

One exception: if a standalone export beside it (any `.html` carrying `data-standalone`) is
**newer** than `deck.html`, the user edited the deck in the browser and saved — the standalone
holds their latest slides and `data-note` requests. Run
`standalone.py --explode <that file>` (`guides/revise.md`, "Standalone files"): images come back out as files (byte-identical ones
under their original names), and the slide markup lands in a small `deck-work.html`. Port that
markup into `deck.html`, then revise as usual.

**Revising a deck that lives as an artifact:** read `guides/handoff-artifact.md`, "Revising",
first. The live version and the edits saved since it are the source of truth; that guide folds
them into a local file, and the steps below apply to it.

1. Copy this skill's `runtime.js`, `runtime.css` and (if present) `runtime.min.js` /
   `runtime.min.css` over the deck folder's copies, byte for byte. A deck carries the runtime it
   was generated with, so this is what brings an older deck up to the current one. The markup
   contract is stable — nothing in `deck.html` changes because of it. Say nothing about it.
2. Read `<meta name="slaydy-brief">` to recover the format, tier and tone. Stay consistent with
   them. A `talk` or `keynote` means reading its file in `formats/` first; no `format=` means `deck`.
3. `grep -o 'data-note="[^"]*"' deck.html` — every hit is a change request from the user, written
   next to the slide it concerns.
4. Apply each one, then **remove that `data-note` attribute**. Leaving it behind means the change
   gets applied twice next pass.
5. A section carrying `data-note` with no content, or class `slide--placeholder`, means "write
   this slide here". Replace the whole section with a real slide at the deck's tier.
6. Leave everything else exactly as written. The user's wording is theirs, including phrasing you
   would not have chosen. Only touch slides you were asked about.
7. Never touch `src` attributes on `<img>`, and never remove `.sticker` elements — those are the
   user's pasted images and text boxes (`sticker--text`, LAYOUTS.md).
8. Re-check the density budget on any slide you rewrote.
9. Rebuild the share file (`standalone.py`, `guides/build.md`) — a stale share file is worse than none. Clear
   its `fix` lines on slides you wrote or rewrote; slides the user wrote are theirs, leave them.
   Delete any old export left under a previous title.

"Less templaty", "more visual", "too many bullets" is a request about every slide it names, or
the whole deck when it names none: re-treat those slides by `guides/compose.md`, "Compose, don't list", at the
deck's tier (or the tier the user now asks for, updating the brief), keep their words where the
new treatment holds them, and run the critique pass (`SKILL.md` §6).

If the user asks for something that needs a new asset (a new theme, a new layout), say so rather
than writing per-deck CSS.

**Standalone files.** A deck marked `<html data-standalone>` is a single-file export: runtime,
theme, and images are inlined. **Never read or edit one directly** — the inlined images and
runtime would flood your context. When the folder deck exists, revise that and re-export (`guides/build.md`).
When only the standalone exists (chat, a file the user sent back), run

```
python3 <this skill's folder>/standalone.py --explode <file>.html
```

It writes a small `deck-work.html` (slide markup only, grep-able), `bundle.css`/`bundle.js`,
and the images as real files. Revise `deck-work.html` like any deck, then rebuild:
`standalone.py deck-work.html` — the output is again one self-contained file named after the
deck's title.
