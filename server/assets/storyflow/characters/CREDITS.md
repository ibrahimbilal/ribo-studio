# StoryFlow character catalog — attribution

The **visible** character picker ships one CC0 pack: **Open Peeps** (colored for StoryFlow). Older black-and-white packs and presenter art remain on disk for legacy projects only (marked `legacy` in `manifest.json`).

| Group | License | Source |
| --- | --- | --- |
| Open Peeps (colored) | CC0 | [Open Peeps](https://www.openpeeps.com/) by Pablo Stanley — colored vector assets prepared for StoryFlow |

**Legacy (hidden from catalog picker):** Humaaans, black-and-white Open Peeps (`peep-*`), Open Doodles, Lorelei, Notionists, and Alex & Maya starter presenters. They stay addressable by `catalogId` via `GET /api/storyflow/catalog/characters/:id/file`.

SVG and PNG assets are served from this directory via `GET /api/storyflow/catalog/characters`.