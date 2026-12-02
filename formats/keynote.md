<!-- Upstream-owned: every update replaces this file whole (UPDATING.md §1). A brand's rules go
     in themes/<brand>.md and win over this file. -->

# Format: keynote

A rehearsed talk on a stage. Few words, a story, and scenes designed for this talk alone. The
speaker carries the content; the slides carry the feeling and the one thing to remember.

This file replaces the "Deck structure" list and the bespoke row of "Tier → motion" in
`guides/compose.md`. The brief is always `format=keynote; use=presented; tier=bespoke`, and the body
carries `data-use="presented"`.

## 1. Work in three gates

Scenes are the expensive part of slaydy. Do not build one until the idea behind it is approved.

1. **Story.** The talk in words: the opening tension, the turn, the ending, and one line per
   beat with its scene. Name the **motif**, one visual idea that recurs and changes as the story
   moves. This is the outline of the brief round (`guides/brief.md`), and its decisions go through
   the host's question tool with it. Stop and get a reply.
2. **Hero scene.** Build the single most important scene for real, with motion. Stop and get a
   reply. This is where the scenes' visual language gets decided, inside the deck's look, while
   changing it is still cheap.
3. **The rest.** Build the remaining scenes from what the hero established.

If the user says to just go, run all three, and say which decisions you made for them.

## 2. Writing

- 12 words on screen at most, usually fewer. The lint flags anything over.
- One thought per slide. A sentence may run across several slides.
- Everything else goes in the speaker notes, required on every slide: what to say, where to
  pause, what the next click does.
- Never invent a fact, customer, number or quote, however good it would sound.

## 3. Composition

- Vary the scale and position from scene to scene. Use the whole canvas, and let some slides be
  almost empty.
  On stock layouts, `data-scale` and `data-anchor` (`LAYOUTS.md`) do this without CSS.
- Stock layouts stay welcome where they are right: `statement`, `image`, `full`, `number`,
  `quote`. A keynote doesn't need every slide to be custom. Aim for a third to a half.
- The motif does the connecting. If a scene has no relation to it, question the scene.
- No agenda, no dividers, no card grids, no bullet lists.

## 4. Scenes

A scene is a blank slide with art you own and text the user can still edit:

```html
<section class="slide slide--blank" data-bare data-style="orbit" data-title="Everything circles the mock">
  <figure data-custom="orbit-art" aria-hidden="true"><svg viewBox="0 0 1280 720">…</svg></figure>
  <p class="display">Everything circles the mock.</p>
  <i class="beat" data-reveal data-beat="1"></i>
  <i class="beat" data-reveal data-beat="2"></i>
  <aside class="notes">Let the first ring land before you speak. Next click brings in the team.</aside>
</section>
```

- **Text stays outside `data-custom`,** as a text primitive, so edit mode reaches it. Position
  it with a rule scoped to the scene's `data-style`: a blank slide stacks its children in a
  column from the top, so place scene text and art with `position: absolute`, and the beats
  too (below), or they take up room.
- **Art goes inside `data-custom`.** Colours come from tokens.
- **Beats drive the motion, with no JavaScript.** Each `<i class="beat" data-reveal>` is one
  keypress. **Style the finished scene as the default**, then hide each part only while its beat
  is still waiting, on screen:

```css
[data-style="orbit"] .beat { position: absolute; }
[data-custom="orbit-art"] .ring { transition: opacity .6s var(--ease), transform .9s var(--ease); }
@media screen {
  body:not(.is-editing):not(.is-overview)
    [data-style="orbit"]:has([data-beat="1"][data-step]:not(.is-revealed)) .ring--1 { opacity: 0; }
}
```

- **Never make the waiting state the default.** PDF export, edit mode, the overview and
  `data-reveal-all` don't mark beats as revealed, so art that waits for `.is-revealed` is missing
  from all of them.
- **Animate with `transition`, between states.** A looping `animation` must be switched off in
  `@media print`, `.thumb__scaler` and `prefers-reduced-motion`.
- Move `transform` and `opacity`. Avoid animated filters and blurs, which stutter on a projector.
- Reach for `<script data-deck>` only when CSS truly can't do it, under the contract in
  `LAYOUTS.md`, "Custom content".

## 5. Motion

- **The brand's motion rules win.** If `themes/<brand>.md` has a Motion section, its easings,
  durations and limits are law, and `--ease` and `--tx-dur` already carry them.
- Motion should say something: cause, sequence, growth, a thing becoming another thing. If it
  only decorates, cut it.
- Choose each transition for the story, including `none`: a hard cut is often the strongest.
- Several quiet scenes, then one big move. A deck where everything moves has no emphasis.

**Stock motion for scenes.** Before reaching for CSS, use what the runtime has (`LAYOUTS.md`,
Motion):

- `data-morph="name"` on the same element in two slides makes it travel between them: a number
  that moves to the corner and shrinks, a logo that becomes a heading, a shape that grows into
  the next scene's ground. Use it where one thing becomes another.
- `data-continue` lets one sentence run across several slides, each adding a few words. It is
  also how a line over the 12-word cap stays one line. It continues the first `.display`,
  `.h1`, `.h2` or blockquote, inline, so a scene that positions that text must leave it room
  for the earlier words too.
- `data-after="ms"` on a beat or a reveal list plays it on a clock, for a build that should land
  without a click. Keep the clock on short sequences; the speaker still owns the pace.

## 6. Check

Open every custom scene in a browser and step through its beats, then look at its final frame
in the overview. The lint cannot judge a scene. Fix anything clipped, overlapping or stuck.
