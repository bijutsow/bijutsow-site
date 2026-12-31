# bijutsow.com

`site/` is the website, exactly as it is published. `source/` is what it is built from. A push to `main` publishes `site/` through Netlify.

## The pages
| Page | File | Written in |
|---|---|---|
| Home | `site/index.html` | `build.py`, `why.html`, `end.html`, `join.html`, `draw.js` |
| Configurator | `site/configure.html`, `configure.js`, `model.json` | `conf.html`, `conf.js` (three.js) |
| Game, also without internet | `site/play.html`, `game.js`, `sw.js` | `play.html`, `play_tail.js`, `sw.js` |
| Privacy | `site/privacy.html` | itself |

## Changing it
Change the file in `source/`, never the one in `site/`. Then build, in this order: `play.py` (game), `legend.py` and `build.py` (home), `conf_build.sh` (configurator), `pack.py` (puts everything together for the domain: fonts, addresses, sitemap, icons, the game without internet). The scripts use the folders of the workshop where they were written (`/home/claude/...`), so change those paths first on another computer.

## Films
Each film exists twice: `-av1.mp4` is the light one, for recent browsers, and `.mp4` is for the others. The `.webp` stands in when a phone saves battery.

## Checks
`sweep.py` all widths, `phones.py` phones, `grid.py` alignment with the paper, `offline.py` the game without internet.
