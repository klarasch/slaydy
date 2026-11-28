#!/usr/bin/env python3
"""Preview one deck in several catalogue styles, side by side (SKILL.md §4, "Show me 5 previews").

Usage:  python3 preview.py <deck folder>/deck.html [style ...] [--slides 1,4] [--png sheet.png]
        python3 preview.py --catalogue [style ...] [--ground light|dark|both] [--out page.html] [--png sheet.png]

Takes the deck's cover and one content slide (the first slide that is neither the cover, a
divider nor the agenda, or the two numbers given with --slides) and renders them in each style
named, light and dark: one row per style, four thumbnails to a row. Styles default to the first
five in styles/INDEX.md.

Writes `_preview.html` beside the deck: one self-contained page (every style built as its own
single-file mini-deck and embedded with srcdoc), so it opens from disk, publishes as an
artifact, and screenshots without a server. --png also screenshots it with a local Chrome.

The deck itself is never touched. The page is throwaway: delete it once the look is chosen.

--catalogue is for curating the catalogue rather than choosing a look: it renders
styles/sample.html (one of every treated layout) in every style, or the ones named, and writes
`_catalogue.html` in the current folder (or --out). --ground keeps one ground, which halves
the page.
"""
from __future__ import annotations
import contextlib, html as html_lib, io, re, shutil, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import standalone  # noqa: E402  (the same builder as every deck's single file)

FONT_LINK = re.compile(r'<link[^>]+href="https://fonts\.googleapis\.com/css2[^"]*"[^>]*>\n?')
CHROME = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          "google-chrome", "chromium", "chromium-browser"]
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
        head += f'<link rel="stylesheet" href="themes/{style}-light.css" id="theme">\n'
        themes = [f"{style}-light", f"{style}-dark"]
    else:
        themes = (re.search(r'data-themes="([^"]*)"', body_open) or [None, ""])[1].split()
    head += f'{fonts}\n<link rel="stylesheet" href="styles/{style}.css">\n{OPEN_OVERVIEW}'
    attrs = re.sub(r'\s(data-look|data-themes)="[^"]*"', "", body_open[5:-1])
    listed = f' data-themes="{" ".join(themes)}"' if len(themes) > 1 else ""
    body = f'<body{attrs} data-look="{style}"{listed}>'
    light = [re.sub(r'\sdata-theme="[^"]*"', "", s) for s in slides]
    if ground == "dark" and len(themes) > 1:
        light = [s.replace("<section ", f'<section data-theme="{themes[1]}" ', 1) for s in light]
    if ground != "both":
        themes = themes[:1]
    # the same slides again on the second ground, when there is one
    dark = [s.replace("<section ", f'<section data-theme="{themes[1]}" ', 1) for s in light] if len(themes) > 1 else []
    tail = re.search(r'<script src="[^"]*runtime[^"]*"></script>[\s\S]*', rest).group(0)
    return (f'{head}</head>\n{body}\n<div class="stage">\n<div class="deck">\n'
            + "\n".join(light + dark) + "\n</div>\n</div>\n" + tail)


def build(deck: Path, styles: list[str], wanted: list[int] | None, out: Path | None = None,
          ground: str = "both") -> tuple[Path, int]:
    deck_html = deck.read_text(encoding="utf-8")
    sections = re.findall(r'<section class="slide[\s\S]*?</section>', deck_html)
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


def screenshot(page: Path, png: Path, height: int) -> None:
    chrome = next((c for c in CHROME if shutil.which(c) or Path(c).is_file()), None)
    if not chrome:
        print("no Chrome found: open _preview.html and screenshot it, or publish it")
        return
    with tempfile.TemporaryDirectory() as profile:   # its own profile, so an open Chrome can't hang it
        subprocess.run([chrome, f"--user-data-dir={profile}", "--headless", "--hide-scrollbars",
                        f"--window-size=1680,{height}", "--virtual-time-budget=9000",
                        f"--screenshot={png}", page.resolve().as_uri()],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
    print(png)


def main(argv: list[str]) -> None:
    png, wanted, names, out, ground, cat = None, None, [], None, "both", False
    it = iter(argv)
    for a in it:
        if a == "--png":
            png = Path(next(it))
        elif a == "--out":
            out = Path(next(it))
        elif a == "--ground":
            ground = next(it)
        elif a == "--catalogue":
            cat = True
        elif a == "--slides":
            wanted = [int(x) for x in next(it).split(",") if x.strip()]
        else:
            names.append(a)
    if cat:
        deck, styles = HERE / "styles" / "sample.html", names or catalogue()
        out = out or Path("_catalogue.html")
        wanted = wanted or list(range(1, len(re.findall(r'<section class="slide', deck.read_text(encoding="utf-8"))) + 1))
    elif not names or not names[0].endswith(".html") or ground not in ("light", "dark", "both"):
        sys.exit(__doc__.strip())
    else:
        deck, styles = Path(names[0]), names[1:] or catalogue()[:5]
    unknown = [s for s in styles if not (HERE / "styles" / s / "style.css").is_file()]
    if unknown:
        sys.exit(f"not in the catalogue: {', '.join(unknown)} (styles/INDEX.md lists what is)")
    out, height = build(deck, styles, wanted, out, ground)
    print(f"{out}  ({len(styles)} styles)")
    if png:
        screenshot(out, png, height)


if __name__ == "__main__":
    main(sys.argv[1:])
