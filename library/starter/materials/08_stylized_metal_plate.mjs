import { grad, BLEND, MATH, paintFinish, dome } from "../lib/stylized.mjs";
export default {
  name: "stylized_metal_plate",
  title: "Stylized Riveted Metal",
  kind: "stylized",
  description:
    "Riveted iron panels with painted bright edges and dark grime in seams. Metallic is a 0/1 mask. 1 m per tile.",
  build(g) {
    g.frame("Pattern", "Four panels; rivets are a dot grid kept only along panel borders.");
    g.n("panels", "bricks3", {
      pattern: 0,
      repeat: 1,
      rows: 2,
      columns: 2,
      row_offset: 0,
      mortar: 0.015,
      bevel: 0.06,
      round: 0,
      corner: 0
    });
    g.n("panel_id", "fill_to_random_grey2", {}, { in: "panels:brick_fill_1" });
    g.n("dot_cells", "bricks3", {
      pattern: 0,
      repeat: 1,
      rows: 16,
      columns: 16,
      row_offset: 0,
      mortar: 0.2,
      bevel: 0.25,
      round: 0.5,
      corner: 0
    });
    g.n("dot_grid", "math", { op: 19, clamp: true }, { in1: "dot_inv" });
    g.n("dot_inv", "math", { op: MATH.sub, default_in1: 1 }, { in2: "dot_cells:bricks_pattern_0" });
    g.n("scuffs", "fbm2", {
      noise: 2,
      scale_x: 9,
      scale_y: 9,
      iterations: 5,
      persistence: 0.6,
      offset: 0.55
    });
    g.frame("Height", "Panel bevels plus rivet domes in the border band.");
    g.remap("bevel", "panels:bricks_pattern_0", 0, 0.4);
    g.n("band_src", "bricks3", {
      pattern: 0,
      repeat: 1,
      rows: 2,
      columns: 2,
      row_offset: 0,
      mortar: 0.1,
      bevel: 0,
      round: 0,
      corner: 0
    });
    g.n("band2", "math", { op: MATH.sub, default_in1: 1 }, { in2: "band_src:bricks_pattern_0" });
    g.n("rivets", "math", { op: MATH.mul }, { in1: "dot_grid", in2: "band2" });
    g.n("riv_h", "math", { op: MATH.mul, default_in2: 0.35 }, { in1: "rivets" });
    g.n("p_h", "math", { op: MATH.mul, default_in2: 0.6 }, { in1: "bevel" });
    g.n("sc_h", "math", { op: MATH.mul, default_in2: 0.04 }, { in1: "scuffs" });
    g.n("h1", "math", { op: MATH.add }, { in1: "p_h", in2: "riv_h" });
    g.n("height", "math", { op: MATH.add, clamp: true }, { in1: "h1", in2: "sc_h" });
    g.remap("seam", "panels:bricks_pattern_0", 0.03, 0.0);
    g.frame("Base colour", "Painted iron, per-panel tone, grime.");
    g.n(
      "base0",
      "colorize",
      {
        gradient: grad([
          [0, "#8e949c"],
          [1, "#b4b9bf"]
        ])
      },
      { input: "panel_id" }
    );
    g.n(
      "grime",
      "colorize",
      {
        gradient: grad([
          [0, "#3e302a"],
          [0.5, "#808080"],
          [1, "#b0b0b0"]
        ])
      },
      { input: "scuffs" }
    );
    g.n(
      "base",
      "blend",
      { blend_type: BLEND.overlay, amount: 0.5 },
      { foreground: "grime", background: "base0" }
    );
    g.n("metal", "math", { op: MATH.sub, default_in1: 1 }, { in2: "seam" });
    g.remap("rough_m", "scuffs", 0, 1, 0.35, 0.6);
    paintFinish(g, {
      height: "height",
      base: "base",
      rimColor: "#ffffff",
      rimAmount: 0.55,
      shadowColor: "#2a3040",
      cavityColor: "#1e1a1a",
      metallic: "metal",
      roughness: "rough_m",
      rimLo: 0.52,
      rimHi: 0.7
    });
  }
};
