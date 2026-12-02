#!/usr/bin/env python3
"""Preview one deck in several catalogue styles, side by side (stylekit/GUIDE.md, "Show me 5 previews").

Usage:  python3 preview.py <deck folder>/deck.html [style ...] [--slides 1,4] [--png sheet.png]
        python3 preview.py --catalogue [style ...] [--ground light|dark|both] [--sample file] [--out page.html] [--png sheet.png]
        python3 preview.py --board <folder> [style ...] [--sample file]

Takes the deck's cover and one content slide (the first slide that is neither the cover, a
divider nor the agenda, or the two numbers given with --slides) and renders them in each style
named, light and dark: one row per style, four thumbnails to a row. Styles default to the first
five in styles/INDEX.md.

Writes `_preview.html` beside the deck: one self-contained page (every style built as its own
single-file mini-deck and embedded with srcdoc), so it opens from disk, publishes as an
artifact, and screenshots without a server. --png also screenshots it with a local Chrome.

The deck itself is never touched. The page is throwaway: delete it once the look is chosen.

--catalogue is for curating the catalogue rather than choosing a look: it renders
stylekit/sample.html (one of every treated layout) in every style, or the ones named, and writes
`_catalogue.html` in the current folder (or --out). --ground keeps one ground, which halves
the page. --sample <file> renders another sample; styles/sample.html, when an install has one,
is the default (a brand's sample in its own copy).

In an install with a skeleton.html (a brand fork, BRANDING.md §6b), --catalogue and --board
dress the sample in the brand: its slides go into the skeleton, so every theme, font, logo and
custom.* link is the brand's, and the install's own files (themes/, fonts/, images/, custom/,
anything else a deck copies, guides/build.md) go beside it. A style without light.css and dark.css
keeps the skeleton's surfaces: its two rows are the first two names in the skeleton's
data-themes (the one theme twice when it has none).

--board makes the taste board (stylekit/GUIDE.md, "Training taste"): every slide of stylekit/sample.html
in every style named, as a picture, laid out by layout so each treatment sits beside the others,
with Love / Fine / No and a note on each. Writes <folder>/index.html and <folder>/img/. Needs a
local Chrome for the pictures. Publish the folder as an artifact with capabilities
{db: {}, user: {}}, or open index.html and use its "Copy all feedback" button.
"""
from __future__ import annotations
import contextlib, html as html_lib, io, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import standalone  # noqa: E402  (the same builder as every deck's single file)

SECTION = r'<section class="slide[\s\S]*?</section>'
FONT_LINK = re.compile(r'<link[^>]+href="https://fonts\.googleapis\.com/css2[^"]*"[^>]*>\n?')
BROWSER_NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome",
                 "chrome-headless-shell", "microsoft-edge", "brave-browser"]
# the mini-deck opens on its overview: the runtime's own contact sheet of its slides
OPEN_OVERVIEW = ('<style data-deck>.overview__head { display: none; } '
                 '.thumb.is-current .thumb__frame { border-color: transparent; box-shadow: none; }</style>\n'
                 '<script data-deck>addEventListener("load", () => setTimeout(() => '
                 'document.getElementById("btn-ov")?.click(), 300));</script>\n')


def catalogue() -> list[str]:
    index = HERE / "styles" / "INDEX.md"
    names = re.findall(r"^\| `([\w-]+)` \|", index.read_text(encoding="utf-8"), re.M) if index.is_file() else []
    return [n for n in names if (HERE / "styles" / n / "style.css").is_file()]


def style_info(name: str) -> tuple[str, str, str]:
    """(display name, first paragraph, font link) from styles/<name>/style.md."""
    md = (HERE / "styles" / name / "style.md").read_text(encoding="utf-8")
    title = re.search(r"^# (.+)$", md, re.M)
    para = re.search(r"^# .+\n\n([\s\S]+?)\n\n", md)
    link = FONT_LINK.search(md) or re.search(r'<link href="https://fonts\.googleapis\.com[^>]*>', md)
    return (title.group(1).strip() if title else name,
            " ".join(para.group(1).split()) if para else "",
            link.group(0).strip() if link else "")


