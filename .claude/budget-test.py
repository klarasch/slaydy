"""Fill every stock layout to its density budget, once per use, so a browser can show what
overflows. Writes .claude/test/budget-<use>.html (gitignored); open them through the "deck"
dev server (/.claude/test/budget-both.html) and run window.slaydy.audit() or look for
data-overflow. The budgets come from standalone.py, so a change there is tested here.

    python3 .claude/budget-test.py [theme]
"""
import itertools, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import standalone as S  # noqa: E402

# business prose, a little longer than average (~6.3 letters a word), so a pass here holds for real copy
VOCAB = ("platform the revenue for customers and onboarding grew quarterly in forecast our reliability "
         "migration to retention a pipeline engineering of security throughput adoption with regional "
         "analysis pricing strategy partners delivery").split()
_w = itertools.cycle(VOCAB)


def words(n):
    return " ".join(next(_w) for _ in range(n)).capitalize() + "."


def chars(n):
    return "12,345,678"[:n]


def deck(use, B, theme):
    h = B["headline"]
    s = []
    add = s.append
    add(f'<section class="slide slide--title" data-bare data-title="title"><p class="eyebrow">{words(6)}</p>'
        f'<h1 class="display">{words(h["title"])}</h1><div class="meta"><span>Author name</span><span>March 2027</span>'
        f'<span>Confidential</span></div></section>')
    add(f'<section class="slide slide--section" data-bare data-title="section"><p class="index">02</p>'
        f'<p class="eyebrow">Section</p><h2 class="display">{words(h["section"])}</h2></section>')
    add(f'<section class="slide slide--statement" data-title="statement"><p class="eyebrow">{words(3)}</p>'
        f'<h2 class="display">{words(h["statement"])}</h2><p class="lead">{words(B["lead"])}</p></section>')
    n, w = B["bullets"]
    add(f'<section class="slide slide--bullets" data-title="bullets"><div class="stack stack--sm"><p class="eyebrow">'
        f'{words(3)}</p><h2 class="h1">{words(h["bullets"])}</h2></div><ul>'
        + "".join(f"<li>{words(w)}</li>" for _ in range(n)) + "</ul></section>")
    n, w = B["agenda"]
    add('<section class="slide slide--agenda" data-title="agenda"><h2 class="h1">Agenda</h2><ol>'
        + "".join(f'<li><span class="t">{words(w)}</span><span class="n">{i:02}</span></li>' for i in range(1, n + 1))
        + "</ol></section>")
    t, w = B["card"]
    add(f'<section class="slide slide--cards" data-title="cards"><div class="stack stack--sm"><p class="eyebrow">{words(3)}'
        f'</p><h2 class="h1">{words(B["h1"] or 8)}</h2></div><div class="cards">'
        + "".join(f'<article class="card"><p class="num">0{i}</p><h3 class="h3">{words(t)}</h3><p class="body">{words(w)}</p></article>'
                  for i in range(1, 4)) + "</div></section>")
    t, w = B["cell"]
    cells = [f'<article class="cell cell--wide"><h3 class="h3">{words(t)}</h3><p class="body">{words(w)}</p></article>',
             f'<article class="cell"><p class="stat__num">{chars(6)}</p><p class="body">{words(w)}</p></article>'] + \
            [f'<article class="cell{" cell--accent" if i == 2 else ""}"><h3 class="h3">{words(t)}</h3><p class="body">{words(w)}</p></article>' for i in range(3)]
    add(f'<section class="slide slide--bento" data-title="bento"><div class="stack stack--sm"><p class="eyebrow">{words(3)}'
        f'</p><h2 class="h1">{words(B["h1"] or 8)}</h2></div><div class="bento">' + "".join(cells) + "</div></section>")
    c, w = B["stat"]
    add(f'<section class="slide slide--stats" data-title="stats"><div class="stack stack--sm"><p class="eyebrow">{words(3)}'
        f'</p><h2 class="h1">{words(B["h1"] or 8)}</h2></div><div class="stats">'
        + "".join(f'<div class="stat"><p class="stat__num">{chars(c)}</p><p class="body">{words(w)}</p></div>' for _ in range(3))
        + "</div></section>")
    add(f'<section class="slide slide--number" data-title="number"><p class="eyebrow">{words(3)}</p>'
        f'<p class="stat__num">{chars(B["number"])}</p><p class="lead">{words(B["lead"])}</p></section>')
    t, n, w = B["compare"]
    col = lambda acc: (f'<article class="col{" col--accent" if acc else ""}"><h3 class="h3">{words(t)}</h3><ul>'
                       + "".join(f"<li>{words(w)}</li>" for _ in range(n)) + "</ul></article>")
    add(f'<section class="slide slide--compare" data-title="compare"><div class="stack stack--sm"><p class="eyebrow">{words(3)}'
        f'</p><h2 class="h1">{words(B["h1"] or 8)}</h2></div><div class="compare">{col(0)}{col(1)}</div></section>')
    c, r, w, hw = B["table"]
    add(f'<section class="slide slide--table" data-title="table"><div class="stack stack--sm"><p class="eyebrow">{words(3)}'
        f'</p><h2 class="h1">{words(B["h1"] or 8)}</h2></div><table data-key="2"><thead><tr>'
        + "".join(f"<th>{words(hw)}</th>" for _ in range(c)) + "</tr></thead><tbody>"
        + "".join("<tr>" + "".join(f"<td>{words(w)}</td>" for _ in range(c)) + "</tr>" for _ in range(r))
        + "</tbody></table></section>")
    lo, hi, cw, t, w = B["timeline"]
    add(f'<section class="slide slide--timeline" data-title="timeline"><div class="stack stack--sm"><p class="eyebrow">{words(3)}'
        f'</p><h2 class="h1">{words(B["h1"] or 8)}</h2></div><div class="timeline">'
        + "".join(f'<div class="step"><p class="caption">{words(cw)}</p><h3 class="h3">{words(t)}</h3><p class="body">{words(w)}</p></div>'
                  for _ in range(hi)) + "</div></section>")
    for k in ("callout", "callout-full"):
        n, w = B[k]
        pins = "".join(f'<i class="pin" style="left:{10 + i * 14}%;top:{20 + i * 9}%"></i>' for i in range(n))
        notes = '<ol class="callout__notes">' + "".join(f"<li>{words(w)}</li>" for _ in range(n)) + "</ol>"
        if k == "callout":
            add(f'<section class="slide slide--callout" data-title="callout"><figure class="media callout__media">{pins}</figure>'
                f'<div class="callout__body"><p class="eyebrow">{words(3)}</p><h2 class="h2">{words(h[k])}</h2>{notes}</div></section>')
        else:
            add(f'<section class="slide slide--callout-full" data-bare data-title="callout-full"><figure class="media callout__media">{pins}</figure>'
                f'<div class="callout__box"><h3 class="h3">{words(h[k])}</h3>{notes}</div></section>')
    half = B["split"] // 2
    add(f'<section class="slide slide--split" data-title="split"><figure class="media split__media"></figure><div class="split__body">'
        f'<p class="eyebrow">{words(3)}</p><h2 class="h1">{words(h["split"])}</h2><p class="body">{words(half)}</p>'
        f'<p class="body">{words(B["split"] - half)}</p></div></section>')
    q, aw = B["quote"]
    add(f'<section class="slide slide--quote" data-title="quote"><blockquote class="serif">{words(q)}</blockquote>'
        f'<figcaption><span class="caption">{words(aw)}</span></figcaption></section>')
    add(f'<section class="slide slide--full" data-title="full"><figure class="media bleed"></figure><div class="overlay">'
        f'<p class="eyebrow">{words(3)}</p><h2 class="h1">{words(h["full"])}</h2><p class="lead">{words(B["lead"])}</p></div></section>')
    add(f'<section class="slide slide--gallery" data-title="gallery"><h2 class="h1">{words(h["gallery"])}</h2><div class="gallery">'
        + '<figure class="media"><figcaption>' + words(10) + '</figcaption></figure>' * 1
        + '<figure class="media"></figure><figure class="media"></figure></div></section>')
    l, c = B["code"]
    line = ("const throughput = pipeline.map(run => score(run.metrics));" * 2)[:c]
    add(f'<section class="slide slide--code" data-title="code"><h2 class="h2">{words(6)}</h2><pre data-lang="js" data-label="app.js">'
        + "\n".join(line for _ in range(l)) + "</pre></section>")
    add(f'<section class="slide slide--end" data-bare data-title="end"><h2 class="display">{words(h["end"])}</h2>'
        f'<p class="lead">{words(B["lead"])}</p></section>')
    attr = "" if use == "legacy" else f' data-use="{use}"'
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>budget {use}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=Inter:wght@400;500;600&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../runtime.css"><link rel="stylesheet" href="../../themes/{theme}.css" id="theme"></head>
<body data-deck-label="Budget {use}"{attr}><div class="stage"><div class="deck">
{chr(10).join(s)}
</div></div><script src="../../runtime.js"></script></body></html>"""


if __name__ == "__main__":
    theme = sys.argv[1] if len(sys.argv) > 1 else "midnight"
    out = ROOT / ".claude" / "test"
    out.mkdir(parents=True, exist_ok=True)
    for use, B in S.BUDGETS.items():
        (out / f"budget-{use}.html").write_text(deck(use, B, theme), encoding="utf-8")
        print(out / f"budget-{use}.html")
