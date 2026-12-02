#!/usr/bin/env bash
#
# Take an update from slaydy into a fork. Run it FROM the fork:
#
#     cd ~/Code/my-fork && ~/Code/slaydy/take-update.sh
#
# The script lives upstream on purpose. It knows which files a release owns,
# and that list changes when the runtime does — a copy vendored into each fork
# goes stale the first time upstream adds a file. Running upstream's copy means
# the manifest is always the one that matches the files you are taking.
#
# It copies. It never merges. What it adds over `cp` is the two things a bare
# copy can't do: it refuses to overwrite a file the fork has edited, and it
# records which upstream commit you took so the next run can show you the log.
#
#   --first-run    accept the current state as the baseline (no stamp yet)
#   --force        overwrite fork-edited files anyway
#   --allow-dirty  take from an upstream worktree with uncommitted changes
#   --dry-run      report, copy nothing
#   --check        only say which upstream-owned files the fork has edited
#                  (exit 1 if any) — cheap enough for a pre-commit hook
#   --prune        git rm upstream's development files the fork still carries
#                  (a fork born as a clone has them; see DEV below)
#
# A file the fork has edited is SKIPPED, not fatal: every clean file is
# taken, the edited ones are named at the end, and the exit code is 1 so a
# script notices. One local patch should not freeze a whole fork in time.
#
set -euo pipefail

UP="$(cd "$(dirname "$0")" && pwd)"
FORK="$PWD"
STAMP="$FORK/.slaydy-upstream"

first_run=0; force=0; allow_dirty=0; dry=0; check=0; prune=0
for a in "$@"; do case "$a" in
  --first-run)   first_run=1 ;;
  --force)       force=1 ;;
  --allow-dirty) allow_dirty=1 ;;
  --dry-run)     dry=1 ;;
  --check)       check=1; dry=1; allow_dirty=1 ;;
  --prune)       prune=1 ;;
  *) echo "take-update.sh: unknown option $a" >&2; exit 2 ;;
esac; done

die() { echo "" >&2; echo "take-update.sh: $*" >&2; exit 1; }
say() { printf '%s\n' "$*"; }

# ---- the manifest ---------------------------------------------------------
# Three classes, because forks treat these files differently in practice.

# Replaced byte for byte. Yours if you edited them; see CUSTOMIZING.md.
# SKILL.md is here on purpose: the fork's name, description and standing
# orders live in SKILL.fork.md, and build.sh composes the shipped SKILL.md
# from the two — so the generic body updates and the fork's head never moves.
# build.sh is here for the same reason: it takes the skill name from
# SKILL.fork.md (or its argument) and ships fonts/, images/, custom.* when
# present, so a fork has nothing left to patch into it.
CORE=(runtime.js runtime.css runtime.min.js runtime.min.css
      SKILL.md LAYOUTS.md BRANDING.md CUSTOMIZING.md UPDATING.md
      formats/talk.md formats/keynote.md
      guides/brand.md guides/brief.md guides/build.md guides/compose.md guides/content-first.md
      guides/handoff-artifact.md guides/handoff-file.md guides/handoff-folder.md guides/look.md
      guides/outputs.md guides/revise.md guides/verify.md
      standalone.py serve.py preview.py build.sh
      stylekit/GUIDE.md stylekit/board.html stylekit/sample.html)

# Refreshed only if the fork still carries them. A fork that deleted the stock
# themes deleted them on purpose; an update is not the place to resurrect one.
# (midnight, paper and mint left upstream's themes/ on 2026-11-28 for examples/themes/;
# a fork that still has them keeps them as its own.)
OPTIONAL=(themes/base-light.css themes/base-dark.css)

# Additive: new and changed icons come in, nothing is ever removed. Your own
# icons sit in the same folder and are none of upstream's business.
ADDITIVE_DIRS=(icons)

# Upstream's development files: never copied, and not a fork's. A fork made with
# `git clone` (BRANDING.md §8) starts with them, and they go stale on the first update:
# the changelog and this script are read from upstream's checkout, the handoff and
# CLAUDE.md are for upstream's maintainers (and tell a fork to write changelog entries),
# site/ and .github publish upstream's pages, deck.html is upstream's demo. None is needed
# to take an update. Only a file that is byte for byte some version of upstream's is
# offered for removal; a fork's own README.md or CLAUDE.md is left alone.
DEV=(CHANGELOG.md HANDOFF.md CLAUDE.md README.md deck.html take-update.sh
     site .github .claude examples)