def sample_deck() -> Path:
    own = HERE / "styles" / "sample.html"
    return own if own.is_file() else HERE / "stylekit" / "sample.html"


def branded() -> bool:
    """An install with its own skeleton.html renders samples in it (BRANDING.md §6b)."""
    return (HERE / "skeleton.html").is_file()


def in_skeleton(sample_html: str) -> str:
    """The sample's slides inside this install's skeleton.html: the brand's own wiring."""
    skel = (HERE / "skeleton.html").read_text(encoding="utf-8")
    slides = "\n".join(re.findall(SECTION, sample_html))
    use = (re.search(r'<body[^>]*\sdata-use="(\w+)"', sample_html) or [None, "both"])[1]
    skel = re.sub(r'(<div class="deck">)[\s\S]*?(</div>)', lambda m: f"{m[1]}\n{slides}\n{m[2]}", skel, count=1)
    return re.sub(r'(<meta name="slaydy-brief" content=")[^"]*', rf"\1format=deck; use={use}", skel, count=1)


# what guides/build.md leaves out of a deck folder, plus what only a repo has
NOT_DECK = {"formats", "stylekit", "styles", "icons", "dist", "examples", "site", "tools", "node_modules"}


def copy_install(t: Path) -> None:
    """The install's own files a deck copies (guides/build.md), into the throwaway deck folder."""
    ignore = set()
    si = HERE / ".skillignore"
    if si.is_file():
        ignore = {ln.strip().strip("/") for ln in si.read_text(encoding="utf-8").splitlines()
                  if ln.strip() and not ln.startswith("#")}
    t.mkdir(parents=True, exist_ok=True)
    for p in HERE.iterdir():
        if p.name.startswith(".") or p.name in NOT_DECK or p.name in ignore:
            continue
        if p.is_dir():
            shutil.copytree(p, t / p.name, ignore=shutil.ignore_patterns("*.md", "*.html", "*.py", "*.sh"),
                            dirs_exist_ok=True)
        elif p.suffix in (".css", ".js"):
            shutil.copy(p, t / p.name)


def pick_slides(sections: list[str], wanted: list[int] | None) -> list[str]:
    if wanted:
        return [sections[i - 1] for i in wanted if 0 < i <= len(sections)]
    cover = next((s for s in sections if "slide--title" in s[:200]), sections[0])
    skip = ("slide--title", "slide--section", "slide--agenda", "slide--end", "slide--blank", "slide--placeholder")
    content = next((s for s in sections if not any(k in s[:200] for k in skip)), None)
    return [cover] + ([content] if content else [])


def mini_deck(deck_html: str, slides: list[str], style: str, ground: str = "both") -> str:
    title, _, fonts = style_info(style)
    # a brand's own style has no token pair: it keeps the deck's theme(s) (BRANDING.md §6b)
    own_pair = (HERE / "styles" / style / "light.css").is_file()
    head, rest = deck_html.split("</head>", 1)
    if fonts:
        head = FONT_LINK.sub("", head)
    head = re.sub(r"<title>[\s\S]*?</title>", f"<title>{html_lib.escape(title)}</title>", head, 1)
    head = re.sub(r'<link[^>]*href="styles/[^"]*"[^>]*>\n?', "", head)   # the deck's own style, if any
    body_open = re.search(r"<body[^>]*>", rest).group(0)
    if own_pair:
        head = re.sub(r'<link[^>]*id="theme"[^>]*>\n?', "", head)
        first = "dark" if ground == "dark" else "light"
        head += f'<link rel="stylesheet" href="themes/{style}-{first}.css" id="theme">\n'
        themes = [f"{style}-light", f"{style}-dark"]
    else:
        themes = (re.search(r'data-themes="([^"]*)"', body_open) or [None, ""])[1].split()
    head += f'{fonts}\n<link rel="stylesheet" href="styles/{style}.css">\n{OPEN_OVERVIEW}'
    attrs = re.sub(r'\s(data-look|data-themes)="[^"]*"', "", body_open[5:-1])
    listed = f' data-themes="{" ".join(themes)}"' if len(themes) > 1 else ""
    body = f'<body{attrs} data-look="{style}"{listed}>'
    light = [re.sub(r'\sdata-theme="[^"]*"', "", s) for s in slides]
    if ground == "dark" and len(themes) > 1 and not own_pair:
        light = [s.replace("<section ", f'<section data-theme="{themes[1]}" ', 1) for s in light]
    if ground != "both":
        themes = themes[:1]
    # the same slides again on the second ground, when there is one
    dark = [s.replace("<section ", f'<section data-theme="{themes[1]}" ', 1) for s in light] if len(themes) > 1 else []
    tail = re.search(r'<script src="[^"]*runtime[^"]*"></script>[\s\S]*', rest).group(0)
    return (f'{head}</head>\n{body}\n<div class="stage">\n<div class="deck">\n'
            + "\n".join(light + dark) + "\n</div>\n</div>\n" + tail)


