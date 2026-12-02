# The brief

Read at `SKILL.md` §2, step 2, before the brief round: what the brief holds, how each field is
decided, and how the round is asked. Generate mode only; a revision never opens this.

Seven fields:

| field | values |
|---|---|
| **format** | `deck`, `talk`, `keynote` |
| **use** | `presented`, `both`, `read` |
| **occasion** | team update, all-hands, conference keynote, sales pitch, workshop, lecture, other |
| **audience** | who is in the room, and what they already know |
| **minutes** | duration → slide count |
| **tone** | plain, direct, warm, playful |
| **tier** | `template`, `polished`, `bespoke` |

**Format** is how the deck gets authored. Default `deck`.

- `deck` — reports, updates, pitches, workshops. Pick layouts; everything below applies.
- `talk` — a person explaining something to a room, in whatever shape that talk needs, with the
  content up front. **Read `formats/talk.md` before writing a slide.**
- `keynote` — few words, storytelling, bespoke scenes and motion, rehearsed on a stage.
  **Read `formats/keynote.md` before writing a slide.** Always `bespoke` tier.

Only read the file for the format in play. A `deck` never opens either one.

**Output** is the file the user gets: the HTML deck. A request for Google Slides, a .pptx or
another format gets one line saying this skill makes HTML decks that export to PDF, and an HTML
deck unless they'd rather not.
<!-- needs: outputs/ -->
When this install has an `outputs/` folder, `guides/outputs.md` (read at `SKILL.md` §2, step 1)
makes output a decision instead.
<!-- /needs -->

**Use** is how the deck will be consumed, and it sets the type scale and the density budgets.
Format is how you write it; use is how much fits on a slide.

- `presented` — watched in a room or on a call while someone speaks. Large type, few words,
  the detail in the speaker notes. Default for `talk` and always for `keynote`.
- `read` — read on a screen without a speaker: a pre-read, a board pack, a leave-behind,
  something sent instead of a meeting. Smaller type that still never drops under 16px, more on
  each slide, action titles, the detail on the slide rather than in the notes.
