// Paste into (or eval in) any page of the "deck" dev server after `python3 .claude/budget-test.py`.
// Loads each budget deck in an iframe and reports, per layout, how many px its content runs past
// the bottom padding (negative = room to spare), plus the smallest text the audit found.
//   await runBudget(["presented", "both", "read"])
window.runBudget = async (uses = ["legacy", "presented", "both", "read"]) => {
  const out = {};
  for (const u of uses) {
    const f = document.createElement("iframe");
    f.style.cssText = "width:1280px;height:720px;position:fixed;left:0;top:0;opacity:0";
    f.src = `/.claude/test/budget-${u}.html?${Date.now()}`;
    document.body.append(f);
    await new Promise(r => (f.onload = r));
    await f.contentWindow.document.fonts.ready;
    await new Promise(r => setTimeout(r, 1200));
    const W = f.contentWindow, d = W.document;
    d.body.classList.add("is-overview");
    const res = [];
    for (const s of d.querySelectorAll(".slide")) {
      const sr = s.getBoundingClientRect(), k = sr.width / s.offsetWidth;
      const limH = s.clientHeight - parseFloat(W.getComputedStyle(s).paddingBottom);
      let worst = -999;
      for (const c of s.querySelectorAll("*")) {
        if (c.closest(".slide__chrome,.slide__overflow-badge,.media-hover,aside,.media.bleed,.split__media,.callout__media,.callout__box")) continue;
        if (W.getComputedStyle(c).position === "absolute") continue;
        worst = Math.max(worst, (c.getBoundingClientRect().bottom - sr.top) / k - limH);
      }
      // the floating notes box of callout-full: measure it against the slide's own height
      const box = s.querySelector(".callout__box");
      if (box) worst = Math.max(worst, box.scrollHeight - box.clientHeight);
      res.push([...s.classList].find(c => c.startsWith("slide--")).slice(7) + ":" + Math.round(worst));
    }
    const a = W.slaydy.audit({ log: false });
    out[u] = res.join(" ") + " | min " + Math.min(...a.map(r => r.minPx));
    f.remove();
  }
  return out;
};
