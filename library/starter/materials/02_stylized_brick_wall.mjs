import { grad, BLEND, MATH, paintFinish, dome } from "../lib/stylized.mjs";
export default {
  name: "stylized_brick_wall",
  title: "Stylized Brick Wall",
  kind: "stylized",
  description:
    "Warm running-bond bricks with chunky bevels, chipped corners and painted mortar. 2 m per tile.",
  build(g) {
    g.frame("Pattern", "Running bond; brick fill drives per-brick colour and tilt.");
    g.n("bricks", "bricks3", {
      pattern: 0,
      repeat: 1,
      rows: 8,
      columns: 4,
      row_offset: 0.5,
      mortar: 0.05,
      bevel: 0.12,
      round: 0.1,
      corner: 0.1
    });
    g.n("brick_id", "fill_to_random_grey2", {}, { in: "bricks:brick_fill_1" });
    g.n("chips", "fbm2", {
      noise: 2,
      scale_x: 12,
      scale_y: 12,
      iterations: 4,
      persistence: 0.6,
      offset: 0.41
    });
    g.frame("Height", "Bevelled bricks, per-brick lift, chips bitten out of the edges.");
    dome(g, "body", "bricks:bricks_pattern_0");
    g.n("lift", "math", { op: MATH.mul, default_in2: 0.15 }, { in1: "brick_id" });
    g.n("lifted", "math", { op: MATH.add }, { in1: "body", in2: "lift" });
    g.remap("edge", "bricks:bricks_pattern_0", 0.6, 0.05);
    g.remap("chip_mask", "chips", 0.55, 0.75);
    g.n("chip_edge", "math", { op: MATH.mul }, { in1: "edge", in2: "chip_mask" });
    g.n("chip_depth", "math", { op: MATH.mul, default_in2: 0.35 }, { in1: "chip_edge" });
    g.n("height", "math", { op: MATH.sub, clamp: true }, { in1: "lifted", in2: "chip_depth" });
    g.remap("mortar", "bricks:bricks_pattern_0", 0.08, 0.0);
    g.frame("Base colour", "Brick palette by brick id, noise breakup, pale mortar.");
    g.n(
      "base0",
      "colorize",
      {
        gradient: grad([
          [0, "#8a3a26"],
          [0.5, "#a9542f"],
          [0.8, "#b86a3a"],
          [1, "#7d4a3a"]
        ])
      },
      { input: "brick_id" }
    );
    g.n(
      "tint",
      "colorize",
      {
        gradient: grad([
          [0, "#6b3328"],
          [1, "#d08a55"]
        ])
      },
      { input: "chips" }
    );
    g.n(
      "base1",
      "blend",
      { blend_type: BLEND.softlight, amount: 0.5 },
      { foreground: "tint", background: "base0" }
    );
    g.n(
      "mortar_col",
      "colorize",
      {
        gradient: grad([
          [0, "#9a8f7c"],
          [1, "#c2b59a"]
        ])
      },
      { input: "chips" }
    );
    g.n(
      "base",
      "blend",
      { blend_type: BLEND.normal, amount: 1 },
      { foreground: "mortar_col", background: "base1", opacity: "mortar" }
    );
    paintFinish(g, {
      height: "height",
      base: "base",
      rimColor: "#f0c08a",
      rimAmount: 0.4,
      shadowColor: "#3a2a3a"
    });
    g.control("rows", "Brick rows", [["bricks", "rows"]]);
    g.control("chip_amount", "Chips", [["chip_depth", "default_in2"]]);
  }
};
