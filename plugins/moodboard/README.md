# moodboard (Claude Code plugin)

Collect reference / inspiration images for a keyword or aesthetic into a local
folder — a fast way to build a moodboard. It drives a **headless Playwright**
browser to search **Pinterest** (default) or **Naver image search**, downloads the
first *N* images, and writes an `index.html` contact sheet so the whole board opens
in one view.

## What's inside

```
moodboard-plugin/
├── .claude-plugin/
│   └── plugin.json              # plugin manifest
└── skills/
    └── moodboard/
        ├── SKILL.md             # the /moodboard skill
        └── scripts/moodboard.js # self-bootstrapping Playwright collector
```

## Requirements

- **Node.js** on PATH (Windows default: `C:\Program Files\nodejs`).
- Network access.
- Playwright + Chromium install **automatically on first run** into
  `~/.moodboard-cache` (one-time, ~30–60s). No manual setup needed.

## Usage

Once installed, invoke the skill in Claude Code:

```
/moodboard 말차코어 15장
/moodboard collect 20 references for brutalist interiors
```

It also triggers from natural language like "핀터레스트에서 ○○ 10장 모아줘",
"make me a moodboard of Y2K fashion", "레퍼런스 이미지 모아줘".

You can also run the bundled collector directly:

```
node skills/moodboard/scripts/moodboard.js --keyword "말차코어" --count 10 --source pinterest
```

Flags: `--count N`, `--source pinterest|naver`, `--out <folder>`, `--originals`.
Default output: `~/Downloads/moodboards/<keyword>/`.

## Installing the plugin

Add the folder as a local plugin via a marketplace entry, or point Claude Code at
this directory. In an interactive session use `/plugin` to manage installation; the
skill is auto-discovered from the `skills/` directory once the plugin is loaded.

## Notes

Images come from public search results for personal reference/inspiration. If you
plan to publish or redistribute them, check the original source's licensing first.
