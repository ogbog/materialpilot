import { grad, BLEND, MATH, paintFinish, dome } from "../lib/stylized.mjs";
export default {
  name: "stylized_dirt_path",
  title: "Stylized Dirt Path",
  kind: "stylized",
  description: "Packed earth with scattered painted pebbles and soft ruts. 2 m per tile.",
  heightScale: 0.8,
  build(g) {
    g.frame("Pattern", "Earth noise and small voronoi pebbles kept only where a mask allows.");
    g.n("earth", "fbm2", {
      noise: 2,
      scale_x: 5,
      scale_y: 5,
      iterations: 5,
      persistence: 0.55,
      offset: 0.61
    });
    g.n("pebbles", "voronoi2", {
      scale_x: 14,
      scale_y: 14,
      stretch_x: 1,
      stretch_y: 1,
      intensity: 1,
      randomness: 1
    });
    g.n("peb_id", "fill_to_random_grey2", {}, { in: "pebbles:fill_2" });
    g.frame("Height", "Pebbles are domes on a third of the cells; earth undulates.");
    g.remap("peb_keep", "peb_id", 0.82, 0.84);
    g.remap("peb_ramp", "pebbles:borders_1", 0.06, 0.3);
    dome(g, "peb_dome", "peb_ramp");
    g.n("peb", "math", { op: MATH.mul }, { in1: "peb_dome", in2: "peb_keep" });
    g.n("earth_h", "math", { op: MATH.mul, default_in2: 0.35 }, { in1: "earth" });
    g.n("peb_h", "math", { op: MATH.mul, default_in2: 0.55 }, { in1: "peb" });
    g.n("height", "math", { op: MATH.add, clamp: true }, { in1: "earth_h", in2: "peb_h" });
    g.remap("peb_mask", "peb", 0.02, 0.1);
    g.frame("Base colour", "Earth ramp, pale pebbles.");
    g.n(
      "earth_col",
      "colorize",
      {
        gradient: grad([
          [0, "#5c3f2a"],
          [0.5, "#7d5836"],
          [1, "#9c7748"]
        ])
      },
      { input: "earth" }
    );
    g.n(
      "peb_col",
      "colorize",
      {
        gradient: grad([
          [0, "#4f4840"],
          [1, "#7a6e5e"]
        ])
      },
      { input: "peb_id" }
    );
    g.n(
      "base",
      "blend",
      { blend_type: BLEND.normal, amount: 1 },
      { foreground: "peb_col", background: "earth_col", opacity: "peb_mask" }
    );
    paintFinish(g, {
      height: "height",
      base: "base",
      rimColor: "#e0c8a0",
      rimAmount: 0.2,
      light: 0.6,
      lightAmount: 1.2,
      cavityColor: "#2e1f18"
    });
  }
};