# ---- sanity ---------------------------------------------------------------
[ "$UP" != "$FORK" ] || die "run this from the fork, not from upstream itself."
[ -d "$FORK/.git" ] || die "$FORK is not a git repository. The fork needs its own history for any of this to be reviewable."
[ -f "$UP/runtime.js" ] || die "$UP does not look like a slaydy checkout."

up_dirty="$(git -C "$UP" status --porcelain --untracked-files=no)"
if [ -n "$up_dirty" ] && [ "$allow_dirty" -eq 0 ]; then
  say "Upstream has uncommitted changes:"
  say "$up_dirty" | sed 's/^/    /'
  die "won't take from a dirty upstream — there is no commit to record, so the
next update can't tell you what changed. Commit upstream first, or pass
--allow-dirty and accept that the stamp is approximate."
fi

fork_dirty="$(git -C "$FORK" status --porcelain --untracked-files=no)"
if [ -n "$fork_dirty" ] && [ "$check" -eq 0 ]; then
  say "Note: the fork has uncommitted changes. After this runs, \`git diff\` will"
  say "show your work and the update mixed together. Committing first makes the"
  say "update reviewable on its own."
  say ""
fi

UP_SHA="$(git -C "$UP" rev-parse HEAD)"
SHORT="${UP_SHA:0:12}"
if [ -n "$up_dirty" ]; then UP_SHA="$UP_SHA-dirty"; SHORT="$SHORT (dirty)"; fi

LAST=""
[ -f "$STAMP" ] && LAST="$(grep -v '^#' "$STAMP" | head -1 | awk '{print $1}')"

# ---- the changelog, rolled up ----------------------------------------------
# Every entry added since the stamp whose **Forks:** line opens with "port" or "check",
# as one list, then a count of the rest. An entry tagged skeleton also gets the diff of
# LAYOUTS.md's "Deck skeleton" block, which is what a fork's skeleton.html is copied from.
digest() {
python3 - "$UP" "${LAST%-dirty}" HEAD <<'PY'
import difflib, re, subprocess, sys


def show(up, rev, path):
    r = subprocess.run(["git", "-C", up, "show", f"{rev}:{path}"], capture_output=True, text=True)
    if r.returncode:
        sys.exit(1)
    return r.stdout


def entries(text):
    out, date = [], ""
    for block in re.split(r"(?m)^(?=## |### )", text):
        if block.startswith("## "):
            date = block[3:].split("\n", 1)[0].strip()
            continue
        if not block.startswith("### "):
            continue
        title = block[4:].split("\n", 1)[0].strip()
        tags = (re.search(r"^\*\*([^*\n]+)\*\*\s*$", block, re.M) or [None, ""])[1]
        m = re.search(r"^\*\*Forks:\*\*\s*([\s\S]*?)(?:\n\s*\n|\Z)", block, re.M)
        forks = " ".join(m.group(1).split()) if m else ""
        word = (re.match(r"\**(\w+)", forks.lower()) or [None, "?"])[1]
        out.append((date, title, tags, word, forks))
    return out


def skeleton(text):
    m = re.search(r"## Deck skeleton[\s\S]*?```html\n([\s\S]*?)```", text)
    return m.group(1) if m else ""


up, last, head = sys.argv[1:4]
old = {(d, t) for d, t, *_ in entries(show(up, last, "CHANGELOG.md"))}
new = [e for e in entries(show(up, head, "CHANGELOG.md")) if (e[0], e[1]) not in old]
act = [e for e in new if e[3] in ("port", "check")]
rest = len(new) - len(act)
for word in ("port", "check"):
    for date, title, _, w, forks in (e for e in act if e[3] == word):
        print(f"    [{w}] {title} ({date})")
        text = re.sub(r"^\**\w+\**[\s.:—–-]*", "", forks)
        if text:
            print("          " + text)
if not new:
    print("    (no changelog entries since then)")
elif not act:
    print("    Nothing: every entry's Forks line says nothing.")
if rest and act:
    print(f"    + {rest} entr{'y' if rest == 1 else 'ies'} with nothing for a fork to do.")
if any("skeleton" in e[2] for e in new):
    a, b = skeleton(show(up, last, "LAYOUTS.md")), skeleton(show(up, head, "LAYOUTS.md"))
    if a != b:
        print('\n    The skeleton changed (LAYOUTS.md, "Deck skeleton"). Port this into skeleton.html:')
        for ln in list(difflib.unified_diff(a.splitlines(), b.splitlines(), lineterm="", n=1))[2:]:
            print("      " + ln)
PY
}

