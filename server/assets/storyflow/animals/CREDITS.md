# StoryFlow Animals — CC0 Animals

Bundled animal artwork for the StoryFlow **animals** catalog (`GET /api/storyflow/catalog/animals`; legacy route `objects` is an alias).

## License

**CC0 1.0** (public domain). No attribution required; credits below are courtesy.

## Source

- [Openclipart](https://openclipart.org/) vector artwork, exported to SVG + 1024×1024 PNG for StoryFlow.

## Artists

- **lemmling** — most rounded cartoon animals in this pack
- **StudioFibonacci** — select entries (e.g. llama, yak, and others noted in `licenses.json`)

## Groups (42 animals)

| Group id | Name | Count |
| --- | --- | --- |
| `farm` | Farm | 5 |
| `pets` | Pets | 4 |
| `wild` | Wild | 18 |
| `sea` | Sea & Water | 5 |
| `birds` | Birds | 5 |
| `small` | Insects & Small Animals | 5 |

Per-asset metadata, Openclipart detail URLs, and artist attribution live in `licenses.json` and `manifest.json`.

## Legacy props

Twelve flat explainer props (`smartphone`, `laptop`, etc.) remain on disk with `legacy: true` so older projects keep resolving file URLs; they are omitted from catalog list responses.