def build(deck: Path, styles: list[str], wanted: list[int] | None, out: Path | None = None,
          ground: str = "both", sample: bool = False) -> tuple[Path, int]:
    deck_html = deck.read_text(encoding="utf-8")
    dressed = sample and branded()
    if dressed:
        deck_html = in_skeleton(deck_html)
    sections = re.findall(SECTION, deck_html)
    if not sections:
        sys.exit(f"no slides in {deck}")
    slides = pick_slides(sections, wanted)
    rows = []
    thumbs = len(slides) * (2 if ground == "both" else 1)                    # each slide on both grounds
    tall = 40 + -(-thumbs // 4) * 250             # four thumbnails to a row
    for style in styles:
        src = HERE / "styles" / style
        with tempfile.TemporaryDirectory() as tmp:
            # the deck's folder (its custom.*, images, fonts) under this skill's runtime and the style
            t = Path(tmp) / "deck"
            if dressed:
                copy_install(t)
            elif sample:
                shutil.copytree(deck.parent, t, ignore=shutil.ignore_patterns("*.html", "*.png", "*.pdf", "*.md"))
            else:
                shutil.copytree(deck.parent, t, ignore=shutil.ignore_patterns("*.html", "*.png", "*.pdf"))
            for f in ("runtime.js", "runtime.css", "runtime.min.js", "runtime.min.css"):
                if (HERE / f).is_file():
                    shutil.copy(HERE / f, t / f)
            (t / "themes").mkdir(exist_ok=True); (t / "styles").mkdir(exist_ok=True)
            if (src / "light.css").is_file():
                shutil.copy(src / "light.css", t / "themes" / f"{style}-light.css")
                shutil.copy(src / "dark.css", t / "themes" / f"{style}-dark.css")
            shutil.copy(src / "style.css", t / "styles" / f"{style}.css")
            (t / "deck.html").write_text(mini_deck(deck_html, slides, style, ground), encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()):   # its "wrote …" line is noise here
                standalone.build(t / "deck.html", t / "out.html")
            built = (t / "out.html").read_text(encoding="utf-8")
        name, about, _ = style_info(style)
        rows.append(f'<section><h2>{html_lib.escape(name)} <code>{style}</code></h2>'
                    f'<p>{html_lib.escape(about)}</p>'
                    f'<iframe style="height:{tall}px" srcdoc="{html_lib.escape(built, quote=True)}" loading="eager"></iframe></section>')
    page = ("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>Style previews</title><style>"
            ":root{color-scheme:dark}body{margin:0;padding:28px 32px;background:#0b0b0d;color:#ececef;"
            "font:15px/1.45 system-ui,sans-serif}section{margin:0 0 30px}h2{margin:0;font-size:20px}"
            "code{font-size:14px;color:#9a9aa3;margin-left:8px}p{margin:4px 0 10px;max-width:90ch;color:#b6b6bd}"
            "iframe{display:block;width:1600px;border:0;border-radius:10px;background:#0b0b0d}"
            "</style></head><body>\n" + "\n".join(rows) + "\n</body></html>\n")
    out = out or deck.parent / "_preview.html"
    out.write_text(page, encoding="utf-8")
    return out, 80 + len(styles) * (tall + 120)


def find_browser() -> str | None:
    """A Chromium-family browser, found rather than assumed: $SLAYDY_BROWSER, then PATH, then (macOS)
    wherever Spotlight says Chrome is installed. None means the caller renders the page some other way."""
    env = os.environ.get("SLAYDY_BROWSER")
    if env and (shutil.which(env) or Path(env).is_file()):
        return shutil.which(env) or env
    for name in BROWSER_NAMES:
        if shutil.which(name):
            return shutil.which(name)
    if sys.platform == "darwin" and shutil.which("mdfind"):
        found = subprocess.run(["mdfind", "kMDItemCFBundleIdentifier == 'com.google.Chrome'"],
                               capture_output=True, text=True).stdout.split("\n")[0]
        exe = Path(found) / "Contents" / "MacOS" / "Google Chrome" if found else None
        if exe and exe.is_file():
            return str(exe)
    return None


def shoot(url: str, png: Path, width: int, height: int, budget: int, timeout: int) -> bool:
    """One headless screenshot of url. False, with a note of what to capture instead, if no browser is found."""
    browser = find_browser()
    if not browser:
        print(f"no Chromium-family browser found (set SLAYDY_BROWSER to one). Capture {url} "
              f"at {width}x{height} with any browser or screenshot tool, and save it as {png}")
        return False
    with tempfile.TemporaryDirectory() as profile:   # its own profile, so an open browser can't hang it
        subprocess.run([browser, f"--user-data-dir={profile}", "--headless", "--hide-scrollbars",
                        f"--window-size={width},{height}", f"--virtual-time-budget={budget}",
                        f"--screenshot={png}", url],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=timeout)
    return True


def screenshot(page: Path, png: Path, height: int) -> None:
    if shoot(page.resolve().as_uri(), png, 1680, height, 9000, 120):
        print(png)


# what the board asks about each layout; anything else is asked about by its data-title
ASK = {
    "title": ("Cover", "How the deck opens: ground, scale, the meta line."),
    "section": ("Section divider", "Filled, plain, a big numeral, a masthead?"),
    "cards": ("Cards", "Boxes, ruled columns, tiles, outlines or open text?"),
    "compare": ("Compare", "How the argued side is marked."),
    "statement": ("Statement", "The big line, and how emphasis looks in it."),
    "stats": ("Stats", "Figures: dividers, rules, tiles or space?"),
    "bullets": ("List", "Markers and rules between items."),
    "timeline": ("Timeline", "Line, dots, columns or tiles."),
    "number": ("Hero number", "One figure on a ground."),
    "bento": ("Bento", "A mosaic of mixed cells."),
    "table": ("Table", "Heads, rules and the highlighted column."),
    "quote": ("Quote", "Someone's words."),
    "end": ("Close", "The last slide."),
}
CAPTURE = ("<style>html:root{--deck-pad:1}*,*::before,*::after{animation:none!important;transition:none!important}"
           "[data-runtime]:not(.slide__chrome){display:none!important}"
           ".slide.is-active>*:not(.slide__wash){opacity:1!important;transform:none!important}</style>")


def board(folder: Path, styles: list[str], deck: Path) -> None:
    import json
    if not find_browser():
        sys.exit("--board needs a Chromium-family browser to take the pictures: put one on PATH or set SLAYDY_BROWSER")
    deck_html = deck.read_text(encoding="utf-8")
    if branded():
        deck_html = in_skeleton(deck_html)
    slides = re.findall(SECTION, deck_html)
    layouts = []
    for i, sec in enumerate(slides, 1):
        kind = (re.search(r"slide--([\w-]+)", sec) or [None, ""])[1]
        title = (re.search(r'data-title="([^"]*)"', sec) or [None, kind])[1]
        name, ask = ASK.get(kind, (title, ""))
        layouts.append([f"{i:02d}", name, ask])
    (folder / "img").mkdir(parents=True, exist_ok=True)
    meta = []
    for style in styles:
        src = HERE / "styles" / style
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp) / "deck"
            if branded():
                copy_install(t)
            else:
                shutil.copytree(deck.parent, t, ignore=shutil.ignore_patterns("*.html", "*.png", "*.pdf", "*.md"))
            for f in ("runtime.js", "runtime.css", "runtime.min.js", "runtime.min.css"):
                if (HERE / f).is_file():
                    shutil.copy(HERE / f, t / f)
            (t / "themes").mkdir(exist_ok=True); (t / "styles").mkdir(exist_ok=True)
            if (src / "light.css").is_file():
                shutil.copy(src / "light.css", t / "themes" / f"{style}-light.css")
                shutil.copy(src / "dark.css", t / "themes" / f"{style}-dark.css")
            shutil.copy(src / "style.css", t / "styles" / f"{style}.css")
            (t / "deck.html").write_text(mini_deck(deck_html, slides, style, "light").replace(OPEN_OVERVIEW, ""), encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()):
                standalone.build(t / "deck.html", t / "out.html")
            out = t / "out.html"
            out.write_text(out.read_text(encoding="utf-8").replace("</head>", CAPTURE + "</head>", 1), encoding="utf-8")
            for n, _, _ in layouts:
                if not shoot(f"{out.as_uri()}#{int(n)}", folder / "img" / f"{style}-{n}.png", 1280, 720, 4000, 60):
                    break
        md = (src / "style.md").read_text(encoding="utf-8")
        name, about, _ = style_info(style)
        sig = re.search(r"\*\*Signature:\*\*\s*([\s\S]+?)\n\n", md)
        meta.append({"id": style, "name": name, "about": about,
                     "signature": " ".join(sig.group(1).replace("`", "").split()) if sig else ""})
        print(style, flush=True)
    refs = []
    rf = HERE / "styles" / "references.md"
    if rf.is_file():
        for m in re.finditer(r"^- \[([^\]]+)\]\((https://[^)]+)\)\s*\u2014\s*(.+)$", rf.read_text(encoding="utf-8"), re.M):
            refs.append({"id": "ref-" + re.sub(r"[^a-z0-9]+", "-", m.group(1).lower()).strip("-"),
                         "name": m.group(1), "url": m.group(2), "about": m.group(3).strip()})
    js = lambda v: json.dumps(v).replace("<", "\\u003c")
    page = (HERE / "stylekit" / "board.html").read_text(encoding="utf-8")
    page = (page.replace("__STYLES__", js(meta)).replace("__LAYOUTS__", js(layouts)).replace("__REFS__", js(refs))
                .replace("__EXT__", ".png").replace("__TITLE__", "Taste board"))
    (folder / "index.html").write_text(page, encoding="utf-8")
    print(f"{folder / 'index.html'}  ({len(styles)} styles x {len(layouts)} layouts)")


