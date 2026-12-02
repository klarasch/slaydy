# Brand selection

Read when `SKILL.md` §4, "Which install this is", finds a brand, **before the brief round**: a
theme or surface choice joins its questions, and the brand's own rules apply from the first slide.

### Brand selection

List `themes/*.css` in this skill's folder.

- **Exactly one** → use it, say nothing about it.
- **Several** → use the name in `themes/default` (a one-line text file) if it exists. Otherwise
  the choice is the user's: **ask, in the same message as the brief questions — never pick
  silently**, even when everything else was inferable.

Set `<link rel="stylesheet" href="themes/<name>.css" id="theme">`.

**Brand and surface.** A brand may ship more than one surface of itself — `acme-dark.css` and
`acme-light.css`: same brand, different ground. `themes/default` may then name a surface
(`acme-dark`) or just the brand (`acme`). If it names the brand, or is absent, and several
`acme-*.css` exist, the surface is a brief question like the others — ask it in the same
message, never pick silently — unless the standing orders at the top of this file decide it.

**The brand's own rules.** Read `themes/<name>.md` for the chosen stylesheet **and**
`themes/<prefix>.md` for every hyphen-prefix of its name (`acme-dark` → `acme-dark.md` and
`acme.md`). Whatever exists is the brand speaking: its voice — tone, banned words, how
headlines are written, mandatory slides, layouts to prefer or avoid — and any behaviour it
asks for: what to copy, what to ask first, what never to do. It overrides your defaults. Read
it before writing a slide, every time, not after the user complains.

`<body data-themes>` lists a look's light and dark pair ("Light and dark, always"), or a brand's
own surfaces. A brand-locked install with one surface omits the attribute entirely, so the deck
cannot be reskinned away from the brand mid-talk.

**Mixed surfaces.** When `data-themes` lists surfaces of one brand, a slide can take another with
`<section data-theme="acme-light">`. Use it to give the deck rhythm, on a pattern the audience can
feel (every divider, every demo), and only when the brand's own file doesn't forbid it.

An install may settle all of this in advance. A brand section at the top of this file — right
under the title, before "Decks are HTML" — is that install's standing orders: which theme files
to copy, which to link, whether `data-themes` is set, what never to ask. Where it speaks, it
wins over this section and over the copy list in `guides/build.md`.
