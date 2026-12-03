# BlindDecentWiki

A community field guide to **Blind Descent**: items, equipment, creatures, crafting, buildings, power, survival, quests and an interactive map.

[Read the Wiki](https://blinddecentmodding.github.io/BlindDecentWiki/)

This release includes 95 guide pages, 238 item entries, 66 fixed recipes, tool assembly, 41 creature entries, 29 quests and 107 map locations. It covers Steam game build **27094924**. Some entries and images are still incomplete. Quest pages and the map contain spoilers.

## Run locally

Download and unzip a release, or clone this repository. From its directory, start a static web server:

```sh
python -m http.server 8000
```

Open **http://localhost:8000**. No package installation or build step is required. You can also upload the files to a static website host. Keep the directory structure intact.

## Explore

- **Database:** search items and filter by category.
- **Food & medicine:** compare effects using icons, filter by name or type, and browse water-container stats.
- **Crafting:** find recipes, ingredients, stations and compatible tool parts.
- **Creatures:** browse stats, resistances and available game portraits.
- **Plants & harvesting:** browse 50 flora sources, compare variant yields, tools, health and configured respawn timers. Mineral and other resource sources are also included, covering 120 definitions in 60 groups.
- **Atlas:** drag to pan, scroll or use the buttons to zoom, filter locations and copy a link to a selected point. Arrow keys pan; Home fits the map. Routes between markers are not charted.

## Project files

- `index.html`, `style.css`, `app.js`: the Wiki layout and interface.
- `data.js`: the player-facing pages, entries and game data used by the interface.
- `atlas.js`, `atlas.css`, `atlas-data.js`: the interactive map.
- `subject-media.js`, `assets/`: images, fonts and image assignments.

Changes and corrections are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and [NOTICE.md](NOTICE.md).

This is an unofficial community Wiki. Blind Descent and its game content belong to their respective rights holders.