def main(argv: list[str]) -> None:
    png, wanted, names, out, ground, cat, board_dir, sample = None, None, [], None, "both", False, None, None
    it = iter(argv)
    for a in it:
        if a == "--png":
            png = Path(next(it))
        elif a == "--out":
            out = Path(next(it))
        elif a == "--ground":
            ground = next(it)
        elif a == "--sample":
            sample = Path(next(it))
        elif a == "--catalogue":
            cat = True
        elif a == "--board":
            board_dir = Path(next(it))
        elif a == "--slides":
            wanted = [int(x) for x in next(it).split(",") if x.strip()]
        else:
            names.append(a)
    if board_dir:
        return board(board_dir, names or catalogue(), sample or sample_deck())
    if cat:
        deck, styles = sample or sample_deck(), names or catalogue()
        out = out or Path("_catalogue.html")
        wanted = wanted or list(range(1, len(re.findall(r'<section class="slide', deck.read_text(encoding="utf-8"))) + 1))
    elif not names or not names[0].endswith(".html") or ground not in ("light", "dark", "both"):
        sys.exit(__doc__.strip())
    else:
        deck, styles = Path(names[0]), names[1:] or catalogue()[:5]
    unknown = [s for s in styles if not (HERE / "styles" / s / "style.css").is_file()]
    if unknown:
        sys.exit(f"not in the catalogue: {', '.join(unknown)} (styles/INDEX.md lists what is)")
    out, height = build(deck, styles, wanted, out, ground, sample=cat)
    print(f"{out}  ({len(styles)} styles)")
    if png:
        screenshot(out, png, height)


if __name__ == "__main__":
    main(sys.argv[1:])
