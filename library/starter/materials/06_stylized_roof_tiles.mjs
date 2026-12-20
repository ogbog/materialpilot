import { grad, BLEND, MATH, paintFinish } from "../lib/stylized.mjs";
export default {
  name: "stylized_roof_tiles",
  title: "Stylized Roof Tiles",
  kind: "stylized",
  description:
    "Overlapping terracotta shingles: each tile slopes down the roof so the next row casts a painted shadow. 2 m per tile.",
  build(g) {
    g.frame("Pattern", "Staggered tiles; a per-tile vertical gradient makes the overlap slope.");
    g.n("tiles", "bricks3", {
      pattern: 0,
      repeat: 1,
      rows: 8,
      columns: 6,
      row_offset: 0.5,
      mortar: 0.03,
      bevel: 0.08,
      round: 0.35,
      corner: 0
    });
    g.n("tile_id", "fill_to_random_grey2", {}, { in: "tiles:brick_fill_1" });
    g.n("tile_uv", "fill_to_uv2", { mode: 0 }, { in: "tiles:brick_fill_1" });
    g.n("slope", "decompose", {}, { i: "tile_uv" });
    g.n("noise", "fbm2", {
      noise: 2,
      scale_x: 10,
      scale_y: 10,
      iterations: 4,
      persistence: 0.55,
      offset: 0.83
    });
    g.frame("Height", "Tile body x slope, small per-tile lift, noise.");
    g.remap("body", "tiles:bricks_pattern_0", 0, 0.3);
    g.n("sloped", "math", { op: MATH.mul }, { in1: "body", in2: "slope:green_1" });
    g.n("lift", "math", { op: MATH.mul, default_in2: 0.1 }, { in1: "tile_id" });
    g.n("n_h", "math", { op: MATH.mul, default_in2: 0.06 }, { in1: "noise" });
    g.n("h1", "math", { op: MATH.add }, { in1: "sloped", in2: "lift" });
    g.n("height", "math", { op: MATH.add, clamp: true }, { in1: "h1", in2: "n_h" });
    g.frame("Base colour", "Terracotta by tile id, noise blotches.");
    g.n(
      "base0",
      "colorize",
      {
        gradient: grad([
          [0, "#8c3a22"],
          [0.5, "#b0552c"],
          [1, "#c9783e"]
        ])
      },
      { input: "tile_id" }
    );
    g.n(
      "blot",
      "colorize",
      {
        gradient: grad([
          [0, "#5e3a30"],
          [1, "#d9a06a"]
        ])
      },
      { input: "noise" }
    );
    g.n(
      "base",
      "blend",
      { blend_type: BLEND.softlight, amount: 0.6 },
      { foreground: "blot", background: "base0" }
    );
    g.remap("under", "slope:green_1", 0, 0.6);
    g.n(
      "under_col",
      "colorize",
      {
        gradient: grad([
          [0, "#3a1828"],
          [0.6, "#c09090"],
          [1, "#ffffff"]
        ])
      },
      { input: "under" }
    );
    g.n(
      "base_sh",
      "blend",
      { blend_type: BLEND.multiply, amount: 1 },
      { foreground: "under_col", background: "base" }
    );
    paintFinish(g, {
      height: "height",
      base: "base_sh",
      rimColor: "#ffd39a",
      rimAmount: 0.45,
      cavityColor: "#3a1f2a",
      aoRadius: 24
    });
    g.control("tile_rows", "Tile rows", [["tiles", "rows"]]);
    g.control("tile_columns", "Tile columns", [["tiles", "columns"]]);
  }
};
