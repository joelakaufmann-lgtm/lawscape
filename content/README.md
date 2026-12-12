# Questions and reference material

For playable counts and review status, start with [Jurisdictions](../docs/JURISDICTIONS.md).

| Content | Authoring source | Build command |
| --- | --- | --- |
| California | `questions/california/scenarios.json` | `npm run states:build` |
| New York | `questions/new-york/NY_Ethics_Email_Scenarios.md` and `short-scenarios.json` | `npm run states:build` |
| Illinois, Minnesota, Nevada, Ohio, Texas and Washington | `questions/us/<state code>.md` | `npm run states:build` |
| MPRE additions | `questions/mpre/` Markdown | `npm run mpre:build` |
| England & Wales | `questions/england-wales/` Markdown | `npm run sqe:build` |
| Rule collections | `references/` and the committed Arizona entries | `npm run rules:build` |

`npm run build` runs every generator. The original 21 dilemmas and first eight
MPRE adaptations remain hand-authored in `js/data/ethics.js` and `js/data/mpre.js`.
Keep stable question IDs to preserve saved answer history. Generated state-pack
modules and readable answer keys must be committed with their sources.

## State case format

The six files under `questions/us/` double as readable answer keys. Use the
two-letter lowercase state code in the filename. Keep one field per line and
a short description of the pack above the first case. Each heading has four
fields separated by a space, a vertical bar and a space.

```text
## stable_slug | 2 | 1.5(b) | Email subject
Sender | Role
Facts and question
+ Preferred reply
- Alternative reply | Why this is wrong
- Another reply | Why this is wrong
Reasoning and limits
```

Levels 1, 2 and 3 correspond to foundation, practice and advanced. The
player sees shuffled choices. The generator looks up the authority in the
matching state collection, checks the citation markers and attaches the
publisher and edition. Run `npm run build` followed by `npm test` after
editing a case or changing a reference file.

See [California](questions/california/SOURCES.md),
[New York](questions/new-york/SOURCES.md) and the
[six-state source inventory](references/us/SOURCES.md) for edition and review
notes. Independent practitioner review of the six new packs remains pending.
