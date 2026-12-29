import { u, MI, micro, mix, MATH } from "../lib/hard.mjs";
import { grad } from "../lib/graph.mjs";
import { Atlas, FORM as F, LEAF as L } from "../lib/foliage.mjs";
export default {
  name: "tree_atlas",
  title: "One-Material Tree",
  metres: 2,
  strips: [
    ["Mature bark (tiles in U)", 0, 10],
    ["Mossy root bark (tiles in U)", 10, 16],
    ["Four boughs: spring, summer, autumn, storm-bare", 16, 42],
    ["Eight twigs", 42, 56],
    ["Eight single leaves", 56, 64]
  ],
  build(g) {
    const a = new Atlas(g);
    g.stage(
      "Bark",
      "V 0/64 to 16/64. Grain runs along U. Each strip wraps seamlessly in both directions, so trunk and leaves are one draw call."
    );
    const bark = micro(g, "Bark plates", MI.bark, 11, 4),
      fine = micro(g, "Bark fibres", MI.bark, 30, 11);
    const h = mix(
      g,
      "Plates and fibres",
      MATH.add,
      mix(g, "Plates", MATH.mul, bark, 0.75),
      mix(g, "Fibres", MATH.mul, fine, 0.25)
    );
    const moss = g.add("Moss cushions", "fbm4", {
      scale_x: 7,
      scale_y: 4,
      iterations: 6,
      persistence: 0.62
    });
    const barkCol = g.add(
      "Bark colours",
      "colorize",
      {
        gradient: grad([
          [0, "#2a211a"],
          [0.35, "#4d4034"],
          [0.65, "#786a59"],
          [1, "#9a8d7b"]
        ])
      },
      { input: h }
    );
    const mossM = g.add(
      "Moss mask",
      "colorize",
      {
        gradient: grad([
          [0.3, "#000000"],
          [0.42, "#ffffff"]
        ])
      },
      { input: moss }
    );
    const mossCol = g.add(
      "Moss colours",
      "colorize",
      {
        gradient: grad([
          [0.28, "#3d4a1e"],
          [0.45, "#5f7029"],
          [0.62, "#869243"]
        ])
      },
      { input: moss }
    );
    const mossy = g.add(
      "Grow moss on bark",
      "tk_coat",
      { rough: 0.95 },
      { alb: barkCol, mask: mossM, map: mossCol }
    );
    const mossH = mix(
      g,
      "Moss adds height",
      MATH.add,
      mix(g, "Bark under moss", MATH.mul, h, 0.6),
      mix(g, "Moss cushions height", MATH.mul, moss, 0.5)
    );
    a.strip("Place mature bark", 0, 10, barkCol, h, { rough: 0.86, repeat: 2 });
    a.strip("Place mossy bark", 10, 16, mossy, mossH, { rough: 0.92, repeat: 3 });
    g.stage("Boughs", "V 16/64 to 42/64. Big cards that build most of the crown.");
    const bough = {
      count: 13,
      stems: 7,
      size: 0.15,
      width: 0.52,
      angle: 52,
      chaos: 0.45,
      droop: 0.12,
      stem: 0.011,
      stem_color: "#6a5840"
    };
    const b1 = a.card("Spring bough", [0.4, 16.4, 15.6, 41.6], F.bough, L.serrated, {
      ...bough,
      color: "#93a548",
      color2: "#6d8436",
      dead: 0.05,
      bend: 0.12,
      rng: 3
    });
    const b2 = a.card("Summer bough", [16.4, 16.4, 31.6, 41.6], F.bough, L.serrated, {
      ...bough,
      count: 15,
      color: "#64803a",
      color2: "#3f5a2a",
      dead: 0.12,
      bend: -0.14,
      rng: 8
    });
    const b3 = a.card("Autumn bough", [32.4, 16.4, 47.6, 41.6], F.bough, L.serrated, {
      ...bough,
      color: "#c98a2b",
      color2: "#9c4522",
      dead: 0.4,
      bend: 0.1,
      rng: 15
    });
    a.card("Storm-bare bough", [48.4, 16.4, 63.6, 41.6], F.bough, L.serrated, {
      ...bough,
      count: 4,
      stems: 9,
      size: 0.1,
      color: "#8a6f3c",
      color2: "#6b4a2a",
      dead: 0.9,
      bend: -0.1,
      stem: 0.013,
      rng: 21
    });
    g.stage("Twigs", "V 42/64 to 56/64. Break up the outline of the crown.");
    const tw = {
      count: 11,
      size: 0.42,
      width: 0.5,
      angle: 50,
      chaos: 0.4,
      droop: 0.12,
      stem: 0.013,
      stem_color: "#75643f"
    };
    const pal = [
      ["#93a548", "#6d8436", 0.05],
      ["#7f9840", "#557033", 0.1],
      ["#64803a", "#3f5a2a", 0.1],
      ["#5a7636", "#3a5226", 0.25],
      ["#a89a3c", "#7c7a30", 0.3],
      ["#c98a2b", "#9c4522", 0.35],
      ["#b5572a", "#7d2f1e", 0.4],
      ["#8a6f3c", "#6b4a2a", 0.85]
    ];
    const names = [
      "Spring",
      "Late spring",
      "Summer",
      "Deep summer",
      "Turning",
      "Autumn gold",
      "Autumn red",
      "Dry"
    ];
    pal.forEach(([color, color2, dead], k) =>
      a.card(`${names[k]} twig`, [k * 8 + 0.3, 42.3, k * 8 + 7.7, 55.7], F.twig, L.serrated, {
        ...tw,
        color,
        color2,
        dead,
        bend: k % 2 ? 0.3 : -0.25,
        count: k === 7 ? 6 : 9 + (k % 3) * 2,
        rng: 30 + k
      })
    );
    g.stage(
      "Single leaves",
      "V 56/64 to 64/64. For falling leaves, ground scatter and hero close-ups."
    );
    for (let k = 0; k < 8; k++) {
      const [color, color2, dead] = pal[k];
      a.card(`${names[k]} leaf`, [k * 8 + 0.3, 56.3, k * 8 + 7.7, 63.7], F.leaf, L.serrated, {
        count: 1,
        size: 0.9,
        width: 0.56,
        bend: k % 2 ? 0.25 : -0.3,
        droop: 0.1,
        chaos: 0.2,
        stem: 0.02,
        stem_color: "#a39a5c",
        color,
        color2,
        dead,
        rng: 50 + k
      });
    }
    const { sinks, node } = a.finish({ relief: 0.02 });
    g.control("Bough browning", [
      [b1, "dead"],
      [b2, "dead"],
      [b3, "dead"]
    ]);
    g.control("Leaf size on boughs", [
      [b1, "size"],
      [b2, "size"],
      [b3, "size"]
    ]);
    g.control("Alpha edge softness", [[node, "edge"]], "In texels");
    g.control("Leaf relief", [[node, "relief"]]);
    return sinks;
  }
};
