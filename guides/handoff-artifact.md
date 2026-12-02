# Hand-off B: chat with the `Artifact` tool

Read when `SKILL.md` §1 finds the `Artifact` tool on a chat surface, before the first build, and
again before revising a deck that lives as an artifact. Every step is required: without the
capabilities, Save, Download and live saving do nothing.

**B. Chat with an `Artifact` tool (Claude chat, desktop): publish as an artifact, on the first
build.** Experimental. This is what lets the user edit in the browser and have you
read the result, with no download and re-upload.

1. Build the artifact page: `python3 standalone.py --artifact deck.html "<Title> (artifact).html"`.
   It is the standalone reshaped for the host (no `<html>/<head>/<body>`; those ride in the
   file). Never write or edit that shape by hand.
2. Publish that exact file, never the plain standalone, with the `Artifact` tool and exactly
   these capabilities (without them Save, Download and live saving do nothing):
   `{"artifact": {}, "downloads": true, "db": {"rules": [{"path": "", "read": "view", "write": "admin"}]}, "assets": {}}`,
   a short `title`, and `icon: "slides"`. Load the `artifact-capabilities` skill first
   if you have it.
3. Every later change of yours is a republish to the same `url`, which is what makes versions.
   Revising: `SKILL.md` §5. The user's edits save as they go, about a second after they pause, into the
   artifact's database: no reload, and everyone with the deck open sees them live. Save turns
   them into a new version (a publish, which reloads every open view). The artifact's
   history is the host's, not the user's file: anything they must keep (a deck that goes out, a
   milestone) they download (Export, Download copy), so say that when they mention
   sending or presenting it.
4. Who can do what follows the role the user gives people in the artifact's Share menu.
   The owner and anyone invited as **Editor** edit, and their edits save the same way.
   **Commenter** and **Viewer** get the view-only deck: slides, PDF and PNG, and a view-only
   copy to download, but no Edit, Save or presenter view. **Anyone with the link** who wasn't
   invited sees the same, minus downloads, which the host blocks there. When the user asks
   how to share the deck, say this.

```
Deck: <artifact link> — 18 slides. Open it and press E to edit any text.
To change something, tell me here (name the slide by number or title), or leave it with Request change, press Save, and tell me you left notes.
Your edits save as you go, and anyone you share it with as Editor sees them live. Save makes a version. To keep a copy of your own, Export, then Download copy.
Sharing: invite people as Editor to let them edit with you; Viewers and the public link get a view-only deck.
Presenter view and PDF also need a downloaded copy.
```

## Revising

**Revising a deck that lives as an artifact.** The artifact's latest version plus the edits
saved live since it are the source of truth. Read the page with the `Artifact` tool (`action: "read"`
with `path`, which saves the page to a local file; a plain read returns only part of it).
Then read the live edits with the `ArtifactData` tool: `action: "list"` with `out_dir: edits/`,
once for `collection: "deck"` and once for `collection: "slides"` (`query.limit: 1000`), and run
`python3 standalone.py --apply-edits <page file> edits/`. It folds them into the page, or says
there are none for this version. If it lists asset ids, read each with the `Artifact` tool
(`action: "read"`, `path: <id>`, `out_dir: edits/assets`) and run it again.
Then run `python3 standalone.py --explode <that file>` (`guides/revise.md`, "Standalone files") to get `deck-work.html` and its assets,
apply the steps below, rebuild with `--artifact`, and republish with the artifact's `url` so it
becomes the next version. Always read the live version first: the user may have saved since.
If the publish is refused as a conflict, read again and redo the edits on the newer one.
Pass the four capabilities from step 2 above on every republish: an artifact published before
live saving lacks `db` and `assets`, and restating the set changes nothing on one that has them.
