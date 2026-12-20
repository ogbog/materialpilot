# Starter material library

Ten stylized, hand-painted materials for Godot 4, built entirely through Material Maker MCP
(MaterialPilot) against Material Maker 1.8. Every material is an editable `.ptex` graph with named
frames and remote controls, exported as a Godot `ORMMaterial3D` with 1024 px maps.

![Library overview](previews/_overview.png)

| Material               | Kind        | Notes                                                                        |
| ---------------------- | ----------- | ---------------------------------------------------------------------------- |
| `stylized_cobblestone` | tiling, 2 m | Rounded cobbles, painted top light, warm rims, earthy gaps                   |
| `stylized_brick_wall`  | tiling, 2 m | Running bond, chunky bevels, chipped corners, pale mortar                    |
| `stylized_wood_planks` | tiling, 2 m | Staggered planks, warped grain, per-plank tone                               |
| `stylized_grass`       | tiling, 4 m | Painterly blotches, two layers of blade strokes, dirt patches                |
| `stylized_dirt_path`   | tiling, 2 m | Packed earth with sparse pebbles                                             |
| `stylized_roof_tiles`  | tiling, 2 m | Overlapping terracotta shingles with painted under-tile shadow               |
| `stylized_rock_cliff`  | tiling, 4 m | Stretched strata blocks, slope-blurred planes, cool shadows                  |
| `stylized_metal_plate` | tiling, 1 m | Riveted iron panels, metallic as a 0/1 mask                                  |
| `trim_castle`          | trim sheet  | Stone blocks, bullnose molding, wood beam, iron strap, small bricks, plaster |
| `trim_tavern`          | trim sheet  | Dark beam, plaster, light board, iron band, stone plinth, edge board         |

## Layout

```
library/starter/
  build.mjs            builds every recipe through the MCP, saves .ptex, exports Godot maps
  lib/graph.mjs        tiny DSL that compiles a recipe into one MCP graph patch (auto layout, frames, controls)
  lib/stylized.mjs     shared hand-painted finish: emboss light, curvature rims, AO cavities, PBR outputs
  lib/trim.mjs         trim-sheet builder (MM 1.8 Trimsheet node, one per channel) + reusable strips
  materials/*.mjs      one recipe per material (the thing to edit)
  ptex/*.ptex          Material Maker source graphs (open these in MM to art-direct)
  godot/               a Godot 4 project: materials/<name>/M_<Name>.tres + T_<Name>_{Albedo,ORM,Normal,Height}.png
  godot/demo/          library_demo.tscn shows every material; `-- --capture <dir>` renders previews
  previews/            Godot renders of each material
```

## Using it in Godot

Open `library/starter/godot` in Godot 4.4+ (built with 4.7.2) and run the demo scene, or copy
`godot/materials/<name>/` into your project and fix the `res://materials/...` paths if you move it.

- Maps follow the project rules: albedo sRGB, normal OpenGL (Y+), ORM = R AO, G roughness, B metallic.
- Height is wired to parallax at a small scale; set `heightmap_enabled = false` for mobile.
- Texel density: 1024 px over the tile size in the table (512 px/m for the 2 m materials).

### Trim sheet strips (V from top, tile in U)

| `trim_castle`    | V range        | `trim_tavern` | V range          |
| ---------------- | -------------- | ------------- | ---------------- |
| Stone blocks     | 0 to 0.25      | Dark beam     | 0 to 0.1875      |
| Bullnose molding | 0.25 to 0.375  | Plaster       | 0.1875 to 0.5    |
| Wood beam        | 0.375 to 0.5   | Light board   | 0.5 to 0.625     |
| Iron strap       | 0.5 to 0.5625  | Iron band     | 0.625 to 0.6875  |
| Small bricks     | 0.5625 to 0.75 | Stone plinth  | 0.6875 to 0.9375 |
| Plaster          | 0.75 to 1      | Edge board    | 0.9375 to 1      |

Godot UVs run top-down like Material Maker, so these ranges map straight onto mesh UVs.

## Rebuilding

Needs a running Material Maker 1.8 with the MaterialPilot bridge (`material-maker-mcp install-addon`)
and a second Material Maker checkout _without_ the bridge for CLI exports (the exporting instance would
otherwise remove the live bridge's runtime file on exit).

```
pnpm -r run build                       # build the MCP once
MM_DIR=<mm checkout without bridge> GODOT_BIN=<godot 4.7.2> node library/starter/build.mjs [name ...]
godot --path library/starter/godot -- --capture library/starter/previews
```

This runs headless too: Xvfb plus Mesa lavapipe (`mesa-vulkan-drivers`) renders Material Maker and
Godot on a CPU, which is how this library was built.

## Known MCP gaps found while building

- `material_export_profile` writes maps before buffered nodes (AO, curvature, emboss) have rendered, so
  those layers come out flat. `build.mjs` exports with Material Maker's own CLI instead.
- The validator flags the Trimsheet node's per-instance `size1..N` parameters as unknown and `size#` as
  missing, although Material Maker accepts them.
- The bridge's 5 s request timeout is too short for large graphs on a software GPU; `build.mjs` raises it.
