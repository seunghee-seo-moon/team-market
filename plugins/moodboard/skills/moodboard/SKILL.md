---
name: moodboard
description: >-
  Collect reference/inspiration images for a keyword or aesthetic and save them
  into a local folder as a moodboard, using a headless Playwright browser to
  search Pinterest (default) or Naver image search. Use this whenever the user
  wants to "gather", "collect", "scrape", "mood board", "moodboard", "reference
  images", "inspiration", "레퍼런스", "무드보드", "이미지 모아줘", "핀터레스트", or asks for N
  images of some style/keyword saved locally — even if they don't say the word
  "moodboard" explicitly. Triggers on phrases like "핀터레스트에서 X 10장 모아줘",
  "collect reference images for X", "make a moodboard of Y", "gather inspo for Z".
compatibility: >-
  Requires Node.js on PATH and network access. Playwright + Chromium are
  installed automatically on first run into ~/.moodboard-cache (one-time).
---

# Moodboard

Gather a set of reference images for a keyword/aesthetic and save them to a local
folder, plus an `index.html` contact sheet so the whole board is viewable at once.

The heavy lifting lives in a bundled, self-bootstrapping script — you almost never
need to write browser code yourself. Prefer the script; only fall back to manual
Playwright/MCP work if the script genuinely can't cover the request.

## When to use

Reach for this whenever the user wants to *collect* images of a style, vibe, or
subject into a folder — "핀터레스트에서 말차코어 10장 모아줘", "make me a moodboard of
brutalist interiors", "gather 20 reference shots of Y2K fashion". If they just want
to *view* one search result screenshot, a plain browser screenshot is enough; this
skill is for pulling down a batch of images.

## Inputs to figure out

Extract these from the request; ask only if genuinely ambiguous, otherwise use the
defaults so the user isn't blocked:

- **keyword** (required) — the search term / aesthetic, e.g. `말차코어`.
- **count** — how many images. Default **10**.
- **source** — `pinterest` (default) or `naver`. Pinterest is best for aesthetic /
  fashion / interior moodboards; Naver is a good fallback for Korean-specific
  results or when Pinterest returns too few.
- **out** — output folder. Default `~/Downloads/moodboards/<keyword>/`.

## How to run it

Call the bundled script with Node. Use the absolute path to the script inside this
skill directory. On Windows, invoke via the Node executable if `node` isn't on the
launching shell's PATH (it lives at `C:\Program Files\nodejs\node.exe`).

```
node "<skill-dir>/scripts/moodboard.js" --keyword "말차코어" --count 10 --source pinterest
```

Useful flags:
- `--count 20` — number of images to save.
- `--source naver` — switch to Naver image search.
- `--out "C:/Users/me/Desktop/board"` — custom destination folder.
- `--originals` — (Pinterest) try to fetch full-resolution `originals/` images
  instead of the 736px version. Higher quality, but a few may 403 and get skipped.

The script prints a JSON summary on stdout (keyword, saved count, outDir,
contactSheet path, file list). Progress/diagnostic logs go to stderr — read them if
the saved count is lower than requested.

## After it runs

1. Report where the images were saved and how many (`saved/requested`).
2. Point the user at the contact sheet: `index.html` in the output folder opens the
   whole board in a browser.
3. Optionally preview one or two saved files to confirm they match the vibe (the
   Read tool renders images), then summarize what the board looks like.

## If fewer images come back than requested

This is usually a source-side limitation, not a bug:
- **Pinterest login wall / throttling** — results can thin out without a session.
  Retry once, raise `--count` (the script over-collects candidates), or switch to
  `--source naver`.
- **Niche keyword** — try a broader or English variant of the term.

Say plainly what happened and what you tried; don't silently deliver fewer.

## Notes

- Runs headless — nothing pops up on screen.
- First invocation installs Playwright + Chromium into `~/.moodboard-cache`
  (one-time, ~30–60s). Later runs skip straight to collecting.
- Images come from public search results for personal reference/inspiration. If the
  user plans to publish or redistribute them, remind them to check the original
  source's licensing.
