import { grad, BLEND, MATH, paintFinish, dome } from "../lib/stylized.mjs";
export default {
  name: "stylized_cobblestone",
  title: "Stylized Cobblestone",
  kind: "stylized",
  description:
    "Chunky hand-painted cobbles: painted top light, warm chipped rims, dark earthy gaps. 2 m per tile.",
  build(g) {
    g.frame(
      "Pattern",
      "Voronoi cells give stones; per-stone random grey drives height offset and hue."
    );
    g.n("cells", "voronoi2", {
      scale_x: 5,
      scale_y: 5,
      stretch_x: 1,
      stretch_y: 1,
      intensity: 1,
      randomness: 0.85
    });
    g.n("stone_id", "fill_to_random_grey2", {}, { in: "cells:fill_2" });
    g.n("breakup", "fbm2", {
      noise: 2,
      scale_x: 8,
      scale_y: 8,
      iterations: 4,
      persistence: 0.55,
      offset: 0.17
    });
    g.frame(
      "Height",
      "Rounded stones from distance-to-border, per-stone lift and soft breakup = master HEIGHT."
    );
    g.remap("ramp", "cells:borders_1", 0.0, 0.3);
    dome(g, "dome", "ramp");
    g.n("lift", "math", { op: MATH.mul, default_in2: 0.25 }, { in1: "stone_id" });
    g.n("lifted", "math", { op: MATH.add }, { in1: "dome", in2: "lift" });
    g.n("break_amt", "math", { op: MATH.mul, default_in2: 0.12 }, { in1: "breakup" });
    g.n("height", "math", { op: MATH.add, clamp: true }, { in1: "lifted", in2: "break_amt" });
    g.remap("gap", "ramp", 0.15, 0.0);
    g.frame("Base colour", "Per-stone palette pick, soft-light noise tint.");
    g.n(
      "base0",
      "colorize",
      {
        gradient: grad([
          [0, "#5a5652"],
          [0.45, "#7a7064"],
          [1, "#9c8c72"]
        ])
      },
      { input: "stone_id" }
    );
    g.n(
      "tint_noise",
      "colorize",
      {
        gradient: grad([
          [0, "#5d5a66"],
          [1, "#a8977a"]
        ])
      },
      { input: "breakup" }
    );
    g.n(
      "base",
      "blend",
      { blend_type: BLEND.softlight, amount: 0.6 },
      { foreground: "tint_noise", background: "base0" }
    );
    paintFinish(g, {
      height: "height",
      base: "base",
      post: (a) => {
        g.n(
          "dirt_col",
          "colorize",
          {
            gradient: grad([
              [0, "#3b2c22"],
              [1, "#2a1f1a"]
            ])
          },
          { input: "breakup" }
        );
        return g.n(
          "albedo",
          "blend",
          { blend_type: BLEND.normal, amount: 1 },
          { foreground: "dirt_col", background: a, opacity: "gap" }
        );
      }
    });
    g.control("stone_scale", "Stone scale", [
      ["cells", "scale_x"],
      ["cells", "scale_y"]
    ]);
    g.control("seed", "Seed", [["breakup", "offset"]]);
  }
};
