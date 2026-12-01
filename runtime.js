/* =========================================================================
   slaydy — runtime.js
   Fixed asset. Ships with the skill. Never regenerated per-deck.

   UPSTREAM-OWNED. Every update replaces this file whole, and an edit here
   is skipped by take-update.sh from then on (UPDATING.md §1). Your change
   almost certainly belongs elsewhere: a theme or custom.css for style,
   custom.js with the slaydy:* events and window.slaydy for behaviour,
   options.declare() for a data-* attribute, themes/<brand>.md for what the
   model does. If none of those can express it, report the gap upstream.

   Responsibilities:
     · fit a fixed 1280×720 canvas to any viewport
     · keyboard / click navigation + hash routing
     · overview (table of contents)
     · edit mode: contenteditable text, image slots, pasted stickers,
       request-change popover, speaker-notes drawer, add-slide picker,
       undo/redo, autosave
     · save: writes deck.html + images/ back to the folder via the File System
       Access API (no base64), falling back to an inlined standalone download
     · print → PDF
   ========================================================================= */
(() => {
  "use strict";

  const W = 1280, H = 720;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* -------------------------------------------------- artifact page shell */
  // A deck published as a Claude artifact can't set <html> or <body> attributes
  // (the host wraps the page in its own skeleton), so standalone.py --artifact
  // moves them into <script type="application/json" id="slaydy-shell"> and this
  // puts them back before anything reads them. Without the element: no-op.
  const shellEl = document.getElementById("slaydy-shell");
  if (shellEl) {
    try {
      const sh = JSON.parse(shellEl.textContent);
      for (const [k, v] of Object.entries(sh.html || {})) document.documentElement.setAttribute(k, v);
      for (const [k, v] of Object.entries(sh.body || {})) document.body.setAttribute(k, v);
    } catch (err) { console.warn("[slaydy] unreadable artifact shell", err); }
  }

  /* ------------------------------------------------------- custom content
     A deck may carry content the runtime does not own: an inline SVG
     diagram, an interactive widget, a slide deliberately off-brand because
     its author asked for that. It lives under [data-custom], whose value
     names it and namespaces whatever CSS the deck writes for it.

     The runtime's half of the contract is this pair of helpers. Inside
     [data-custom] it never decorates, edits, highlights, steps, drags or
     navigates — it only carries the markup and hands the keyboard over.
     Because everything a deck authors stays scoped to that subtree, a
     runtime upgrade has nothing of the deck's to collide with; that, not
     good manners, is what makes hand-written CSS and JS safe here. */
  const inCustom = el => !!el?.closest?.("[data-custom]");
  const outside = els => els.filter(el => !inCustom(el));
  // a document loaded via srcdoc (Claude's artifact preview, some embeds)
  // resolves "#n" against the parent frame's URL while document.URL stays
  // "about:srcdoc" — Chrome then rejects the state object as cross-origin.
  // Hash routing is a nicety there, not a requirement, so just skip it.
  function replaceHash(hash) {
    try { history.replaceState(null, "", hash); } catch {}
  }

  /* ------------------------------------------------------ markup repair */
  // the runtime is the fixed asset; generated markup varies. Silently fix
  // the two fatal authoring mistakes: slides written straight into <body>
  // without the .stage/.deck wrappers, and a theme <link> placed before
  // runtime.css (which would let the runtime's token defaults override the
  // brand). Both repairs persist through a download.
  (() => {
    if (!$(".deck")) {
      const strays = $$("body > section.slide");
      if (strays.length) {
        const stage = document.createElement("div");
        stage.className = "stage";
        const d = document.createElement("div");
        d.className = "deck";
        stage.append(d);
        document.body.prepend(stage);
        strays.forEach(s => d.append(s));
      }
    }
    const theme = $("link#theme");
    const rt = $$('link[rel="stylesheet"]').find(l => /runtime(\.min)?\.css$/.test(l.getAttribute("href") || ""));
    if (theme && rt && theme.compareDocumentPosition(rt) & Node.DOCUMENT_POSITION_FOLLOWING) {
      rt.after(theme);
    }
  })();

  const deck = $(".deck");
  if (!deck) return console.warn("[slaydy] no .deck found");
  let slides = $$(".slide", deck);
  let index = 0;
  let step = 0;                       // current reveal step on the active slide
  let booted = false;
  let editing = false;
  let overviewOpen = false;
  let notesOpen = false;
  const pending = new Map();          // "images/x.png" -> Blob
  let lastSlot = null;                // last clicked image slot
  let selectedSticker = null;
  let selectedPin = null;             // selected callout pin
  let mainChan = null;                // BroadcastChannel, main window only
  const countOriginal = new WeakMap(); // el -> pristine text, for data-animate="count"
  const TX_MS = 450;                  // slide transition duration, keep in sync with CSS --tx-dur
  let txGen = 0;                      // bumped per show(); guards stale rAF callbacks from rapid nav
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  // shortcut labels: handlers already accept ⌘ or Ctrl (metaKey || ctrlKey) —
  // this only makes what we DISPLAY match the visitor's keyboard
  const IS_MAC = /Mac|iP(hone|ad|od)/.test(navigator.platform);
  const KEY = IS_MAC
    ? { cmd: "⌘", alt: "⌥", shift: "⇧", del: "⌫" }
    : { cmd: "Ctrl+", alt: "Alt+", shift: "Shift+", del: "Del" };

  /* ---------------------------------------------------------------- setup */
  function decorate() {
    // A single file carries the runtime's CSS at the end of <body>, after the deck's own
    // <style data-deck> in <head>, so a deck rule of equal specificity would lose there and
    // win in the folder deck. Repeat it last; data-gen keeps the copy out of every save.
    if (document.documentElement.hasAttribute("data-standalone") && !document.querySelector('style[data-gen="deck-css"]')) {
      document.querySelectorAll("style[data-deck]").forEach(s => {      // in <body> too, for an artifact page
        const late = document.createElement("style");
        late.dataset.gen = "deck-css";
        late.textContent = s.textContent;
        document.body.append(late);
      });
    }
    slides = $$(".slide", deck);
    slides.forEach((s, i) => {
      if (!$(".slide__wash", s)) {
        const wash = document.createElement("div");
        wash.className = "slide__wash";
        wash.dataset.gen = "";
        s.prepend(wash);
      }
      let chrome = $(".slide__chrome", s);
      if (!chrome) {
        chrome = document.createElement("div");
        chrome.className = "slide__chrome";
        chrome.dataset.gen = "";
        s.append(chrome);
      }
      chrome.innerHTML = "";
      const left = document.createElement("span");
      left.className = "slide__label";
      const logo = document.body.dataset.logo;
      if (logo) {
        left.innerHTML = `<img class="slide__logo" src="${escapeHtml(logo)}" alt="${escapeHtml(document.body.dataset.deckLabel || document.title)}">`;
      } else {
        left.textContent = document.body.dataset.deckLabel || document.title;
      }
      const right = document.createElement("span");
      right.className = "slide__num";
      right.textContent = String(i + 1).padStart(2, "0");
      chrome.append(left, right);

      outside($$(".media", s)).forEach(m => {
        if (!$("img", m)) m.dataset.empty = "";
        else delete m.dataset.empty;
        if (!$(".media-hover", m)) {
          const ov = document.createElement("div");
          ov.className = "media-hover";
          ov.dataset.gen = "";
          ov.innerHTML = `<span><svg class="icon"><use href="#i-image"/></svg>Replace image</span>` +
            `<span class="media-hover__crop"></span>` +
            (m.classList.contains("callout__media")
              ? `<span class="media-hover__hint">Double-click to add a pin, drag pins to move</span>` : "");
          m.append(ov);
          updateCropChip(m);
        }
      });

      ensureNoteChip(s);
      ensureOverflowBadge(s);
      outside($$(".sticker", s)).forEach(ensureStickerHandles);
      if (s.classList.contains("slide--placeholder")) ensurePlaceholderNote(s);
      if (s.classList.contains("slide--code")) outside($$("pre", s)).forEach(highlight);
      outside($$("figure.chart", s)).forEach(renderChart);
      renderContinue(s, i);
      outside($$(".meta", s)).forEach(ensureSeparators);
      ensureListMarkers(s);
    });
    markRevealSteps();
  }

  /* ---------------------------------------------------------------- charts */
  // <figure class="chart" data-chart="column|bar|line"> holding a plain <table>: the table is the
  // data and the only thing saved; the SVG is drawn from it here (data-gen, never saved) and
  // redrawn when edit mode closes, so editing a cell edits the chart. First column: the labels.
  // Every other column: a series (column and bar use the first). data-key="N" picks the row
  // (column, bar) or series (line) to draw in the accent; the rest go quiet. data-unit is
  // appended to the value labels. Sizes are slide px, so the text follows the type scale.
  const chartNum = t => parseFloat(String(t).replace(/[^\d.\-]/g, ""));
  function renderChart(fig) {
    const table = $("table", fig);
    for (const old of $$(":scope > svg.chart__svg", fig)) old.parentNode.removeChild(old);
    if (!table) return;
    const rows = $$("tbody tr", table).map(tr => [...tr.children].map(c => c.textContent.trim()));
    const heads = [...($("thead tr", table)?.children || [])].map(c => c.textContent.trim());
    if (!rows.length) return;
    const kind = fig.dataset.chart || "column";
    const unit = fig.dataset.unit || "";
    const key = parseInt(fig.dataset.key, 10) || 0;
    const cap = $(":scope > figcaption", fig);
    const W = fig.clientWidth || 800;
    const H = Math.max(160, fig.clientHeight - (cap ? cap.offsetHeight + 12 : 0)) || 400;
    const lab = parseFloat(getComputedStyle(fig).getPropertyValue("--t-label")) || 16;
    const val = Math.round(lab * 1.15);
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "chart__svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    svg.setAttribute("aria-hidden", "true");
    svg.dataset.gen = "";
    const el = (tag, attrs, text) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (text != null) n.textContent = text;
      svg.append(n);
      return n;
    };
    // a cell that already says how to read it ("$4.2M", "12 days") is shown as written
    const label = (v, raw) => raw && /[^\d.,\-\s]/.test(raw) ? raw
      : (Number.isInteger(v) ? v.toLocaleString() : v.toLocaleString(undefined, { maximumFractionDigits: 1 })) + unit;
    if (kind === "line") {
      const series = heads.length > 1 ? heads.slice(1) : rows[0].slice(1).map((_, i) => `Series ${i + 1}`);
      const vals = series.map((_, j) => rows.map(r => chartNum(r[j + 1])));
      const all = vals.flat().filter(Number.isFinite);
      // three or four round steps: 0, 200, 400, 600, never 173.3
      const raw = (Math.max(...all) - Math.min(0, ...all)) / 3 || 1, mag = 10 ** Math.floor(Math.log10(raw));
      const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(v => v >= raw);
      const lo = Math.floor(Math.min(0, ...all) / step) * step, hi = Math.ceil(Math.max(...all) / step) * step || step;
      const ticks = Math.round((hi - lo) / step);
      const endW = Math.min(280, W * .26), padL = lab * 3.4, padB = lab * 2.2, padT = val;
      const x = i => padL + (rows.length === 1 ? 0 : i * (W - padL - endW) / (rows.length - 1));
      const y = v => padT + (H - padT - padB) * (1 - (v - lo) / (hi - lo));
      for (let g = 0; g <= ticks; g++) {
        const v = lo + step * g, yy = y(v);
        el("line", { x1: padL, x2: W - endW, y1: yy, y2: yy, class: "chart__grid" });
        el("text", { x: padL - lab * .6, y: yy, class: "chart__tick", "text-anchor": "end", "dominant-baseline": "middle" },
          label(Math.round(v * 100) / 100));
      }
      // as many category labels as fit without touching: every nth, always the last
      const gap = rows.length > 1 ? (W - padL - endW) / (rows.length - 1) : W;
      const widest = Math.max(...rows.map(r => r[0].length)) * lab * .62 + lab;
      const every = Math.max(1, Math.ceil(widest / gap));
      rows.forEach((r, i) => {
        if (i % every && i !== rows.length - 1) return;
        if (i !== rows.length - 1 && rows.length - 1 - i < every && i % every === 0 && i) return;   // would crowd the last
        el("text", { x: x(i), y: H - lab * .4, class: "chart__cat", "text-anchor": "middle" }, r[0]);
      });
      const hot = key ? key - 1 : 0;
      const order = series.map((_, j) => j).sort((a, b) => (a === hot) - (b === hot));   // the accent on top
      const ends = [];
      for (const j of order) {
        const pts = vals[j].map((v, i) => Number.isFinite(v) ? `${x(i)},${y(v)}` : null).filter(Boolean);
        el("polyline", { points: pts.join(" "), class: "chart__line" + (j === hot ? " is-key" : "") });
        const last = vals[j].length - 1;
        if (j === hot) el("circle", { cx: x(last), cy: y(vals[j][last]), r: 6, class: "chart__dot is-key" });
        ends.push({ j, y: y(vals[j][last]), text: `${series.length > 1 ? series[j] + " " : ""}${label(vals[j][last], rows[last][j + 1])}` });
      }
      // end labels, nudged apart so two series that finish close together don't overprint
      ends.sort((a, b) => a.y - b.y).forEach((e, i, a) => { if (i && e.y - a[i - 1].y < val * 1.25) e.y = a[i - 1].y + val * 1.25; });
      for (const e of ends) {
        el("text", { x: W - endW + lab * .8, y: e.y, class: "chart__end" + (e.j === hot ? " is-key" : ""), "dominant-baseline": "middle" }, e.text);
      }
    } else if (kind === "bar") {
      const vs = rows.map(r => chartNum(r[1])), hi = Math.max(0, ...vs.filter(Number.isFinite)) || 1;
      const padL = Math.min(W * .36, Math.max(...rows.map(r => r[0].length)) * lab * .56 + lab), padR = val * 4.5;
      // few bars stay a group: thicker bars, gaps half a bar, the group centred
      const bar = Math.min(H / rows.length * .62, lab * 3.2), band = Math.min(H / rows.length, bar * 1.5);
      const top = (H - band * rows.length) / 2;
      rows.forEach((r, i) => {
        const cy = top + band * i + band / 2, w = Math.max(2, (W - padL - padR) * (vs[i] || 0) / hi), on = !key || key === i + 1;
        el("text", { x: padL - lab * .7, y: cy, class: "chart__cat", "text-anchor": "end", "dominant-baseline": "middle" }, r[0]);
        el("rect", { x: padL, y: cy - bar / 2, width: w, height: bar, rx: Math.min(6, bar / 4), class: "chart__bar" + (on ? " is-key" : "") });
        el("text", { x: padL + w + lab * .6, y: cy, class: "chart__val" + (on ? " is-key" : ""), "dominant-baseline": "middle" }, label(vs[i], r[1]));
      });
    } else {
      const vs = rows.map(r => chartNum(r[1])), hi = Math.max(0, ...vs.filter(Number.isFinite)) || 1;
      const padB = lab * 2.2, padT = val * 1.8, bar = Math.min(W / rows.length * .64, 160), band = Math.min(W / rows.length, bar * 1.6);
      const left = (W - band * rows.length) / 2;
      el("line", { x1: left, x2: W - left, y1: H - padB, y2: H - padB, class: "chart__base" });
      rows.forEach((r, i) => {
        const cx = left + band * i + band / 2, h = Math.max(2, (H - padB - padT) * (vs[i] || 0) / hi), on = !key || key === i + 1;
        el("rect", { x: cx - bar / 2, y: H - padB - h, width: bar, height: h, rx: Math.min(8, bar / 6), class: "chart__bar" + (on ? " is-key" : "") });
        el("text", { x: cx, y: H - padB - h - val * .5, class: "chart__val" + (on ? " is-key" : ""), "text-anchor": "middle" }, label(vs[i], r[1]));
        el("text", { x: cx, y: H - lab * .4, class: "chart__cat", "text-anchor": "middle" }, r[0]);
      });
    }
    fig.prepend(svg);
  }

  /* ------------------------------------------------------- meta separators */
  // Separators between meta items are RENDERED, never authored: a model that
  // types its own divider reaches for "·" every time, and a deck whose cover
  // reads "Name · Date" announces where it came from. So the markup is bare
  // spans, and the runtime puts a separator between them — an em dash by
  // default, a theme's --sep glyph, a custom string, or a sprite icon.
  const LEGACY_SEP = /^[·•‧∙‒–—―|\/\\*+~-]$/;   // authored dividers, swept up on load
  function ensureSeparators(m) {
    $$(".meta__sep", m).forEach(n => n.remove());
    $$(":scope > span", m).forEach(sp => {
      if (LEGACY_SEP.test(sp.textContent.trim())) sp.remove();
    });
    const custom = m.closest("[data-sep-text]");
    if (custom) m.style.setProperty("--sep", JSON.stringify(custom.dataset.sepText));
    else m.style.removeProperty("--sep");
    const mode = m.closest("[data-sep]")?.dataset.sep;
    if (mode === "none") return;
    const icon = m.closest("[data-sep-icon]")?.dataset.sepIcon;
    const items = $$(":scope > span", m);
    items.slice(1).forEach(sp => {
      const sep = document.createElement("i");
      sep.className = "meta__sep";
      sep.dataset.gen = "";
      sep.setAttribute("aria-hidden", "true");
      if (icon) sep.innerHTML = `<svg class="glyph"><use href="#i-${escapeHtml(icon)}"/></svg>`;
      sp.before(sep);
    });
  }

  /* ----------------------------------------------------------- list markers */
  // Markers are a token, not a layout decision: the bullets list and the
  // compare columns read the same --marker recipe, so one data-list harmonises
  // them (each keeps its own default when nothing is set). data-list-text
  // supplies any glyph, data-list-icon a sprite icon — both on <body> for the
  // whole deck or on a single slide, like data-list itself.
  const LIST_SELECTOR = ".slide--bullets li, .slide--compare .col li";
  function ensureListMarkers(s) {
    const items = outside($$(LIST_SELECTOR, s));
    if (!items.length) return;
    const text = s.closest("[data-list-text]")?.dataset.listText;   // closest() reaches <body>
    if (text) {
      s.style.setProperty("--marker", JSON.stringify(text));
      s.style.setProperty("--marker-w", "auto");
      s.style.setProperty("--marker-h", "auto");
      s.style.setProperty("--marker-bg", "none");
    } else {
      ["--marker", "--marker-w", "--marker-h", "--marker-bg"].forEach(v => s.style.removeProperty(v));
    }
    const icon = s.closest("[data-list-icon]")?.dataset.listIcon;
    items.forEach(li => {
      $$(":scope > .glyph[data-gen]", li).forEach(g => g.remove());
      if (!icon || $(":scope > .glyph", li)) return;              // an authored glyph wins
      li.insertAdjacentHTML("afterbegin",
        `<svg class="glyph" data-gen><use href="#i-${escapeHtml(icon)}"/></svg>`);
    });
  }

  function ensurePlaceholderNote(s) {
    let ph = $(".slide__placeholder-note", s);
    if (!ph) {
      ph = document.createElement("div");
      ph.className = "slide__placeholder-note";
      ph.dataset.gen = "";
      ph.innerHTML = `<svg class="icon"><use href="#i-spark"/></svg><span></span>`;
      ph.onclick = () => { if (editing && s === slides[index]) openPopover("note", ph); };
      s.append(ph);
    }
    const has = !!s.dataset.note;
    ph.classList.toggle("has-note", has);
    $("span", ph).textContent = has ? s.dataset.note : "Click to describe this slide";
  }

  function ensureNoteChip(s) {
    let chip = $(".badge.req", s);
    if (s.dataset.note) {
      if (!chip) {
        chip = document.createElement("div");
        chip.className = "badge req";
        chip.dataset.gen = "";
        chip.innerHTML = `<svg class="icon"><use href="#i-spark"/></svg><span></span>`;
        s.append(chip);
      }
      $("span", chip).textContent = s.dataset.note;
    } else if (chip) {
      chip.remove();
    }
  }

  function ensureOverflowBadge(s) {
    if ($(".slide__overflow-badge", s)) return;
    const b = document.createElement("div");
    b.className = "slide__overflow-badge";
    b.dataset.gen = "";
    b.innerHTML = `<svg class="icon"><use href="#i-warn"/></svg><span>Too much text — trim or split</span>`;
    s.append(b);
  }

  function ensureStickerHandles(el) {
    const want = [...["nw", "ne", "sw", "se"], "rot", ...(el.classList.contains("sticker--text") ? ["move"] : [])];
    want.forEach(c => {
      if ($(`.handle[data-c="${c}"]`, el)) return;
      const i = document.createElement("i");
      i.className = "handle" + (c === "move" ? " handle--grip" : c === "rot" ? " handle--rot" : "");
      i.dataset.gen = "";
      i.dataset.c = c;
      el.append(i);
    });
  }

  // --deck-pad is read once (and again on theme swap) rather than per fit():
  // fit() runs un-debounced on every resize event, and a getComputedStyle
  // right after fit()'s own :root writes forces a full-document style recalc
  let deckPad = 0.94;
  function readDeckPad() {
    const t = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--deck-pad"));
    deckPad = Number.isFinite(t) ? t : 0.94;
  }
  readDeckPad();

  function fit() {
    const pad = overviewOpen || document.fullscreenElement ? 1 : deckPad;
    const rightGutter = notesOpen ? 340 : 0;
    const raw = Math.min((innerWidth - rightGutter) / W, innerHeight / H) * pad;
    // snap to the pixel grid: floor the scaled width to a whole multiple of 16
    // (1280/16 and 720/16 are integral, so both scaled dimensions land on whole
    // pixels — costs at most 16px of width) and centre with an integer translate.
    // The matching transform lives on .deck in runtime.css.
    const scale = Math.max(16, Math.floor((W * raw) / 16) * 16) / W;
    const st = document.documentElement.style;
    st.setProperty("--scale", String(scale));
    st.setProperty("--deck-x", Math.round((innerWidth - rightGutter - W * scale) / 2) + "px");
    st.setProperty("--deck-y", Math.round((innerHeight - H * scale) / 2) + "px");
    st.setProperty("--notes-gutter", rightGutter + "px");
    placeTbxBar();   // the floating sticker bar tracks the sticker across resizes
  }

  /* -------------------------------------------------------- progressive reveal */
  // data-reveal on a container (ul/ol/.cards/.stats/.stack) makes its direct
  // children steps; on a single element it is its own step. Marked with the
  // derived [data-step] attribute so CSS can hide un-revealed steps.
  function markRevealSteps() {
    slides.forEach(s => {
      outside($$("[data-step]", s)).forEach(n => n.removeAttribute("data-step"));
      if (s.hasAttribute("data-reveal-all")) return;   // per-slide option: no steps, show everything
      outside($$("[data-reveal]", s)).forEach(host => {
        const isContainer = ["UL", "OL", "TBODY"].includes(host.tagName) || host.matches(".cards,.stats,.stack,.bento,.compare,.timeline,.gallery");
        (isContainer ? [...host.children] : [host]).forEach(el => el.dataset.step = "");
      });
    });
  }
  const getSteps = slide => $$("[data-step]", slide);
  function applyReveal(slide) {
    getSteps(slide).forEach((el, i) => el.classList.toggle("is-revealed", i < step));
  }


  /* ------------------------------------------------------------ keynote motion */
  // data-continue on a slide: its headline goes on from the slide before. The earlier words are
  // drawn in front of it, dimmed (data-gen, never saved, never editable), so a sentence builds
  // across slides with a hard cut between them. A chain runs back to the first slide without
  // the attribute.
  const CONTINUE_TEXT = ".display, .h1, .h2, blockquote";
  const ownText = el => {
    const c = el.cloneNode(true);
    c.querySelectorAll("[data-gen]").forEach(n => n.parentNode.removeChild(n));
    return c.textContent.replace(/\s+/g, " ").trim();
  };
  function renderContinue(slide, i) {
    // every slide of a chain, its first included, wraps plainly (no balance), so the words the
    // slides share break into the same lines on each and the sentence doesn't jump as it grows
    const all = $$(".slide", deck);
    slide.toggleAttribute("data-chain", slide.hasAttribute("data-continue") || !!all[i + 1]?.hasAttribute("data-continue"));
    const target = $(CONTINUE_TEXT, slide);
    if (!target) return;
    $$(":scope > .continue__prev", target).forEach(n => n.parentNode.removeChild(n));
    if (!slide.hasAttribute("data-continue")) return;
    const parts = [];
    for (let j = i - 1; j >= 0; j--) {
      const t = $(CONTINUE_TEXT, slides[j] || $$(".slide", deck)[j]);
      if (t) parts.unshift(ownText(t));
      if (!(slides[j] || $$(".slide", deck)[j])?.hasAttribute("data-continue")) break;
    }
    if (!parts.length) return;
    const span = document.createElement("span");
    span.className = "continue__prev";
    span.dataset.gen = "";
    span.contentEditable = "false";
    span.textContent = parts.join(" ") + " ";
    target.prepend(span);
  }

  // data-after="ms" on a step (or on the data-reveal container of a list of steps): that step
  // reveals itself ms after the one before it, or after the slide arrives, with no keypress.
  // A keypress still works and moves the clock on; going back stops it.
  let beatTimer;
  function scheduleBeat(slide) {
    clearTimeout(beatTimer);
    if (editing || overviewOpen || !slide) return;
    const steps = getSteps(slide), nextStep = steps[step];
    if (!nextStep) return;
    const host = nextStep.hasAttribute("data-reveal") ? nextStep : nextStep.parentElement?.closest("[data-reveal]");
    const ms = parseInt(nextStep.dataset.after ?? (host !== nextStep ? host?.dataset.after : undefined), 10);
    if (!Number.isFinite(ms)) return;
    beatTimer = setTimeout(() => {
      if (slides[index] !== slide || step >= steps.length) return;
      step++; applyReveal(slide); emit("step", { index, step, slide }); syncState();
      scheduleBeat(slide);
    }, ms);
  }

  // data-morph="name" on an element in two neighbouring slides: moving between them, the
  // element travels from where it was to where it is (Keynote's Magic Move), on the browser's
  // View Transitions. Everything else cross-fades. Where they are missing, with reduced motion,
  // in edit mode and in the overview, the slide's own transition runs instead.
  const morphName = n => "slaydy-m-" + String(n).toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  function morphPairs(a, b) {
    if (!a || !b || a === b || !booted || editing || overviewOpen || reducedMotion() || !document.startViewTransition) return [];
    const there = new Map(outside($$("[data-morph]", b)).map(el => [el.dataset.morph, el]));
    const seen = new Set();
    return outside($$("[data-morph]", a)).flatMap(el => {
      const name = el.dataset.morph, to = there.get(name);
      if (!to || seen.has(name)) return [];
      seen.add(name);
      return [[el, to, morphName(name)]];
    });
  }
  function morph(pairs, swap) {
    pairs.forEach(([from, , name]) => from.style.viewTransitionName = name);
    document.documentElement.classList.add("is-morphing");
    const vt = document.startViewTransition(() => {
      pairs.forEach(([from, to, name]) => { from.style.viewTransitionName = ""; to.style.viewTransitionName = name; });
      swap();
    });
    const clean = () => {
      pairs.forEach(([from, to]) => {
        for (const el of [from, to]) { el.style.viewTransitionName = ""; if (!el.getAttribute("style")) el.removeAttribute("style"); }
      });
      document.documentElement.classList.remove("is-morphing");
    };
    vt.finished.then(clean, clean);
  }

  /* ----------------------------------------------------------- navigation */
  function effectiveTx(slide) {
    let tx = slide.dataset.transition || (slide.hasAttribute("data-continue") ? "none" : "")
      || document.body.dataset.transition || "rise";
    if (tx !== "none" && reducedMotion()) tx = "fade";
    return tx;
  }

  // mode: null (auto, based on direction of travel) | "fwd" | "back".
  // Home/End/cold-boot force "fwd" so steps start hidden (forward semantics);
  // only stepping backwards with ← reveals everything on arrival.
  function show(i, push = true, mode = null, force = false) {
    const to = Math.max(0, Math.min(slides.length - 1, i));
    const from = index;
    const changing = to !== from || !booted || force;   // force: the slide at this index was replaced (delete / undo)
    const dir = mode || (!booted ? "fwd" : (to >= from ? "fwd" : "back"));
    document.body.dataset.dir = dir;
    index = to;
    if (publishing) stashPlace();
    deferAutosave();
    const cur = slides[index];
    if (selectedSticker && selectedSticker.closest(".slide") !== cur) selectSticker(null);

    if (changing) {
      const prevSlide = slides[from];
      const morphs = morphPairs(prevSlide, cur);
      const tx = morphs.length ? "none" : effectiveTx(cur);
      // fit the arriving slide while it is still at rest, so it enters at its
      // final size; the call at the end of show() waits for the transition
      measureOverflow(cur);
      slides.forEach(s => { if (s !== cur && s !== prevSlide) s.classList.remove("is-active", "is-entering", "is-leaving"); });

      const swap = () => {
      if (prevSlide && prevSlide !== cur) {
        clearTimeout(prevSlide._txTimer);
        if (tx !== "none") {
          prevSlide.dataset.tx = tx;
          prevSlide.classList.remove("is-active");
          prevSlide.classList.add("is-leaving");
          prevSlide._txTimer = setTimeout(() => prevSlide.classList.remove("is-leaving"), TX_MS);
        } else {
          prevSlide.classList.remove("is-active", "is-leaving", "is-entering");
        }
      }

      clearTimeout(cur._txTimer);
      cur.dataset.tx = tx;
      if (tx !== "none") {
        cur.classList.remove("is-leaving");
        cur.classList.add("is-entering");
        const gen = ++txGen;               // guards against rapid repeat navigation
        requestAnimationFrame(() => {
          if (gen !== txGen) return;        // superseded by a later show() before paint
          cur.classList.add("is-active");
          cur._txTimer = setTimeout(() => cur.classList.remove("is-entering"), TX_MS);
        });
      } else {
        cur.classList.remove("is-entering", "is-leaving");
        cur.classList.add("is-active");
      }

      step = dir === "back" ? getSteps(cur).length : 0;
      applyReveal(cur);
      animateCounts(cur);
      scheduleBeat(cur);
      };
      morphs.length ? morph(morphs, swap) : swap();
      emit("slidechange", { index, slide: cur, dir });
    }

    updateCount();
    if (push) replaceHash("#" + (index + 1));
    if (editing) { enableEditing(); renderNotesDrawer(); }
    measureOverflow(cur);
    syncState();
  }
  const gotoNext = () => show(index + 1);
  const gotoPrev = () => show(index - 1);
  // edit mode shows every reveal step at once, so stepping through them would
  // be invisible keypresses — arrows jump whole slides there. Presenting
  // (view mode) walks the steps as authored.
  function advance() {
    if (editing) return gotoNext();
    const steps = getSteps(slides[index]);
    if (step < steps.length) { step++; applyReveal(slides[index]); emit("step", { index, step, slide: slides[index] }); syncState(); scheduleBeat(slides[index]); return; }
    gotoNext();
  }
  function retreat() {
    clearTimeout(beatTimer);
    if (editing) return gotoPrev();
    if (step > 0) { step--; applyReveal(slides[index]); emit("step", { index, step, slide: slides[index] }); syncState(); return; }
    gotoPrev();
  }
  const next = advance;
  const prev = gotoPrev;
  function syncState() { mainChan?.postMessage({ index, step, v: deckV() }); }
  // public events — the stable hook surface for an install's custom.js
  // (see CUSTOMIZING.md); detail carries live DOM nodes, never clones
  const emit = (name, detail) => deck.dispatchEvent(new CustomEvent("slaydy:" + name, { detail, bubbles: true }));
  function updateCount() {
    const t = `${index + 1} / ${slides.length}`;
    $$(".js-count").forEach(el => el.textContent = t);
  }

  /* ------------------------------------------------------------- overview */
  let ovSelected = 0;                 // keyboard cursor over the thumbnail grid
  let ovJumpBuf = "", ovJumpTimer;    // typed slide number, e.g. "1" "4" → 14
  let ovPicking = false;              // select mode: thumbnails toggle instead of open
  const ovPicked = new Set();         // picked slide elements (survive a reorder)

  function toggleOverview(force) {
    overviewOpen = force ?? !overviewOpen;
    document.body.classList.toggle("is-overview", overviewOpen);
    if (overviewOpen) {
      // a text box focused under the grid would swallow the arrow keys
      document.activeElement?.blur?.();
      ovSelected = index;
      buildOverview();
      requestAnimationFrame(() => ovThumbs()[ovSelected]?.scrollIntoView({ block: "nearest" }));
    } else {
      ovJumpBuf = ""; clearTimeout(ovJumpTimer);
      setPicking(false);
    }
    fit();
  }

  const ovThumbs = () => $$(".thumb", $("#ov-grid"));
  // the grid is auto-fill, so the column count is a fact of layout, not CSS.
  // Cached — reading offsetTop per keypress forces a layout pass and the
  // selection should land the same frame the key goes down
  let ovCols = 0;
  function ovColumns() {
    if (!ovCols) {
      const t = ovThumbs();
      let n = 1;
      while (n < t.length && t[n].offsetTop === t[0].offsetTop) n++;
      ovCols = n;
    }
    return ovCols;
  }
  function ovSelect(i) {
    const t = ovThumbs();
    if (!t.length) return;
    ovSelected = Math.max(0, Math.min(t.length - 1, i));
    t.forEach((el, j) => el.classList.toggle("is-selected", j === ovSelected));
    t[ovSelected].scrollIntoView({ block: "nearest" });
  }
  function renderOvCount() {
    $("#ov-count").textContent = ovJumpBuf ? `go to ${ovJumpBuf}…` : `${slides.length} slides`;
  }

  /* drag to reorder. Dragging a picked slide (select mode) carries every picked
     slide with it, in deck order; dropping on the left or right half of a
     thumbnail inserts before or after it. */
  let ovDrag = null;                 // { group: [slide elements] }
  function ovClearDrop() { $$(".is-drop-before, .is-drop-after", $("#ov-grid")).forEach(t => t.classList.remove("is-drop-before", "is-drop-after")); }
  function ovDropSide(t, e) {
    const r = t.getBoundingClientRect();
    return e.clientX < r.left + r.width / 2 ? "before" : "after";
  }
  function ovWireDrag(t, i) {
    t.draggable = editing;
    if (!editing) return;
    t.addEventListener("dragstart", e => {
      if (!editing) { e.preventDefault(); return; }   // wiring can outlive an edit-mode toggle
      const s = slides[i];
      const group = ovPicking && ovPicked.has(s) && ovPicked.size > 1 ? slides.filter(x => ovPicked.has(x)) : [s];
      ovDrag = { group };
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", "slide");
      t.classList.add("is-dragging");
      if (group.length > 1) {
        ovThumbs().forEach((o, j) => o.classList.toggle("is-dragging", group.includes(slides[j])));
      }
    });
    t.addEventListener("dragend", () => {
      ovDrag = null; ovClearDrop();
      ovThumbs().forEach(o => o.classList.remove("is-dragging"));
    });
    t.addEventListener("dragover", e => {
      if (!ovDrag) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      const side = ovDropSide(t, e);
      ovClearDrop();
      t.classList.add("is-drop-" + side);
    });
    t.addEventListener("drop", e => {
      if (!ovDrag) return;
      e.preventDefault();
      const side = ovDropSide(t, e), group = ovDrag.group;
      ovDrag = null; ovClearDrop();
      ovMoveGroup(group, i + (side === "after" ? 1 : 0));
    });
  }
  // move `group` so it lands where insertion point `p` (0..n, in the current
  // order) is; slides of the group that sit at the point just stay put
  function ovMoveGroup(group, p) {
    const rest = slides.filter(x => !group.includes(x));
    const before = slides.slice(0, p).filter(x => !group.includes(x)).length;   // non-group slides ahead of the point
    if ([...rest.slice(0, before), ...group, ...rest.slice(before)].every((x, k) => x === slides[k])) return;
    const ref = rest[before] || null;                  // first slide that stays behind the group
    const anchor = ref || rest[rest.length - 1];
    if (!anchor) return;                               // before snapshot: a no-op leaves no undo entry
    snapshot();
    const cur = slides[index];
    ref ? group.forEach(g => ref.before(g)) : group.slice().reverse().forEach(g => anchor.after(g));
    decorate();
    index = slides.indexOf(cur);
    updateCount();
    replaceHash("#" + (index + 1));
    ovSelected = slides.indexOf(group[0]);
    buildOverview();
    requestAnimationFrame(() => ovThumbs()[ovSelected]?.scrollIntoView({ block: "nearest" }));
    syncState();
  }

  function ovMoveSlide(from, to) {
    if (to === from || to < 0 || to >= slides.length) return;
    ovMoveGroup([slides[from]], to > from ? to + 1 : to);   // insertion point just past `to` when moving down
  }

  // returns true when the key was handled (caller preventDefaults)
  function overviewKeydown(e) {
    if (ovPicking && e.key === " ") { pickSlide(ovSelected); return true; }
    if (/^\d$/.test(e.key)) {
      clearTimeout(ovJumpTimer);
      ovJumpBuf = (ovJumpBuf + e.key).slice(-3);
      ovJumpTimer = setTimeout(() => { ovJumpBuf = ""; renderOvCount(); }, 1500);
      const n = parseInt(ovJumpBuf, 10);
      if (n >= 1) ovSelect(n - 1);
      renderOvCount();
      return true;
    }
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -ovColumns(), ArrowDown: ovColumns() }[e.key];
    if (delta) {
      if (e.altKey || e.shiftKey) {           // ⌥ matches the list-item reorder; ⇧ kept as an alias
        if (!editing) toast("Turn on Edit mode (E) to reorder slides.");
        else ovMoveSlide(ovSelected, Math.max(0, Math.min(slides.length - 1, ovSelected + delta)));
      } else ovSelect(ovSelected + delta);
      return true;
    }
    if (e.key === "Enter") { toggleOverview(false); show(ovSelected); return true; }
    if (e.key.toLowerCase() === "s" && !e.metaKey && !e.ctrlKey) { setPicking(!ovPicking); return true; }
    if (e.key === "Home") { ovSelect(0); return true; }
    if (e.key === "End") { ovSelect(slides.length - 1); return true; }
    return false;
  }

  function buildOverview() {
    const grid = $("#ov-grid");
    grid.innerHTML = "";
    ovCols = 0;
    ovSelected = Math.min(ovSelected, slides.length - 1);
    $("#ov-hint").innerHTML = editing
      ? `<kbd>↑↓←→</kbd> select, drag or <kbd>${KEY.alt}arrows</kbd> reorder, <kbd>Enter</kbd> open`
      : `<kbd>↑↓←→</kbd> select, <kbd>Enter</kbd> open, type a number to jump`;
    if (ovPicking) $("#ov-hint").innerHTML = `<kbd>Space</kbd> pick, <kbd>↑↓←→</kbd> move, <kbd>S</kbd> done picking` + (editing ? ", drag to move" : "");
    [...ovPicked].forEach(s => { if (!slides.includes(s)) ovPicked.delete(s); });
    slides.forEach((s, i) => {
      const t = document.createElement("div");
      t.className = "thumb" + (i === index ? " is-current" : "") + (i === ovSelected ? " is-selected" : "") + (ovPicked.has(s) ? " is-picked" : "");
      t.innerHTML =
        `<div class="thumb__frame"><div class="thumb__scaler"></div><i class="thumb__check" aria-hidden="true"></i></div>` +
        `<div class="thumb__label"><span>${String(i + 1).padStart(2, "0")}</span><b></b></div>`;
      const clone = s.cloneNode(true);
      // a slide cloned mid-transition keeps is-entering/is-leaving, and the
      // child transforms they trigger are not neutralized by the thumb CSS —
      // the detached clone never gets the timer that clears them
      clone.classList.remove("is-entering", "is-leaving");
      clone.classList.add("is-active");
      clone.querySelectorAll(".is-sel").forEach(n => n.classList.remove("is-sel"));   // a selected sticker's outline isn't part of the slide
      $(".thumb__scaler", t).append(clone);
      $(".thumb__label b", t).textContent = slideTitle(s);
      ovWireDrag(t, i);
      t.onclick = () => {
        if (ovPicking) { ovSelect(i); pickSlide(i); return; }
        toggleOverview(false); show(i);
      };
      grid.append(t);
    });
    requestAnimationFrame(rescaleOverview);
    renderOvCount();
    renderOvBar();
  }

  /* select mode: pick slides, then download the deck without them or with
     only them. A view-layer feature — nothing about it is saved in the deck. */
  function setPicking(on) {
    ovPicking = on;
    if (!on) ovPicked.clear();
    document.body.classList.toggle("is-picking", on);
    if (overviewOpen) buildOverview();
  }
  function pickSlide(i) {
    const s = slides[i], t = ovThumbs()[i];
    if (!s || !t) return;
    ovPicked.has(s) ? ovPicked.delete(s) : ovPicked.add(s);
    t.classList.toggle("is-picked", ovPicked.has(s));
    renderOvBar();
  }
  function renderOvBar() {
    const n = ovPicked.size, all = slides.length;
    const sel = $("#ov-select");
    if (sel) { sel.textContent = ovPicking ? "Done" : "Select slides"; sel.classList.toggle("is-on", ovPicking); }
    $("#ov-bar-count").textContent = n ? `${n} of ${all} selected` : "Click slides to select them";
    $("#ov-all").textContent = n === all ? "Clear" : "Select all";
    $("#ov-without").classList.toggle("is-disabled", !n || n === all);
    $("#ov-only").classList.toggle("is-disabled", !n);
  }
  function exportSubset(mode) {
    const n = ovPicked.size;
    if (!n || (mode === "without" && n === slides.length)) return;
    const pick = slides.map(s => ovPicked.has(s));
    const only = mode === "only";
    const kept = only ? n : slides.length - n;
    downloadStandalone({
      drop: i => pick[i] !== only,
      suffix: only ? " (selected slides)" : ` (without ${n} slide${n === 1 ? "" : "s"})`,
      done: `Downloaded a copy with ${kept} slide${kept === 1 ? "" : "s"} — your open deck is unchanged.`
    });
  }

  function rescaleOverview() {
    $$("#ov-grid .thumb__frame").forEach(f => {
      $(".thumb__scaler", f).style.transform = `scale(${f.clientWidth / W})`;
    });
  }

  const slideTitle = s =>
    (s.dataset.title ||
      $(".display, .h1, .h2, blockquote", s)?.textContent ||
      "Untitled").trim().slice(0, 46);

  /* ----------------------------------------------------------- edit mode */
  const EDITABLE = [
    "h1", "h2", "h3", "h4", "p", "li", "blockquote", "figcaption", "pre", "td", "th",
    ".eyebrow", ".display", ".h1", ".h2", ".h3", ".lead", ".body", ".caption",
    ".stat__num", ".chip", ".index", ".num", ".t", ".n", ".meta > span"
  ].join(",");

  function enableEditing() {
    unhighlightAll();                                // token spans can't survive a caret
    outside($$(EDITABLE, deck)).forEach(el => {
      if (el.querySelector(EDITABLE)) return;        // container, not a leaf
      el.setAttribute("contenteditable", "plaintext-only");
      el.setAttribute("spellcheck", "false");
    });
  }
  function disableEditing() {
    $$("[contenteditable]", deck).forEach(el => {
      el.removeAttribute("contenteditable");
      el.removeAttribute("spellcheck");
    });
    highlightAll();
  }

  function toggleEdit(force) {
    if ((isViewOnly() || artifactPending()) && (force ?? !editing)) return;
    editing = force ?? !editing;
    if (publishing) stashPlace();
    document.body.classList.toggle("is-editing", editing);
    if (overviewOpen) buildOverview();   // thumbnails' drag wiring and hint depend on editing
    if (!editing) { selectSticker(null); selectPin(null); }   // nothing stays selected (or floating its bar) in view mode
    if (!editing) $$("figure.chart", deck).forEach(renderChart);   // its table was edited in place
    renderToolbar();
    if (editing) settleCounts();
    editing ? enableEditing() : disableEditing();
    if (editing) renderNotesDrawer(); else { commitNotes(); closeNotesDrawer(); }
    if (!editing) { closePopover(); closePicker(); }
    if (editing) {
      toast(`Edit mode — click any text to change it. ${KEY.cmd}V pastes an image onto the slide.`);
    } else if (liveSyncs()) {
      flushSync();
      toast("Edit mode off");
    } else if (dirty && autoSaves()) {
      // leaving edit mode is the one safe moment to publish: a publish reloads the view, and
      // nobody is typing. Never per keystroke (every publish is a version, and the reload eats input).
      saveDeck();
    } else if (dirty) {
      // the edits only exist in this tab. Replaces the plain "Edit mode off" toast — never both.
      toast(savesInPlace() ? "You have unsaved edits. Save to keep them." : "Your edits live only in this tab. Download a copy to keep them.", { key: "D", duration: 9000 });
    } else {
      toast("Edit mode off");
    }
  }

  /* -------------------------------------------------------------- images */
  function fileName(file) {
    const ext = (file.name?.split(".").pop() || file.type.split("/")[1] || "png")
      .toLowerCase().replace(/[^a-z0-9]/g, "");
    const base = (file.name?.replace(/\.[^.]+$/, "") || "pasted")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32);
    return `images/${base || "image"}-${Date.now().toString(36).slice(-4)}.${ext}`;
  }

  function attachImage(file, slot) {
    snapshot();
    const rel = fileName(file);
    pending.set(rel, file);
    const url = URL.createObjectURL(file);
    let img = $("img", slot);
    if (!img) { img = document.createElement("img"); img.alt = ""; slot.prepend(img); }
    img.src = url;
    img.dataset.src = rel;               // relative path used when saving
    delete slot.dataset.empty;
  }

  // per-slot crop override: data-crop is authored, so it survives saves.
  // The default is the layout's own — callout media letterboxes, the rest cover.
  const cropOf = m => m.getAttribute("data-crop") ||
    (m.classList.contains("callout__media") ? "contain" : "cover");
  function updateCropChip(m) {
    const chip = $(".media-hover__crop", m);
    if (chip) chip.textContent = `Crop: ${cropOf(m)}`;
  }
  function toggleCrop(m) {
    snapshot();
    m.setAttribute("data-crop", cropOf(m) === "cover" ? "contain" : "cover");
    updateCropChip(m);
  }

  /* SVG on the clipboard arrives as text (Figma's "Copy as SVG", an editor, a
     code block), not as a file. Treat it as an image — unless the caret is in
     text, where pasting markup is just pasting text. Returns clean markup or "". */
  function clipboardSvg(cb) {
    if (!cb || document.activeElement?.isContentEditable || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return "";
    const raw = (cb.getData("image/svg+xml") || cb.getData("text/plain") || "").trim();
    if (!/^(<\?xml[^>]*>\s*)?(<!--(?:(?!-->)[\s\S])*-->\s*)*(<!doctype[^>]*>\s*)?<svg[\s>]/i.test(raw)) return "";
    const src = /<svg[^>]*\sxmlns\s*=/i.test(raw) ? raw : raw.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const doc = new DOMParser().parseFromString(src, "image/svg+xml");
    const svg = doc.documentElement;
    if (doc.querySelector("parsererror") || svg.localName !== "svg") return "";
    // markup from the clipboard is untrusted: no script, no foreign content, no handlers
    doc.querySelectorAll("script, foreignObject").forEach(n => n.remove());
    doc.querySelectorAll("*").forEach(n => [...n.attributes].forEach(a => {
      if (/^on/i.test(a.name) || (/href$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name);
    }));
    // an <img> scales an SVG by its viewBox; fixed size without one would crop
    const num = v => /^\s*[\d.]+(px)?\s*$/.test(v || "") ? parseFloat(v) : 0;
    if (!svg.getAttribute("viewBox") && num(svg.getAttribute("width")) && num(svg.getAttribute("height")))
      svg.setAttribute("viewBox", `0 0 ${num(svg.getAttribute("width"))} ${num(svg.getAttribute("height"))}`);
    return new XMLSerializer().serializeToString(doc);
  }

  function addSticker(file) {
    snapshot();
    const rel = fileName(file);
    pending.set(rel, file);
    const wrap = document.createElement("div");
    wrap.className = "sticker";
    wrap.style.cssText = "left:40%;top:32%;width:34%";
    if (file.type === "image/svg+xml") wrap.dataset.shadow = "off";   // a drop shadow on a transparent vector is the box's, not the shape's
    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.dataset.src = rel;
    img.alt = "";
    wrap.append(img);
    ensureStickerHandles(wrap);
    slides[index].append(wrap);
    selectSticker(wrap);
    toast(`Drag to move, corner handles to resize, ${KEY.del} to delete, [ ] to layer`);
  }

  function selectSticker(el) {
    const prev = selectedSticker;
    $$(".sticker.is-sel", deck).forEach(s => s.classList.remove("is-sel"));
    selectedSticker = el;
    el?.classList.add("is-sel");
    // a text box left empty was never meant to stay
    if (prev && prev !== el && prev.classList.contains("sticker--text") && !prev.textContent.trim()) {
      prev.remove();
      deckVersion++;   // no snapshot here, so tell the presenter the deck changed
    }
    syncTbxBar();
  }

  /* ------------------------------------------------------------ text boxes */
  // A text box is a sticker whose body is a <p> wearing one of the deck's own
  // type classes — the same primitives the layouts use — so it re-skins with
  // the theme and can never be off-brand. Position and width ride in the
  // inline style like any sticker; alignment is data-align.
  const TBX_STYLES = [
    ["display", "Display"], ["h1", "Heading 1"], ["h2", "Heading 2"], ["h3", "Heading 3"],
    ["lead", "Lead"], ["body", "Body"], ["caption", "Caption"], ["eyebrow", "Eyebrow"],
  ];
  const tbxStyle = b => TBX_STYLES.find(([c]) => b.querySelector(":scope > p")?.classList.contains(c))?.[0] || "body";

  function addTextBox() {
    if (!editing) return;
    snapshot();
    const box = document.createElement("div");
    box.className = "sticker sticker--text";
    box.style.cssText = "left:12%;top:38%;width:40%";
    const p = document.createElement("p");
    p.className = "body";
    p.setAttribute("contenteditable", "plaintext-only");
    p.setAttribute("spellcheck", "false");
    box.append(p);
    ensureStickerHandles(box);
    slides[index].append(box);
    selectPin(null);
    selectSticker(box);
    placeCaret(p, true);
    placeTbxBar();
    toast("Type, then pick a text style in the bar above the box, and drag the grip to move");
  }

  function syncTbxBar() {
    const bar = $("#tbx-bar");
    if (!bar) return;
    const b = editing ? selectedSticker : null;
    bar.classList.toggle("is-shown", !!b);
    if (!b) return hideTip();
    bar.dataset.kind = b.classList.contains("sticker--text") ? "text" : "image";
    $("[data-a='shadow']", bar).classList.toggle("is-on", b.dataset.shadow !== "off");
    $("[data-a='behind']", bar).classList.toggle("is-on", b.dataset.layer === "back");
    const del = $("[data-a='delete']", bar), what = bar.dataset.kind === "text" ? "text box" : "image";
    del.dataset.tip = `Delete ${what}`; del.setAttribute("aria-label", `Delete ${what}`);
    if (bar.dataset.kind === "text") $("select", bar).value = tbxStyle(b);
    $$("[data-a^='align']", bar).forEach(el =>
      el.classList.toggle("is-on", (b.dataset.align || "left") === el.dataset.a.split(":")[1]));
    placeTbxBar();
  }
  function placeTbxBar() {
    const bar = $("#tbx-bar"), b = selectedSticker;
    if (!bar || !bar.classList.contains("is-shown") || !b) return;
    if (b.closest(".slide") !== slides[index]) { bar.classList.remove("is-shown"); return; }
    const r = b.getBoundingClientRect(), bh = bar.offsetHeight, bw = bar.offsetWidth;
    let top = r.top - bh - 40;   // clear of the grip above the box
    if (top < 8) top = Math.min(r.bottom + 12, innerHeight - bh - 8);
    bar.style.top = top + "px";
    bar.style.left = Math.max(8, Math.min(innerWidth - bw - 8, r.left)) + "px";
  }
  function onTbxStyle(e) {
    const b = selectedSticker, p = b?.querySelector(":scope > p");
    if (!p) return;
    snapshot();
    TBX_STYLES.forEach(([c]) => p.classList.remove(c));
    p.classList.add(e.target.value);
    placeCaret(p, true);
    placeTbxBar();
  }
  function onTbxBar(e) {
    const el = e.target.closest("[data-a]"), b = selectedSticker;
    if (!el || !b) return;
    const [a, v] = el.dataset.a.split(":");
    if (a === "forward" || a === "backward") return layerSticker(a === "forward" ? 1 : -1);
    if (a === "behind") return toggleBehindText();
    snapshot();
    const set = (k, val, dflt) => val === dflt ? delete b.dataset[k] : b.dataset[k] = val;
    if (a === "align") set("align", v, "left");
    else if (a === "shadow") set("shadow", b.dataset.shadow === "off" ? "" : "off", "");
    else if (a === "delete") { b.remove(); selectSticker(null); return; }
    syncTbxBar();
  }

  // arrow-key nudge for the selected sticker or pin. One undo entry per
  // burst of keypresses, not one per press — mirrors how a drag snapshots once
  let nudgeTimer = null;
  function nudgeSelected(key, big) {
    const el = selectedSticker || selectedPin;
    if (!el) return;
    if (!nudgeTimer) snapshot();
    clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(() => nudgeTimer = null, 800);
    const step = big ? 2.5 : 0.5;
    const dx = { ArrowLeft: -step, ArrowRight: step }[key] || 0;
    const dy = { ArrowUp: -step, ArrowDown: step }[key] || 0;
    // pins clamp to their image (like drag); stickers may hang off the slide
    const clamp = el === selectedPin ? v => Math.max(0, Math.min(100, v)) : v => v;
    if (dx) el.style.left = clamp((parseFloat(el.style.left) || 0) + dx).toFixed(1) + "%";
    if (dy) el.style.top = clamp((parseFloat(el.style.top) || 0) + dy).toFixed(1) + "%";
    deckVersion++;   // the presenter refetches on a version change, and a nudge may have taken no snapshot
    placeTbxBar();   // the floating bar follows the sticker
  }

  /* --------------------------------------------------- callout pins */
  // numbered markers on a .callout__media, paired by DOM order with the
  // <li>s of the slide's .callout__notes. Numbers come from CSS counters,
  // so add / delete / reorder renumber themselves.
  function selectPin(el) {
    $$(".pin.is-sel", deck).forEach(p => p.classList.remove("is-sel"));
    selectedPin = el;
    el?.classList.add("is-sel");
  }

  function startPinDrag(pin, e) {
    e.preventDefault();
    selectSticker(null);
    selectPin(pin);
    const box = pin.closest(".media").getBoundingClientRect();
    const preDrag = deck.innerHTML;
    let moved = false;
    const move = ev => {
      moved = true;
      pin.style.left = Math.max(0, Math.min(100, (ev.clientX - box.left) / box.width * 100)).toFixed(1) + "%";
      pin.style.top = Math.max(0, Math.min(100, (ev.clientY - box.top) / box.height * 100)).toFixed(1) + "%";
    };
    const up = () => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up);
      if (moved) pushSnapshotRaw(preDrag);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
  }

  function makeNoteLi() {
    const li = document.createElement("li");
    li.setAttribute("contenteditable", "plaintext-only");
    li.setAttribute("spellcheck", "false");
    return li;
  }

  function addPinAt(fig, clientX, clientY) {
    snapshot();
    const box = fig.getBoundingClientRect();
    const pin = document.createElement("i");
    pin.className = "pin";
    pin.style.left = Math.max(0, Math.min(100, (clientX - box.left) / box.width * 100)).toFixed(1) + "%";
    pin.style.top = Math.max(0, Math.min(100, (clientY - box.top) / box.height * 100)).toFixed(1) + "%";
    fig.append(pin);
    const notes = $(".callout__notes", fig.closest(".slide"));
    let li = null;
    if (notes) { li = makeNoteLi(); notes.append(li); }
    markRevealSteps();
    measureOverflow(fig.closest(".slide"));
    if (li) placeCaret(li, true);
  }

  function deletePin(pin) {
    const fig = pin.closest(".media");
    const slide = fig.closest(".slide");
    const idx = $$(".pin", fig).indexOf(pin);
    snapshot();
    const notes = $(".callout__notes", slide);
    pin.remove();
    notes?.children[idx]?.remove();
    markRevealSteps();
    measureOverflow(slide);
  }

  /* ------------------------------------------------------- layering */
  // Stickers have two layers: in front of the slide's text (z-index 4) and
  // behind it (data-layer="back", z-index -1). Within a layer, DOM order is
  // the stacking order, so it serializes for free. Forward / backward step
  // through the stickers of the layer and then across the text, so one pair
  // of buttons (and [ ]) reaches every position.
  const stickersOf = (slide, back) =>
    [...slide.children].filter(c => c.classList.contains("sticker") && (c.dataset.layer === "back") === back);
  function setLayer(el, back) {
    const slide = el.parentElement, last = stickersOf(slide, back).pop();   // joins the top of its new layer
    if (back) el.dataset.layer = "back"; else delete el.dataset.layer;
    if (last) last.after(el);
  }
  function layerSticker(dir) {
    const el = selectedSticker;
    if (!editing || !el) return;
    const back = el.dataset.layer === "back", sibs = stickersOf(el.parentElement, back);
    const to = sibs[sibs.indexOf(el) + dir];
    const crosses = !to && (dir < 0 ? !back : back);
    if (!to && !crosses) return toast(dir > 0 ? "Already on top" : "Already at the back");
    snapshot();
    if (to) dir > 0 ? to.after(el) : to.before(el);
    else {                                           // past the end of its layer: over / under the text
      const front = stickersOf(el.parentElement, !back);
      if (dir < 0) { el.dataset.layer = "back"; const l = stickersOf(el.parentElement, true).filter(x => x !== el).pop(); if (l) l.after(el); }
      else { delete el.dataset.layer; if (front[0]) front[0].before(el); }
    }
    syncTbxBar();
    if (crosses) toast(dir < 0 ? "Behind the text" : "In front of the text");
  }
  function toggleBehindText() {
    const el = selectedSticker;
    if (!editing || !el) return;
    snapshot();
    const back = el.dataset.layer !== "back";
    setLayer(el, back);
    syncTbxBar();
    toast(back ? "Behind the text — Alt+click on text to select it again" : "In front of the text");
  }
  // a click on empty slide, or Alt+click through text, selects the back sticker under the pointer
  function backStickerAt(e) {
    const slide = e.target.closest(".slide");
    if (!slide || (e.target.closest("[contenteditable]") && !e.altKey)) return null;
    const hit = stickersOf(slide, true).reverse().find(b => {
      const r = b.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    if (hit && e.altKey) e.preventDefault();         // no caret under the sticker
    return hit || null;
  }

  /* ---------------------------------------------------------- drag guides */
  // While a sticker is dragged, its edges and centre snap to the slide's
  // margins (--pad) and centre lines, and the line it snapped to is drawn.
  // Measured on the rendered box, so a rotated sticker snaps by its visible
  // bounds. Hold Alt to drag freely. Guide lines are data-gen: never saved.
  const SNAP_PX = 6;   // canvas pixels
  function snapToGuides(el, slide, s, free) {
    if (free) return clearGuides(slide);
    const pad = parseFloat(getComputedStyle(slide).getPropertyValue("--pad")) || 84;
    const sr = slide.getBoundingClientRect(), r = el.getBoundingClientRect();
    // other objects on the slide are guides too: a sticker offers its edges and
    // centre, a text block its edges (its centre is the middle of empty space)
    const tx = [[pad, 0], [W - pad, 0], [W / 2, 0]], ty = [[pad, 0], [H - pad, 0], [H / 2, 0]];
    const others = [...slide.children].filter(c => c !== el && !c.hidden &&
      (c.classList.contains("sticker") || c.isContentEditable || c.querySelector(":scope > [contenteditable]")));
    $$("[contenteditable]", slide).filter(t => !t.closest(".sticker")).forEach(t => others.push(t));
    others.forEach(o => {
      const b = o.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) return;
      const l = (b.left - sr.left) / s, rt = (b.right - sr.left) / s, t = (b.top - sr.top) / s, bt = (b.bottom - sr.top) / s;
      tx.push([l, 1], [rt, 1]); ty.push([t, 1], [bt, 1]);
      if (o.classList.contains("sticker")) { tx.push([(l + rt) / 2, 1]); ty.push([(t + bt) / 2, 1]); }
    });
    // nearest guide within reach wins; each box line (low edge, high edge, centre) may meet any guide
    const axis = (lo, hi, targets) => {
      let best = null;
      targets.forEach(([g, obj]) => [lo, hi, (lo + hi) / 2].forEach(at => {
        const d = g - at;
        if (Math.abs(d) <= SNAP_PX && (!best || Math.abs(d) < Math.abs(best.d))) best = { g, d, obj };
      }));
      return best;
    };
    const sx = axis((r.left - sr.left) / s, (r.right - sr.left) / s, tx);
    const sy = axis((r.top - sr.top) / s, (r.bottom - sr.top) / s, ty);
    if (sx) el.style.left = ((parseFloat(el.style.left) || 0) + sx.d / W * 100).toFixed(2) + "%";
    if (sy) el.style.top = ((parseFloat(el.style.top) || 0) + sy.d / H * 100).toFixed(2) + "%";
    showGuides(slide, sx, sy);
  }
  function showGuides(slide, sx, sy) {
    const mk = (axis, hit) => {
      let g = $(`.guide[data-axis="${axis}"]`, slide);
      if (!hit) { g?.remove(); return; }
      if (!g) {
        g = document.createElement("i");
        g.className = "guide"; g.dataset.axis = axis; g.dataset.gen = "";
        slide.append(g);
      }
      g.style[axis === "x" ? "left" : "top"] = hit.g + "px";
      g.classList.toggle("is-centre", !hit.obj && hit.g === (axis === "x" ? W : H) / 2);
      g.classList.toggle("is-object", !!hit.obj);
    };
    mk("x", sx); mk("y", sy);
  }
  const clearGuides = slide => $$(".guide", slide).forEach(g => g.remove());

  function initStickerDrag() {
    deck.addEventListener("pointerdown", e => {
      if (!editing) return;
      if (inCustom(e.target)) { selectSticker(null); selectPin(null); return; }
      const pin = e.target.closest(".pin");
      if (pin) return startPinDrag(pin, e);
      const handle = e.target.closest(".handle");
      const el = e.target.closest(".sticker") || backStickerAt(e);
      if (!el) { selectSticker(null); selectPin(null); return; }
      const isText = el.classList.contains("sticker--text");
      // a click in a text box's text is a caret, not a drag — the grip moves it
      if (isText && !handle) { selectPin(null); selectSticker(el); return; }
      e.preventDefault();
      selectPin(null);
      selectSticker(el);
      const slide = el.parentElement;
      const box = slide.getBoundingClientRect();
      const s = box.width / W;                      // account for canvas scale
      const preDrag = deck.innerHTML;

      const theta = () => (parseFloat(el.style.rotate) || 0) * Math.PI / 180;
      const finish = (move) => {
        const up = () => {
          removeEventListener("pointermove", move); removeEventListener("pointerup", up);
          pushSnapshotRaw(preDrag);
        };
        addEventListener("pointermove", move);
        addEventListener("pointerup", up);
      };

      // rotate: the knob below the box turns it about its centre
      if (handle?.dataset.c === "rot") {
        e.stopPropagation();
        const r0 = el.getBoundingClientRect();           // a rotated box's bounding box keeps its centre
        const cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
        const a0 = Math.atan2(e.clientY - cy, e.clientX - cx);
        const t0 = theta() * 180 / Math.PI;
        finish(ev => {
          let deg = t0 + (Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0) * 180 / Math.PI;
          deg = ((deg + 180) % 360 + 360) % 360 - 180;
          const snap = ev.shiftKey ? 15 : 45;            // ⇧ for 15° steps; otherwise only a gentle pull to 45°
          const near = Math.round(deg / snap) * snap;
          if (ev.shiftKey || Math.abs(deg - near) < 3) deg = near;
          deg = Math.round(deg * 10) / 10;
          if (deg) el.style.rotate = deg + "deg"; else el.style.removeProperty("rotate");
          placeTbxBar();
        });
        return;
      }

      // resize: keeps the corner (or, for text, the top edge) opposite the handle
      // fixed on the slide, whatever the rotation — all in canvas pixels
      if (handle && handle.dataset.c !== "move") {
        e.stopPropagation();
        const corner = handle.dataset.c, th = theta(), cos = Math.cos(th), sin = Math.sin(th);
        const wp = el.offsetWidth, hp = el.offsetHeight;
        const rot = (x, y) => [x * cos - y * sin, x * sin + y * cos];
        const cx = (parseFloat(el.style.left) || 0) / 100 * W + wp / 2;
        const cy = (parseFloat(el.style.top) || 0) / 100 * H + hp / 2;
        const east = corner.includes("e");
        const sx = east ? -1 : 1;                                   // the anchored side is the opposite one
        const sy = isText ? -1 : (corner.includes("n") ? 1 : -1);
        const [ax, ay] = rot(sx * wp / 2, sy * hp / 2);
        const px = cx + ax, py = cy + ay;                           // anchor point, slide coords
        const startX = e.clientX, startY = e.clientY;
        finish(ev => {
          const dx = (ev.clientX - startX) / s, dy = (ev.clientY - startY) / s;
          const along = dx * cos + dy * sin;                        // pointer travel along the box's own x axis
          const w = Math.max(isText ? 0.08 * W : 0.04 * W, Math.min(W, wp + (east ? along : -along)));
          el.style.width = (w / W * 100).toFixed(2) + "%";
          const h = isText ? el.offsetHeight : hp * w / wp;         // text reflows; an image keeps its aspect
          const [bx, by] = rot(sx * w / 2, sy * h / 2);
          el.style.left = ((px - bx - w / 2) / W * 100).toFixed(2) + "%";
          el.style.top = ((py - by - h / 2) / H * 100).toFixed(2) + "%";
          placeTbxBar();
        });
        return;
      }

      const start = { x: e.clientX, y: e.clientY, l: parseFloat(el.style.left), t: parseFloat(el.style.top) };
      const move = ev => {
        el.style.left = (start.l + ((ev.clientX - start.x) / s / W) * 100).toFixed(2) + "%";
        el.style.top = (start.t + ((ev.clientY - start.y) / s / H) * 100).toFixed(2) + "%";
        snapToGuides(el, slide, s, ev.altKey);
        placeTbxBar();
      };
      const up = () => {
        removeEventListener("pointermove", move); removeEventListener("pointerup", up);
        clearGuides(slide);
        pushSnapshotRaw(preDrag);
      };
      addEventListener("pointermove", move);
      addEventListener("pointerup", up);
    });

  }

  function pickFile(slot) {
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "image/*";
    inp.onchange = () => inp.files[0] && attachImage(inp.files[0], slot);
    inp.click();
  }

  /* --------------------------------------------------------- serialization */
  const isRelSrc = src => !!src && !/^(data:|blob:|https?:|\/\/)/i.test(src);

  async function relToDataURL(rel) {
    if (pending.has(rel)) return toDataURL(pending.get(rel));
    const res = await fetch(rel);
    if (!res.ok) throw new Error("fetch failed: " + rel);
    return toDataURL(await res.blob());
  }

  /* ------------------------------------------------- print-safe SVG grain */
  // feTurbulence grain baked into an SVG asset rasterizes at print resolution
  // into megabytes of incompressible noise per page — a 20-slide deck can top
  // 50MB and stall PDF viewers. At boot, strip turbulence layers out of SVG
  // <img>s (the original path stays in data-src, so saves and single-file
  // exports keep the untouched asset) and tag the figure data-grain; the
  // stylesheet paints an equivalent screen-only grain overlay that @media
  // print drops.
  async function degrainImages() {
    const cache = new Map();               // src -> sanitized blob URL | null
    for (const img of $$("img", deck)) {
      const src = img.dataset.src || img.getAttribute("src") || "";
      if (!/\.svg(\?|#|$)/i.test(src) && !/^data:image\/svg/i.test(src)) continue;
      let url = cache.get(src);
      if (url === undefined) {
        url = null;
        try {
          const text = await (await fetch(img.currentSrc || img.src)).text();
          if (/<feTurbulence/i.test(text)) {
            const doc = new DOMParser().parseFromString(text, "image/svg+xml");
            if (!doc.querySelector("parsererror")) {
              const noisy = [...doc.querySelectorAll("filter")]
                .filter(f => f.querySelector("feTurbulence") && f.id)
                .map(f => `(#${f.id})`);
              doc.querySelectorAll("[filter]").forEach(el => {
                const ref = el.getAttribute("filter");
                if (noisy.some(id => ref.includes(id))) el.remove();
              });
              // never swap in an image the strip emptied out
              const hasArt = [...doc.documentElement.children]
                .some(n => !/^(defs|style|title|desc|metadata|filter)$/i.test(n.localName));
              if (hasArt) url = URL.createObjectURL(new Blob(
                [new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" }));
            }
          }
        } catch { /* file:// page — fetch is blocked, leave the asset alone */ }
        cache.set(src, url);
      }
      if (!url) continue;
      if (!img.dataset.src) img.dataset.src = src;
      img.src = url;
      img.closest(".media")?.setAttribute("data-grain", "");
    }
  }

  /* ---------------------------------------------------- syntax highlight */
  // A ~60-line tokenizer instead of a highlighter library: decks must stay a
  // single offline file, and a code slide is at most 14 lines. Highlighting
  // is a VIEW of the <pre> — the plain text stays authoritative. It is
  // stripped while editing (contenteditable would shred the spans) and
  // flattened back to text on save, so a deck file never carries token markup.
  const HL_KEYWORDS = {
    js: "as async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield",
    ts: "abstract as async await break case catch class const continue declare default delete do else enum export extends finally for from function get if implements import in instanceof interface let namespace new of private protected public readonly return set static super switch this throw try type typeof var void while yield",
    py: "and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield",
    sh: "case do done elif else esac export fi for function if in local read return source then until while",
    go: "break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var",
    rust: "as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return static struct super trait type unsafe use where while",
    sql: "select from where group by order having join left right inner outer full on as insert into values update set delete create table drop alter add index and or not null is limit offset distinct union case when then end",
    css: "important from to and not only",
    json: "",
  };
  const HL_LITERAL = /\b(?:true|false|null|undefined|None|True|False|nil|self|this)\b/;
  const HL_HASH = /^(?:py|sh|yaml|yml|rb|toml|ini|conf)$/;

  const hlCache = new Map();          // lang -> compiled regex
  function hlRegex(lang) {
    if (hlCache.has(lang)) return hlCache.get(lang);
    const words = (HL_KEYWORDS[lang] ?? HL_KEYWORDS.js).trim().split(/\s+/).filter(Boolean);
    const parts = [
      ["com", HL_HASH.test(lang) ? /#[^\n]*/ : lang === "sql" ? /--[^\n]*|\/\*[\s\S]*?\*\// : /\/\/[^\n]*|\/\*[\s\S]*?\*\//],
      ["key", lang === "json" ? /"(?:\\.|[^"\\])*"(?=\s*:)/ : /(?!)/],
      ["str", /"""[\s\S]*?"""|'''[\s\S]*?'''|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/],
      ["num", /#[0-9a-fA-F]{3,8}\b|\b0[xXbB][\da-fA-F]+\b|\b\d+(?:\.\d+)?(?:e[-+]?\d+)?(?:px|em|rem|%|s|ms|vh|vw)?\b/],
      ["lit", HL_LITERAL],
      ["kw", words.length ? new RegExp(`\\b(?:${words.join("|")})\\b`, "i") : /(?!)/],
      ["fn", /\b[A-Za-z_$][\w$]*(?=\s*\()/],
      ["punc", /[{}()[\];,.:=+\-*/%<>!&|?~^]+/],
    ];
    const re = new RegExp(parts.map(([n, r]) => `(?<${n}>${r.source})`).join("|"), "g");
    hlCache.set(lang, re);
    return re;
  }

  // walk a compiled regex over the source, wrapping each match, escaping the rest
  function hlRun(src, re) {
    let out = "", last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(src))) {
      if (m[0] === "") { re.lastIndex++; continue; }
      out += escapeHtml(src.slice(last, m.index));
      const g = Object.keys(m.groups).find(k => m.groups[k] !== undefined);
      out += `<span class="tok tok--${g}">${escapeHtml(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + escapeHtml(src.slice(last));
  }

  // markup needs a two-level pass: text outside tags is content, not code
  const HL_TAG = /(?<str>"[^"]*"|'[^']*')|(?<tag>^<\/?[A-Za-z][\w:.-]*)|(?<attr>[A-Za-z_:][\w:.-]*(?=\s*=))|(?<punc>\/?>$|=)/g;
  function hlMarkup(src) {
    let out = "", last = 0, m;
    const re = /<!--[\s\S]*?-->|<\/?[A-Za-z][^>]*>?|<\/?[A-Za-z][\w:.-]*>/g;
    while ((m = re.exec(src))) {
      out += escapeHtml(src.slice(last, m.index));
      out += m[0].startsWith("<!--")
        ? `<span class="tok tok--com">${escapeHtml(m[0])}</span>`
        : hlRun(m[0], HL_TAG);
      last = m.index + m[0].length;
    }
    return out + escapeHtml(src.slice(last));
  }

  function detectLang(src) {
    if (/^\s*</.test(src) || /<\/[A-Za-z][\w:.-]*>/.test(src)) return "html";
    if (/^\s*[{[]/.test(src) && /"[^"]*"\s*:/.test(src)) return "json";
    if (/^\s*(?:def |class |import |from |@\w)/m.test(src) && /:\s*$/m.test(src)) return "py";
    if (/^\s*(?:#!|\$ |sudo |apt |brew |npm |npx |yarn |pip |git |curl |cd |echo )/m.test(src)) return "sh";
    if (/^\s*[.#@a-zA-Z\[][^\n{;]*\{[^}]*:/m.test(src) && !/=>|\bfunction\b/.test(src)) return "css";
    if (/\bpackage\s+\w+|\bfunc\s+\w+\s*\(/.test(src)) return "go";
    if (/\bfn\s+\w+\s*\(|\blet\s+mut\b/.test(src)) return "rust";
    if (/^\s*select\b[\s\S]*\bfrom\b/i.test(src)) return "sql";
    return "js";
  }

  // data-lang pins the language; data-lang="none" opts out entirely
  function highlight(pre) {
    if (editing || pre.isContentEditable) return;
    const src = pre.textContent;
    const lang = (pre.dataset.lang || detectLang(src)).toLowerCase();
    if (lang === "none" || lang === "text" || !src.trim()) { unhighlight(pre); return; }
    if (pre.dataset.hl === lang && pre.dataset.hlSrc === src) return;
    pre.innerHTML = /^(?:html|xml|svg|vue|jsx?-markup)$/.test(lang) ? hlMarkup(src) : hlRun(src, hlRegex(lang));
    pre.dataset.hl = lang;
    pre.dataset.hlSrc = src;
  }
  function unhighlight(pre) {
    if (!pre.dataset.hl) return;
    pre.textContent = pre.textContent;
    delete pre.dataset.hl;
    delete pre.dataset.hlSrc;
  }
  const highlightAll = () => outside($$(".slide--code pre", deck)).forEach(highlight);
  const unhighlightAll = () => outside($$("pre[data-hl]", deck)).forEach(unhighlight);

  // conservative compaction: strip comments, indentation and blank lines.
  // Line-interior whitespace is never touched, so CSS content strings and
  // JS template-literal HTML survive byte-meaningfully.
  const minifyCSS = css => css.replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n").map(l => l.trim()).filter(Boolean).join("\n");
  const minifyJS = js => js.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, "")
    .split("\n").map(l => l.trim()).filter(l => l && !l.startsWith("//")).join("\n");

  // bake every local asset into the clone. The slide markup stays at the top
  // of the file, hand-editable; the compacted stylesheet and runtime go to
  // the END of <body>, with a tiny guard in <head> so slides don't flash
  // unstyled while the tail parses. Images and the footer logo become
  // data: URIs. Absolute URLs (Google Fonts) stay as links. Throws when a
  // local file can't be read — e.g. a deck opened via file://, where fetch
  // is blocked.
  // prefer a pre-minified sibling (runtime.min.js, built by build.sh) over
  // compacting the readable source ourselves
  async function fetchAsset(path, compact) {
    try {
      const r = await fetch(path.replace(/\.(css|js)$/i, ".min.$1"));
      if (r.ok) return await r.text();
    } catch {}
    return compact(await (await fetch(path)).text());
  }

  // rewrite a stylesheet's relative url() references (fonts, ornaments,
  // icons) to data: URIs, resolving against the stylesheet's own folder —
  // themes/x.css referring to ../assets/y.woff2 must resolve correctly.
  // Anything with a #fragment passes through untouched — a data: URI can't
  // address a fragment (url(file.svg#filter) inlined would resolve to the
  // whole document, silently killing the filter/mask) — and so does anything
  // isRelSrc rejects, or a target that fails to fetch.
  const CSS_URL = /url\(\s*(['"]?)([^)'"]+)\1\s*\)/g;
  async function inlineCSSUrls(css, baseHref) {
    const base = new URL(baseHref, location.href);
    const done = new Map();
    for (const [raw, , u] of css.matchAll(CSS_URL)) {
      if (done.has(raw) || u.includes("#") || !isRelSrc(u)) continue;
      try {
        const res = await fetch(new URL(u, base));
        if (res.ok) done.set(raw, `url(${await toDataURL(await res.blob())})`);
      } catch { /* leave the reference as written */ }
    }
    return css.replace(CSS_URL, m => done.get(m) ?? m);
  }

  async function inlineAssets(root) {
    const css = [], js = [];
    // the deck's declared themes travel with the single file so the recipient
    // keeps the T key: each becomes its own <style data-theme> block, only the
    // active one enabled. Falls back to baking in just the active theme when
    // the list can't be resolved (missing files, no data-themes).
    const themeBlocks = [];
    let activeTheme = null;
    for (const link of [...root.querySelectorAll('link[rel="stylesheet"]')]) {
      const href = link.getAttribute("href");
      if (!isRelSrc(href)) continue;
      if (link.id === "theme") {
        activeTheme = href.match(/([^/]+)\.css$/)?.[1] ?? null;
        const names = [...new Set((root.querySelector("body").dataset.themes || "").trim().split(/\s+/).filter(Boolean))];
        for (const name of names.length ? names : [activeTheme].filter(Boolean)) {
          try {
            themeBlocks.push({ name, css: await inlineCSSUrls(await fetchAsset(`themes/${name}.css`, minifyCSS), `themes/${name}.css`) });
          } catch { /* theme file missing — leave it out */ }
        }
        // the active theme must be present even if data-themes forgot it
        if (activeTheme && !themeBlocks.some(t => t.name === activeTheme)) {
          try { themeBlocks.push({ name: activeTheme, css: await inlineCSSUrls(await fetchAsset(href, minifyCSS), href) }); } catch {}
        }
        link.remove();
        continue;
      }
      css.push(await inlineCSSUrls(await fetchAsset(href, minifyCSS), href));
      link.remove();
    }
    for (const s of [...root.querySelectorAll("script[src]")]) {
      const src = s.getAttribute("src");
      if (!isRelSrc(src)) continue;
      // "<\/" is byte-identical inside JS strings/regexes, and keeps the
      // inlined source from terminating its own <script> tag
      // ("<!--" and "<script" are escaped too: together they put the HTML parser in
      // the double-escaped state, where the real </script> no longer closes)
      js.push((await fetchAsset(src, minifyJS)).replace(/<\/script/gi, "<\\/script")
        .replace(/<!--/g, "<\\u0021--").replace(/<script/gi, "<\\u0073cript"));
      s.remove();
    }
    for (const img of [...root.querySelectorAll("img")]) {
      const rel = img.dataset.src || img.getAttribute("src");
      img.removeAttribute("data-src");
      if (isRelSrc(rel)) img.setAttribute("src", await relToDataURL(rel));
      else if (/^data:/i.test(rel)) img.setAttribute("src", rel);   // degrained standalone: restore the original data: URI
    }
    const body = root.querySelector("body");
    if (isRelSrc(body.dataset.logo)) body.dataset.logo = await relToDataURL(body.dataset.logo);
    // one theme baked in: nothing to cycle. A re-saved single file has no links left, but
    // still carries its themes as blocks, and slides with data-theme need the list
    if (themeBlocks.length < 2 && root.querySelectorAll("style[data-theme]").length < 2) body.removeAttribute("data-themes");
    if (css.length && !root.querySelector("#standalone-guard")) {
      const g = document.createElement("style");
      g.id = "standalone-guard";
      g.textContent = "body{visibility:hidden}";
      root.querySelector("head").append(g);
    }
    if (css.length) {
      const st = document.createElement("style");
      st.textContent = css.join("\n") + "\nbody{visibility:visible}";
      body.append(st);
    }
    // theme blocks come after the main bundle so they keep overriding runtime.css;
    // cycleTheme flips `media` between "" and "not all" to swap them
    for (const t of themeBlocks) {
      const st = document.createElement("style");
      st.dataset.theme = t.name;
      if (t.name !== activeTheme) st.media = "not all";
      st.textContent = t.css;
      body.append(st);
    }
    if (js.length) {
      const sc = document.createElement("script");
      sc.textContent = js.join("\n");
      body.append(sc);
    }
    root.dataset.standalone = "";
  }

  /* ---------------------------------------------------- per-slide options */
  // Every data-* option the runtime uses is declared here, split on the one
  // axis that matters: AUTHORED options are part of the deck and survive a
  // save; DERIVED ones are computed at display time and stripped from every
  // save, wherever they appear. Extensions declare theirs the same way:
  //   window.slaydy.options.declare({ name: "data-surface", derived: true })
  //   window.slaydy.options.declare({ name: "data-veil", label: "Veil",
  //     values: ["soft", "dense"], hint: "Scrim strength over the gradient." })
  // A declaration with `values` is validated at boot (typos warn instead of
  // failing silently) and gets a control in the edit-mode Slide-options panel
  // for free; `type: "flag"` renders an on/off switch there. `group` files the
  // row under a collapsible section ("Other" when absent) and `hint` is shown
  // as the row's (?) tooltip. Enums of more than three values become a dropdown. TRANSIENT is the
  // derived set — window.slaydy.transient.add() still works and is
  // equivalent to declaring { name, derived: true }.
  // "does this slide have one the runtime actually drives?" — the qualifier is
  // the point: an option whose targets all sit under [data-custom] has nothing
  // to change, and a control that silently does nothing is worse than one that
  // isn't offered. Every `when` below goes through this.
  const hasOwn = (s, sel) => outside($$(sel, s)).length > 0;

  const TRANSIENT = new Set();
  const OPTIONS = new Map();
  function declareOption(def) {
    const d = { on: "slide", type: def.values ? "enum" : (def.type || "text"), ...def };
    OPTIONS.set(d.name, d);
    if (d.derived) TRANSIENT.add(d.name);
    // the one validation pass waits for window load, so every extension has
    // declared by then; a declaration after that is validated on arrival
    if (optionsValidated) validateOption(d);
    return d;
  }
  const HERO = /\bslide--(title|section|statement|quote|number|end|full)\b/;
  let optionsValidated = false;
  [
    { name: "data-fit", derived: true },
    { name: "data-overflow", derived: true },
    { name: "data-tx", derived: true },
    { name: "data-chain", derived: true },
    { name: "data-step", derived: true },
    { name: "data-empty", derived: true },
    { name: "data-title", label: "Title", type: "text" },
    { name: "data-note", label: "Change request", type: "text" },
    { name: "data-transition", group: "Slide", label: "Transition", values: ["fade", "rise", "zoom", "push", "wipe", "none"], hint: "How this slide enters. Default follows the deck." },
    { name: "data-bare", group: "Slide", label: "Bare", type: "flag", hint: "Hide the footer — logo, label, page number." },
    { name: "data-ground", group: "Slide", label: "Ground", values: ["accent", "ink"],
      hint: "Paint this slide in the accent colour, or invert it. For act openers and the one slide that matters." },
    { name: "data-scale", group: "Slide", label: "Size", values: ["s", "l", "xl"],
      when: s => HERO.test(s.className), hint: "Size of the big text. Default is medium; large and extra large want fewer words." },
    { name: "data-anchor", group: "Slide", label: "Position",
      values: ["top-left", "top", "top-right", "left", "center", "right", "bottom-left", "bottom", "bottom-right"],
      when: s => HERO.test(s.className), hint: "Where the content sits on the slide. Default is the layout's own." },
    { name: "data-density", group: "Slide", label: "Dense", values: ["dense"],
      when: () => document.body.hasAttribute("data-use"),
      hint: "Smaller, reading-size type on this one slide, for a table or roadmap that has to stay whole." },
    { name: "data-reveal-all", group: "Content", label: "Reveal at once", type: "flag",
      hint: "Show progressive-reveal content immediately instead of step by step.",
      when: s => hasOwn(s, "[data-reveal]"),
      onchange: s => { markRevealSteps(); step = getSteps(s).length ? step : 0; applyReveal(s); } },
    { name: "data-sep", group: "Content", label: "Separator", values: ["dash", "en-dash", "slash", "pipe", "colon", "none"],
      when: s => hasOwn(s, ".meta"),
      hint: "Divider drawn between meta items. Deck-wide default lives on <body>.",
      onchange: s => $$(".meta", s).forEach(ensureSeparators) },
    { name: "data-list", group: "Content", label: "List style", values: ["numbers", "dots", "square", "dash", "chevron", "none"],
      // ...and not when every item already carries a glyph: on the bullets
      // layout a glyph replaces that item's marker outright
      // (.slide--bullets li:has(> .glyph)::before { content: none }), so the
      // picker would be choosing between markers nothing renders.
      when: s => outside($$(LIST_SELECTOR, s)).some(li =>
        !(li.closest(".slide--bullets") && li.querySelector(":scope > .glyph"))),
      hint: "Marker style for this slide's lists. Default is the layout's own — numbers for the list layout, a dash in compare columns.",
      onchange: ensureListMarkers },
    { name: "data-crop", on: "media", label: "Crop", values: ["cover", "contain"],
      hint: "How an image fills its slot — cover crops to fill, contain letterboxes. Toggled from the image's hover chip." },
    { name: "data-clean", group: "Slide", label: "Blank canvas", type: "flag",
      when: ".slide--placeholder, .slide--split",
      hint: "Hide the placeholder prompt and dashed frame, or on a split slide the image half — an empty surface for pasted images and text boxes. The image itself is kept." },
  ].forEach(declareOption);

  // where an option lives on a slide: the slide itself (on: "slide"), or the
  // first element the runtime drives that matches its `on` selector. "media"
  // is the runtime's own (the crop chip owns it) and never reaches the panel.
  const optTarget = (o, s) => o.on === "slide" ? s : outside($$(o.on, s))[0] || null;
  const inPanel = o => o.on !== "media" && !o.derived && (o.values || o.type === "flag");
  function validateOption(o) {
    if (o.on === "media" || !o.values) return;
    slides.forEach((s, i) => {
      const els = o.on === "slide" ? [s] : outside($$(o.on, s));
      els.forEach(el => {
        const v = el.getAttribute(o.name);
        if (v !== null && v !== "" && !o.values.includes(v))
          console.warn(`slaydy: slide ${i + 1} has ${o.name}="${v}"${el === s ? "" : ` on ${o.on}`} — expected one of: ${o.values.join(", ")}`);
      });
    });
  }
  // a brand's own transition: its name joins data-transition's values (so the
  // Transition control lists it and validation accepts it); the motion is the
  // brand's CSS on .slide[data-tx="<name>"].is-entering / .is-active / .is-leaving
  function addTransition(name) {
    if (!/^[a-z][a-z0-9-]*$/.test(name || "")) throw new Error(`slaydy.transitions.add: "${name}" — lowercase letters, digits and - only`);
    const o = OPTIONS.get("data-transition");
    if (!o.values.includes(name)) o.values = [...o.values.filter(v => v !== "none"), name, "none"];
    return name;
  }
  const validateOptions = () => OPTIONS.forEach(validateOption);

  // a copy opened from Export → View-only copy: no edit mode, and it stays that way
  const viewOnlyCopy = document.documentElement.hasAttribute("data-view-only");
  // Who is viewing a deck opened as an artifact (asked of the host at load, below):
  // pending | owner | editor | reader. Owner and editor save; a reader (viewer, commenter,
  // someone on the public link, or anyone the host can't name) gets the view-only deck.
  let artifactRole = "pending";
  // "in the host" is the host's own object, not the shell: a downloaded copy keeps the shell
  // but runs as an ordinary file, where presenter view and downloads work
  const inArtifact = () => !!(shellEl && window.claude?.use);
  // until the host answers (usually at once), nobody edits, saves or downloads, and the
  // toolbar shows neither Save nor "View only": a guess either way would be wrong for someone
  const artifactPending = () => inArtifact() && artifactRole === "pending";
  const artifactReader = () => inArtifact() && artifactRole === "reader";
  // view-only: a view-only copy, or an artifact this viewer can't write
  const isViewOnly = () => viewOnlyCopy || artifactReader();

  async function serialize({ inline, drop, view }) {
    const root = document.documentElement.cloneNode(true);
    // a subset export: the clone's slides line up with `slides` by index
    if (drop) root.querySelectorAll(".deck .slide").forEach((s, i) => { if (drop(i)) s.remove(); });
    // an in-flight count-up leaves a mid-animation value in the DOM — the
    // clone must get the pristine text, not the partial number
    const liveCounts = document.querySelectorAll('[data-animate="count"]');
    root.querySelectorAll('[data-animate="count"]').forEach((n, i) => {
      const live = liveCounts[i];
      if (live?._countRaf) n.textContent = countOriginal.get(live) ?? n.textContent;
    });
    // extensions get the clone before the strip pass — e.g. to bake an asset
    // bundle into a single-file export. waitUntil() defers the save for async
    // work (fetching assets to inline).
    const jobs = [];
    emit("serialize", { root, inline: !!inline, view: !!view, waitUntil: p => jobs.push(p) });
    await Promise.all(jobs);
    // view-only: what a reader shouldn't get — speaker notes, change requests,
    // the brief Claude reads, and HTML comments — and the flag that keeps it locked
    if (view) {
      root.querySelectorAll(".deck .notes, meta[name='slaydy-brief']").forEach(n => n.remove());
      root.querySelectorAll("[data-note]").forEach(n => n.removeAttribute("data-note"));
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT), comments = [];
      while (tw.nextNode()) comments.push(tw.currentNode);
      comments.forEach(c => c.remove());
      root.setAttribute("data-view-only", "");
    }
    root.querySelectorAll("[data-runtime],[data-gen]").forEach(n => n.remove());
    root.querySelectorAll(".slide").forEach(s => {
      s.classList.remove("is-active", "is-entering", "is-leaving");
    });
    TRANSIENT.forEach(a =>
      root.querySelectorAll(`[${a}]`).forEach(n => n.removeAttribute(a)));
    // a placeholder saves empty — except stickers, which ride along as
    // reference material for whoever fills the slide later
    root.querySelectorAll(".slide--placeholder").forEach(s => {
      [...s.children].forEach(c => { if (!c.classList.contains("sticker")) c.remove(); });
    });
    root.querySelectorAll(".is-revealed").forEach(n => n.classList.remove("is-revealed"));   // data-step itself is in TRANSIENT
    root.querySelector("body")?.removeAttribute("data-dir");
    root.querySelectorAll("[contenteditable]").forEach(n => {
      n.removeAttribute("contenteditable"); n.removeAttribute("spellcheck");
    });
    root.querySelectorAll(".sticker, .pin").forEach(n => n.classList.remove("is-sel"));
    root.querySelectorAll("[data-grain]").forEach(n => n.removeAttribute("data-grain"));   // re-derived at boot
    // --sep / --marker are painted onto the element from data-sep-text and
    // data-list-text at boot; the attributes are the source of truth, so the
    // resolved values never belong in the file
    root.querySelectorAll("[style*='--sep'], [style*='--marker']").forEach(n => {
      ["--sep", "--marker", "--marker-w", "--marker-h", "--marker-bg"]
        .forEach(v => n.style.removeProperty(v));
      if (!n.getAttribute("style")?.trim()) n.removeAttribute("style");
    });
    root.querySelectorAll("pre[data-hl]").forEach(p => {                                   // ditto: tokens are a view
      p.textContent = p.textContent;
      p.removeAttribute("data-hl"); p.removeAttribute("data-hl-src");
    });
    if (inline) {
      await inlineAssets(root);
    } else {
      root.querySelectorAll("img[data-src]").forEach(img => {
        img.setAttribute("src", img.dataset.src);
        img.removeAttribute("data-src");
      });
    }
    root.removeAttribute("style");
    root.classList.remove("is-loaded");                   // boot-time cover state, re-derived on open
    if (!root.classList.length) root.removeAttribute("class");
    root.querySelector("body").removeAttribute("class");
    return "<!doctype html>\n" + root.outerHTML + "\n";
  }

  const toDataURL = blob => new Promise(res => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.readAsDataURL(blob);
  });

  // named after the deck, like standalone.py does
  const deckFileName = (suffix = "") =>
    ((document.title || "").replace(/[\\/:*?"<>|]/g, "").trim() || "deck") + suffix + ".html";

  // explicit single-file export: one .html that opens anywhere, no siblings
  async function downloadStandalone({ drop, suffix = "", done, view } = {}) {
    view = view || isViewOnly();                          // a copy of a view-only copy stays view-only
    if (artifactPending()) return;
    if (inArtifact() && !downloadsCap) return toast(NO_DL);
    try {
      const blob = new Blob([await serialize({ inline: true, drop, view })], { type: "text/html" });
      const fname = deckFileName(suffix + (view ? " (view only)" : ""));
      if (downloadsCap) {                             // an artifact's sandbox blocks plain downloads
        await downloadsCap.save({ filename: fname, data: blob });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fname;
        a.click();
      }
      if (view) return toast(done || "View-only copy downloaded.");   // notes aren't in it: not a save
      if (!drop) { dirty = false; updateSaveUI(); }   // the changes are now in a file
      if (done) return toast(done);
      const pendingCount = $$("[data-note]").length;
      toast(pendingCount
        ? `Downloaded a copy with your changes — ${pendingCount} change request${pendingCount === 1 ? "" : "s"} still open. Hand this .html back to Claude to have them made.`
        : "Downloaded a copy with your changes — everything baked in, opens anywhere.");
    } catch (err) {
      console.warn(err);
      toast("Can't read the deck's files from a file:// page. Serve the folder, or ask Claude for a standalone copy.");
    }
  }

  /* ------------------------------------------------------- unsaved changes */
  // A deck is one file the browser can't write back to, so the only save is a download
  // (D, ⌘S, the Download copy button). Until then the button carries a dot and says so.
  let dirty = false;
  let deckVersion = 0;            // bumped on every edit; the presenter window refetches the deck when it changes
  const deckSession = Math.random().toString(36).slice(2);   // version restarts at 0 on reload; the session id keeps a reloaded deck distinct
  const deckV = () => deckSession + ":" + deckVersion;
  function markDirty() {
    deckVersion++;
    dirty = true;
    updateSaveUI();
    scheduleAutosave();
    scheduleSync();
  }

  const SAVE_TIP = "Download the deck as one self-contained .html";
  // the public link: the host offers no downloads there, its own Export (PDF) still works
  const NO_DL = "Downloads aren't available here. For a PDF, use Share, then Export, at the top of the page.";
  const ART_TIP = "Save your edits as the next version of this artifact";
  function updateSaveUI() {
    const b = $("#btn-single");
    if (!b) return;
    b.classList.toggle("has-unsaved", dirty);
    if (liveSyncs()) {
      b.classList.toggle("has-unsaved", dirty || syncFailed);
      b.dataset.tip = syncFailed ? "Couldn't save your last edits. Save makes a version with them."
        : dirty ? "Saving your edits…" : "Your edits are saved. Save makes them a new version of the artifact.";
      return;
    }
    if (savesInPlace()) {
      b.dataset.tip = dirty ? "Unsaved changes — save to keep them" : saveTip();
      const lbl = $("span", b); if (lbl) lbl.textContent = "Save";
      return;
    }
    b.dataset.tip = dirty ? "Unsaved changes — download a copy to keep them" : SAVE_TIP;
  }

  /* ------------------------------------------------------ artifact saving */
  // Opened as a Claude artifact (the page declares capabilities {artifact, downloads}),
  // Save publishes the deck as the next version of the artifact: Claude reads it from
  // there for the next review round. The viewer reloads to the new version, so the
  // place (slide, edit mode) is stashed first. Without the capability nothing changes.
  let artifactCap = null, downloadsCap = null, artifactReadOnly = false;
  // Owner and editor save and autosave; everyone else is a reader (isViewOnly). A refused
  // publish (the host knows better) turns saving off for this view.
  const artifactWrites = () => !!artifactCap && !artifactReadOnly && (artifactRole === "owner" || artifactRole === "editor");
  // Save writes in place — to the artifact, or to deck.html through serve.py — instead of downloading
  const savesInPlace = () => !!window.slaydyServer || (inArtifact() && artifactWrites());
  const autoSaves = () => inArtifact() && artifactWrites() && !liveSyncs();
  const saveTip = () => window.slaydyServer ? "Save to deck.html" : ART_TIP;
  const RESUME_KEY = "slaydy-resume";
  if (shellEl && window.claude?.use) {
    // the host's user capability needs no declaration; null (signed out, the public link,
    // an old host) can't be told from a reader, so it is one
    const roleOf = async () => {
      const u = await window.claude.use("user").catch(() => null);
      if (!u) return "reader";
      if (await u.isOwner()) return "owner";
      return (await u.canEdit()) ? "editor" : "reader";
    };
    Promise.all([window.claude.use("artifact").catch(() => null), roleOf().catch(() => "reader"),
                 window.claude.use("downloads").catch(() => null),
                 window.claude.use("db").catch(() => null), window.claude.use("assets").catch(() => null)])
      .then(([a, role, d, db, as]) => {
        artifactCap = a; artifactRole = role; downloadsCap = d;
        startLiveSync(db, as);
        renderToolbar(); updateSaveUI();
        resumeAfterSave();
      })
      .catch(err => {
        console.warn("[slaydy] artifact setup failed", err);
        if (artifactRole === "pending") artifactRole = "reader";   // never leave the toolbar undecided
        renderToolbar();
      });
  }

  // the page as the artifact host wants it: a full document in the host's own skeleton,
  // with this page's head items riding in <body> (shell + head markers come from
  // standalone.py --artifact and survive saves as ordinary nodes). Built from the same
  // save pass as every export, so edit-mode state never reaches the file.
  async function serializeArtifact() {
    const doc = new DOMParser().parseFromString(await serialize({ inline: true }), "text/html");
    const body = doc.body;
    const title = body.querySelector("title")?.textContent || document.title || "Deck";
    body.querySelectorAll("title, #slaydy-shell, [data-slaydy-anchor]").forEach(n => n.remove());
    const headBlock = artifactHeadBlock(doc);
    const keep = ["lang", "data-standalone", "data-view-only"];
    const shell = { html: {}, body: {} };
    keep.forEach(a => { if (doc.documentElement.hasAttribute(a)) shell.html[a] = doc.documentElement.getAttribute(a); });
    [...body.attributes].forEach(a => { if (a.name !== "class" || a.value) shell.body[a.name] = a.value; });
    shell.v = newVersionToken();   // a new version: live edits made against the old one no longer apply
    const json = JSON.stringify(shell).replace(/</g, "\\u003c");
    // the host's own reset, read back from the live page so the skeleton matches byte for byte
    const reset = [...document.head.querySelectorAll("style")].map(n => n.textContent).find(t => /\[hidden\]/.test(t)) ||
      ":root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}" +
      "body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}";
    const esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return `<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${reset}</style></head><body>` +
      `<title>${esc(title)}</title>\n<script type="application/json" id="slaydy-shell">${json}</script>\n` +
      `<div hidden data-slaydy-anchor></div>\n${headBlock}${body.innerHTML.trim()}\n</body></html>`;
  }
  // The deck's head items (brief, font links, style/script[data-deck], themes) between the
  // <!--slaydy-head--> markers. A page that opens with head-only tags is parsed with them in
  // <head> until its first body element, so on a page published before the anchor <div> they
  // sit in document.head, not in <body>: bring them back, or a save drops them. Only what lies
  // between the markers is ours; the host's own head nodes stay out.
  const HEAD_OPEN = "slaydy-head", HEAD_CLOSE = "/slaydy-head";
  function artifactHeadBlock(doc) {
    const inBody = [...doc.body.childNodes].some(n => n.nodeType === 8 && n.data.trim() === HEAD_OPEN);
    if (inBody) return "";
    const nodes = [...doc.head.childNodes];
    const a = nodes.findIndex(n => n.nodeType === 8 && n.data.trim() === HEAD_OPEN);
    const z = nodes.findIndex(n => n.nodeType === 8 && n.data.trim() === HEAD_CLOSE);
    let ours = a >= 0 && z > a ? nodes.slice(a + 1, z).filter(n => n.nodeType === 1)
      // markers lost too: fall back to what a deck puts in its head
      : [...doc.head.querySelectorAll("meta[name^='slaydy'], link[rel='preconnect'], link[rel='stylesheet'], " +
          "style[data-deck], script[data-deck], style[data-theme], style#standalone-guard")];
    ours = ours.filter(n => n.id !== "slaydy-shell" && n.localName !== "title");
    if (!ours.length) return "";
    return `<!--${HEAD_OPEN}-->\n${ours.map(n => n.outerHTML).join("\n")}\n<!--${HEAD_CLOSE}-->\n`;
  }

  /* ---------------------------------------------- saving through serve.py */
  // serve.py flags the deck page (window.slaydyServer) and owns two write endpoints: Save
  // rewrites deck.html with the clean slide markup (images as files in images/), and the
  // page reloads itself when deck.html changes underneath it. A save carries the mtime the
  // page last saw, so it can't overwrite an edit made on disk meanwhile (Claude, git).
  let diskMtime = window.slaydyMtime || null, diskWarned = false;
  const savedAssets = new Set();
  async function saveToServer() {
    const hdr = { "X-Slaydy": "1" };
    try {
      for (const [rel, blob] of pending) {
        if (savedAssets.has(rel)) continue;
        const r = await fetch("/__slaydy/asset?path=" + encodeURIComponent(rel), { method: "POST", headers: hdr, body: blob });
        if (!r.ok) throw new Error("couldn't write " + rel);
        savedAssets.add(rel);
      }
      const r = await fetch("/__slaydy/save", {
        method: "POST", body: await serialize({ inline: false }),
        headers: { ...hdr, "Content-Type": "text/html", ...(diskMtime ? { "X-Slaydy-Base": diskMtime } : {}) },
      });
      if (r.status === 409) {
        await downloadStandalone({ done: "deck.html changed on disk since you opened it, so nothing was overwritten. Your edits are in the copy just downloaded, and the page now reloads to the new version." });
        return;
      }
      if (!r.ok) throw new Error(await r.text());
      diskMtime = (await r.text()).trim(); diskWarned = false;
      dirty = false; updateSaveUI();
      toast("Saved to deck.html.");
    } catch (err) {
      console.warn("[slaydy] save failed", err);
      toast("Couldn't save. Is serve.py still running? Download a copy to keep your edits.");
    }
  }
  if (window.slaydyServer) setInterval(async () => {
    try {
      const m = (await (await fetch("/__slaydy/mtime", { cache: "no-store" })).text()).trim();
      if (!diskMtime) { diskMtime = m; return; }
      if (m === diskMtime) return;
      if (dirty) {
        if (!diskWarned) toast("deck.html changed on disk. Saving would overwrite it, so reload to take it, or download a copy of your edits.", { duration: 9000 });
        diskWarned = true;
        return;
      }
      try { sessionStorage.setItem(RESUME_KEY, JSON.stringify({ index, editing, msg: "Reloaded: deck.html changed on disk." })); } catch {}
      location.reload();
    } catch { /* server stopped: leave the page as it is */ }
  }, 1500);

  // Autosave, artifact only. A publish reloads the view, so it waits until the user has stopped
  // touching the page at all (typing, clicking, scrolling, changing slides), not merely stopped
  // editing: an idle timer counted from the last edit fires while they read the next slide. At
  // most once a minute (each publish is a version), and straight away when the page is hidden,
  // which is when someone leaves the chat. Leaving edit mode saves too. Server saves stay explicit.
  const AUTOSAVE_IDLE = 30000, AUTOSAVE_GAP = 60000;
  let autoTimer = 0, lastSaveAt = 0;
  function scheduleAutosave() {
    if (!shellEl || !window.claude?.use) return;
    clearTimeout(autoTimer);
    const wait = Math.max(AUTOSAVE_IDLE, lastSaveAt + AUTOSAVE_GAP - Date.now());
    autoTimer = setTimeout(() => { autoTimer = 0; if (dirty && autoSaves()) saveDeck(true); }, wait);
  }
  // any input while an autosave is pending pushes it back
  const deferAutosave = () => { if (autoTimer && !publishing) scheduleAutosave(); };
  ["pointerdown", "keydown", "wheel"].forEach(t => addEventListener(t, deferAutosave, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && liveSyncs()) flushSync();
    else if (document.hidden && dirty && autoSaves()) saveDeck(true);
  });

  // The reload a publish triggers comes back to where the user is when it lands, not where
  // they were when it started: show() and toggleEdit() restash while a publish is in flight.
  let publishing = false, publishMsg = "";
  function stashPlace() {
    try { sessionStorage.setItem(RESUME_KEY, JSON.stringify({ index, editing, msg: publishMsg })); } catch {}
  }
  addEventListener("pagehide", () => { if (publishing) stashPlace(); });

  async function saveDeck(auto) {
    if (window.slaydyServer) return saveToServer();
    if (artifactPending()) return;
    if (!savesInPlace()) return downloadStandalone();
    try {
      const html = await serializeArtifact();
      clearTimeout(autoTimer); autoTimer = 0;
      publishing = true; publishMsg = auto ? "Autosaved." : "Saved. This is the new version.";
      stashPlace();
      lastSaveAt = Date.now();
      if (!auto) toast("Saving…");
      await artifactCap.publish(html);                // success reloads this view to the new version
      publishing = false;
      dirty = false; updateSaveUI();
    } catch (err) {
      publishing = false;
      try { sessionStorage.removeItem(RESUME_KEY); } catch {}
      const code = err?.code;
      console.warn("[slaydy] artifact save failed", err);
      if (code === "conflict") return toast("Someone saved a newer version first — reloading to it. Your unsaved edits here are replaced.");
      if (code === "not_writer" || code === "not_granted" || code === "not_declared" || code === "consent_required" || code === "capability_disabled") {
        artifactReadOnly = true; renderToolbar(); updateSaveUI();
        return toast("This artifact is read-only for you, so saving is off. Download a copy to keep your edits.");
      }
      if (code === "too_large") return toast("The deck is too large to save as an artifact. Download a copy instead.");
      if (code === "rate_limited") return toast("Saving too often — wait a moment and try again.");
      toast("Couldn't save. Try again, or download a copy.");
    }
  }
  // back where the reload interrupted
  function resumeAfterSave() {
    let r = null;
    try { r = JSON.parse(sessionStorage.getItem(RESUME_KEY) || "null"); sessionStorage.removeItem(RESUME_KEY); } catch {}
    if (!r) return;
    show(Math.min(Math.max(0, r.index | 0), slides.length - 1), false, "fwd");
    if (r.editing && !editing) toggleEdit(true);
    if (r.msg) toast(r.msg);
  }

  /* ---------------------------------------------------------- live sync */
  // Artifact only, and only on a page built with a version token (shell.v, written by
  // standalone.py --artifact and by every republish). A publish is a version and reloads every
  // open view, so it can't be how edits save. Instead each changed slide is a document in the
  // artifact's db, and one state document lists the slide order against the version it was
  // made from:
  //   deck/state   { base: <shell.v>, order: ["b0", "s-k3j2", "b2", ...], attrs, by, at }
  //   slides/<key> { base, html, by, at }
  // "bN" is slide N of the published version, unchanged; any other key is a slide whose clean
  // markup (the save pass's) lives in slides/<key>. Every view applies the state live, so
  // editors see each other's edits and nothing reloads. Save still publishes: it bakes the
  // edits into a new version, whose new token leaves the old state behind. Claude reads the
  // state when it revises (standalone.py --apply-edits). Without db (an artifact published
  // before this, or a signed-out viewer) nothing here runs and saving works as before.
  const LIVE_BASE = (() => { try { return JSON.parse(shellEl?.textContent || "{}").v || ""; } catch { return ""; } })();
  const newVersionToken = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const SYNC_IDLE = 1200, SLIDE_DOC_MAX = 240 * 1024;
  TRANSIENT.add("data-sk");
  let liveDb = null, liveAssets = null, syncFailed = false;
  let baseSlides = null;              // clean markup of the published slides, by index
  let syncTimer = 0, syncing = null, syncAgain = false;
  const synced = new Map();           // key -> the markup the db holds for it, as this view last saw or wrote it
  let lastOrder = "";                 // the order this view last wrote or applied, joined
  let lastAttrs = "";
  let remoteState = null;
  const remoteSlides = new Map();     // key -> doc data
  const uploaded = new Map();         // data: URI or pending path -> asset url
  const liveSyncs = () => !!liveDb && !!LIVE_BASE && artifactWrites();
  const newKey = () => "s-" + Math.random().toString(36).slice(2, 10);

  // the save pass's markup, one string per slide in `slides` order, plus the saved attributes
  // of <html>, <body> and .deck. serialize() never drops a slide here, so indexes line up.
  async function cleanDeck() {
    const doc = new DOMParser().parseFromString(await serialize({ inline: false }), "text/html");
    const attrs = el => Object.fromEntries([...(el?.attributes || [])].filter(a => a.name !== "class" && a.name !== "style").map(a => [a.name, a.value]));
    return {
      slides: [...doc.querySelectorAll(".deck .slide")].map(n => n.outerHTML),
      attrs: { html: attrs(doc.documentElement), body: attrs(doc.body), deck: attrs(doc.querySelector(".deck")) },
    };
  }

  async function startLiveSync(db, as) {
    if (!db || !LIVE_BASE) return;
    liveDb = db; liveAssets = as;
    slides.forEach((s, i) => { if (!s.dataset.sk) s.dataset.sk = "b" + i; });
    lastOrder = slides.map(s => s.dataset.sk).join(" ");
    baseSlides = (await cleanDeck()).slides;
    updateSaveUI();
    const onErr = e => console.warn("[slaydy] live sync stopped", e?.code, e?.message);
    db.doc("deck/state").onSnapshot(snap => {
      remoteState = snap.exists ? snap.data() : null;
      scheduleApply();
    }, onErr);
    db.collection("slides").onSnapshot(snap => {
      snap.docChanges().forEach(c => {
        if (c.type === "removed") remoteSlides.delete(c.doc.id);
        else remoteSlides.set(c.doc.id, c.doc.data());
      });
      scheduleApply();
    }, onErr);
  }

  /* ---- local -> db */
  function scheduleSync() {
    if (!liveSyncs()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(flushSync, SYNC_IDLE);
  }
  async function flushSync() {
    clearTimeout(syncTimer);
    if (!liveSyncs() || !baseSlides) return;
    if (syncing) { syncAgain = true; return syncing; }
    syncing = (async () => {
      const version = deckVersion;
      try {
        await writeLive();
        syncFailed = false;
        if (deckVersion === version) { dirty = false; }
      } catch (err) {
        console.warn("[slaydy] live save failed", err);
        if (err?.tooLarge) {
          // a slide too big for one db document (an image that couldn't go to assets):
          // the edits go out as a version instead
          toast("This slide is too large to save as you go, so your edits were saved as a new version.");
          syncing = null;
          return saveDeck(true);
        }
        syncFailed = true;
        if (err?.code === "quota_exceeded") toast("The artifact's storage is full. Save to make a version with your edits.", { duration: 9000 });
      } finally {
        syncing = null;
        updateSaveUI();
      }
      if (syncAgain) { syncAgain = false; flushSync(); }
    })();
    return syncing;
  }
  async function writeLive() {
    let deckNow = await cleanDeck();
    const keyOf = () => {
      const seen = new Set();
      return slides.map((s, i) => {
        let k = s.dataset.sk;
        const base = /^b\d+$/.test(k || "") ? baseSlides[+k.slice(1)] : null;
        // a published slide that changed, a duplicate, or a new slide gets a key of its own
        if (!k || seen.has(k) || (base != null && base !== deckNow.slides[i]) || (k[0] === "b" && base == null)) {
          k = newKey(); s.dataset.sk = k;
        }
        seen.add(k);
        return k;
      });
    };
    let keys = keyOf();
    // images on changed slides go to the artifact's assets, so a slide document stays small
    let moved = false;
    for (let i = 0; i < slides.length; i++) {
      if (keys[i][0] === "b" || synced.get(keys[i]) === deckNow.slides[i]) continue;
      if (await uploadImages(slides[i])) moved = true;
    }
    if (moved) { deckNow = await cleanDeck(); keys = keyOf(); }
    const now = Date.now();
    for (let i = 0; i < slides.length; i++) {
      const k = keys[i], html = deckNow.slides[i];
      if (k[0] === "b" || synced.get(k) === html) continue;
      if (new Blob([html]).size > SLIDE_DOC_MAX) throw Object.assign(new Error("slide too large"), { tooLarge: true });
      await liveDb.doc("slides/" + k).set({ base: LIVE_BASE, html, by: deckSession, at: now });
      synced.set(k, html);
    }
    const order = keys.join(" "), attrs = JSON.stringify(deckNow.attrs);
    if (order !== lastOrder || attrs !== lastAttrs || remoteState?.base !== LIVE_BASE) {
      await liveDb.doc("deck/state").set({ base: LIVE_BASE, order: keys, attrs: deckNow.attrs, by: deckSession, at: now });
      lastOrder = order; lastAttrs = attrs;
    }
    // slide documents nothing points to any more. Only ones older than a minute: another
    // editor may have written a slide and not yet the state that lists it.
    const live = new Set(keys);
    for (const [k, d] of remoteSlides) {
      if (live.has(k) || now - (d.at || 0) < 60000) continue;
      if (d.base === LIVE_BASE && (remoteState?.order || []).includes(k)) continue;
      liveDb.doc("slides/" + k).delete().catch(() => {});
    }
  }
  async function uploadImages(slide) {
    let moved = false;
    for (const img of $$("img", slide)) {
      const ref = img.dataset.src || img.getAttribute("src") || "";
      const blob = pending.get(ref) || (/^data:/i.test(ref) ? ref : null);
      if (!blob) continue;
      let url = uploaded.get(ref);
      if (!url && liveAssets) {
        try {
          const data = typeof blob === "string" ? await (await fetch(blob)).blob() : blob;
          url = (await liveAssets.upload(data)).url;
          uploaded.set(ref, url);
        } catch (err) { console.warn("[slaydy] image upload failed", err); }
      }
      if (!url) continue;                  // left inline: the size check decides
      img.src = url; img.removeAttribute("data-src");
      moved = true;
    }
    return moved;
  }

  /* ---- db -> this view */
  let applyTimer = 0;
  function scheduleApply() { clearTimeout(applyTimer); applyTimer = setTimeout(applyRemote, 60); }
  let applying = false, applyDeferred = false;
  addEventListener("focusout", () => { if (applyDeferred) scheduleApply(); });
  async function applyRemote() {
    if (!baseSlides || applying) return;
    const st = remoteState;
    if (!st || st.base !== LIVE_BASE || !Array.isArray(st.order)) return;   // nothing yet, or made from an older version
    const want = st.order.map(k => ({ k, html: k[0] === "b" ? baseSlides[+k.slice(1)] : remoteSlides.get(k)?.html }));
    if (want.some(w => w.html == null)) return;                             // a slide document hasn't arrived yet
    applying = true;
    try {
      if (syncing) await syncing;
      const deckNow = await cleanDeck();
      const liveByKey = new Map(slides.map((s, i) => [s.dataset.sk, { el: s, html: deckNow.slides[i] }]));
      // edited here and not yet written: this view's version stands, and its next write wins
      const localOnly = k => { const l = liveByKey.get(k); return l && (k[0] === "b" ? l.html !== baseSlides[+k.slice(1)] : l.html !== synced.get(k)); };
      const focusIn = document.activeElement?.closest?.(".slide");
      const ownOrder = slides.map(s => s.dataset.sk).join(" ");
      const takeOrder = st.by !== deckSession && ownOrder === lastOrder;   // no move, add or delete waiting here
      const wantByKey = new Map(want.map(w => [w.k, w.html]));
      const deferred = new Set();
      let changed = false;
      const next = [];
      for (const k of takeOrder ? st.order : slides.map(s => s.dataset.sk)) {
        const l = liveByKey.get(k), html = wantByKey.get(k);
        if (l && (html == null || l.html === html || localOnly(k))) { next.push(l.el); continue; }
        if (l && l.el === focusIn) { next.push(l.el); deferred.add(k); continue; }   // being typed in: once it loses focus
        if (html == null) continue;
        const tpl = document.createElement("template");
        tpl.innerHTML = html.trim();
        const el = tpl.content.firstElementChild;
        el.dataset.sk = k;
        next.push(el); changed = true;
      }
      for (const w of want) if (w.k[0] !== "b" && !deferred.has(w.k)) synced.set(w.k, w.html);
      applyDeferred = deferred.size > 0;
      if (takeOrder) lastOrder = st.order.join(" ");
      if (takeOrder && next.map(e => e.dataset.sk).join(" ") !== ownOrder) changed = true;
      if (st.by !== deckSession && st.attrs) changed = applyAttrs(st.attrs) || changed;
      lastAttrs = JSON.stringify(st.attrs || {});
      if (!changed) return;
      const cur = slides[index];
      const keep = next.indexOf(cur);
      closePopover();
      slides.forEach(s => { if (!next.includes(s)) s.remove(); });
      next.forEach(el => deck.append(el));          // append moves existing nodes into the new order
      decorate();
      slides = $$(".slide", deck);
      show(keep >= 0 ? keep : Math.min(index, slides.length - 1), false, null, keep < 0);
      if (editing) enableEditing();
      if (overviewOpen) buildOverview();
      fit();
      deckVersion++;                                // the presenter window refetches
    } finally {
      applying = false;
    }
  }
  function applyAttrs(a) {
    let changed = false;
    const put = (el, map) => {
      if (!el || !map) return;
      for (const [k, v] of Object.entries(map)) {
        if (el.getAttribute(k) !== v) { el.setAttribute(k, v); changed = true; }
      }
    };
    put(document.documentElement, a.html); put(document.body, a.body); put(deck, a.deck);
    return changed;
  }

  /* ------------------------------------------------------------ undo / redo */
  let undoStack = [];
  let redoStack = [];
  const UNDO_CAP = 100;

  function pushSnapshotRaw(html) {
    undoStack.push({ html, index });
    if (undoStack.length > UNDO_CAP) undoStack.shift();
    redoStack = [];
    markDirty();
    updateUndoUI();
  }
  const snapshot = () => pushSnapshotRaw(deck.innerHTML);

  function restore(snap) {
    const { html, index: at } = typeof snap === "string" ? { html: snap, index } : snap;
    closePopover();   // an open popover holds references into the DOM being replaced
    selectedSticker = null; syncTbxBar();
    deck.innerHTML = html;
    decorate();
    slides = $$(".slide", deck);
    show(Math.min(at, slides.length - 1), true, null, true);
    if (editing) enableEditing();
    if (overviewOpen) { ovSelected = index; buildOverview(); }  // undo of an overview reorder
    fit();
    markDirty();
    updateUndoUI();
  }
  function undo() {
    if (!undoStack.length) return;
    redoStack.push({ html: deck.innerHTML, index });
    restore(undoStack.pop());
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push({ html: deck.innerHTML, index });
    restore(redoStack.pop());
  }
  function updateUndoUI() {
    $("#btn-undo")?.classList.toggle("is-disabled", !undoStack.length);
  }

  // text edits: commit the pre-edit state to the undo stack on blur, or after
  // 800ms of idle typing (whichever comes first) — not on every keystroke.
  let preEditHTML = null;
  function commitTextEdit() {
    if (preEditHTML !== null && preEditHTML !== deck.innerHTML) pushSnapshotRaw(preEditHTML);
    preEditHTML = deck.innerHTML;
    // the edited text is the new pristine value — a stale cache would make the
    // next count-up restore the old number over the edit
    $$('[data-animate="count"]', deck).forEach(el => countOriginal.set(el, el.textContent));
  }
  const idleCommit = debounce(() => { if (preEditHTML !== null) commitTextEdit(); }, 800);

  function initTextUndo() {
    deck.addEventListener("focusin", e => {
      if (e.target.isContentEditable) preEditHTML ??= deck.innerHTML;
    });
    deck.addEventListener("focusout", e => {
      if (e.target.isContentEditable) { commitTextEdit(); preEditHTML = null; }
    });
    deck.addEventListener("input", () => { if (editing) idleCommit(); });
  }

  /* ------------------------------------------------------------ slide ops */
  const LAYOUTS = [
    { key: "blank", label: "Blank", html: () => `<section class="slide slide--blank" data-title="Blank"></section>` },
    { key: "title", label: "Title", html: () => `<section class="slide slide--title" data-bare data-title="Title"><p class="eyebrow">Kicker</p><h1 class="display">Headline goes here</h1><div class="meta"><span>Author</span><span>Date</span></div></section>` },
    { key: "section", label: "Section", html: () => `<section class="slide slide--section" data-bare data-title="Section"><p class="index">01</p><h2 class="display">Name</h2></section>` },
    { key: "statement", label: "Statement", html: () => `<section class="slide slide--statement" data-title="Statement"><p class="eyebrow">Kicker</p><h2 class="display">Headline goes here</h2><p class="lead">One sentence of support.</p></section>` },
    { key: "quote", label: "Quote", html: () => `<section class="slide slide--quote" data-title="Quote"><blockquote class="serif">Quotation goes here.</blockquote><figcaption><span class="caption">Attribution</span></figcaption></section>` },
    { key: "bullets", label: "Bullets", html: () => `<section class="slide slide--bullets" data-title="Bullets"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><ul><li>One sentence per bullet.</li><li>One sentence per bullet.</li><li>One sentence per bullet.</li></ul></section>` },
    { key: "agenda", label: "Agenda", html: () => `<section class="slide slide--agenda" data-title="Agenda"><div class="stack stack--sm"><p class="eyebrow">Contents</p><h2 class="h1">Headline goes here</h2></div><ol><li><span class="t">Item one</span><span class="n">01</span></li><li><span class="t">Item two</span><span class="n">02</span></li></ol></section>` },
    { key: "split", label: "Split", html: () => `<section class="slide slide--split" data-title="Split"><figure class="media split__media"></figure><div class="split__body"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2><p class="body">One sentence of support.</p></div></section>` },
    { key: "split-figure", label: "Split graphic", html: () => `<section class="slide slide--split is-flipped" data-title="Split graphic"><figure class="split__figure"><p class="stat__num accent">0</p><p class="body">What the number counts.</p></figure><div class="split__body"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2><p class="body">One sentence of support.</p></div></section>` },
    { key: "callout", label: "Callout", html: () => `<section class="slide slide--callout" data-title="Callout"><figure class="media callout__media"><i class="pin" style="left:30%;top:30%"></i><i class="pin" style="left:62%;top:58%"></i></figure><div class="callout__body"><p class="eyebrow">Kicker</p><h2 class="h2">Headline goes here</h2><ol class="callout__notes"><li>One sentence per pin.</li><li>One sentence per pin.</li></ol></div></section>` },
    { key: "callout-full", label: "Full callout", html: () => `<section class="slide slide--callout-full" data-bare data-title="Full callout"><figure class="media callout__media"><i class="pin" style="left:28%;top:32%"></i><i class="pin" style="left:56%;top:60%"></i></figure><div class="callout__box"><h3 class="h3">Headline goes here</h3><ol class="callout__notes"><li>One sentence per pin.</li><li>One sentence per pin.</li></ol></div></section>` },
    { key: "cards", label: "Cards", html: () => `<section class="slide slide--cards" data-title="Cards"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><div class="cards"><article class="card"><p class="num">01</p><h3 class="h3">Card title</h3><p class="body">One sentence per card.</p></article><article class="card"><p class="num">02</p><h3 class="h3">Card title</h3><p class="body">One sentence per card.</p></article><article class="card"><p class="num">03</p><h3 class="h3">Card title</h3><p class="body">One sentence per card.</p></article></div></section>` },
    { key: "bento", label: "Bento", html: () => `<section class="slide slide--bento" data-title="Bento"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><div class="bento"><article class="cell cell--wide"><h3 class="h3">Lead cell</h3><p class="body">One sentence for the biggest idea.</p></article><article class="cell"><p class="stat__num">0</p><p class="body">One line.</p></article><article class="cell"><h3 class="h3">Cell title</h3><p class="body">One line.</p></article><article class="cell"><h3 class="h3">Cell title</h3><p class="body">One line.</p></article><article class="cell cell--accent"><h3 class="h3">Cell title</h3><p class="body">One line.</p></article></div></section>` },
    { key: "stats", label: "Stats", html: () => `<section class="slide slide--stats" data-title="Stats"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><div class="stats"><div class="stat"><p class="stat__num">0</p><p class="body">One sentence per stat.</p></div><div class="stat"><p class="stat__num">0</p><p class="body">One sentence per stat.</p></div><div class="stat"><p class="stat__num">0</p><p class="body">One sentence per stat.</p></div></div></section>` },
    { key: "number", label: "Big number", html: () => `<section class="slide slide--number" data-title="Big number"><p class="eyebrow">Kicker</p><p class="stat__num">0</p><p class="lead">One sentence putting the number in context.</p></section>` },
    { key: "compare", label: "Compare", html: () => `<section class="slide slide--compare" data-title="Compare"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><div class="compare"><article class="col"><h3 class="h3">Before</h3><ul><li>One sentence per point.</li><li>One sentence per point.</li><li>One sentence per point.</li></ul></article><article class="col col--accent"><h3 class="h3">After</h3><ul><li>One sentence per point.</li><li>One sentence per point.</li><li>One sentence per point.</li></ul></article></div></section>` },
    { key: "table", label: "Table", html: () => `<section class="slide slide--table" data-title="Table"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><table><thead><tr><th>Row label</th><th>Column</th><th>Column</th></tr></thead><tbody><tr><td>Row label</td><td>Short cell.</td><td>Short cell.</td></tr><tr><td>Row label</td><td>Short cell.</td><td>Short cell.</td></tr><tr><td>Row label</td><td>Short cell.</td><td>Short cell.</td></tr></tbody></table></section>` },
    { key: "chart", label: "Chart", html: () => `<section class="slide slide--chart" data-title="Chart"><h2 class="h1">Headline states the finding</h2><div class="chart__row"><figure class="chart" data-chart="column" data-key="3"><table><thead><tr><th>Label</th><th>Value</th></tr></thead><tbody><tr><td>A</td><td>40</td></tr><tr><td>B</td><td>55</td></tr><tr><td>C</td><td>80</td></tr></tbody></table><figcaption>Source</figcaption></figure></div></section>` },
    { key: "timeline", label: "Timeline", html: () => `<section class="slide slide--timeline" data-title="Timeline"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><div class="timeline"><div class="step"><p class="caption">Q1</p><h3 class="h3">Milestone</h3><p class="body">One line.</p></div><div class="step"><p class="caption">Q2</p><h3 class="h3">Milestone</h3><p class="body">One line.</p></div><div class="step"><p class="caption">Q3</p><h3 class="h3">Milestone</h3><p class="body">One line.</p></div><div class="step"><p class="caption">Q4</p><h3 class="h3">Milestone</h3><p class="body">One line.</p></div></div></section>` },
    { key: "full", label: "Image + text", html: () => `<section class="slide slide--full" data-title="Image + text"><figure class="media bleed"></figure><div class="overlay"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2><p class="lead">One sentence of support.</p></div></section>` },
    { key: "image", label: "Full image", html: () => `<section class="slide slide--image" data-bare data-title="Image"><figure class="media bleed"></figure><p class="credit">Caption or credit — clear this to remove it.</p></section>` },
    { key: "gallery", label: "Gallery", html: () => `<section class="slide slide--gallery" data-title="Gallery"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><div class="gallery"><figure class="media"></figure><figure class="media"></figure><figure class="media"></figure></div></section>` },
    { key: "code", label: "Code", html: () => `<section class="slide slide--code" data-title="Code"><div class="stack stack--sm"><p class="eyebrow">Kicker</p><h2 class="h1">Headline goes here</h2></div><pre>code goes here</pre></section>` },
    { key: "end", label: "End", html: () => `<section class="slide slide--end" data-bare data-title="End"><p class="eyebrow">Fin</p><h2 class="display">Headline goes here</h2></section>` },
  ];

  // brands add (or retire) picker layouts: slaydy.layouts.add({ key, label, html, wireframe? })
  // html is a string or a function returning one; wireframe is the tile's inner
  // markup (<i> blocks positioned in %, as in tileWireframe). Adding an existing
  // key replaces that entry in place.
  const layoutWF = new Map();
  function addLayout(def) {
    const { key, label, html, wireframe } = def || {};
    if (!key || typeof key !== "string") throw new Error("slaydy.layouts.add: needs a key");
    if (typeof html !== "string" && typeof html !== "function") throw new Error(`slaydy.layouts.add("${key}"): html must be a string or a function`);
    const l = { key, label: label || key, html: typeof html === "function" ? html : () => html };
    const at = LAYOUTS.findIndex(x => x.key === key);
    at < 0 ? LAYOUTS.push(l) : (LAYOUTS[at] = l);
    if (wireframe != null) layoutWF.set(key, String(wireframe)); else layoutWF.delete(key);
    return key;
  }
  function removeLayout(key) {
    const at = LAYOUTS.findIndex(x => x.key === key);
    if (at >= 0) LAYOUTS.splice(at, 1);
    layoutWF.delete(key);
    return at >= 0;
  }

  function insertSlideHTML(html) {
    snapshot();
    slides[index].insertAdjacentHTML("afterend", html);
    decorate(); slides = $$(".slide", deck); show(index + 1);
  }
  function insertLayout(key) {
    const l = LAYOUTS.find(l => l.key === key);
    if (l) insertSlideHTML(l.html());
  }
  function insertPlaceholder(note) {
    const t = (note || "").trim();
    insertSlideHTML(`<section class="slide slide--placeholder" data-title="TBD"${t ? ` data-note="${escapeHtml(t)}"` : ""}></section>`);
  }

  function duplicateSlide() {
    snapshot();
    const clone = slides[index].cloneNode(true);
    clone.removeAttribute("data-note");
    $(".badge.req", clone)?.remove();
    slides[index].after(clone);
    decorate(); slides = $$(".slide", deck); show(index + 1);
  }
  function deleteSlide() {
    if (slides.length < 2) return toast("Can't delete the last slide.");
    snapshot();
    const doomedIndex = index;
    const html = { html: deck.innerHTML, index };
    slides[index].remove();
    slides = $$(".slide", deck); decorate();
    show(Math.min(doomedIndex, slides.length - 1), true, null, true);
    toast("Slide deleted", { action: "Undo", key: KEY.cmd + "Z", onAction: () => restore(html), duration: 8000 });
  }

  /* ------------------------------------------------------- bullets / delete-element */
  function isEditableLeaf(el) {
    return el?.nodeType === 1 && el.hasAttribute("contenteditable");
  }
  function placeCaret(el, atEnd) {
    if (!el) return;
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(!atEnd);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // is the caret on the first (top) / last (bottom) visual line of `el`?
  // Compared via client rects, so it works inside the scaled deck — both
  // the caret box and the text box shrink by the same factor.
  function caretAtEdge(el, top) {
    const sel = getSelection();
    if (!sel.rangeCount) return true;
    const r = sel.getRangeAt(0).cloneRange();
    r.collapse(top);
    const rect = r.getBoundingClientRect();
    if (!rect.height) return true;                 // empty element — no caret box
    const full = document.createRange();
    full.selectNodeContents(el);
    const fRect = full.getBoundingClientRect();
    if (!fRect.height) return true;
    return top ? rect.top - fRect.top < rect.height * .5
               : fRect.bottom - rect.bottom < rect.height * .5;
  }

  // find the nearest <strong> ancestor of `node`, stopping at `leaf` — used
  // to test whether a selection endpoint already sits inside emphasis
  function closestStrongWithin(node, leaf) {
    let n = node.nodeType === 1 ? node : node.parentElement;
    while (n && n !== leaf) {
      if (n.tagName === "STRONG") return n;
      n = n.parentElement;
    }
    return null;
  }

  // un-nest: a <strong> that lands fully or partially inside `frag` (from
  // Range#extractContents, which already splits boundary elements) gets
  // replaced by its children — emphasis never nests
  function stripStrongs(root) {
    root.querySelectorAll("strong").forEach(s => {
      const p = s.parentNode;
      while (s.firstChild) p.insertBefore(s.firstChild, s);
      p.removeChild(s);
    });
  }

  function pruneEmptyStrongs(el) {
    $$("strong", el).forEach(s => { if (!s.textContent) s.remove(); });
  }

  // wrap `range` in a fresh <strong>, absorbing any strong siblings it now
  // touches so two adjacent emphasis runs collapse into one element
  function wrapStrong(range) {
    const frag = range.extractContents();
    stripStrongs(frag);
    let strong = document.createElement("strong");
    strong.appendChild(frag);
    range.insertNode(strong);
    const prev = strong.previousSibling;
    if (prev?.nodeType === 1 && prev.tagName === "STRONG") {
      while (strong.firstChild) prev.appendChild(strong.firstChild);
      strong.remove();
      strong = prev;
    }
    const next = strong.nextSibling;
    if (next?.nodeType === 1 && next.tagName === "STRONG") {
      while (next.firstChild) strong.appendChild(next.firstChild);
      next.remove();
    }
    return strong;
  }

  // remove `strong`, splitting it so any part of it outside `range` stays
  // emphasised — the part inside `range` is what the selection asked to unbold
  function unwrapStrong(strong, range) {
    const parent = strong.parentNode;
    const beforeRange = document.createRange();
    beforeRange.setStart(strong, 0);
    beforeRange.setEnd(range.startContainer, range.startOffset);
    const beforeFrag = beforeRange.extractContents();
    const afterRange = document.createRange();
    afterRange.setStart(range.endContainer, range.endOffset);
    afterRange.setEnd(strong, strong.childNodes.length);
    const afterFrag = afterRange.extractContents();

    if (beforeFrag.hasChildNodes()) {
      const beforeStrong = document.createElement("strong");
      beforeStrong.appendChild(beforeFrag);
      parent.insertBefore(beforeStrong, strong);
    }
    // empty text-node markers bracket the unwrapped run so the selection
    // can be rebuilt around it once the strong tag is gone
    const selStart = document.createTextNode("");
    parent.insertBefore(selStart, strong);
    while (strong.firstChild) parent.insertBefore(strong.firstChild, strong);
    const selEnd = document.createTextNode("");
    parent.insertBefore(selEnd, strong);
    const afterAnchor = strong.nextSibling;
    parent.removeChild(strong);
    if (afterFrag.hasChildNodes()) {
      const afterStrong = document.createElement("strong");
      afterStrong.appendChild(afterFrag);
      parent.insertBefore(afterStrong, afterAnchor);
    }
    return { selStart, selEnd };
  }

  // ⌘A selects at the element level, leaving both endpoints outside any
  // strong — if the range still holds exactly one emphasis run (and nothing
  // else), the intent is to unwrap it, not re-wrap what's already emphasised
  function soleStrongIn(range, el) {
    let sole = null;
    for (const n of range.cloneContents().childNodes) {
      if (n.nodeType === 3 && !n.textContent) continue;
      if (n.nodeType === 1 && n.tagName === "STRONG" && !sole) { sole = n; continue; }
      return null;
    }
    return sole ? $$("strong", el).find(s => range.intersectsNode(s)) || null : null;
  }

  // ⌘/Ctrl+B: toggle <strong> emphasis on the current selection. One leaf
  // only — a selection crossing leaves, or collapsed to a caret, is a no-op.
  function toggleEmphasis(el) {
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return;

    snapshot();

    const startStrong = closestStrongWithin(range.startContainer, el);
    const endStrong = closestStrongWithin(range.endContainer, el);
    const target = startStrong && startStrong === endStrong
      ? startStrong : soleStrongIn(range, el);

    if (target) {
      const { selStart, selEnd } = unwrapStrong(target, range);
      pruneEmptyStrongs(el);
      // set the selection around the markers BEFORE normalizing — normalize()
      // is spec'd to keep live ranges valid through the merges/removals it does
      const newRange = document.createRange();
      newRange.setStartAfter(selStart);
      newRange.setEndBefore(selEnd);
      sel.removeAllRanges();
      sel.addRange(newRange);
      el.normalize();
    } else {
      const strong = wrapStrong(range);
      pruneEmptyStrongs(el);
      el.normalize();
      const newRange = document.createRange();
      newRange.selectNodeContents(strong);
      sel.removeAllRanges();
      sel.addRange(newRange);
    }
    measureOverflow(slides[index]);
  }

  /* Pasting a URL into text makes a link. With words selected they become
     the link text; at a bare caret the URL is inserted, shown without its
     https:// so it reads like a slide, not a browser bar. Pasting over part of
     an existing link re-points it. Anything else pastes as plain text. */
  function pastedUrl(cb) {
    const t = (cb?.getData("text/plain") || "").trim();
    if (/^www\.[^\s<>"]+\.[^\s<>"]+$/i.test(t)) return "https://" + t;
    return /^(https?:\/\/|mailto:)[^\s<>"]+$/i.test(t) ? t : "";
  }
  const linkLabel = url => url.replace(/^mailto:/i, "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
  function closestLinkWithin(node, leaf) {
    let n = node.nodeType === 1 ? node : node.parentElement;
    while (n && n !== leaf) { if (n.tagName === "A") return n; n = n.parentElement; }
    return null;
  }
  function pasteLink(el, url) {
    const sel = getSelection();
    if (!sel.rangeCount) return false;
    const range = sel.getRangeAt(0);
    if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return false;
    const start = closestLinkWithin(range.startContainer, el);
    if (range.collapsed && start) return false;          // caret inside a link: plain paste
    // flush typing so far as its own undo step, then commit the paste as another
    preEditHTML ??= deck.innerHTML;
    commitTextEdit();
    let a;
    if (!range.collapsed && start && start === closestLinkWithin(range.endContainer, el)) {
      a = start;
    } else {
      a = document.createElement("a");
      if (range.collapsed) a.textContent = linkLabel(url);
      else {
        const frag = range.extractContents();
        frag.querySelectorAll("a").forEach(x => x.replaceWith(...x.childNodes));   // links never nest
        a.appendChild(frag);
      }
      range.insertNode(a);
      $$("a", el).forEach(x => { if (!x.textContent) x.remove(); });
    }
    a.setAttribute("href", url);
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener");
    el.normalize();
    const r = document.createRange();
    r.setStartAfter(a); r.collapse(true);              // caret after the link, as in a doc editor
    sel.removeAllRanges();
    sel.addRange(r);
    commitTextEdit();
    measureOverflow(slides[index]);
    return true;
  }

  function initBulletEditing() {
    deck.addEventListener("keydown", e => {
      if (!editing) return;
      const el = e.target;
      if (!isEditableLeaf(el)) return;
      const tag = el.tagName;
      const notesOl = tag === "LI" ? el.closest(".callout__notes") : null;
      // any list in any layout — compare columns, agenda, bullets alike
      const listEl = tag === "LI" && !notesOl ? el.closest("ul, ol") : null;
      // table cells. rowEl is a body row only — a header row has no row to
      // add below it, and thead never shrinks
      const cellEl = tag === "TD" || tag === "TH" ? el : null;
      const rowEl = cellEl?.closest("tbody") ? cellEl.closest("tr") : null;

      // ⌘/Ctrl+B: emphasis toggle — see toggleEmphasis for the wrap/unwrap logic
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleEmphasis(el);
        return;
      }

      // A line break within the element, in any editable leaf. Shift+Enter is
      // the documented gesture; plain Enter lands here too once no list and no
      // table row is waiting for it (a <pre> keeps its own newlines) — the browser would
      // otherwise insert a bare "\n", which renders while plaintext-only puts
      // white-space: pre-wrap on the element and silently collapses the moment
      // editing stops, so the break would vanish on save.
      // plaintext-only blocks insertHTML, so place the <br> via the range API
      if (e.key === "Enter" &&
          (e.shiftKey || (!listEl && !notesOl && !cellEl && tag !== "PRE"))) {
        e.preventDefault();
        const sel = getSelection();
        if (!sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const br = document.createElement("br");
        range.insertNode(br);
        // a lone trailing <br> doesn't render a caret line — pad with a twin
        if (!br.nextSibling) br.after(document.createElement("br"));
        range.setStartAfter(br);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        measureOverflow(slides[index]);
        return;
      }

      // ⌥↑ / ⌥↓ moves a list item within its list. Callout notes carry
      // their pin along (pins pair with notes by DOM order — swapping the
      // two pins renumbers them while each keeps its spot on the image)
      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown") && (listEl || notesOl)) {
        e.preventDefault();
        const up = e.key === "ArrowUp";
        const sib = up ? el.previousElementSibling : el.nextElementSibling;
        if (sib?.tagName !== "LI") return;
        snapshot();
        up ? sib.before(el) : sib.after(el);
        if (notesOl) {
          const fig = $(".callout__media", el.closest(".slide"));
          const lo = Math.min([...notesOl.children].indexOf(el), [...notesOl.children].indexOf(sib));
          const pins = fig ? $$(".pin", fig) : [];
          if (pins[lo] && pins[lo + 1]) pins[lo].before(pins[lo + 1]);
        }
        markRevealSteps();
        placeCaret(el, true);
        measureOverflow(slides[index]);
        return;
      }

      // Tab / ⇧Tab cycles every text box on the slide, in any layout
      if (e.key === "Tab") {
        e.preventDefault();
        const leaves = $$("[contenteditable]", slides[index]);
        const i = leaves.indexOf(el);
        const target = leaves[(i + (e.shiftKey ? -1 : 1) + leaves.length) % leaves.length];
        if (target) placeCaret(target, true);
        return;
      }

      // plain ↑ / ↓ on the caret's first / last line jumps to the text
      // element directly above / below — vertical stacks and lists only.
      // The target must actually sit above/below (horizontal overlap), so
      // grids like cards or stats don't zig-zag; those navigate with Tab
      if (!e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey &&
          (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        const up = e.key === "ArrowUp";
        if (caretAtEdge(el, up)) {
          const r = el.getBoundingClientRect();
          const target = $$("[contenteditable]", slides[index])
            .filter(o => o !== el)
            .map(o => ({ o, b: o.getBoundingClientRect() }))
            .filter(({ b }) => b.right > r.left && b.left < r.right &&
              (up ? b.bottom <= r.top + 1 : b.top >= r.bottom - 1))
            .sort((a, b) => up ? b.b.bottom - a.b.bottom : a.b.top - b.b.top)[0]?.o;
          if (target) { e.preventDefault(); placeCaret(target, up); }
        }
        return;
      }

      // callout notes: Enter adds a pin + note pair, Backspace in an empty
      // note removes the pair (pins pair with notes by DOM order)
      if (e.key === "Enter" && notesOl) {
        e.preventDefault();
        snapshot();
        const idx = [...notesOl.children].indexOf(el);
        const li = makeNoteLi();
        el.after(li);
        const fig = $(".callout__media", el.closest(".slide"));
        if (fig) {
          const ref = $$(".pin", fig)[idx];
          const pin = document.createElement("i");
          pin.className = "pin";
          pin.style.left = (ref ? Math.min(94, parseFloat(ref.style.left) + 6) : 50) + "%";
          pin.style.top = (ref ? Math.min(94, parseFloat(ref.style.top) + 6) : 50) + "%";
          ref ? ref.after(pin) : fig.append(pin);
        }
        markRevealSteps();
        placeCaret(li, true);
        measureOverflow(slides[index]);
        return;
      }
      if (e.key === "Backspace" && !el.textContent.trim() && notesOl) {
        if (notesOl.children.length <= 1) return;          // never remove the last pair
        e.preventDefault();
        snapshot();
        const idx = [...notesOl.children].indexOf(el);
        const prevLi = el.previousElementSibling;
        const fig = $(".callout__media", el.closest(".slide"));
        if (fig) $$(".pin", fig)[idx]?.remove();
        el.remove();
        markRevealSteps();
        placeCaret(prevLi || notesOl.querySelector("li"), true);
        measureOverflow(slides[index]);
        return;
      }

      // table rows: Enter adds a row below with the same cells, Backspace in
      // an already-empty row removes it. A cell is never deleted on its own —
      // that would shear the column grid — so the generic empty-leaf delete
      // further down never sees a td/th.
      if (cellEl) {
        if (e.key === "Enter") {
          e.preventDefault();
          if (!rowEl) return;
          snapshot();
          const tr = document.createElement("tr");
          [...rowEl.children].forEach(c => {
            const cell = document.createElement(c.tagName.toLowerCase());
            cell.setAttribute("contenteditable", "plaintext-only");
            cell.setAttribute("spellcheck", "false");
            tr.append(cell);
          });
          rowEl.after(tr);
          markRevealSteps();
          placeCaret(tr.firstElementChild, true);
          measureOverflow(slides[index]);
          return;
        }
        if (e.key === "Backspace" && !el.textContent.trim() && rowEl) {
          const body = rowEl.parentElement;
          const spent = [...rowEl.children].every(c => !c.textContent.trim());
          if (!spent || body.children.length <= 1) return;  // the last row stays
          e.preventDefault();
          snapshot();
          const prev = rowEl.previousElementSibling;
          rowEl.remove();
          markRevealSteps();
          placeCaret((prev || body.firstElementChild)?.firstElementChild, true);
          measureOverflow(slides[index]);
        }
        return;
      }

      if (e.key === "Enter" && listEl) {
        e.preventDefault();
        snapshot();
        const li = document.createElement("li");
        li.setAttribute("contenteditable", "plaintext-only");
        li.setAttribute("spellcheck", "false");
        el.after(li);
        markRevealSteps();
        placeCaret(li, true);
        measureOverflow(slides[index]);
        return;
      }

      if (e.key === "Backspace" && !el.textContent.trim() && !el.closest(".sticker--text")) {
        if (listEl) {
          if (listEl.children.length <= 1) return;         // never remove the last li
          e.preventDefault();
          snapshot();
          const prevLi = el.previousElementSibling;
          el.remove();
          markRevealSteps();
          placeCaret(prevLi || listEl.querySelector("li"), true);
          measureOverflow(slides[index]);
          return;
        }
        // any empty leaf deletes — except headlines, which anchor the slide
        if (tag !== "H1" && tag !== "H2" &&
            !["display", "h1", "h2"].some(c => el.classList.contains(c))) {
          const parent = el.parentElement;
          if (!parent) return;
          const siblings = [...parent.children].filter(c => c !== el &&
            !c.classList.contains("slide__wash") && !c.classList.contains("slide__chrome") &&
            !c.classList.contains("badge") && !c.classList.contains("slide__overflow-badge"));
          if (!siblings.length) return;                    // never remove the only child
          e.preventDefault();
          snapshot();
          const prevEl = el.previousElementSibling;
          el.remove();
          if (prevEl && isEditableLeaf(prevEl)) placeCaret(prevEl, true);
          measureOverflow(slides[index]);
        }
      }
    });
  }

  /* --------------------------------------------------------- request change */
  function addNote() {
    openPopover("note");
  }

  /* ---------------------------------------------------------------- chrome */
  const ICONS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" data-runtime><symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></symbol><symbol id="i-next" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></symbol><symbol id="i-grid" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></symbol><symbol id="i-theme" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/></symbol><symbol id="i-present" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></symbol><symbol id="i-pdf" viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 11v6M9.5 14.5L12 17l2.5-2.5"/></symbol><symbol id="i-edit" viewBox="0 0 24 24"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M13 7l3 3"/></symbol><symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol><symbol id="i-dup" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></symbol><symbol id="i-trash" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></symbol><symbol id="i-spark" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/></symbol><symbol id="i-undo" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></symbol><symbol id="i-download" viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></symbol><symbol id="i-save" viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/></symbol><symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></symbol><symbol id="i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/></symbol><symbol id="i-notes" viewBox="0 0 24 24"><path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h8M8 17h5"/></symbol><symbol id="i-image" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-8 8"/></symbol><symbol id="i-warn" viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></symbol><symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol><symbol id="i-sliders" viewBox="0 0 24 24"><path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/></symbol><symbol id="i-text" viewBox="0 0 24 24"><path d="M5 7V5h14v2M12 5v14M9 19h6"/></symbol><symbol id="i-first" viewBox="0 0 24 24"><path d="M17 6l-6 6 6 6"/><path d="M11 6l-6 6 6 6"/></symbol></svg>`;

  const SHORTCUTS = [
    ["→ / space", "Next"], ["←", "Previous"], ["R / Home", "Restart from slide 1"], ["End", "Last slide"],
    ["O", "Overview"], ["E", "Edit mode"], ["S", "Presenter view"], ["T", "Cycle theme"],
    ["P", "Export PDF"], ["C", "Copy slide as PNG"], ["D", "Download single file"], ["F", "Fullscreen"], ["?", "This sheet"], ["Esc", "Close / finish editing"],
    ["↑↓←→", "Overview: select slide"], ["Enter", "Overview: open selected slide"],
    ["1…9", "Overview: type a slide number"], [`${KEY.alt}arrows`, "Overview: reorder slide (edit mode)"],
    [`${KEY.cmd}Z`, "Undo"], [`${KEY.cmd}${KEY.shift}Z`, "Redo"], [`${KEY.cmd}D`, "Duplicate slide"], [`${KEY.cmd}S`, "Download single file"], [KEY.del, "Delete selected sticker"],
    ["[ / ]", "Send selected sticker or text box backward / forward — past the end it goes behind or in front of the text"], [`${KEY.alt}drag`, "Move a sticker without snapping to margin and centre guides"], [`${KEY.alt}click`, "Select a sticker that sits behind text"], ["Rotate knob", "Turn a sticker or text box (⇧ = 15° steps)"], ["Arrows", `Nudge selected sticker / pin (${KEY.shift} = bigger)`],
    ["Tab", "Next text box on the slide"], ["↑ / ↓", "At text edge: jump to text above / below"],
    [`${KEY.cmd}B`, "Emphasise selection (edit mode)"],
    [`${KEY.alt}↑ / ${KEY.alt}↓`, "Move list item up / down"],
    ["Enter", "New list item — or a line break outside a list"],
    [`${KEY.shift}Enter`, "Line break"], ["Backspace", "Delete empty item / element"],
    ["2×click image", "Add a pin (callout slide)"],
  ];

  // a view-only deck (copy, or an artifact this viewer can't write) has no edit, save or presenter keys
  const VIEW_ONLY_DROP = /edit mode|presenter|download|undo|redo|duplicate|sticker|text box|list item|line break|delete|pin|emphasise|reorder|jump to text/i;
  const shortcutRows = () => SHORTCUTS
    .filter(([k, d]) => !(isViewOnly() || artifactPending()) || !VIEW_ONLY_DROP.test(d))
    .map(([k, d]) => `<div class="sheet__row"><kbd>${escapeHtml(k)}</kbd><span>${escapeHtml(d)}</span></div>`).join("");

  function mountChrome() {
    document.body.insertAdjacentHTML("beforeend", ICONS + `
      <div class="toolbar" id="toolbar" data-runtime></div>
      <div class="tip" id="tip" data-runtime style="display:none"></div>
      <div class="tbx-bar" id="tbx-bar" data-runtime>
        <select data-for="text" data-tip="Text style" aria-label="Text style">${TBX_STYLES.map(([c, l]) => `<option value="${c}">${l}</option>`).join("")}</select>
 <i data-for="text"></i>
        <button data-for="text" data-a="align:left" data-tip="Align left" aria-label="Align left"><svg viewBox="0 0 16 16"><path d="M2 3h12M2 7h8M2 11h12M2 15h8"/></svg></button>
        <button data-for="text" data-a="align:center" data-tip="Center" aria-label="Center"><svg viewBox="0 0 16 16"><path d="M2 3h12M4 7h8M2 11h12M4 15h8"/></svg></button>
        <button data-for="text" data-a="align:right" data-tip="Align right" aria-label="Align right"><svg viewBox="0 0 16 16"><path d="M2 3h12M6 7h8M2 11h12M6 15h8"/></svg></button>
        <button data-for="image" data-a="shadow" data-tip="Drop shadow on or off" aria-label="Drop shadow"><svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="8" height="8" rx="1.5"/><path d="M5 13.5h8.5V5"/></svg></button>
        <i></i>
        <button data-a="backward" data-tip="Send backward ( [ )" aria-label="Send backward"><svg viewBox="0 0 16 16"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5h-6a1 1 0 0 0-1 1v6"/></svg></button>
        <button data-a="forward" data-tip="Bring forward ( ] )" aria-label="Bring forward"><svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="8" height="8" rx="1.5"/><path d="M5.5 12.5h6a1 1 0 0 0 1-1v-6"/></svg></button>
        <button data-a="behind" data-tip="Behind text — stack under the slide's words (Alt+click selects it again)" aria-label="Behind text"><svg viewBox="0 0 16 16"><path d="M3 4h10M3 8h4M3 12h10"/><rect x="7" y="5.5" width="6.5" height="5" rx="1" stroke-dasharray="2 1.6"/></svg></button>
        <i></i>
        <button data-a="delete" data-tip="Delete text box" aria-label="Delete text box"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>
      </div>
      <div class="toast" id="toast" data-runtime></div>
      <div class="overview" data-runtime>
        <div class="overview__head">
          <h2>${escapeHtml(document.title)}</h2>
          <span class="ov-hint" id="ov-hint"></span>
          <span id="ov-count"></span>
          <button class="ov-btn" id="ov-select" data-tip="Pick slides, then download a copy without them or with only them">Select slides</button>
        </div>
        <div class="overview__grid" id="ov-grid"></div>
        <div class="ov-bar" id="ov-bar">
          <span id="ov-bar-count"></span>
          <button class="ov-btn" id="ov-all">Select all</button>
          <button class="ov-btn" id="ov-without">Download without selected</button>
          <button class="ov-btn primary" id="ov-only">Download only selected</button>
        </div>
      </div>
      <div class="pop-layer" id="pop-layer" data-runtime></div>
      <div class="drawer" id="notes-drawer" data-runtime style="display:none">
        <h4>Speaker notes <small class="js-notes-slide"></small></h4>
        <div class="drawer__body" contenteditable="plaintext-only" spellcheck="false"></div>
        <div class="drawer__hint">Shown in Presenter view and in the PDF when you choose "with notes". Saved in the deck as <code>&lt;aside class="notes"&gt;</code>.</div>
      </div>
      <div class="sheet" id="shortcuts-sheet" data-runtime style="display:none">
        <div class="sheet__card">
          <div class="sheet__head"><h3>Keyboard shortcuts</h3><button class="icon-btn" id="sheet-close"><svg class="icon"><use href="#i-close"/></svg></button></div>
          <div class="sheet__grid">
            ${shortcutRows()}
          </div>
        </div>
      </div>
    `);

    const notesBody = $("#notes-drawer .drawer__body");
    notesBody.addEventListener("input", debounce(commitNotes, 300));
    notesBody.addEventListener("focusin", () => preEditHTML ??= deck.innerHTML);
    notesBody.addEventListener("blur", () => { commitNotes(); commitTextEdit(); preEditHTML = null; });

    $("#sheet-close").onclick = () => toggleShortcuts(false);
    $("#shortcuts-sheet").addEventListener("click", e => { if (e.target.id === "shortcuts-sheet") toggleShortcuts(false); });

    // the sticker bar, the overview's buttons and the popovers' (?) hints are not in the toolbar but carry the same data-tip.
    // These hosts persist, so bind once here, not on every toolbar render
    [$("#tbx-bar"), $("#ov-bar"), $(".overview__head"), $("#pop-layer")].forEach(host => {
      host?.addEventListener("mouseover", e => { const el = e.target.closest("[data-tip]"); if (el && host.contains(el)) showTip(el); });
      host?.addEventListener("mouseout", e => { if (e.target.closest("[data-tip]")) hideTip(); });
      host?.addEventListener("focusin", e => { const el = e.target.closest("[data-tip]"); if (el) showTip(el); });
      host?.addEventListener("focusout", hideTip);
      host?.addEventListener("pointerdown", hideTip);
    });

    renderToolbar();
  }

  function btn({ id, icon, label, key, cls = "", tip }) {
    const a11y = tip || label;                        // icon-only buttons carry their name in `tip`
    return `<button id="${id}" class="tb-btn ${cls}"${key ? ` data-key="${key}"` : ""}${tip ? ` data-tip="${escapeHtml(tip)}"` : ""}${a11y ? ` aria-label="${escapeHtml(a11y)}"` : ""}>` +
      (icon ? `<svg class="icon"><use href="#i-${icon}"/></svg>` : "") +
      (label ? `<span>${escapeHtml(label)}</span>` : "") + `</button>`;
  }

  function renderToolbar() {
    const bar = $("#toolbar");
    if (!bar) return;
    const showTheme = (document.body.dataset.themes || "").trim().split(/\s+/).filter(Boolean).length >= 2;

    // the slide counter doubles as the Overview button — clicking "3 / 23"
    // is the natural place to ask for the grid of everything
    const counter = `<button id="btn-ov" class="tb-btn tb-count js-count" data-key="O" data-tip="Overview — see every slide as a grid" aria-label="Overview">${index + 1} / ${slides.length}</button>`;
    const restart = btn({ id: "btn-first", icon: "first", cls: "icon-only", key: "R", tip: "Restart from the first slide" });

    bar.innerHTML = !editing ? `
      ${restart}
      ${btn({ id: "btn-prev", icon: "prev", cls: "icon-only", key: "←", tip: "Previous slide" })}
      ${counter}
      ${btn({ id: "btn-next", icon: "next", cls: "icon-only", key: "→", tip: "Next slide" })}
      <span class="tb-sep"></span>
      ${showTheme ? btn({ id: "btn-theme", icon: "theme", label: "Theme", key: "T", tip: "Switch light/dark theme" }) : ""}
      ${artifactReader() || artifactPending() ? "" : btn({ id: "btn-presenter", icon: "present", label: "Presenter", key: "S", cls: inArtifact() ? "is-unavailable" : "", tip: inArtifact() ? PRESENTER_ART_TIP : "Open presenter view with speaker notes" })}
      ${btn({ id: "btn-print", icon: "pdf", label: "Export", key: "P", tip: isViewOnly() ? "Export — PDF, or this slide as a PNG" : "Export — PDF, PNG, or a view-only copy" })}
      ${isViewOnly() || artifactPending() ? "" : btn({ id: "btn-single", icon: savesInPlace() ? "save" : "download", label: savesInPlace() ? "Save" : "Download copy", key: "D", tip: savesInPlace() ? saveTip() : SAVE_TIP })}
      <span class="tb-sep"></span>
      ${isViewOnly() ? `<span class="tb-tag">View only</span>` : artifactPending() ? "" : btn({ id: "btn-edit", icon: "edit", label: "Edit", key: "E", tip: "Switch to edit mode" })}
      ${btn({ id: "btn-help", icon: "help", cls: "icon-only", key: "?", tip: "Keyboard shortcuts" })}
    ` : `
      ${restart}
      ${btn({ id: "btn-prev", icon: "prev", cls: "icon-only", key: "←", tip: "Previous slide" })}
      ${counter}
      ${btn({ id: "btn-next", icon: "next", cls: "icon-only", key: "→", tip: "Next slide" })}
      <span class="tb-sep"></span>
      ${btn({ id: "btn-add", icon: "plus", label: "Add slide", tip: "Insert a new slide after this one" })}
      ${btn({ id: "btn-text", icon: "text", label: "Text box", tip: "Add a free-floating text box to this slide" })}
      ${btn({ id: "btn-dup", icon: "dup", cls: "icon-only", key: KEY.cmd + "D", tip: "Duplicate slide" })}
      ${btn({ id: "btn-del", icon: "trash", cls: "icon-only", tip: "Delete slide" })}
      <span class="tb-sep"></span>
      ${btn({ id: "btn-opts", icon: "sliders", label: "Options", tip: "Per-slide options — transition, footer, brand extras" })}
      ${btn({ id: "btn-note", icon: "spark", label: "Request change", tip: "Flag this slide for Claude to revise later" })}
      ${btn({ id: "btn-notes", icon: "notes", label: "Speaker notes", tip: "Add notes for presenter view and printed PDFs" })}
      <span class="tb-sep"></span>
      ${btn({ id: "btn-undo", icon: "undo", cls: "icon-only", key: KEY.cmd + "Z", tip: "Undo" })}
      ${btn({ id: "btn-single", icon: savesInPlace() ? "save" : "download", label: savesInPlace() ? "Save" : "Download copy", key: "D", tip: savesInPlace() ? saveTip() : SAVE_TIP })}
      <span class="tb-sep"></span>
      ${btn({ id: "btn-done", icon: "check", label: "Done", cls: "primary", tip: "Exit edit mode" })}
    `;

    $("#btn-first").onclick = () => show(0, true, "fwd");
    $("#btn-prev").onclick = prev;
    $("#btn-next").onclick = next;
    $("#btn-ov").onclick = () => toggleOverview();
    $("#btn-single")?.addEventListener("click", () => saveDeck());
    if (!editing) {
      $("#btn-theme")?.addEventListener("click", cycleTheme);
      if ($("#btn-presenter")) $("#btn-presenter").onclick = openPresenter;
      $("#btn-print").onclick = e => exportMenu(e.currentTarget);
      if ($("#btn-edit")) $("#btn-edit").onclick = () => toggleEdit();
      $("#btn-help").onclick = () => toggleShortcuts();
    } else {
      $("#btn-add").onclick = e => openPicker(e.currentTarget);
      $("#btn-text").onclick = addTextBox;
      $("#btn-dup").onclick = duplicateSlide;
      $("#btn-del").onclick = deleteSlide;
      $("#btn-opts").onclick = e => openPopover("options", e.currentTarget);
      $("#btn-note").onclick = e => openPopover("note", e.currentTarget);
      $("#btn-notes").onclick = toggleNotesDrawer;
      $("#btn-undo").onclick = undo;
      $("#btn-done").onclick = () => toggleEdit(false);
    }
    updateSaveUI();
    updateUndoUI();
    bindTooltips();
  }

  /* --------------------------------------------------------------- tooltips */
  function bindTooltips() {
    $$(".tb-btn", $("#toolbar")).forEach(b => {
      b.addEventListener("mouseenter", () => showTip(b));
      b.addEventListener("focus", () => showTip(b));
      b.addEventListener("mouseleave", hideTip);
      b.addEventListener("blur", hideTip);
    });
  }
  function showTip(el) {
    const tip = $("#tip");
    const label = el.dataset.tip || el.querySelector("span")?.textContent || el.title;
    const key = el.dataset.key;
    if (!label) return;
    tip.innerHTML = `${escapeHtml(label)}${key ? ` <kbd>${escapeHtml(key)}</kbd>` : ""}`;
    tip.style.display = "flex";
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, half = tip.offsetWidth / 2;
    const x = Math.max(half + 8, Math.min(innerWidth - half - 8, cx));   // keep the tip on screen; its arrow still points at the element
    tip.style.left = x + "px";
    tip.style.setProperty("--ax", (cx - x) + "px");
    const below = r.top < 56;                      // no room above (a bar near the top edge): hang it underneath
    tip.style.top = (below ? r.bottom + 12 : r.top - 12) + "px";
    tip.style.transform = below ? "translate(-50%, 0)" : "translate(-50%, -100%)";
    tip.toggleAttribute("data-below", below);
  }
  function hideTip() { $("#tip").style.display = "none"; }

  /* --------------------------------------------------------------- shortcuts sheet */
  function toggleShortcuts(force) {
    const el = $("#shortcuts-sheet");
    const open = force ?? el.style.display === "none";
    if (open) $(".sheet__grid", el).innerHTML = shortcutRows();
    el.style.display = open ? "flex" : "none";
  }

  /* ---------------------------------------------------------------- toast */
  let toastTimer;
  function toast(msg, opts = {}) {
    const t = $("#toast");
    const { action, key, onAction, duration } = opts;
    t.innerHTML = `<span>${escapeHtml(msg)}</span>` +
      (action ? `<button class="toast__action">${escapeHtml(action)}</button>` : "") +
      (key ? `<kbd>${escapeHtml(key)}</kbd>` : "");
    if (action && onAction) {
      $(".toast__action", t).onclick = () => { onAction(); t.classList.remove("is-shown"); };
    }
    t.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-shown"), duration || (action ? 8000 : 3600));
  }

  // the deck declares its own theme list: <body data-themes="base-light base-dark">
  const THEMES = (document.body.dataset.themes || "").trim().split(/\s+/).filter(Boolean);

  /* ---------------------------------------------------- per-slide themes */
  // <section data-theme="name"> paints one slide in another theme from data-themes.
  // A theme file is written for :root, so it is re-read here scoped to those slides:
  // :root becomes the slide, and what can't live inside @scope (fonts, keyframes) is
  // hoisted. Built only once a slide asks; data-gen keeps it out of every save.
  if (THEMES.length > 1) declareOption({ name: "data-theme", group: "Slide", label: "Theme", values: THEMES,
    hint: "Paint this slide in another of the deck's themes.", onchange: () => buildSlideThemes() });
  function scopeTheme(name, css, base) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css.replace(/@import[^;]+;/g, ""));
    const hoisted = [], inner = [];
    for (const r of sheet.cssRules) {
      if (r instanceof CSSFontFaceRule || r instanceof CSSKeyframesRule) hoisted.push(r.cssText);
      else if (!(r instanceof CSSPageRule)) inner.push(r.cssText.replace(/:root\b/g, ":scope"));
    }
    const out = `${hoisted.join("\n")}\n@scope (.slide[data-theme="${name}"]) {\n${inner.join("\n")}\n}`;
    // a linked theme's url()s are relative to themes/; this block isn't
    return base ? out.replace(/url\("(?!data:|https?:|#)([^"]+)"\)/g, (_, u) => `url("${new URL(u, base).href}")`) : out;
  }
  let slideThemesBuilt = false;
  function buildSlideThemes() {
    if (slideThemesBuilt || THEMES.length < 2 || !$(".deck .slide[data-theme]") || !window.CSSScopeRule) return;
    slideThemesBuilt = true;
    const install = parts => {
      const st = document.createElement("style");
      st.dataset.gen = "slide-themes";
      st.textContent = parts.filter(Boolean).join("\n");
      // right after the themes, so a brand's custom CSS and the deck's own still win
      ($("#theme") || $$("style[data-theme]").pop()).after(st);
    };
    const blocks = THEMES.map(n => $(`style[data-theme="${n}"]`));
    if (blocks.every(Boolean)) return install(blocks.map((b, i) => scopeTheme(THEMES[i], b.textContent)));
    Promise.all(THEMES.map(async n => {
      const url = new URL(`themes/${n}.css`, location.href);
      try { return scopeTheme(n, await (await fetch(url)).text(), url); }
      catch { console.warn(`slaydy: could not load theme "${n}" for a slide — open the single-file deck, or serve the folder`); return ""; }
    })).then(parts => { install(parts); if (booted) measureAll(); });
  }
  function cycleTheme() {
    // standalone decks carry their themes as embedded <style data-theme>
    // blocks — cycle by flipping which one's `media` matches
    const embedded = $$("style[data-theme]");
    if (embedded.length > 1) {
      const names = embedded.map(s => s.dataset.theme);
      const cur = embedded.find(s => s.media !== "not all")?.dataset.theme;
      const nextTheme = names[(names.indexOf(cur) + 1) % names.length];
      embedded.forEach(s => s.media = s.dataset.theme === nextTheme ? "" : "not all");
      readDeckPad(); fit(); measureAll();
      toast(`Theme: ${nextTheme}`);
      if (overviewOpen) buildOverview();
      return;
    }
    const link = $("#theme");
    if (!link) return toast("This deck has one theme.");
    if (THEMES.length < 2) return toast("This deck has one theme.");
    const cur = link.getAttribute("href").match(/([^/]+)\.css$/)?.[1];
    const nextTheme = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
    link.setAttribute("href", `themes/${nextTheme}.css`);
    // the new theme may declare a different --deck-pad — refit once it loads
    link.addEventListener("load", () => { readDeckPad(); fit(); measureAll(); }, { once: true });
    toast(`Theme: ${nextTheme}`);
    if (overviewOpen) buildOverview();
  }

  /* -------------------------------------------------------------- popovers */
  let popAnchor = null;   // the element that opened the current popover — its own
                          // clicks toggle, so the outside-click closer ignores them
  const optsOpen = new Map();   // Slide-options section folds the user chose, kept across re-renders
  function closePopover() { $("#pop-layer").innerHTML = ""; popAnchor = null; }

  // clicking the opening button again closes; renderPopover bypasses the
  // toggle so option clicks can re-render in place
  function openPopover(kind, anchor) {
    if ($(kind === "note" ? "#note-pop" : "#opts-pop")) return closePopover();
    renderPopover(kind, anchor);
  }

  function renderPopover(kind, anchor) {
    closePicker();
    popAnchor = anchor || null;
    const layer = $("#pop-layer");
    const cur = slides[index];
    if (kind === "note") {
      const existing = cur.dataset.note || "";
      layer.innerHTML = `
        <div class="pop" id="note-pop">
          <h4>Request a change to this slide</h4>
          <p class="pop__sub">Saved with the deck. Applied the next time you hand it to Claude.</p>
          <textarea class="pop__ta" placeholder="What should change on this slide?">${escapeHtml(existing)}</textarea>
          <div class="pop__row">
            <small>Slide ${index + 1} of ${slides.length}</small>
            <span>
              <button class="btn btn--quiet" id="note-remove">Remove</button>
              <button class="btn btn--primary" id="note-save">Save request</button>
            </span>
          </div>
        </div>`;
      positionPopover($("#note-pop"), anchor);
      const ta = $(".pop__ta", layer);
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
      $("#note-remove").onclick = () => { setNote(""); closePopover(); };
      $("#note-save").onclick = () => { setNote(ta.value); closePopover(); };
    }
    if (kind === "options") {
      // one row per declared slide option that can be picked from a list —
      // enum options as a segmented control (or a dropdown past three values,
      // plus Default = attribute unset), flags as a switch. Rows sit in
      // collapsible groups with their hint behind a (?) tooltip; brand
      // extensions land here automatically.
      // an option's `when` (selector string or predicate) gates it to slides
      // where it actually does something — irrelevant rows never render
      const relevant = o => !o.when || (typeof o.when === "function" ? !!o.when(cur) : cur.matches(o.when));
      const editable = [...OPTIONS.values()].filter(o => inPanel(o) && optTarget(o, cur) && relevant(o));
      const isSet = o => optTarget(o, cur).getAttribute(o.name) !== null;
      const row = o => {
        const curV = optTarget(o, cur).getAttribute(o.name);
        const name = escapeHtml(o.name), label = escapeHtml(o.label || o.name);
        let ctl;
        if (o.type === "flag") {
          ctl = `<button class="opt-switch${curV !== null ? " is-on" : ""}" role="switch" aria-checked="${curV !== null}" aria-label="${label}" data-name="${name}" data-v="${curV !== null ? "" : "on"}"><i></i></button>`;
        } else if (o.values.length > 3) {
          ctl = `<select class="opt-select" aria-label="${label}" data-name="${name}">${[["", "Default"], ...o.values.map(v => [v, v])].map(([v, lab]) =>
            `<option value="${escapeHtml(v)}"${(curV ?? "") === v ? " selected" : ""}>${escapeHtml(lab)}</option>`).join("")}</select>`;
        } else {
          ctl = `<span class="opt-row__seg">${[["", "Default"], ...o.values.map(v => [v, v])].map(([v, lab]) =>
            `<button class="opt${(curV ?? "") === v ? " is-on" : ""}" data-name="${name}" data-v="${escapeHtml(v)}">${escapeHtml(lab)}</button>`).join("")}</span>`;
        }
        return `<div class="opt-row" data-find="${escapeHtml(`${o.label || ""} ${o.name} ${o.hint || ""}`.toLowerCase())}">
          <span class="opt-row__text"><span class="opt-row__label">${label}</span>${o.hint ? `<button class="opt-help" data-tip="${escapeHtml(o.hint)}" aria-label="About ${label}: ${escapeHtml(o.hint)}">?</button>` : ""}</span>${ctl}</div>`;
      };
      // sections in declaration order; many rows → only the first and any holding a value start open
      const groups = new Map();
      editable.forEach(o => { const g = o.group || "Other"; (groups.get(g) || groups.set(g, []).get(g)).push(o); });
      const many = editable.length > 8;
      const section = ([g, os], gi) => {
        const set = os.filter(isSet).length;
        const open = optsOpen.has(g) ? optsOpen.get(g) : (!many || gi === 0 || set > 0);
        return `<section class="opt-group${open ? " is-open" : ""}" data-group="${escapeHtml(g)}">
          <button class="opt-group__head" aria-expanded="${open}"><svg class="icon"><use href="#i-next"/></svg><span>${escapeHtml(g)}</span>${set ? `<small>${set} set</small>` : ""}</button>
          <div class="opt-group__rows">${os.map(row).join("")}</div></section>`;
      };
      const anySet = editable.some(isSet);
      layer.innerHTML = `
        <div class="pop" id="opts-pop">
          <div class="pop__row opt-head"><h4>Slide options</h4>${anySet ? `<button class="btn btn--quiet" id="opts-reset">Reset all</button>` : ""}</div>
          <p class="pop__sub">Saved on the slide's markup. Slide ${index + 1} of ${slides.length}.</p>
          ${many ? `<input class="opt-find" type="search" placeholder="Find an option…" aria-label="Find an option" spellcheck="false">` : ""}
          <div class="opt-rows">${[...groups].map(section).join("") || `<p class="opt-empty">No options apply to this slide.</p>`}<p class="opt-empty opt-nomatch" hidden>No option matches.</p></div>
        </div>`;
      positionPopover($("#opts-pop"), anchor);
      // resolve the slide at click time — `cur` may be detached if the deck
      // was rebuilt (⌘D, ⌫) while the popover stayed open
      const apply = (name, v) => {
        const def = OPTIONS.get(name), s = slides[index], el = optTarget(def, s);
        if (!el) return;
        // "" sets a valueless attribute (flag on), null removes it
        const next = def.type === "flag" ? (v === "on" ? "" : null) : (v || null);
        if (el.getAttribute(name) === next) return;   // no-op click: don't snapshot/autosave
        snapshot();
        if (next === null) el.removeAttribute(name); else el.setAttribute(name, next);
        def.onchange?.(s);                         // option-specific side effects (e.g. re-marking reveal steps)
        renderPopover("options", anchor);          // re-render with the new state
      };
      $$(".opt, .opt-switch", layer).forEach(b => b.onclick = () => apply(b.dataset.name, b.dataset.v));
      $$(".opt-select", layer).forEach(sel => sel.onchange = () => apply(sel.dataset.name, sel.value));
      $$(".opt-group__head", layer).forEach(h => h.onclick = () => {
        const sec = h.parentElement, open = !sec.classList.contains("is-open");
        sec.classList.toggle("is-open", open);
        h.setAttribute("aria-expanded", open);
        optsOpen.set(sec.dataset.group, open);
        positionPopover($("#opts-pop"), anchor);
      });
      const reset = $("#opts-reset");
      if (reset) reset.onclick = () => {
        const s = slides[index], held = editable.filter(isSet);
        snapshot();
        held.forEach(o => { optTarget(o, s)?.removeAttribute(o.name); o.onchange?.(s); });
        renderPopover("options", anchor);
      };
      const find = $(".opt-find", layer);
      if (find) find.oninput = () => {
        const q = find.value.trim().toLowerCase();
        let shown = 0;
        $$(".opt-row", layer).forEach(r => { const hit = !q || r.dataset.find.includes(q); r.hidden = !hit; if (hit) shown++; });
        // searching opens every section that has a match; clearing restores the user's own folds
        $$(".opt-group", layer).forEach(sec => {
          const any = $$(".opt-row", sec).some(r => !r.hidden);
          sec.hidden = !any;
          sec.classList.toggle("is-open", q ? any : (optsOpen.has(sec.dataset.group) ? optsOpen.get(sec.dataset.group) : sec.classList.contains("is-open")));
        });
        $(".opt-nomatch", layer).hidden = shown > 0;
      };
    }
  }
  /* ------------------------------------------------------------- slide as PNG */
  // The slide is cloned into an SVG <foreignObject>, drawn to a canvas and encoded. An SVG
  // loaded as an <img> sees none of the document's styles or fonts, so the page's CSS travels
  // with it, fonts and images as data: URIs, and html / body / :root selectors are retargeted
  // at wrapper divs that carry the same attributes. Chromium-first; Safari renders
  // foreignObject less faithfully.
  const IMG_SCALE = 2;
  const imgAssets = new Map();
  const fetchDataURL = url => {
    if (!imgAssets.has(url)) imgAssets.set(url, fetch(url).then(r => {
      if (!r.ok) throw new Error(r.status);
      return r.blob();
    }).then(toDataURL));
    return imgAssets.get(url);
  };
  async function inlineAllURLs(css, base, failed) {
    const urls = new Set();
    css.replace(CSS_URL, (m, q, u) => { if (!u.startsWith("data:") && !/#|%23/.test(u)) urls.add(u); });   // %23: a fragment inside an inline SVG
    const map = new Map();
    await Promise.all([...urls].map(async u => {
      try { map.set(u, await fetchDataURL(new URL(u, base).href)); } catch { failed.add(u); }
    }));
    return css.replace(CSS_URL, (m, q, u) => map.has(u) ? `url("${map.get(u)}")` : m);
  }
  async function pageCSS(failed) {
    const parts = [];
    for (const sheet of [...document.styleSheets]) {
      if (sheet.disabled || sheet.media.mediaText === "not all") continue;
      let text;
      try { text = [...sheet.cssRules].map(r => r.cssText).join("\n"); }
      catch { try { text = await (await fetch(sheet.href)).text(); } catch { failed.add(sheet.href); continue; } }
      text = text.replace(/:root\b/g, ".x-html")
        .replace(/(^|[\s,{}>+~(])html(?![\w-])/g, "$1.x-html")
        .replace(/(^|[\s,{}>+~(])body(?![\w-])/g, "$1.x-body");
      parts.push(await inlineAllURLs(text, sheet.href || location.href, failed));
    }
    return parts.join("\n");
  }

  async function slideSVG(slide) {
    const failed = new Set();
    await document.fonts.ready;
    const css = await pageCSS(failed);
    const clone = slide.cloneNode(true);
    clone.classList.remove("is-entering", "is-leaving");
    clone.classList.add("is-active");
    clone.querySelectorAll(".guide, .badge, .slide__overflow-badge, .media-hover, .handle, .slide__placeholder-note, aside.notes")
      .forEach(n => n.remove());
    [clone, ...clone.querySelectorAll("[contenteditable]")].forEach(n => {
      n.removeAttribute("contenteditable"); n.removeAttribute("spellcheck");
    });
    clone.querySelectorAll(".is-sel").forEach(n => n.classList.remove("is-sel"));
    clone.querySelectorAll("[data-step]").forEach(n => n.classList.add("is-revealed"));
    // an in-flight count-up must not freeze mid-number in the image
    const live = slide.querySelectorAll('[data-animate="count"]');
    clone.querySelectorAll('[data-animate="count"]').forEach((n, i) => {
      if (live[i]?._countRaf) n.textContent = countOriginal.get(live[i]) ?? n.textContent;
    });
    // a cloned <canvas> is blank: freeze the live pixels into an <img> (a tainted canvas throws, so keep the clone)
    const liveCanvas = slide.querySelectorAll("canvas");
    clone.querySelectorAll("canvas").forEach((c, i) => {
      try {
        const im = document.createElement("img");
        im.src = liveCanvas[i].toDataURL();
        for (const n of ["class", "style", "width", "height"]) if (c.hasAttribute(n)) im.setAttribute(n, c.getAttribute(n));
        c.replaceWith(im);
      } catch {}
    });
    await Promise.all([...clone.querySelectorAll("img")].map(async img => {
      const src = img.dataset.src || img.getAttribute("src");
      if (!src || src.startsWith("data:")) return;
      try { img.setAttribute("src", await fetchDataURL(new URL(src, location.href).href)); }
      catch { failed.add(src); }
    }));
    await Promise.all([clone, ...clone.querySelectorAll("[style*='url(']")].map(async n => {
      const st = n.getAttribute("style");
      if (st?.includes("url(")) n.setAttribute("style", await inlineAllURLs(st, location.href, failed));
    }));

    const XHTML = "http://www.w3.org/1999/xhtml";
    const el = (cls, from) => {
      const d = document.createElementNS(XHTML, "div");
      for (const a of from?.attributes || []) if (a.name !== "class" && a.name !== "id") d.setAttribute(a.name, a.value);
      d.setAttribute("class", cls);
      return d;
    };
    const root = el([...document.documentElement.classList, "x-html"].join(" "), document.documentElement);
    root.style.cssText += `width:${W}px;height:${H}px;margin:0;position:relative;overflow:hidden;--slide-radius:0px;`;
    const keep = [...document.body.classList].filter(c => c === "is-ready" || !/^(is-|has-|show-)/.test(c));
    const bodyEl = el([...keep, "is-ready", "x-body"].join(" "), document.body);
    bodyEl.removeAttribute("data-dir");
    bodyEl.style.cssText += `width:${W}px;height:${H}px;margin:0;overflow:hidden;position:relative;background:none;`;
    const deckEl = el(deck.className, deck);
    deckEl.style.cssText += `position:absolute;left:0;top:0;transform:none;box-shadow:none;`;
    deckEl.append(clone);
    bodyEl.append(deckEl);
    const style = document.createElementNS(XHTML, "style");
    // a still image: no entrance animation may be caught at its first frame
    style.textContent = css + "\n.x-html *, .x-html *::before, .x-html *::after { animation: none !important; transition: none !important; }";
    // the exported SVG is its own document: <use href="#id"> targets (icon sprites) must travel with it
    const SVGNS = "http://www.w3.org/2000/svg", XLINK = "http://www.w3.org/1999/xlink";
    const sprite = document.createElementNS(SVGNS, "svg");
    sprite.setAttribute("width", "0"); sprite.setAttribute("height", "0");
    sprite.setAttribute("style", "position:absolute"); sprite.setAttribute("aria-hidden", "true");
    const seen = new Set();
    for (let scope = clone, more = true; more;) {
      more = false;
      for (const u of scope.querySelectorAll("use")) {
        const ref = u.getAttribute("href") || u.getAttributeNS(XLINK, "href") || u.getAttribute("xlink:href") || "";
        const id = ref.startsWith("#") ? decodeURIComponent(ref.slice(1)) : "";
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const src = document.getElementById(id);
        if (!src || slide.contains(src)) continue;
        sprite.append(src.cloneNode(true)); more = true;
      }
      scope = sprite;   // later rounds only need to scan what was just added
    }
    if (sprite.firstChild) bodyEl.append(sprite);
    root.append(style, bodyEl);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const fo = document.createElementNS("http://www.w3.org/2000/svg", "foreignObject");
    fo.setAttribute("width", W); fo.setAttribute("height", H);
    fo.append(root); svg.append(fo);
    return { svg: new XMLSerializer().serializeToString(svg), failed };
  }

  // resolves to { blob, failed } — failed lists assets that could not be inlined
  async function slidePNG(slide, scale = IMG_SCALE) {
    const { svg, failed } = await slideSVG(slide);
    const img = new Image();
    img.decoding = "sync";
    const loaded = new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("the slide could not be drawn")); });
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    await loaded;
    try { await img.decode(); } catch {}
    const canvas = document.createElement("canvas");
    canvas.width = W * scale; canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error("the image could not be encoded")), "image/png"));
    return { blob, failed };
  }
  const warnFailed = failed => failed.size && (console.warn("[slaydy] not inlined into the PNG:", [...failed]),
    toast(`${failed.size} asset${failed.size > 1 ? "s" : ""} (fonts or images) could not be included — open the deck from a server or export a standalone copy first.`, { duration: 7000 }));

  async function downloadSlidePNG() {
    if (artifactPending()) return;
    if (inArtifact() && !downloadsCap) return toast(NO_DL);
    try {
      toast("Rendering slide…", { duration: 8000 });
      const { blob, failed } = await slidePNG(slides[index]);
      const name = (document.title || "deck").replace(/[\\/:*?"<>|]/g, "").trim() || "deck";
      const fname = `${name} - slide ${index + 1}.png`;
      if (downloadsCap) await downloadsCap.save({ filename: fname, data: blob });   // an artifact's sandbox blocks plain downloads
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fname;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      failed.size ? warnFailed(failed) : toast("Slide saved as PNG.");
    } catch (e) { console.error(e); toast("PNG export failed: " + e.message); }
  }
  async function copySlidePNG() {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      toast("Copying images isn't available here — downloading instead.");
      return downloadSlidePNG();
    }
    try {
      toast("Rendering slide…", { duration: 8000 });
      let failed;
      // the promise goes in synchronously: Safari only honours the user gesture that way
      const item = new ClipboardItem({ "image/png": slidePNG(slides[index]).then(r => (failed = r.failed, r.blob)) });
      await navigator.clipboard.write([item]);
      failed.size ? warnFailed(failed) : toast("Slide copied as PNG.");
    } catch (e) { console.error(e); toast("Copy failed: " + e.message); }
  }

  function exportMenu(anchor) {
    if ($("#export-pop")) return closePopover();
    closePicker();
    popAnchor = anchor || null;
    $("#pop-layer").innerHTML = `
      <div class="pop pop--menu" id="export-pop">
        <button class="menu-item" data-act="pdf"><svg class="icon"><use href="#i-pdf"/></svg>PDF<kbd>P</kbd></button>
        <button class="menu-item" data-act="copy"><svg class="icon"><use href="#i-dup"/></svg>Copy slide as PNG<kbd>C</kbd></button>
        ${inArtifact() && !downloadsCap ? "" : `<button class="menu-item" data-act="png"><svg class="icon"><use href="#i-image"/></svg>Download slide as PNG</button>`}
        ${(inArtifact() || window.slaydyServer) && !isViewOnly() && !artifactPending() ? `<button class="menu-item" data-act="file"><svg class="icon"><use href="#i-download"/></svg>Download copy</button>` : ""}
        ${(isViewOnly() && !artifactReader()) || (inArtifact() && !downloadsCap) ? "" : `<button class="menu-item" data-act="view"><svg class="icon"><use href="#i-download"/></svg>View-only copy</button>`}
      </div>`;
    positionPopover($("#export-pop"), anchor);
    $("#export-pop").onclick = e => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (!act) return;
      closePopover();
      if (act === "pdf") exportPDF(anchor);
      else if (act === "copy") copySlidePNG();
      else if (act === "view") downloadStandalone({ view: true });
      else if (act === "file") downloadStandalone();
      else downloadSlidePNG();
    };
  }

  // PDF export: pages are 16:9 by @page rule in Chromium; Safari ignores
  // @page size and prints on the dialog's paper, so it always gets the
  // popover with steps for a custom 16:9 paper size. When the deck carries
  // speaker notes, also offer slides-only vs with-notes.
  const isSafari = /apple/i.test(navigator.vendor || "");
  function exportPDF(anchor) {
    if ($("#pdf-pop")) return closePopover();      // second click toggles
    if (inArtifact()) {                            // the artifact's frame ignores print(); the page around it doesn't
      closePicker();
      popAnchor = anchor || null;
      $("#pop-layer").innerHTML = `
        <div class="pop" id="pdf-pop">
          <h4>Export PDF</h4>
          <p class="pop__sub">Claude can't open the print dialog from inside the deck. Use <b>Share</b> at the top of this page, then <b>Export</b>, then <b>PDF</b>. Set margins <b>None</b> and background graphics <b>on</b>. A downloaded copy of the deck also prints from here.</p>
        </div>`;
      return positionPopover($("#pdf-pop"), anchor);
    }
    const hasNotes = !!$(".notes", deck);
    if (!hasNotes && !isSafari) return print();
    closePicker();
    popAnchor = anchor || null;
    const layer = $("#pop-layer");
    const sub = isSafari
      ? `Safari prints on the dialog's paper, not the deck's 16:9 page. For true 16:9 pages: Paper Size → <b>Manage Custom Sizes…</b> → 13.33 × 7.5 in (338.7 × 190.5 mm), margins 0 — and tick <b>Print backgrounds</b>. Chrome exports 16:9 automatically.`
      : `16:9 pages, one per slide — the page size comes from the deck, whatever paper the dialog names. Set margins <b>None</b> and background graphics <b>on</b>.`;
    const actions = hasNotes
      ? `<button class="btn" id="pdf-notes">With speaker notes</button>
          <button class="btn btn--primary" id="pdf-plain">Slides only</button>`
      : `<button class="btn btn--primary" id="pdf-plain">Open print dialog</button>`;
    layer.innerHTML = `
      <div class="pop" id="pdf-pop">
        <h4>Export PDF</h4>
        <p class="pop__sub">${sub}</p>
        <div class="pop__actions">${actions}</div>
      </div>`;
    positionPopover($("#pdf-pop"), anchor);
    $("#pdf-plain").onclick = () => { closePopover(); print(); };
    const notesBtn = $("#pdf-notes");
    if (notesBtn) notesBtn.onclick = () => {
      closePopover();
      document.body.classList.add("show-notes");
      print();
    };
  }

  function setNote(text) {
    snapshot();
    const cur = slides[index];
    const v = text.trim();
    if (v) cur.dataset.note = v; else delete cur.dataset.note;
    ensureNoteChip(cur);
    if (cur.classList.contains("slide--placeholder")) ensurePlaceholderNote(cur);
  }
  function positionPopover(el, anchor) {
    const r = anchor?.getBoundingClientRect();
    const bar = $("#toolbar").getBoundingClientRect();
    // centre on the anchor, clamped so the popover stays on-screen (it is
    // translateX(-50%)-centred, so clamp the centre point by half its width)
    const half = el.offsetWidth / 2;
    const x = Math.min(Math.max(r ? r.left + r.width / 2 : innerWidth / 2, half + 16), innerWidth - half - 16);
    el.style.left = x + "px";
    el.style.bottom = (innerHeight - bar.top + 14) + "px";
    // the room above the toolbar: tall popovers (picker, options) clamp to
    // it and scroll their body instead of running off the top of the window
    el.style.setProperty("--pop-max", Math.max(200, bar.top - 14 - 12) + "px");
  }

  /* ---------------------------------------------------------- add-slide picker */
  function tileWireframe(key) {
    const WF = {
      blank: ``,
      title: `<i style="left:10%;top:30%;width:55%;height:9%"></i><i style="left:10%;top:44%;width:40%;height:9%"></i><i class="a" style="left:10%;top:20%;width:14%;height:4%"></i>`,
      section: `<i style="left:10%;top:45%;width:45%;height:12%;background:var(--bg)"></i>`,
      statement: `<i style="left:10%;top:28%;width:70%;height:11%"></i><i style="left:10%;top:44%;width:50%;height:11%"></i>`,
      quote: `<i style="left:14%;top:30%;width:72%;height:7%"></i><i style="left:14%;top:42%;width:60%;height:7%"></i><i style="left:14%;top:62%;width:6%;height:11%;border-radius:50%"></i>`,
      bullets: `<i style="left:10%;top:16%;width:50%;height:9%"></i><i style="left:10%;top:38%;width:80%;height:5%"></i><i style="left:10%;top:52%;width:80%;height:5%"></i><i style="left:10%;top:66%;width:80%;height:5%"></i>`,
      agenda: `<i style="left:10%;top:18%;width:36%;height:5%"></i><i style="left:10%;top:32%;width:36%;height:5%"></i><i style="left:10%;top:46%;width:36%;height:5%"></i><i style="left:54%;top:18%;width:36%;height:5%"></i><i style="left:54%;top:32%;width:36%;height:5%"></i>`,
      split: `<i class="img" style="left:0;top:0;width:44%;height:100%"></i><i style="left:54%;top:30%;width:36%;height:9%"></i><i style="left:54%;top:48%;width:32%;height:5%"></i>`,
      "split-figure": `<i style="left:8%;top:30%;width:36%;height:9%"></i><i style="left:8%;top:48%;width:32%;height:5%"></i><i class="a" style="left:58%;top:30%;width:30%;height:26%"></i><i style="left:58%;top:62%;width:24%;height:4%"></i>`,
      callout: `<i class="img" style="left:6%;top:14%;width:54%;height:72%"></i><i class="a" style="left:16%;top:28%;width:5%;height:9%;border-radius:50%"></i><i class="a" style="left:42%;top:56%;width:5%;height:9%;border-radius:50%"></i><i style="left:66%;top:22%;width:26%;height:7%"></i><i style="left:66%;top:38%;width:26%;height:4%"></i><i style="left:66%;top:48%;width:26%;height:4%"></i>`,
      "callout-full": `<i class="img" style="inset:0;width:100%;height:100%"></i><i class="a" style="left:20%;top:26%;width:5%;height:9%;border-radius:50%"></i><i class="a" style="left:44%;top:52%;width:5%;height:9%;border-radius:50%"></i><i style="left:60%;top:44%;width:32%;height:44%;background:var(--tile-card,#22222b)"></i><i style="left:64%;top:54%;width:24%;height:4%"></i><i style="left:64%;top:64%;width:24%;height:4%"></i>`,
      cards: `<i style="left:8%;top:22%;width:26%;height:56%;background:var(--tile-card,#22222b)"></i><i style="left:37%;top:22%;width:26%;height:56%;background:var(--tile-card,#22222b)"></i><i style="left:66%;top:22%;width:26%;height:56%;background:var(--tile-card,#22222b)"></i>`,
      bento: `<i style="left:8%;top:22%;width:52%;height:32%;background:var(--tile-card,#22222b)"></i><i style="left:64%;top:22%;width:28%;height:32%;background:var(--tile-card,#22222b)"></i><i style="left:8%;top:58%;width:24%;height:24%;background:var(--tile-card,#22222b)"></i><i style="left:36%;top:58%;width:24%;height:24%;background:var(--tile-card,#22222b)"></i><i class="a" style="left:64%;top:58%;width:28%;height:24%"></i>`,
      stats: `<i style="left:8%;top:40%;width:18%;height:18%"></i><i style="left:41%;top:40%;width:18%;height:18%"></i><i style="left:74%;top:40%;width:18%;height:18%"></i>`,
      number: `<i style="left:10%;top:28%;width:38%;height:30%"></i><i style="left:10%;top:66%;width:52%;height:5%"></i>`,
      compare: `<i style="left:8%;top:24%;width:41%;height:56%;background:var(--tile-card,#22222b)"></i><i style="left:51%;top:24%;width:41%;height:56%;background:var(--tile-card,#22222b)"></i>`,
      table: `<i class="a" style="left:8%;top:17%;width:14%;height:4%"></i><i class="a" style="left:30%;top:17%;width:14%;height:4%"></i><i class="a" style="left:52%;top:17%;width:14%;height:4%"></i><i class="a" style="left:74%;top:17%;width:14%;height:4%"></i><i style="left:8%;top:25%;width:84%;height:1.5%"></i><i style="left:8%;top:34%;width:14%;height:4%"></i><i style="left:30%;top:34%;width:14%;height:4%"></i><i style="left:52%;top:34%;width:14%;height:4%"></i><i style="left:74%;top:34%;width:14%;height:4%"></i><i style="left:8%;top:50%;width:14%;height:4%"></i><i style="left:30%;top:50%;width:14%;height:4%"></i><i style="left:52%;top:50%;width:14%;height:4%"></i><i style="left:74%;top:50%;width:14%;height:4%"></i><i style="left:8%;top:66%;width:14%;height:4%"></i><i style="left:30%;top:66%;width:14%;height:4%"></i><i style="left:52%;top:66%;width:14%;height:4%"></i><i style="left:74%;top:66%;width:14%;height:4%"></i>`,
      timeline: `<i style="left:8%;top:40%;width:84%;height:2.5%"></i><i class="a" style="left:12%;top:36%;width:4%;height:9%;border-radius:50%"></i><i class="a" style="left:40%;top:36%;width:4%;height:9%;border-radius:50%"></i><i class="a" style="left:68%;top:36%;width:4%;height:9%;border-radius:50%"></i><i style="left:10%;top:54%;width:16%;height:4%"></i><i style="left:38%;top:54%;width:16%;height:4%"></i><i style="left:66%;top:54%;width:16%;height:4%"></i>`,
      full: `<i class="img" style="inset:0;width:100%;height:100%"></i><i style="left:10%;top:70%;width:50%;height:9%;background:#fff"></i>`,
      image: `<i class="img" style="inset:0;width:100%;height:100%"></i>`,
      gallery: `<i class="img" style="left:8%;top:28%;width:26%;height:52%"></i><i class="img" style="left:37%;top:28%;width:26%;height:52%"></i><i class="img" style="left:66%;top:28%;width:26%;height:52%"></i>`,
      code: `<i style="left:10%;top:20%;width:80%;height:62%;background:var(--tile-card,#1d1d26)"></i><i style="left:16%;top:30%;width:30%;height:4%"></i><i style="left:16%;top:40%;width:45%;height:4%"></i><i style="left:16%;top:50%;width:25%;height:4%"></i>`,
      end: `<i style="left:25%;top:42%;width:50%;height:10%"></i>`,
    };
    const bg = key === "section" ? " style=\"background:var(--accent)\"" : "";
    return `<div class="wf"${bg}>${layoutWF.has(key) ? layoutWF.get(key) : WF[key] || ""}</div>`;
  }

  function openPicker(anchor) {
    if ($("#add-pop")) return closePopover();      // second click toggles
    closePopover();
    popAnchor = anchor || null;
    const layer = $("#pop-layer");
    layer.innerHTML = `
      <div class="pop picker" id="add-pop">
        <h4>Add a slide after ${index + 1}</h4>
        <p class="pop__sub">Layouts from your brand. Each comes with placeholder text in the right places.</p>
        <div class="picker__grid">
          ${LAYOUTS.map(l => `<button class="tile" data-key="${escapeHtml(l.key)}">${tileWireframe(l.key)}<span>${escapeHtml(l.label)}</span></button>`).join("")}
        </div>
        <div class="describe">
          <svg class="icon"><use href="#i-spark"/></svg>
          <input class="describe__input" type="text" placeholder="Or describe it for Claude — “a slide comparing our pricing tiers”">
          <button class="btn btn--ghost" id="add-placeholder">Add placeholder</button>
        </div>
      </div>`;
    positionPopover($("#add-pop"), anchor);
    $$(".tile", layer).forEach(t => t.onclick = () => { insertLayout(t.dataset.key); closePopover(); });
    $("#add-placeholder").onclick = () => {
      insertPlaceholder($(".describe__input", layer).value);
      closePopover();
    };
  }
  function closePicker() { if ($("#add-pop")) closePopover(); }

  /* --------------------------------------------------------------- speaker notes drawer */
  function notesAside(slide) { return $(".notes", slide); }
  function toggleNotesDrawer(force) {
    notesOpen = force ?? !notesOpen;
    $("#notes-drawer").style.display = notesOpen ? "flex" : "none";
    $("#btn-notes")?.classList.toggle("is-on", notesOpen);
    document.body.classList.toggle("has-notes-drawer", notesOpen);
    if (notesOpen) renderNotesDrawer();
    fit();
  }
  function closeNotesDrawer() { toggleNotesDrawer(false); }
  function renderNotesDrawer() {
    const body = $("#notes-drawer .drawer__body");
    if (!body) return;
    $(".js-notes-slide") && ($(".js-notes-slide").textContent = `SLIDE ${String(index + 1).padStart(2, "0")}`);
    const aside = notesAside(slides[index]);
    const paras = aside ? [...aside.children] : [];
    body.textContent = !aside ? "" : paras.length ? paras.map(p => p.textContent).join("\n\n") : aside.textContent.trim();
  }
  function commitNotes() {
    const body = $("#notes-drawer .drawer__body");
    if (!body) return;
    const text = body.textContent.trim();
    let aside = notesAside(slides[index]);
    const prev = !aside ? "" : [...aside.children].length
      ? [...aside.children].map(p => p.textContent).join("\n\n")
      : aside.textContent.trim();
    if (text === prev) return;
    if (!text) { aside.remove(); markDirty(); return; }
    if (!aside) { aside = document.createElement("aside"); aside.className = "notes"; slides[index].append(aside); }
    aside.innerHTML = "";
    text.split(/\n{2,}/).forEach(par => {
      const p = document.createElement("p");
      p.textContent = par.trim();
      aside.append(p);
    });
    // the drawer lives outside the deck, so the deck's input listener never
    // sees these edits — without this, typed notes don't autosave and the
    // beforeunload guard stays silent
    markDirty();
  }

  /* ------------------------------------------------------- content animations */
  // data-animate="count" on an element: count up from 0 on slide entry,
  // preserving any non-numeric prefix/suffix and the number's own grouping:
  // "1 480 000 Kč" (spaces, thin or no-break), "12,345.6", "1.240", "1,5 %".
  // standalone.py's COUNTABLE is the same pattern; keep the two in sync.
  const COUNTABLE = /^(\D*?)(\d{1,3}(?:[ \u00a0\u2009\u202f',.]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?)(\D*)$/;
  function animateCounts(slide) {
    if (editing || overviewOpen || reducedMotion()) return;
    $$('[data-animate="count"]', slide).forEach(el => {
      if (!countOriginal.has(el)) countOriginal.set(el, el.textContent);
      const src = countOriginal.get(el);
      const m = src.trim().match(COUNTABLE);
      if (!m) return;
      const [, prefix, numStr, suffix] = m;
      const sep = (numStr.match(/^\d{1,3}(\D)\d{3}/) || [])[1] || "";   // the grouping character, if any
      const dm = numStr.match(/([.,])(\d+)$/);
      const dec = dm && dm[1] !== sep ? dm : null;                      // a decimal part, by the other mark
      const decimals = dec ? dec[2].length : 0;
      const target = parseFloat(numStr.slice(0, dec ? -dec[0].length : undefined).replace(/\D/g, "") + (dec ? "." + dec[2] : ""));
      const fmt = v => {
        const [i, d] = v.toFixed(decimals).split(".");
        return (sep ? i.replace(/\B(?=(\d{3})+(?!\d))/g, sep) : i) + (d ? dec[1] + d : "");
      };
      if (!target) { el.textContent = src; return; }
      cancelAnimationFrame(el._countRaf);
      const dur = 1200, t0 = performance.now();
      const tick = now => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + fmt(target * eased) + suffix;
        if (p < 1) el._countRaf = requestAnimationFrame(tick);
        else { el.textContent = src; el._countRaf = null; }
      };
      el._countRaf = requestAnimationFrame(tick);
    });
  }
  // an in-flight count-up keeps ticking after edit mode opens and would
  // overwrite (or snapshot over) a user edit — settle it to the pristine text
  function settleCounts() {
    $$('[data-animate="count"]', deck).forEach(el => {
      if (!el._countRaf) return;
      cancelAnimationFrame(el._countRaf);
      el._countRaf = null;
      el.textContent = countOriginal.get(el) ?? el.textContent;
    });
  }

  /* ------------------------------------------------------------- overflow guard */
  // after any content change, shrink a slide's content in steps until it fits
  // its box, flagging it if it still doesn't at the smallest step
  function overflows(slide) {
    const cs = getComputedStyle(slide);
    // the footer sits inside the slide's own bottom padding by design (bottom:34px,
    // ~14px tall, well under the default 84px pad), so no extra space needs
    // reserving beyond the padding already subtracted here
    const limitH = slide.clientHeight - parseFloat(cs.paddingBottom);
    const limitW = slide.clientWidth - parseFloat(cs.paddingRight);
    const kids = [...slide.children].filter(c =>
      !/^(absolute|fixed)$/.test(getComputedStyle(c).position) &&
      !c.classList.contains("slide__wash") && !c.classList.contains("slide__chrome") &&
      !c.classList.contains("sticker") && !c.classList.contains("badge") &&
      !c.classList.contains("slide__overflow-badge") &&
      !(c.tagName === "ASIDE" && c.classList.contains("notes")));
    if (!kids.length) return false;
    // offsetTop/Height/Left/Width come back in the element's own zoomed units in
    // current Chrome, so the data-fit zoom would cancel itself out. Measure
    // with bounding rects instead, un-scaled by the stage's transform.
    // Bounding rects also carry the child's own transform, which is not layout:
    // an un-revealed step rests 10px low. Take its translation back out.
    const sr = slide.getBoundingClientRect();
    const k = sr.width / slide.offsetWidth || 1;
    const shift = c => {
      const t = getComputedStyle(c).transform;
      if (!t || t === "none") return { x: 0, y: 0 };
      const m = new DOMMatrix(t), z = c.currentCSSZoom || 1;
      return { x: m.e * z, y: m.f * z };
    };
    const bottom = c => (c.getBoundingClientRect().bottom - sr.top) / k - slide.clientTop - shift(c).y;
    const right = c => (c.getBoundingClientRect().right - sr.left) / k - slide.clientLeft - shift(c).x;
    const vOverflow = bottom(kids[kids.length - 1]) > limitH + 1;
    const hOverflow = kids.some(c => right(c) > limitW + 1);
    return vOverflow || hOverflow;
  }
  // A slide that is entering or leaving, or whose content is still running an
  // entrance animation, has its children moved by transforms, and measuring it
  // then reads the motion as overflow. Never-ending animations don't count.
  function inMotion(slide) {
    if (slide.classList.contains("is-entering") || slide.classList.contains("is-leaving")) return true;
    return !!slide.getAnimations && slide.getAnimations({ subtree: true }).some(a =>
      a.effect && a.effect.target && a.effect.target.parentElement === slide &&
      a.playState === "running" &&     // a paused one may never end
      isFinite(a.effect.getComputedTiming().endTime));
  }
  function measureOverflow(slide) {
    if (!slide) return;
    // print lays slides out differently (notes under them, auto height); the
    // PDF must carry the fit the screen settled on, so never re-fit there
    if (matchMedia("print").matches) return;
    // in motion: keep the last result and come back once it has settled
    clearTimeout(slide._fitTimer);
    if (inMotion(slide)) { slide._fitTimer = setTimeout(() => measureOverflow(slide), 120); return; }
    slide.removeAttribute("data-fit");
    slide.removeAttribute("data-overflow");
    // A deck written for a use (data-use) has a legibility floor: shrinking would take its
    // smallest text under 16px, so an overflowing slide is flagged as it is, to be split or cut.
    for (const f of document.body.hasAttribute("data-use") ? [] : [0.95, 0.9, 0.85, 0.8]) {
      if (!overflows(slide)) return;
      slide.dataset.fit = f;
    }
    if (overflows(slide)) slide.dataset.overflow = "";
  }
  const measureAll = () => slides.forEach(measureOverflow);

  /* ------------------------------------------------------------------ audit */
  // window.slaydy.audit(): one row per slide for tests and the verify step: the smallest text
  // on it (slide px, 1280-wide canvas), words on screen, overflow, and the lowest text contrast
  // against the slide's ground. Speaker notes, stickers and runtime chrome other than the
  // footer are left out. { floor } is 16 in a deck with data-use; rows under it carry tooSmall.
  function audit({ log = true } = {}) {
    const floor = document.body.hasAttribute("data-use") ? 16 : 0;
    // any CSS colour (oklab and color-mix included) to sRGB through a 1px canvas
    const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    const seen = new Map();
    const rgba = c => {
      if (!seen.has(c)) {
        ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        seen.set(c, [r, g, b, a / 255]);
      }
      return seen.get(c);
    };
    const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; })
      .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    // the nearest opaque-enough background behind an element, up to its slide
    const ground = el => {
      for (let n = el; n; n = n.parentElement) {
        const c = rgba(getComputedStyle(n).backgroundColor);
        if (c && c[3] > .5) return c;
        if (n.classList?.contains("slide")) return null;
      }
      return null;
    };
    const rows = slides.map((slide, i) => {
      let min = Infinity, minAt = "", words = 0, contrast = Infinity, contrastAt = "";
      const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
      for (let t; (t = walker.nextNode());) {
        const el = t.parentElement, txt = t.textContent.trim();
        if (!txt || el.closest("aside.notes, .sticker, .slide__overflow-badge, .media-hover, .badge, [data-runtime]:not(.slide__chrome), svg, [data-custom]")) continue;
        const cs = getComputedStyle(el);
        if (el.checkVisibility ? !el.checkVisibility() : cs.display === "none") continue;
        const px = parseFloat(cs.fontSize) * (el.currentCSSZoom || 1);
        if (px < min) { min = px; minAt = el.className || el.tagName.toLowerCase(); }
        if (!el.closest(".slide__chrome")) words += txt.replace(/(?<![\d,.])\d{1,3}(?:[ \u00a0\u2009\u202f]\d{3})+(?!\d)/g, g => g.replace(/\s/g, "")).split(/\s+/).length;
        const fg = rgba(cs.color), bg = ground(el);
        if (fg && bg) {
          const a = fg[3];   // own colour only: a step waiting for its reveal is not low contrast
          const L = lum(fg.slice(0, 3).map((v, j) => v * a + bg[j] * (1 - a))), G = lum(bg);
          const c = (Math.max(L, G) + .05) / (Math.min(L, G) + .05);
          if (c < contrast) { contrast = c; contrastAt = el.className || el.tagName.toLowerCase(); }
        }
      }
      return {
        slide: i + 1, layout: [...slide.classList].find(c => c.startsWith("slide--"))?.slice(7) || "?",
        minPx: Math.round(min * 10) / 10, minAt, words,
        overflow: slide.hasAttribute("data-overflow") || overflows(slide),
        contrast: contrast === Infinity ? null : Math.round(contrast * 10) / 10, contrastAt,
        tooSmall: min < floor,
      };
    });
    if (log) console.table(rows);
    return rows;
  }

  /* ----------------------------------------------------------------- presenter */
  // an artifact's frame can't open the second window presenter view lives in
  const PRESENTER_ART_TIP = "Presenter view needs a downloaded copy: Export, Download copy, then open the file";
  function openPresenter() {
    if (artifactReader() || artifactPending()) return;   // a view-only deck has no presenter view
    if (inArtifact()) return toast(PRESENTER_ART_TIP + ".");
    const sep = location.search ? "&" : "?";
    const url = location.pathname + location.search + sep + "presenter" + location.hash;
    const win = window.open(url, "slaydy-presenter", "width=1100,height=700");
    if (!win) toast("Presenter view needs a popup — allow popups for this page, then try again.");
  }

  function mountPresenterUI() {
    document.body.insertAdjacentHTML("beforeend", ICONS + `
      <div class="presenter" data-runtime>
        <div class="presenter__alert" id="pv-alert" hidden></div>
        <div class="presenter__main">
          <div class="thumb__frame presenter__frame"><div class="thumb__scaler" id="pv-current"></div></div>
        </div>
        <div class="presenter__side">
          <div class="presenter__block">
            <div class="presenter__lbl" id="pv-next-label">Next</div>
            <div class="thumb__frame presenter__frame--sm"><div class="thumb__scaler" id="pv-next"></div></div>
          </div>
          <div class="presenter__block presenter__block--grow">
            <div class="presenter__lbl">Notes</div>
            <div class="presenter__notes" id="pv-notes"></div>
          </div>
        </div>
        <div class="presenter__foot">
          <b id="pv-elapsed">00:00</b><span>elapsed</span>
          <span class="presenter__restart" id="pv-restart"><button type="button" id="pv-restart-btn">Restart</button><span class="presenter__confirm" hidden>From slide 1? <button type="button" data-yes>Yes</button><button type="button" data-no>Cancel</button></span></span>
          <span class="presenter__spacer"></span>
          <b id="pv-count" class="presenter__count"></b>
          <span class="presenter__spacer"></span>
          <span id="pv-clock"></span>
          <span class="presenter__keys"><kbd>→</kbd><span>next</span><kbd>R</kbd><span>reset timer</span><kbd>⇧R</kbd><span>restart</span><kbd>B</kbd><span>black</span></span>
        </div>
      </div>`);
  }
  function fillScaler(id, slide, revealed = Infinity) {
    const host = $(id);
    host.innerHTML = "";
    if (!slide) return;
    const clone = slide.cloneNode(true);
    clone.classList.add("is-active");
    $$("[data-step]", clone).forEach((n, i) => n.classList.toggle("is-revealed", i < revealed));
    host.append(clone);
    requestAnimationFrame(() => {
      host.style.transform = `scale(${host.closest(".thumb__frame").clientWidth / W})`;
    });
  }
  function renderPresenter() {
    // "current" mirrors the live build state; "next" is what the next keypress shows:
    // the next build step of this slide, or the following slide at its first state
    const cur = slides[index];
    const steps = cur ? getSteps(cur).length : 0;
    const shown = Math.min(step, steps);
    fillScaler("#pv-current", cur, shown);
    const building = shown < steps;
    fillScaler("#pv-next", building ? cur : slides[index + 1], building ? shown + 1 : 0);
    const nextLbl = $("#pv-next-label");
    if (nextLbl) nextLbl.textContent = building ? `Next: build ${shown + 1} of ${steps}` : slides[index + 1] ? "Next slide" : "Next: end of deck";
    const aside = notesAside(cur);
    $("#pv-notes").innerHTML = aside ? aside.innerHTML : `<p class="presenter__no-notes">No notes for this slide.</p>`;
    $("#pv-count").textContent = `${index + 1} / ${slides.length}` + (steps ? `, build ${shown}/${steps}` : "");
  }
  const fmtElapsed = ms => {
    const s = Math.floor(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  };
  function initPresenter() {
    document.body.classList.add("is-presenter");
    mountPresenterUI();
    let elapsedStart = null, synced = false, holdClock = false;
    setInterval(() => {
      $("#pv-clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      $("#pv-elapsed").textContent = elapsedStart ? fmtElapsed(Date.now() - elapsedStart) : "00:00";
    }, 1000);
    const chan = new BroadcastChannel("slaydy:" + location.pathname);
    // heartbeat: hello every second → any deck window answers with its state.
    // While no answer lands, keys go nowhere (deck closed, popup became the
    // only window, Safari file:// isolation) — say so instead of failing
    // silently; a deck window appearing later reconnects automatically.
    const alertEl = $("#pv-alert");
    const showDisconnected = () => {
      alertEl.hidden = false;
      alertEl.innerHTML = isSafari && location.protocol === "file:"
        ? `Can't reach the deck window — Safari isolates <code>file://</code> pages from each other, so presenter view can't drive the deck. Open the deck in Chrome, or serve its folder over http.`
        : `Can't reach the deck window. Presenter view is a remote control — keep the deck open in its own window or tab.`;
    };
    let lastSeen = 0, haveV = null, askedV = null;
    const askDeck = debounce(() => chan.postMessage({ need: "deck" }), 400);
    chan.onmessage = e => {
      const d = e.data;
      // the deck window answered our request for its current slides
      if (typeof d?.deckHtml === "string") {
        deck.innerHTML = d.deckHtml;
        slides = $$(".slide", deck);
        haveV = d.v;
        index = Math.min(index, slides.length - 1);
        renderPresenter();
        return;
      }
      if (typeof d?.index !== "number") return;
      lastSeen = Date.now();
      // trailing debounce: a burst of edits is one request, after the slide transition settles
      if (typeof d.v === "string" && d.v !== haveV && askedV !== d.v) { askedV = d.v; askDeck(); }
      const changed = d.index !== index || (d.step || 0) !== step;
      index = d.index; step = d.step || 0;
      // the presenter's clones come from the DOM it parsed at load; the deck
      // window's version number tells it when that is out of date (a reorder,
      // an added slide, an edited note) and it asks for the current slides
      if (!synced) { synced = true; alertEl.hidden = true; renderPresenter(); return; }
      if (!changed) return;                             // heartbeat echo, nothing new
      if (elapsedStart === null) { if (holdClock) holdClock = false; else elapsedStart = Date.now(); }
      renderPresenter();
    };
    chan.postMessage({ hello: true });
    setInterval(() => {
      chan.postMessage({ hello: true });
      if (synced && Date.now() - lastSeen > 2500) { synced = false; showDisconnected(); }
    }, 1000);
    setTimeout(() => { if (!synced) showDisconnected(); }, 1500);
    addEventListener("keydown", e => {
      const typing = e.target.isContentEditable || /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      if (typing) return;
      switch (e.key.toLowerCase()) {
        case "arrowright": case " ": case "pagedown": e.preventDefault(); chan.postMessage({ action: "next" }); break;
        case "arrowleft": case "pageup": e.preventDefault(); chan.postMessage({ action: "prev" }); break;
        case "home": chan.postMessage({ action: "home" }); break;
        case "end": chan.postMessage({ action: "end" }); break;
        case "r": e.shiftKey ? askRestart() : (elapsedStart = Date.now()); break;
        case "b": chan.postMessage({ action: "black" }); break;
      }
    });
    // Restart goes back to slide 1 and zeroes the clock. It is the one control that
    // throws away the audience's place mid-talk, so past the opening it asks first
    // (inline, not a modal: the popup is a remote control, and a dialog would steal
    // the keys). Before the first click there is nothing to lose, so it just resets.
    const rs = $("#pv-restart"), rsBtn = $("#pv-restart-btn"), rsAsk = $(".presenter__confirm", rs);
    let rsTimer;
    const closeAsk = () => { clearTimeout(rsTimer); rsAsk.hidden = true; rsBtn.hidden = false; };
    const doRestart = () => {
      closeAsk(); elapsedStart = null;
      holdClock = index !== 0 || !!step;     // the echo of the jump to slide 1 isn't the talk starting
      chan.postMessage({ action: "restart" });
    };
    function askRestart() {
      if (index === 0 && !step) return doRestart();
      rsBtn.hidden = true; rsAsk.hidden = false;
      $("[data-yes]", rsAsk).focus();
      rsTimer = setTimeout(closeAsk, 5000);
    }
    rsBtn.onclick = askRestart;
    $("[data-yes]", rsAsk).onclick = doRestart;
    $("[data-no]", rsAsk).onclick = closeAsk;
    // clicks mirror the deck: the current-slide frame retreats on its left
    // third and advances elsewhere, and the Next frame always advances
    const curFrame = $("#pv-current").closest(".thumb__frame");
    curFrame.addEventListener("click", e => {
      const r = curFrame.getBoundingClientRect();
      chan.postMessage({ action: (e.clientX - r.left) / r.width > 0.35 ? "next" : "prev" });
    });
    $("#pv-next").closest(".thumb__frame").addEventListener("click", () => chan.postMessage({ action: "next" }));
    renderPresenter();
  }
  // the deck's html for the presenter, minus the live window's transient state
  // blob: URLs belong to the document that made them — a pasted or degrained
  // image would be a broken icon in the presenter window (always on file://,
  // where every page is its own origin). Swap them for something portable:
  // the original asset path when it exists on disk, else a data: URI.
  const portableSrc = new Map();   // blob url -> data url
  async function presenterHtml() {
    const c = deck.cloneNode(true);
    await Promise.all($$("img", c).map(async img => {
      const src = img.getAttribute("src") || "";
      if (!src.startsWith("blob:")) return;
      const rel = img.dataset.src;
      if (rel && !pending.has(rel)) { img.setAttribute("src", rel); return; }
      try {
        if (!portableSrc.has(src)) portableSrc.set(src, await toDataURL(await (await fetch(src)).blob()));
        img.setAttribute("src", portableSrc.get(src));
      } catch { /* revoked or unreadable: leave it, the presenter shows what it can */ }
    }));
    $$(".is-entering, .is-leaving", c).forEach(s => s.classList.remove("is-entering", "is-leaving"));
    $$(".is-sel", c).forEach(n => n.classList.remove("is-sel"));
    $$("[contenteditable], [spellcheck]", c).forEach(n => { n.removeAttribute("contenteditable"); n.removeAttribute("spellcheck"); });
    return c.innerHTML;
  }
  function initMainChannel() {
    mainChan = new BroadcastChannel("slaydy:" + location.pathname);
    mainChan.onmessage = e => {
      const d = e.data;
      if (d?.hello) return syncState();
      if (d?.need === "deck") { const v = deckV(); return presenterHtml().then(deckHtml => mainChan.postMessage({ deckHtml, v })); }
      if (d?.action === "next") advance();
      else if (d?.action === "prev") retreat();
      else if (d?.action === "home") show(0, true, "fwd");
      else if (d?.action === "end") show(slides.length - 1, true, "fwd");
      else if (d?.action === "restart") { document.body.classList.remove("is-black"); show(0, true, "fwd"); }
      else if (d?.action === "black") document.body.classList.toggle("is-black");
    };
  }

  const escapeHtml = s => String(s).replace(/[&<>"]/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* --------------------------------------------------------------- events */
  function bind() {
    addEventListener("resize", fit);
    addEventListener("resize", () => {
      ovCols = 0;   // auto-fill grid may reflow
      if (overviewOpen) rescaleOverview();
    });
    addEventListener("resize", debounce(measureAll, 150));
    addEventListener("fullscreenchange", fit);

    // clicking outside an open popover dismisses it. The anchor that opened
    // it is exempt — its own click handler toggles, and closing here first
    // would make that click reopen instead
    document.addEventListener("pointerdown", e => {
      if (!$("#pop-layer").innerHTML) return;
      if (e.target.closest("#pop-layer")) return;
      if (popAnchor && popAnchor.contains(e.target)) return;
      closePopover();
    });

    // overflow guard: re-measure the current slide as its content changes,
    // and any slide once its images finish loading
    deck.addEventListener("input", debounce(() => measureOverflow(slides[index]), 250));
    deck.addEventListener("load", e => {
      if (e.target.tagName === "IMG") measureOverflow(e.target.closest(".slide"));
    }, true);

    addEventListener("keydown", e => {
      const typing = e.target.isContentEditable ||
        /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      // focus inside a custom widget: the keyboard is its own, so a game or
      // a chart that reads arrow keys isn't fighting slide navigation.
      // Escape is handled above this and still gets the user back out.
      const widget = !typing && inCustom(e.target);
      const meta = e.metaKey || e.ctrlKey;

      if (meta && !typing && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
        return;
      }
      // same as D: the browser's own "Save page as" would write the page without the deck's save pass
      if (meta && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!e.repeat) saveDeck();
        return;
      }
      if (meta && !typing && e.key.toLowerCase() === "d" && editing) {
        e.preventDefault(); duplicateSlide(); return;
      }

      if (e.key === "Escape") {
        if ($("#shortcuts-sheet").style.display !== "none") return toggleShortcuts(false);
        if ($("#pop-layer").innerHTML) return closePopover();
        if (overviewOpen) return ovPicking ? setPicking(false) : toggleOverview(false);
        if (editing) return toggleEdit(false);
      }
      if (typing || widget) {
        if (e.key === "Escape") e.target.blur();
        return;
      }
      if (overviewOpen && overviewKeydown(e)) { e.preventDefault(); return; }
      if (editing && !meta && (selectedSticker || selectedPin) &&
          /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
        e.preventDefault();
        nudgeSelected(e.key, e.shiftKey);
        return;
      }
      switch (e.key.toLowerCase()) {
        case "arrowright": case " ": case "pagedown": e.preventDefault(); advance(); break;
        case "arrowleft": case "pageup": e.preventDefault(); retreat(); break;
        case "home": case "r": show(0, true, "fwd"); break;
        case "end": show(slides.length - 1, true, "fwd"); break;
        case "o": toggleOverview(); break;
        // preventDefault matters: entering edit mode makes text editable
        // synchronously, and without it the same keystroke's default text
        // insertion can land an "e" wherever a caret was left behind
        case "e": e.preventDefault(); toggleEdit(); break;
        case "t": cycleTheme(); break;
        case "p": e.preventDefault(); exportPDF($("#btn-print")); break;
        case "c": if (!meta && !e.altKey) copySlidePNG(); break;
        case "d": if (!meta) saveDeck(); break;
        case "s": openPresenter(); break;
        case "f": document.fullscreenElement ? document.exitFullscreen()
          : document.documentElement.requestFullscreen(); break;
        case "?": toggleShortcuts(); break;
        case "tab":
          // nothing focused yet — Tab dives into the slide's first text box
          // (once inside, the deck handler cycles box to box)
          if (editing && !overviewOpen) {
            e.preventDefault();
            placeCaret($("[contenteditable]", slides[index]), true);
          }
          break;
        case "backspace": case "delete":
          if (!editing) break;
          if (selectedSticker) { snapshot(); selectedSticker.remove(); selectSticker(null); }
          else if (selectedPin) { deletePin(selectedPin); selectPin(null); }
          break;
        case "[": case "]":
          layerSticker(e.key === "]" ? 1 : -1);
          break;
      }
    });

    // click-through navigation (view mode only)
    deck.addEventListener("click", e => {
      if (editing || overviewOpen) return;
      // a click inside a custom widget is the widget's — advancing the deck
      // out from under someone using an interactive slide is never right.
      // The rest of the slide still advances, as do the arrow keys.
      if (inCustom(e.target)) return;
      if (e.target.closest("a[href]")) return;          // a link opens; it doesn't advance
      const r = deck.getBoundingClientRect();
      (e.clientX - r.left) / r.width > 0.35 ? next() : prev();
    });

    // image slots. On a callout media that already has an image, plain clicks
    // belong to pins — replacing the image goes through the hover overlay's
    // button, and double-click adds a pin.
    deck.addEventListener("click", e => {
      const slot = e.target.closest(".media");
      if (!editing || !slot || inCustom(e.target)) return;
      if (e.target.closest(".pin")) return;
      if (e.target.closest(".media-hover__crop")) { e.stopPropagation(); toggleCrop(slot); return; }
      if (slot.classList.contains("callout__media") && $("img", slot) && !e.target.closest(".media-hover")) return;
      e.stopPropagation();
      lastSlot = slot;
      pickFile(slot);
    }, true);

    // double-click a callout image to drop a pin there (+ its note)
    deck.addEventListener("dblclick", e => {
      if (!editing) return;
      const fig = e.target.closest(".callout__media");
      if (!fig || inCustom(e.target)) return;
      if (!$("img", fig) || e.target.closest(".pin,.media-hover")) return;
      e.preventDefault();
      addPinAt(fig, e.clientX, e.clientY);
    });

    // paste an image anywhere in edit mode
    addEventListener("paste", e => {
      if (!editing) return;
      const field = document.activeElement;
      if (field?.isContentEditable && deck.contains(field)) {
        const url = pastedUrl(e.clipboardData);
        if (url && pasteLink(field, url)) { e.preventDefault(); return; }
      }
      const svg = clipboardSvg(e.clipboardData);
      if (svg) {
        e.preventDefault();
        const file = new File([svg], "pasted.svg", { type: "image/svg+xml" });
        const slot = document.activeElement?.closest?.(".media") || null;
        slot ? attachImage(file, slot) : addSticker(file);
        return;
      }
      const item = [...(e.clipboardData?.items || [])].find(i => i.kind === "file" && i.type.startsWith("image/"));
      if (!item) return;
      e.preventDefault();
      const file = item.getAsFile();
      const slot = document.activeElement?.closest?.(".media") || null;
      slot ? attachImage(file, slot) : addSticker(file);
    });

    // drag & drop an image file onto a slot or a slide
    deck.addEventListener("dragover", e => { if (editing) e.preventDefault(); });
    deck.addEventListener("drop", e => {
      if (!editing) return;
      const file = e.dataTransfer?.files?.[0];
      if (!file || !file.type.startsWith("image/")) return;
      e.preventDefault();
      const slot = e.target.closest(".media");
      slot ? attachImage(file, slot) : addSticker(file);
    });

    // toolbar visibility: fades after 1s of stillness; hovering the bottom
    // edge of the window (where the bar lives) reveals it and pins it while
    // the pointer stays there. In fullscreen any movement also wakes it, so
    // the cursor and the bar come back together mid-presentation.
    const HOT_ZONE = 130;                // px from the bottom edge
    let idleTimer;
    const armIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => document.body.classList.add("is-idle"), 1000);
    };
    addEventListener("mousemove", e => {
      const hot = innerHeight - e.clientY <= HOT_ZONE;
      if (hot || document.fullscreenElement) document.body.classList.remove("is-idle");
      hot ? clearTimeout(idleTimer) : armIdle();
    });
    armIdle();

    // re-fit every slide first: one never visited since a late font or image may be stale
    addEventListener("beforeprint", () => { toggleOverview(false); measureAll(); });
    addEventListener("afterprint", () => {
      // show-notes set by the export popover is one-shot; ?notes in the URL keeps it
      if (!location.search.includes("notes")) document.body.classList.remove("show-notes");
    });
    addEventListener("beforeunload", e => {
      if (dirty) { e.preventDefault(); e.returnValue = ""; }
    });

    initBulletEditing();
    initTextUndo();
  }

  /* ----------------------------------------------------------------- boot */
  const params = new URLSearchParams(location.search);
  decorate();
  if (params.has("presenter")) {
    buildSlideThemes();
    initPresenter();
  } else {
    if (params.has("notes")) document.body.classList.add("show-notes");
    mountChrome();
    const tbx = $("#tbx-bar");
    tbx.addEventListener("mousedown", e => { if (e.target.tagName !== "SELECT") e.preventDefault(); });   // keep the caret in the box
    $("select", tbx).addEventListener("change", onTbxStyle);
    tbx.addEventListener("click", onTbxBar);
    addEventListener("resize", placeTbxBar);
    $("#ov-select").onclick = () => setPicking(!ovPicking);
    $("#ov-all").onclick = () => {
      const all = ovPicked.size === slides.length;
      ovPicked.clear();
      if (!all) slides.forEach(s => ovPicked.add(s));
      if (!ovPicking) { ovPicking = true; document.body.classList.add("is-picking"); }
      buildOverview();
    };
    $("#ov-without").onclick = () => exportSubset("without");
    $("#ov-only").onclick = () => exportSubset("only");
    bind();
    initStickerDrag();
    buildSlideThemes();
    fit();
    show(Math.max(0, (parseInt(location.hash.slice(1), 10) || 1) - 1), false, "fwd");
    booted = true;
    // in the host, once the viewer's role is known (it decides whether edit mode may come back)
    if (window.slaydyServer || (shellEl && !window.claude?.use)) setTimeout(resumeAfterSave);
    document.body.classList.add("is-ready");
    degrainImages();
    // after every extension script has run (they load after runtime.js), so a
    // brand's own values are declared before anything is called a typo
    const runValidation = () => { optionsValidated = true; validateOptions(); };
    document.readyState === "complete" ? setTimeout(runValidation) : addEventListener("load", () => setTimeout(runValidation), { once: true });
    // programmatic access for tooling, tests and brand extensions:
    // options   — per-slide option registry (declare / get / all); declared
    //             derived options are stripped on save, declared values get
    //             boot validation and a Slide-options control for free
    // transient — the derived-attribute set behind it (add() still works)
    // snapshot  — push the current deck state onto the undo stack (call
    //             BEFORE mutating, so ⌘Z lands on the extension's edit)
    // toast     — the runtime's own transient message UI
    window.slaydy = {
      serialize, snapshot, toast, transient: TRANSIENT, audit,
      options: { declare: declareOption, get: n => OPTIONS.get(n), all: () => [...OPTIONS.values()] },
      layouts: { add: addLayout, remove: removeLayout, all: () => LAYOUTS.map(l => ({ key: l.key, label: l.label })) },
      transitions: { add: addTransition, all: () => [...OPTIONS.get("data-transition").values] },
    };
    measureAll();
    document.fonts?.ready?.then(measureAll);
    // fonts.ready settles once; a face first needed later (a theme switch, an
    // edit that brings in a new weight) reflows text after it
    document.fonts?.addEventListener?.("loadingdone", debounce(measureAll, 100));
    initMainChannel();
  }

  // lift the loading cover (runtime.css "loading cover") once the theme, its
  // fonts and every extension script have landed, so the first thing seen is
  // the finished deck, not the runtime defaults restyling underneath. The
  // 2.5s timeout keeps a slow or blocked font host from holding the deck back.
  const settled = [document.readyState === "complete" ? 0 : new Promise(r => addEventListener("load", r, { once: true })),
                   document.fonts?.ready];
  Promise.race([Promise.all(settled), new Promise(r => setTimeout(r, 2500))])
    .then(() => requestAnimationFrame(() => document.documentElement.classList.add("is-loaded")));
})();
