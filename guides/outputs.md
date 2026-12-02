# Output modules

Read when this install has an `outputs/` folder (`SKILL.md` §2, step 1), before the brief round.

**Output** is the file the user gets. Upstream makes one: the HTML deck. A fork may add others
as output modules, `outputs/<name>.md` (a Google Slides or a pptx writer, say; `CUSTOMIZING.md`,
"Outputs"). Each module opens with its `output`, what it `gains`, what it `loses` and what it
`needs`; read past that only when the brief settles on its output, and from then on follow it.

- **No `outputs/` folder:** the output is HTML and nobody is asked. A request for Google
  Slides, a .pptx or another format gets one line saying this skill makes HTML decks that
  export to PDF, and an HTML deck unless they'd rather not.
- **Modules installed:** output is a brief decision (below). Default HTML, unless the request
  named a format a module makes.
- **Before using a module, check its `needs`** (connectors, tools). Missing: say which, and
  offer HTML.