# ---- what changed upstream ------------------------------------------------
if [ "$check" -eq 0 ]; then
say "Fork:     $FORK"
say "Upstream: $UP @ $SHORT"
fi
if [ -n "$LAST" ] && [ "$check" -eq 0 ]; then
  say ""
  say "Since you last took ${LAST:0:12}:"
  git -C "$UP" log --oneline "${LAST%-dirty}..HEAD" 2>/dev/null | sed 's/^/    /' || \
    say "    (can't reach that commit — was it rewritten?)"
  # CHANGELOG.md says what a fork has to do; the one-liners above only say what happened.
  # One checklist of the entries whose Forks line says port or check, rolled up, so a fork
  # thirty commits behind reads five lines, not thirty entries.
  say ""
  say "What the fork has to act on (CHANGELOG.md's **Forks:** lines since then):"
  digest || say "    (couldn't read CHANGELOG.md at ${LAST:0:12}: git -C $UP diff ${LAST:0:12}..HEAD -- CHANGELOG.md)"
  say ""
  say "Full entries: git -C $UP diff ${LAST%-dirty}..HEAD -- CHANGELOG.md"
  say "Some let you DELETE code from the fork: an override you carry because upstream"
  say "lacked a hook, a workaround upstream absorbed. An update that only adds is an"
  say "update half-taken."
fi

# ---- has the fork edited a file upstream owns? ----------------------------
# Compared against the version you last took, not against upstream's current
# HEAD — otherwise every upstream change looks like a local edit.
edited=()
tmp="$(mktemp -t slaydy-take)"; trap 'rm -f "$tmp"' EXIT
if [ -n "$LAST" ]; then
  for f in "${CORE[@]}" "${OPTIONAL[@]}"; do
    [ -f "$FORK/$f" ] || continue
    # Via a file, not a command substitution: $(...) eats trailing newlines,
    # which makes every text file look edited.
    if git -C "$UP" show "${LAST%-dirty}:$f" > "$tmp" 2>/dev/null; then
      diff -q "$tmp" "$FORK/$f" >/dev/null 2>&1 || edited+=("$f")
    fi
  done