- `both` — presented once, then sent round as "what got presented". Most business decks are
  this. Default for `deck`, and for a `talk` that is a lecture or workshop people will come
  back to. **The main points read from the back of the room, and someone who wasn't there can
  follow the slides alone**; there is no separate reading view or prose version (`guides/compose.md`, "A `both`
  deck").

Use is one of the brief's decisions (below). Its default is `both` for a deck; ask when the
request leaves it open and the answer changes the deck ("a deck for the board" could be a
pre-read or a talk).

**Slide count from minutes.** Keynote and pitch: ~1 slide/minute. Dense internal material walked
through slide by slide: 1.5–2 slides/minute. A review or a decision meeting where the room
talks: one slide per one and a half to two minutes (25 minutes, about 15 slides). Cap at 40 for an hour or less; a longer session (a lecture, a workshop) may run to two slides for every three minutes. State the number you landed on. A format file may
set its own pace.

**Tiers.**

Each tier composes as well as moves (`guides/compose.md`, "Compose, don't list"); none of them is a stack of
bullet slides.

- `template` — internal, colleagues, throwaway. Stock layouts only, but chosen for what each
  slide's content is and varied: a process as a `timeline`, two options as `compare`, the
  numbers as a `chart`, one figure as `number`. No motion beyond the default `rise`. No speaker
  notes unless asked.
- `polished` — external or leadership. Adds drawn content diagrams on `slide--figure`, charts
  keyed to their headline, `data-scale`/`data-anchor` variety on the hero slides, and grounds
  in a pattern. Progressive reveal on lists and card grids, `wipe` on section dividers,
  count-up stats, speaker notes throughout, and the critique pass in `SKILL.md` §6.
- `bespoke` — a keynote someone rehearses, or a pitch that has to land. Adds free composition:
  scenes built for this deck (`formats/keynote.md` §4), `data-morph`, `data-continue`, staged
  builds. Per-slide transitions chosen for content, kenburns on full-bleeds, notes required,
  plus the verify and critique steps in `SKILL.md` §6.

**The brief round.** One round, before any markup, whenever two or more fields were inferred
rather than stated. Settle the install first (`SKILL.md` §4, "Which install this is"): its guide decides
whether a look, a theme or a surface joins the decisions. The round has three parts, in this order.

1. **Assumptions, in one line.** "Assuming: sales pitch, 20 min, about 18 slides, direct tone."
2. **The outline: propose the structure before asking anything.** 3–6 sections, one line per
   slide: the point the slide makes, in the words its headline would use, and its treatment —
   a layout (`chart`, `compare`, `number`…), a figure (a diagram on `slide--figure`), or a
   scene (a composed slide: a ground, a scale and anchor, an image, a morph). End with the slide
   count. Pick treatments by `guides/compose.md`, "Compose, don't list": an outline that is mostly "bullets" is
   the template look before a slide exists, and this is the cheapest place to fix it.

   ```
   Q3 business review, 14 slides

   Opening
     Cover: Q3 business review
     ARR up 9% to $48.2M, churn down to 4.1% — number, xl, accent ground
   What moved
     Churn fell 4 points the quarter pricing shipped — chart, Q3 keyed
     Enterprise is now over half of ARR — chart, bar
     Three launches, one of them behind schedule — figure, launch track
   …
   ```

   Write it as plain lines, never a table, and never join parts with `·`.
3. **Up to four decisions, each with a default,** so "go" accepts them all. Only these, and
   only the ones still open:
   - **use** — `presented`, `both` or `read` (default `both` for a deck)
   <!-- needs: guides/look.md -->
   - **look** — only when `SKILL.md` §4 says it is open; the question and its options are in
     `guides/look.md`, "The look question"
   <!-- /needs -->
   - **tier** — `template`, `polished` or `bespoke`, with what each adds to *this* deck
     ("polished: the launch track as a drawn figure, charts keyed to the headline")
   - **at most one content question** that is genuinely open and changes the deck: which
     story leads, whether the pricing slide goes in. Never one you could answer yourself, and
     never one made up to fill the round.
   <!-- needs: outputs/ -->
   - **output** — only when `outputs/` holds a module and the request didn't name a format.
     Options: "HTML deck: the full design, motion, presenter view, edit in the browser" first,
     then each module, labelled from its `output` with its own `gains` and `loses` as the
     description. When output is open, the content question gives way: four decisions at most.
   <!-- /needs -->

   When nothing else is open, the one question is the outline itself: "Go with this
   structure?", default "Go (Recommended)" carrying the outline as its preview.

   The first question always ends with one more option, **"Work on the content first"**: for
   the user who wants to sharpen what the deck says before it exists (below). "Go" still
   builds the whole deck in one pass; this path is offered, never pushed.

**Ask through the host's question tool when it has one.** In Claude Code that is
`AskUserQuestion`; claude.ai, Cowork and other hosts may have their own structured question
tool. One question per decision, two to four options each, the default first and labelled
"(Recommended)". The tool shows only the questions, so write the assumptions line and the
outline as your message text first, then call the tool in the same turn; where an option
can carry a preview (`AskUserQuestion` can), put the outline in the preview of the first
question's default option as well, because the dialog may cover the text above it. Fall back
to prose only when no such tool exists: the outline, then the decisions as a short numbered
list with "(default: …)" on each, and "Reply go to accept all."

**Skip the round** when the user says to just go, or the request pins down essentially the
whole brief. Then make the calls yourself, and the outline goes in the hand-off instead (`SKILL.md` §3).

**Working on the content first.** When the user picks it, read `guides/content-first.md` before
replying: one coaching message, still no markup and no deck to iterate on, then the deck is
built once.

- Never ask about colour or brand details. Branding comes from the installed themes (`SKILL.md` §4).
<!-- needs: guides/look.md -->
- When `SKILL.md` §4 says the look is open, that is the look decision; never pick one silently.
  When you skipped the round, take the option `guides/look.md` marks "(Recommended)" (the taste's
  default, or the closest sample when the taste is empty) and name it in the hand-off.
<!-- /needs -->
- Never ask a second round. After the reply (or "go"), make defensible calls and generate. The
  exception is the user choosing "Work on the content first" (above).
  <!-- needs: guides/look.md -->
  So is "Show me 5 previews" (`guides/look.md`), where the look is a decision.
  <!-- /needs -->
  Answers that change the outline (another lead story, a dropped section) are applied, not
  re-proposed.

Store the settled brief in `<head>`:

```html
<meta name="slaydy-brief"
      content="format=deck; use=both; occasion=sales pitch; audience=CTO + platform team; minutes=20; tone=direct; tier=polished">
```

Put the use on `<body data-use="both">` as well. That attribute is what renders the scale; the
lint checks the two agree.
