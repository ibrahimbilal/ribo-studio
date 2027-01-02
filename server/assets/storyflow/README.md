# StoryFlow server catalogs

Pack folders under this directory power `GET /api/storyflow/catalog/:kind`.

| Kind | Manifest | Item assets |
| --- | --- | --- |
| `characters` | `characters/manifest.json` (Photy schema) | `svg` / `png` paths relative to `characters/` |
| `animals` | `animals/manifest.json` (Photy schema) | `svg` / `png` paths relative to `animals/` |
| `objects` | *(alias)* same pack as `animals` | Same files as `animals/` |
| `soundFx` | `soundFx/kit.json` (Soeffy kit schema) | Audio paths relative to `soundFx/` |

Visual catalog file route: `GET /api/storyflow/catalog/:kind/:id/file?format=svg|png` (defaults to `svg` when the item has `svg`, otherwise `png`). List responses include `svgUrl` / `pngUrl` per item when those paths exist. Animal catalog file URLs always use the `/animals/` segment, including when listed via the legacy `objects` kind.

When a pack folder is missing or empty, catalog endpoints return an empty list (HTTP 200).