import { grad, BLEND, MATH, paintFinish } from "../lib/stylized.mjs";
export default {
  name: "stylized_grass",
  title: "Stylized Grass Ground",
  kind: "stylized",
  description:
    "Painterly grass ground: big colour blotches, layered blade strokes, warm dirt peeking through. 4 m per tile.",
  heightScale: 0.5,
  build(g) {
    g.frame("Pattern", "Low-frequency blotches for big shapes, two stroke layers for blades.");
    g.n("blotch", "fbm2", {
      noise: 2,
      scale_x: 3,
      scale_y: 3,
      iterations: 3,
      persistence: 0.5,
      offset: 0.2
    });
    g.n("strokes_a", "scratches2", {
      length: 0.12,
      width: 0.35,
      layers: 5,
      waviness: 0.4,
      angle: -15,
      randomness: 0.6
    });
    g.n("strokes_b", "scratches2", {
      length: 0.1,
      width: 0.3,
      layers: 5,
      waviness: 0.5,
      angle: 20,
      randomness: 0.7
    });
    g.n("strokes", "math", { op: MATH.max }, { in1: "strokes_a", in2: "strokes_b" });
    g.frame("Height", "Blades stand up; dirt patches sit low.");
    g.remap("dirt_mask", "blotch", 0.32, 0.22);
    g.n("blades", "math", { op: MATH.mul, default_in2: 0.5 }, { in1: "strokes" });
    g.n("h0", "math", { op: MATH.add, default_in2: 0.4 }, { in1: "blades" });
    g.n("dirt_dip", "math", { op: MATH.mul, default_in2: 0.4 }, { in1: "dirt_mask" });
    g.n("height", "math", { op: MATH.sub, clamp: true }, { in1: "h0", in2: "dirt_dip" });
    g.frame("Base colour", "Greens by blotch, sunlit strokes, dirt.");
    g.n(
      "greens",
      "colorize",
      {
        gradient: grad([
          [0, "#2f5a2a"],
          [0.5, "#4f8a35"],
          [1, "#7fae45"]
        ])
      },
      { input: "blotch" }
    );
    g.n(
      "blade_col",
      "colorize",
      {
        gradient: grad([
          [0, "#000000"],
          [1, "#c8de6a"]
        ])
      },
      { input: "strokes" }
    );
    g.n(
      "g1",
      "blend",
      { blend_type: BLEND.screen, amount: 0.55 },
      { foreground: "blade_col", background: "greens" }
    );
    g.n(
      "dirt",
      "colorize",
      {
        gradient: grad([
          [0, "#5a3f2a"],
          [1, "#7a5a3a"]
        ])
      },
      { input: "strokes" }
    );
    g.n(
      "base",
      "blend",
      { blend_type: BLEND.normal, amount: 1 },
      { foreground: "dirt", background: "g1", opacity: "dirt_mask" }
    );
    paintFinish(g, {
      height: "height",
      base: "base",
      rimColor: "#e8f08a",
      rimAmount: 0.25,
      light: 0.5,
      lightAmount: 1.5,
      cavity: 0.6,
      cavityColor: "#1f3a2a",
      normalStrength: 0.6,
      roughHi: 0.95,
      roughLo: 0.85
    });
    g.control("dirt_amount", "Dirt patches", [["dirt_mask_o", "default_in1"]]);
  }
};
