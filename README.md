# team-market

Shared **Claude Code plugin marketplace** for our team. Add it once, then install
any of the bundled plugins.

## Add the marketplace

In an interactive Claude Code session:

```
/plugin marketplace add seunghee-seo-moon/team-market
```

Then browse and install plugins:

```
/plugin install moodboard@team-market
```

(or just `/plugin` to open the interactive manager.)

## Plugins

| Plugin | Description |
| --- | --- |
| **moodboard** | Collect reference/inspiration images for a keyword into a local folder via a headless Playwright browser (Pinterest / Naver), with an auto-generated HTML contact sheet. Invoke with `/moodboard <keyword> <count>`. |

## Repository layout

```
team-market/
├── .claude-plugin/
│   └── marketplace.json      # marketplace manifest (lists the plugins below)
└── plugins/
    └── moodboard/            # a self-contained plugin
        ├── .claude-plugin/plugin.json
        ├── skills/moodboard/
        └── README.md
```

## Adding a new plugin

1. Drop the plugin folder under `plugins/<name>/` (it must contain
   `.claude-plugin/plugin.json`).
2. Add an entry to the `plugins` array in `.claude-plugin/marketplace.json`
   with a `source` of `./plugins/<name>`.
3. Commit and push. Team members run `/plugin marketplace update team-market` to
   pick up the change.
