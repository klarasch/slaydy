# Rendering the contact sheet and the audit

Read at `SKILL.md` §2, step 6, at every tier: the audit always, the critique (below) from
`polished` up. `SKILL.md` §6 has the tier table.

**Render a contact sheet and the audit.** Two things come out of the deck: a screenshot of the
runtime's own overview grid (every slide complete, reveals shown, no toolbar), and the JSON from
`slaydy.audit()`. Get them with whatever you can drive a real browser with: a headless
Chromium-family browser on the machine, Playwright or Puppeteer, or the built-in browser. Don't
install anything for it, and don't assume a path: use what you find (`SLAYDY_BROWSER` names one
if the user set it). The runtime does the work in the page, so the steps are the same anywhere:

1. Serve the deck folder (`python3 -m http.server <a free port>`, or open the file).
2. Load `deck.html` at 1600px wide, wait about a second for fonts and the first slide to settle.
3. Read `slaydy.audit({ log: false })` and keep the JSON.
4. Click `#btn-ov` (the overview) and screenshot the full page. It is four slides to a row, so
   about `160 + ceil(N/4) * 250` px tall for N slides.

With a headless Chrome binary there is a shortcut: a throwaway `_sheet.html` that frames the deck
and prints the audit, shot with `--screenshot` and read with `--dump-dom` (give it its own
`--user-data-dir`, so a browser that is already open can't hang it, and
`--allow-file-access-from-files`, or under `file://` the frame is cross-origin and the audit
throws a SecurityError). Delete `_sheet.html` after.

```html
<!doctype html><body style="margin:0"><iframe id="f" src="deck.html" style="border:0;width:1600px;height:100vh"></iframe><pre id="audit"></pre>
<script>f.onload = () => setTimeout(() => {
  audit.textContent = JSON.stringify(f.contentWindow.slaydy.audit({ log: false }));
  f.contentDocument.getElementById("btn-ov").click();
}, 800)</script>
```

For the `template` tier the audit alone is enough: no screenshot, just step 3 and the `overflow` column.

## Reading the audit, and the critique

Look at the screenshot (four slides to a row, numbered), and read the audit: one row per slide
with the smallest text, words on screen, `overflow`, and the lowest text contrast. Any
`overflow` is fixed by **cutting words, splitting the slide, or (for a slide whose parts belong
together) `data-density="dense"`**, never by editing `runtime.css`; any `tooSmall` is custom
content under the 16px floor; any contrast under 4.5 needs a look, except the dimmed earlier
words of a `data-continue` slide, which are dim on purpose. Delete `_sheet.html` before
building the share file.

**Critique each slide against seven questions,** with the outline beside you:

1. **One focal point.** Where does the eye land first? If two things compete, or nothing does,
   the slide has no point yet.
2. **A clear hierarchy.** Headline, then support, then detail, in visibly different sizes.
   A slide of equal-weight text is a list, whatever its layout. In a `both` deck, supporting
   text over two lines is a paragraph: cut it or move it to the notes.
3. **Neighbours differ.** No two slides side by side in the sheet share a composition (`guides/compose.md`,
   "Compose, don't list"). A run of white slides with a headline at top left is the template
   look, even when the layouts differ.
4. **The headline says the point.** A label ("Revenue") fails in a `both` or `read` deck; a
   statement ("Enterprise is now over half of ARR") passes. In a `presented` deck the slide as
   a whole must say it.
5. **Readable as a thumbnail.** In the sheet, the point is legible and the shape of the slide
   (a rising line, a scale, two columns) reads. If you have to zoom in to know what a slide
   says, it says too much or says it too small.
6. **It matches its outline line,** point and treatment. A slide that drifted back to a list
   is the commonest failure.
7. **It looks made by a person with taste, not by a tool.** A deck that looks generated has
   tells; find them in the sheet and remove them, unless the brand, the taste or the style asks
   for one (`SKILL.md` §4, "Rules and taste"):
   - every slide in the same rhythm: headline top left, a block under it, the same ground;
   - an eyebrow on every slide, or one that restates the headline;
   - `01 02 03` numbering on things that are not a sequence;
   - an icon on every card, or icons chosen for being on-topic rather than for meaning;
   - a signature or accent used on every slide instead of on its pattern;
   - the same emphasis in every headline (a coloured last word, deck after deck);
   - pastel or default-looking colour, a cream-and-serif or neon-on-black look nobody asked for;
   - filler copy: a generic subtitle, "Key takeaways", "Let's dive in", a closing "Thank you".
   The taste profile's **Never** lines are the user's own list of tells; check those too.

Then revise the slides that failed, in `deck.html`, and render again. **Two revision rounds at
most;** after the second, stop and hand off. Say nothing about the critique in the hand-off
unless something the user would notice is still open.