elif [ "$first_run" -eq 0 ]; then
  for f in "${CORE[@]}" "${OPTIONAL[@]}"; do
    [ -f "$FORK/$f" ] || continue
    diff -q "$UP/$f" "$FORK/$f" >/dev/null 2>&1 || edited+=("$f")
  done
  if [ ${#edited[@]} -gt 0 ]; then
    say ""
    say "No .slaydy-upstream stamp, so I can't tell your edits from upstream's"
    say "changes. These differ from upstream's current copy:"
    printf '    %s\n' "${edited[@]}"
    say ""
    die "review those, then re-run with --first-run to record $SHORT as the
baseline. From the next update on, this check is exact."
  fi
  say ""
  say "No stamp yet, but every file a release owns already matches upstream —"
  say "so there is nothing to review and $SHORT is a safe baseline."
fi

where_it_goes() {
  say "Where an edit belongs instead (CUSTOMIZING.md):"
  say "    SKILL.md       → SKILL.fork.md      the install: name, description, standing orders"
  say "    *.md           → themes/<brand>.md  the brand: voice and behaviour rules"
  say "    build.sh       → SKILL.fork.md      the skill name; fonts/ images/ custom* ship on their own"
  say "    runtime.*      → your theme, custom.css, custom.js, custom/, the slaydy:* events"
  say "    standalone.py  → a real <script src> for what you fetch, or standalone_hook.py (CUSTOMIZING.md, Layer 3)"
  say "If none of those can express it, that is a gap worth reporting upstream, not editing around."
}

if [ "$check" -eq 1 ]; then
  if [ ${#edited[@]} -eq 0 ]; then
    say "take-update.sh --check: clean — no upstream-owned file is edited in this fork."
    exit 0
  fi
  say "take-update.sh --check: the fork has edited files a release replaces:"
  printf '    %s\n' "${edited[@]}"
  say ""
  where_it_goes
  exit 1
fi

is_edited() { local e; for e in "${edited[@]+"${edited[@]}"}"; do [ "$e" = "$1" ] && return 0; done; return 1; }
skipped=()
if [ ${#edited[@]} -gt 0 ] && [ "$force" -eq 0 ]; then
  say ""
  say "The fork has edited files that a release replaces — they are SKIPPED below, not taken:"
  printf '    %s\n' "${edited[@]}"
fi

# ---- copy -----------------------------------------------------------------
copy() { # src-relative-path
  local f="$1"
  if diff -q "$UP/$f" "$FORK/$f" >/dev/null 2>&1; then return; fi
  if [ "$force" -eq 0 ] && is_edited "$f"; then skipped+=("$f"); return; fi
  say "    $f"
  [ "$dry" -eq 1 ] || { mkdir -p "$(dirname "$FORK/$f")"; cp "$UP/$f" "$FORK/$f"; }
}

say ""
say "Updating:"
for f in "${CORE[@]}"; do copy "$f"; done
for f in "${OPTIONAL[@]}"; do [ -f "$FORK/$f" ] && copy "$f"; done
for d in "${ADDITIVE_DIRS[@]}"; do
  [ -d "$UP/$d" ] || continue
  while IFS= read -r f; do copy "${f#"$UP/"}"; done < <(find "$UP/$d" -type f ! -name '.*')
done
say "    (nothing else — SKILL.fork.md, skeleton.html, your theme, fonts, logo,"
say "    custom.*, your own icons and layouts are untouched, as always.)"

if [ ! -f "$FORK/SKILL.fork.md" ]; then
  say ""
  say "Note: no SKILL.fork.md here, so ./build.sh will ship the skill as \"slaydy\" with"
  say "upstream's description. A fork wants its own — CUSTOMIZING.md, Layer 0."
fi

if [ ${#skipped[@]} -gt 0 ]; then
  say ""
  say "NOT taken — edited in the fork, and upstream changed them too:"
  printf '    %s\n' "${skipped[@]}"
  say "Move the edit out, then \`cp $UP/<file> .\` (or re-run with --force) to catch up."
  where_it_goes
  if is_edited build.sh && ! is_edited SKILL.md; then
    say ""
    say "WARNING: SKILL.md was taken but your build.sh was not. Since 2026-12-02 SKILL.md sends"
    say "the agent to guides/ and formats/ at every step; a build that copies a fixed file list"
    say "ships a skill whose steps point at nothing. Take upstream's build.sh before you build,"
    say "or check that dist/<name>/guides/ holds every file SKILL.md names."
  fi
fi

# ---- upstream's development files -----------------------------------------
stale=()
known="$(git -C "$UP" log --all --format= --raw --no-abbrev --no-renames -- "${DEV[@]}" 2>/dev/null | awk '{print $4}' | sort -u)"
while IFS= read -r line; do
  [ -n "$line" ] || continue
  sha="$(printf '%s' "$line" | awk '{print $2}')"; path="${line#*$'\t'}"
  printf '%s\n' "$known" | grep -qx "$sha" && stale+=("$path")
done < <(git -C "$FORK" ls-files -s -- "${DEV[@]}" 2>/dev/null)
if [ ${#stale[@]} -gt 0 ]; then
  say ""
  if [ "$prune" -eq 1 ] && [ "$dry" -eq 0 ]; then
    git -C "$FORK" rm -q -r -- "${stale[@]}"
    say "Removed upstream's development files (git rm; commit them with the update):"
  else
    say "The fork carries upstream's development files, which no update refreshes and no"
    say "fork needs (this script and the changelog are read from upstream's checkout):"
  fi
  printf '%s\n' "${stale[@]}" | awk -F/ '{print $1}' | sort | uniq -c | \
    awk '{ if ($1 > 1) printf "    %s/  (%d files)\n", $2, $1; else printf "    %s\n", $2 }'
  [ "$prune" -eq 1 ] && [ "$dry" -eq 0 ] || say "Re-run with --prune to git rm them. A fork's own README.md or CLAUDE.md is never listed."
fi

# ---- stamp ----------------------------------------------------------------
if [ "$dry" -eq 0 ]; then
  {
    echo "$UP_SHA"
    echo "# The slaydy commit this fork last took. Written by take-update.sh;"
    echo "# it is what lets the next update show you a changelog and tell your"
    echo "# edits apart from upstream's. Commit it with the update."
  } > "$STAMP"
fi

say ""
if [ "$dry" -eq 1 ]; then
  say "Dry run — nothing written."
else
  say "Stamped .slaydy-upstream at $SHORT. Now UPDATING.md §3-§5:"
  say "  ./build.sh && reinstall the skill — refresh existing decks — open one and check"
fi
[ ${#skipped[@]} -eq 0 ] || exit 1
