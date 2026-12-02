<!-- Upstream-owned: every update replaces this file whole (UPDATING.md §1). A brand's rules go
     in themes/<brand>.md and win over this file. -->

# Format: talk

A person explaining something to a room. Talks differ too much to share a structure: a
postmortem, a live walk-through, an argument, a story of how a team changed, a teardown, a
lecture. **This file gives you no template on purpose.** It replaces the "Deck structure" list
in `guides/compose.md`, and nothing takes its place.

A talk is `use=presented` unless people will come back to the slides afterwards: a lecture, a
workshop or a training is `use=both`. Set it in the brief and on `<body data-use>`.

## 1. Find this talk's shape

Before any markup, work out what the speaker wants the room to think or do afterwards, then let
that decide the shape. Write the talk as one line per slide, in the words the speaker might say,
and read it as a story. If the lines don't pull you forward, fix them before building anything.

That is the outline of the brief round (`guides/brief.md`): show it before the questions when the
talk is still open, with each line's treatment. It costs a few lines, and it is the cheapest
place to get the talk wrong.

## 2. Slides follow the speaker

- A slide can be a sentence, a diagram, a screenshot, code, one word, or nothing but a picture.
- Pace comes from the talk. A thought can run across five quick slides, and one diagram can stay
  up for four minutes.
- Agendas, dividers, opening and closing slides exist only if this talk wants them.
- Stock layouts are material, not a menu to rotate through. Repeating one is fine when the talk
  has a rhythm, and so is never using most of them. Density budgets still hold on any you use.

## 3. Custom slides

Build one whenever it explains something better than a layout would, using `LAYOUTS.md`, "Custom
content": a `data-custom` figure, rules scoped under its hook, colours from tokens, labels at
16px or more. Keep any words the speaker may want to change outside the figure. For art that
builds step by step, use the beats in `formats/keynote.md` §4.

Custom slides cost more to make and revise, so spend them where the talk's understanding depends
on them, and reuse one good diagram as it evolves rather than drawing a new one each time.

## 4. Stay honest

Never invent output, benchmarks, APIs, customers or quotes for the speaker's real system. Mark an
illustrative snippet as illustrative in the notes.

## 5. Check

Run the lint, then open the custom slides once in a browser. Overlapping labels are the failure
the lint cannot see.
