import { grad, BLEND, MATH, paintFinish } from "../lib/stylized.mjs";
export default {
  name: "stylized_wood_planks",
  title: "Stylized Wood Planks",
  kind: "stylized",
  description:
    "Hand-painted floor planks: stretched grain, per-plank tone, dark seams and painted edge wear. 2 m per tile.",
  build(g) {
    g.frame("Pattern", "Long staggered planks; grain is stretched fbm warped per plank.");
    g.n("planks", "bricks3", {
      pattern: 0,
      repeat: 1,
      rows: 6,
      columns: 2,
      row_offset: 0.37,
      mortar: 0.02,
      bevel: 0.04,
      round: 0,
      corner: 0
    });
    g.n("plank_id", "fill_to_random_grey2", {}, { in: "planks:brick_fill_1" });
    g.n("grain", "fbm2", {
      noise: 2,
      scale_x: 2,
      scale_y: 32,
      iterations: 5,
      persistence: 0.6,
      offset: 0.3
    });
    g.n("grain_warp", "fbm2", {
      noise: 1,
      scale_x: 3,
      scale_y: 6,
      iterations: 2,
      persistence: 0.5,
      offset: 0.7
    });
    g.n("grain_wc", "warp", { mode: 0, amount: 0.08, eps: 0.1 }, { in: "grain", d: "grain_warp" });
    g.n("grain_w", "decompose", {}, { i: "grain_wc" });
    g.frame("Height", "Plank bevel + grain relief.");
    g.remap("bevel", "planks:bricks_pattern_0", 0, 0.5);
    g.n("grain_h", "math", { op: MATH.mul, default_in2: 0.12 }, { in1: "grain_w:red_0" });
    g.n("lift", "math", { op: MATH.mul, default_in2: 0.08 }, { in1: "plank_id" });
    g.n("h1", "math", { op: MATH.add }, { in1: "bevel", in2: "grain_h" });
    g.n("height", "math", { op: MATH.add, clamp: true }, { in1: "h1", in2: "lift" });
    g.frame("Base colour", "Grain through a wood ramp, plank tone shift.");
    g.n(
      "wood",
      "colorize",
      {
        gradient: grad([
          [0, "#5a3520"],
          [0.45, "#8a5a32"],
          [0.7, "#a8743f"],
          [1, "#c48e52"]
        ])
      },
      { input: "grain_w:red_0" }
    );
    g.n(
      "tone",
      "colorize",
      {
        gradient: grad([
          [0, "#6a4a3a"],
          [0.5, "#808080"],
          [1, "#b09060"]
        ])
      },
      { input: "plank_id" }
    );
    g.n(
      "base",
      "blend",
      { blend_type: BLEND.overlay, amount: 0.7 },
      { foreground: "tone", background: "wood" }
    );
    paintFinish(g, {
      height: "height",
      base: "base",
      rimColor: "#f2c98e",
      rimAmount: 0.35,
      lightAmount: 2,
      cavityColor: "#2a1810",
      roughHi: 0.85,
      roughLo: 0.7
    });
    g.control("grain_scale", "Grain stretch", [["grain", "scale_y"]]);
    g.control("plank_rows", "Plank rows", [["planks", "rows"]]);
  }
};
