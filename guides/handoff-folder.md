# Hand-off A: the user's folder persists (Claude Code, Cowork)

Read when `SKILL.md` §3 sends you here: after the share file is built and its lint is clean.
Everything here is part of the hand-off; follow it as written.

**Run the deck from a local server.**
Build the standalone as above (it is what they send), then start the server in the background,
never the foreground: `python3 <this skill's folder>/serve.py <deck folder> --port 8000` (if the
port is taken, use the next free one). Then:

```
Deck: http://localhost:8000 — 18 slides, running from ./q3-platform-review/. Open it in Chrome.
Press E to edit any text; Save (⌘S) writes straight to the folder, and the page reloads when I change something.
To send it: Export, then Download copy gives you one file that opens anywhere, with your saved edits in it. No need to ask me to rebuild.
To change something, tell me here (name the slide by number or title), or leave it with Request change, press Save, and tell me you left notes.
```

What the server does, so you can answer questions: Save rewrites `deck.html` in place (pasted
images land in `images/`); the page reloads itself when `deck.html` changes, keeping the slide and
edit mode; a Save after `deck.html` changed elsewhere is refused and downloaded as a copy instead.
No download, no `--explode` round trip.

**Messaging.** When they say they left notes, read them from the file:
`grep -n 'data-note' <deck folder>/deck.html`, apply each, remove its `data-note`, and say what you
did slide by slide. Never ask them to download or paste anything. Slides carry `data-title` and sit
in order, so "slide 4" is the fourth `.slide`; confirm by title when unsure.

**Versioning with git.** Offer it when they ask for versions, history or "undo", and at the
first hand-off if the folder is already a repo. The folder deck diffs cleanly (no base64). Never
commit or tag unasked; propose each step and do it on their yes.

1. Not a repo yet: `git init` in the deck folder, add a `.gitignore` containing `*.html` and
   `!deck.html` (the built standalone is a build, not source), then commit everything as
   `deck: first draft`.
2. Before their first Save, commit anything outstanding. The first Save normalises the file's
   formatting once, so that change must not be mixed into real edits.
3. Each round: when they say they left notes, or you finish a change, commit with a message built
   from the requests, e.g. `deck: round 2, shorten intro, new chart on slide 6`.
4. A deck that goes out: `git tag <audience>-<date>` (e.g. `board-2026-12-03`), then rebuild the
   standalone so the file sent matches the tag.
5. Going back or comparing: `git log --oneline -- deck.html` lists rounds; `git diff <tag> deck.html`
   shows what changed since a delivery; restore one with `git checkout <tag> -- deck.html images/`
   (the running page reloads itself). A variant for another audience is a branch.
6. Say once, in a line, that the downloaded `.html` is not versioned by git: only the folder is.
