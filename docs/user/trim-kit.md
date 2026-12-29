# Trim Kit

23 Material Maker nodes for hard-surface trim sheets and plant atlases, available to MCP clients as `mm.kit.*`. Find them with `catalog_search_nodes` (try `bevel`, `greeble`, `foliage`) and place them with `node_create` or `graph_apply_patch`.

All distances are fractions of the sheet, so a bevel of `0.002` is equally wide on every strip and at every resolution.

| Step         | Nodes                                                                     | What they do                                                     |
| ------------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Layout       | Strip Cells, Panel Cells, Strip Band                                      | Split a strip into even bays or irregular panels                 |
| Shapes (SDF) | Shape in Cells, Glyphs in Cells, Place SDF in Cells, Place Image in Cells | Panels, vents, bolts, stitches, script, or any stock SDF         |
| Height       | SDF Layer, Extruded Profile, Pipes & Cables, Add Detail                   | Raise, cut and engrave with exact bevels, no blur                |
| Masks        | Surface Masks, Edge Wear & Chips, Grime & Dust, Micro Surface             | Wear and dirt read from the model                                |
| Material     | PBR Substrate, PBR Coat, Heat Tint, Emissive Shape, PBR Finish            | Colour, roughness and metallic move together; metallic is 0 or 1 |
| Foliage      | Plant Card, Strip Into Atlas, Foliage Finish                              | Leaves as distance fields, with edge padding and translucency    |

## Working order

1. Divide the sheet into strips in 64ths, so gutters survive mipmaps.
2. Chain SDF Layers from big shapes to small ones.
3. Buffer the height at 32 bits, then read it once with Surface Masks.
4. Start with PBR Substrate and add coats from the bottom up.
5. End with PBR Finish. Give it the same `relief` as Surface Masks and Pipes. Relief is real depth divided by sheet width, and it makes slopes correct: a 45 degree edge strip bakes to 45 degrees.

Name each node after what it makes ("Cut cooling slots"). The bridge appends the node type to the title.

See `library/scifi` for eight complete examples. `apps/material-maker-bridge/kit-src/build-kit.mjs` rebuilds the templates and the catalog.
