# StoryFlow server catalogs

Pack folders under this directory power `GET /api/storyflow/catalog/:kind`.

| Kind | Manifest | Item files |
| --- | --- | --- |
| `characters` | `characters/manifest.json` | Relative paths from `characters/` |
| `objects` | `objects/manifest.json` | Relative paths from `objects/` |
| `soundFx` | `soundFx/kit.json` (Soeffy kit schema) | Relative paths from `soundFx/` (e.g. `sfx/pop-01.wav`) |

When a pack folder is missing or empty, catalog endpoints return an empty list (HTTP 200).