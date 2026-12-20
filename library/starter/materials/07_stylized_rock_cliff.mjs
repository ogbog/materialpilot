import { grad, BLEND, MATH, paintFinish } from "../lib/stylized.mjs";
export default {
  name: "stylized_rock_cliff",
  title: "Stylized Rock Cliff",
  kind: "stylized",
  description:
    "Faceted cliff rock: stretched voronoi strata, slope-blurred planes, cool shadows and warm lit tops. 4 m per tile.",
  build(g) {
    g.frame("Pattern", "Horizontally stretched cells = strata blocks; noise for facets.");
    g.n("cells", "voronoi2", {
      scale_x: 3,
      scale_y: 7,
      stretch_x: 1,
      stretch_y: 0.35,
      intensity: 1,
      randomness: 0.9
    });
    g.n("cell_id", "fill_to_random_grey2", {}, { in: "cells:fill_2" });
    g.n("facets", "fbm2", {
      noise: 1,
      scale_x: 4,
      scale_y: 4,
      iterations: 2,
      persistence: 0.4,
      offset: 0.12
    });
    g.frame("Height", "Blocks lifted per cell, facets added, slope blur gives chiselled planes.");
    g.remap("block", "cells:borders_1", 0, 0.2);
    g.n("lift", "math", { op: MATH.mul, default_in2: 0.35 }, { in1: "cell_id" });
    g.n("fac", "math", { op: MATH.mul, default_in2: 0.15 }, { in1: "facets" });
    g.n("h0", "math", { op: MATH.mul }, { in1: "block", in2: "lift" });
    g.n("h1", "math", { op: MATH.add }, { in1: "h0", in2: "fac" });
    g.n("h2", "math", { op: MATH.add, clamp: true }, { in1: "h1", in2: "block" });
    g.n("height_c", "slope_blur", { param0: 10, param1: 8 }, { in: "h2", heightmap: "facets" });
    g.n("height_d", "decompose", {}, { i: "height_c" });
    g.alias("height", "height_d:red_0");
    g.frame("Base colour", "Cool greys by block, warm mossy tint in noise lows.");
    g.n(
      "base0",
      "colorize",
      {
        gradient: grad([
          [0, "#5a5a66"],
          [0.5, "#7a7670"],
          [1, "#9a9080"]
        ])
      },
      { input: "cell_id" }
    );
    g.n(
      "tint",
      "colorize",
      {
        gradient: grad([
          [0, "#5a6a4a"],
          [0.5, "#808080"],
          [1, "#b8a888"]
        ])
      },
      { input: "facets" }
    );
    g.n(
      "base",
      "blend",
      { blend_type: BLEND.overlay, amount: 0.6 },
      { foreground: "tint", background: "base0" }
    );
    paintFinish(g, {
      height: "height",
      base: "base",
      rimColor: "#f5e3bd",
      rimAmount: 0.5,
      shadowColor: "#2a3050",
      lightAmount: 3,
      cavityColor: "#22243a"
    });
  }
};
