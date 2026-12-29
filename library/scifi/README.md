# Sci-fi trim sheet stress tests

Eight Material Maker 1.8 materials built entirely through the MCP with the [Trim Kit](../../docs/user/trim-kit.md). The `.ptex` files in `ptex/` are the source of truth and open in a stock Material Maker. They default to 4096 px; everything is resolution independent, so 8192 only needs a different output size.

![All eight sheets](overview.jpg)

- `materials/`: one readable recipe per material
- `lib/`: the recipe language (stages become frames, titles become node names)
- `build.mjs`: `node library/scifi/build.mjs [name ...]` rebuilds graphs in a running Material Maker
- `check.py`: measures exported maps (PBR ranges, binary metallic, normals, wrap seam)

Every graph has an "Art direction" node on the left with its main controls: wear, grime, layout seeds, light level.

## Strip maps

Trim strips tile in U. V in UV space is the listed value divided by 64, measured from the top of the image. `universal_machinery` tiles both ways.

### Long-Haul Ship Hull (`ship_hull`, 4 m sheet)

| Strip               | V, in 64ths from the top |
| ------------------- | ------------------------ |
| Hull plating        | 0 to 18                  |
| Service greebles    | 18 to 26                 |
| Lit windows         | 26 to 30                 |
| Exposed conduits    | 30 to 34                 |
| Louvres             | 34 to 37                 |
| 45 degree edge trim | 37 to 39                 |
| Fine edge trim      | 39 to 40                 |
| Markings            | 40 to 44                 |
| Thermal tiles       | 44 to 52                 |
| Bumper rail         | 52 to 55                 |
| Seam                | 55 to 56                 |
| Clean plate         | 56 to 64                 |

### Universal Machinery (`universal_machinery`, 4 m sheet)

| Strip                                                       | V, in 64ths from the top |
| ----------------------------------------------------------- | ------------------------ |
| Tiles in U and V. Box-map it, or drop UVs on it afterwards. | 0 to 64                  |

### Trashtopia Megablock (`trashtopia_block`, 4 m sheet)

| Strip                 | V, in 64ths from the top |
| --------------------- | ------------------------ |
| Poster wall           | 0 to 16                  |
| Air-con and meters    | 16 to 23                 |
| Neon sign run         | 23 to 28                 |
| Cable mess            | 28 to 33                 |
| Roller shutter        | 33 to 39                 |
| Curb edge trim        | 39 to 41                 |
| Cracked bathroom tile | 41 to 51                 |
| Duct hose             | 51 to 54                 |
| Stained concrete      | 54 to 64                 |

### Precursor Reliquary (`precursor_reliquary`, 6 m sheet)

| Strip                | V, in 64ths from the top |
| -------------------- | ------------------------ |
| Precursor monolith   | 0 to 20                  |
| Script band          | 20 to 26                 |
| Ogee moulding        | 26 to 29                 |
| Sun medallions       | 29 to 36                 |
| Gilded edge trim     | 36 to 38                 |
| Settler masonry      | 38 to 50                 |
| Hammered bronze belt | 50 to 55                 |
| Hemp rope            | 55 to 57                 |
| Wind-worn sandstone  | 57 to 64                 |

### Fusion Drive Section (`drive_section`, 3 m sheet)

| Strip                       | V, in 64ths from the top |
| --------------------------- | ------------------------ |
| Heat-tinted titanium nozzle | 0 to 14                  |
| Inconel cooling ribs        | 14 to 19                 |
| Gold foil insulation        | 19 to 31                 |
| Copper feed lines           | 31 to 36                 |
| Turbine blades              | 36 to 42                 |
| 45 degree edge trim         | 42 to 44                 |
| Flange and bolts            | 44 to 49                 |
| Braided hoses               | 49 to 53                 |
| Hex injector plate          | 53 to 64                 |

### Crew Deck Interior (`crew_interior`, 2.5 m sheet)

| Strip                    | V, in 64ths from the top |
| ------------------------ | ------------------------ |
| Padded leather           | 0 to 12                  |
| Polymer wall panels      | 12 to 26                 |
| Screens and controls     | 26 to 32                 |
| LED light strip          | 32 to 34                 |
| Rubber grip              | 34 to 38                 |
| 45 degree aluminium trim | 38 to 40                 |
| Acoustic panel           | 40 to 48                 |
| Handrail                 | 48 to 51                 |
| Walnut veneer            | 51 to 56                 |
| Clean panel with labels  | 56 to 64                 |

### One-Material Tree (`tree_atlas`, 2 m sheet)

| Strip                                           | V, in 64ths from the top |
| ----------------------------------------------- | ------------------------ |
| Mature bark (tiles in U)                        | 0 to 10                  |
| Mossy root bark (tiles in U)                    | 10 to 16                 |
| Four boughs: spring, summer, autumn, storm-bare | 16 to 42                 |
| Eight twigs                                     | 42 to 56                 |
| Eight single leaves                             | 56 to 64                 |

### Ruin Wetland Biome (`biome_atlas`, 2 m sheet)

| Strip                                       | V, in 64ths from the top |
| ------------------------------------------- | ------------------------ |
| Ferns: giant, young, dying                  | 0 to 24                  |
| Reeds, grass and sedge                      | 24 to 40                 |
| Broadleaf plants and flowers                | 40 to 52                 |
| Ground rosettes, moss sprigs, single leaves | 52 to 64                 |
