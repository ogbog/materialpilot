import { Atlas, FORM as F, LEAF as L } from "../lib/foliage.mjs";
export default {
  name: "biome_atlas",
  title: "Ruin Wetland Biome",
  metres: 2,
  strips: [
    ["Ferns: giant, young, dying", 0, 24],
    ["Reeds, grass and sedge", 24, 40],
    ["Broadleaf plants and flowers", 40, 52],
    ["Ground rosettes, moss sprigs, single leaves", 52, 64]
  ],
  build(g) {
    const a = new Atlas(g);
    g.stage("Ferns and conifer", "V 0/64 to 24/64.");
    const fern = {
      count: 40,
      angle: 74,
      width: 0.2,
      chaos: 0.12,
      droop: 0.12,
      stem: 0.008,
      stem_color: "#6f6a35"
    };
    const f1 = a.card("Giant fern frond", [0.3, 0.3, 15.7, 23.7], F.fern, L.pinnate, {
      ...fern,
      size: 0.3,
      width: 0.24,
      color: "#6f8f3a",
      color2: "#45652b",
      dead: 0.15,
      bend: 0.25,
      rng: 3
    });
    const f2 = a.card("Young fern frond", [16.3, 0.3, 27.7, 23.7], F.fern, L.lance, {
      ...fern,
      count: 36,
      size: 0.22,
      color: "#9ab14a",
      color2: "#6f8d3a",
      dead: 0.03,
      bend: -0.35,
      rng: 7
    });
    a.card("Dying fern frond", [28.3, 0.3, 39.7, 23.7], F.fern, L.pinnate, {
      ...fern,
      count: 30,
      size: 0.22,
      width: 0.26,
      color: "#9c7f3c",
      color2: "#6f4d29",
      dead: 0.85,
      droop: 0.5,
      bend: 0.4,
      chaos: 0.5,
      rng: 12
    });
    a.card("Swamp cypress spray", [40.3, 0.3, 53.7, 23.7], F.bough, L.needle, {
      count: 34,
      stems: 9,
      size: 0.075,
      width: 0.13,
      angle: 58,
      chaos: 0.2,
      droop: 0.1,
      stem: 0.008,
      color: "#5f7c48",
      color2: "#36532f",
      stem_color: "#6a4f35",
      dead: 0.1,
      bend: 0.1,
      rng: 5
    });
    a.card("Hanging vine", [54.3, 0.3, 63.7, 23.7], F.twig, L.heart, {
      count: 19,
      size: 0.12,
      width: 0.85,
      angle: 70,
      chaos: 0.4,
      droop: 0.2,
      stem: 0.005,
      color: "#7a9a3e",
      color2: "#4a6c30",
      stem_color: "#6e6236",
      dead: 0.12,
      bend: 0.4,
      rng: 16
    });
    g.stage("Reeds and grass", "V 24/64 to 40/64.");
    const gr = { stem: 0, angle: 45, stem_color: "#97995a" };
    const g1 = a.card("Tall sedge", [0.3, 24.3, 15.7, 39.7], F.grass, L.lance, {
      ...gr,
      count: 34,
      size: 0.9,
      width: 0.035,
      droop: 0.3,
      chaos: 0.6,
      color: "#8d9f48",
      color2: "#566f30",
      dead: 0.35,
      rng: 2
    });
    a.card("Dry reeds", [16.3, 24.3, 27.7, 39.7], F.grass, L.lance, {
      ...gr,
      count: 22,
      size: 0.92,
      width: 0.03,
      angle: 24,
      droop: 0.12,
      chaos: 0.5,
      color: "#bfa865",
      color2: "#8f7440",
      dead: 0.6,
      rng: 9
    });
    a.card("Broad grass", [28.3, 24.3, 41.7, 39.7], F.grass, L.lance, {
      ...gr,
      count: 18,
      size: 0.86,
      width: 0.075,
      droop: 0.4,
      chaos: 0.5,
      color: "#7fa044",
      color2: "#48702f",
      dead: 0.15,
      rng: 14
    });
    a.card("Violet star-grass", [42.3, 24.3, 52.7, 39.7], F.grass, L.lance, {
      ...gr,
      count: 26,
      size: 0.85,
      width: 0.04,
      angle: 40,
      droop: 0.35,
      chaos: 0.5,
      color: "#8a6bb0",
      color2: "#3f4f78",
      stem_color: "#b9a0d8",
      dead: 0.05,
      rng: 23
    });
    a.card("Seed stalk", [53.3, 24.3, 63.7, 39.7], F.twig, L.oval, {
      count: 31,
      size: 0.085,
      width: 0.42,
      angle: 28,
      chaos: 0.3,
      droop: 0.05,
      stem: 0.008,
      color: "#c9a65a",
      color2: "#94703a",
      stem_color: "#8d8450",
      dead: 0.3,
      bend: 0.3,
      rng: 6
    });
    g.stage("Broadleaf and flowers", "V 40/64 to 52/64.");
    a.card("Heart-leaf arum", [0.3, 40.3, 11.7, 51.7], F.leaf, L.heart, {
      count: 1,
      size: 0.9,
      width: 0.86,
      stem: 0.018,
      color: "#5f8a3e",
      color2: "#35602f",
      stem_color: "#a8b86a",
      dead: 0.12,
      bend: 0.1,
      rng: 4
    });
    a.card("Marsh herb", [12.3, 40.3, 23.7, 51.7], F.twig, L.lobed, {
      count: 9,
      size: 0.4,
      width: 0.6,
      angle: 58,
      chaos: 0.4,
      droop: 0.15,
      stem: 0.014,
      color: "#7f9c49",
      color2: "#4a6b35",
      stem_color: "#7c5a4a",
      dead: 0.2,
      bend: -0.2,
      rng: 10
    });
    const fl = a.card("Ember lily", [24.3, 40.3, 35.7, 51.7], F.rosette, L.oval, {
      count: 7,
      stems: 2,
      size: 0.43,
      width: 0.46,
      chaos: 0.2,
      droop: 0.1,
      color: "#e0762c",
      color2: "#b8341f",
      stem_color: "#f2cf6a",
      dead: 0.05,
      rng: 5
    });
    a.card("Pale ruin-flower", [36.3, 40.3, 47.7, 51.7], F.rosette, L.spoon, {
      count: 11,
      stems: 2,
      size: 0.44,
      width: 0.32,
      chaos: 0.15,
      droop: 0.05,
      color: "#e6e2d2",
      color2: "#b8c4cf",
      stem_color: "#e3c65a",
      dead: 0.05,
      rng: 9
    });
    a.card("Rust shrub twig", [48.3, 40.3, 63.7, 51.7], F.bough, L.oval, {
      count: 11,
      stems: 7,
      size: 0.17,
      width: 0.5,
      angle: 50,
      chaos: 0.45,
      droop: 0.1,
      stem: 0.013,
      color: "#a3693a",
      color2: "#6b3a30",
      stem_color: "#54402f",
      dead: 0.25,
      bend: 0.1,
      rng: 13
    });
    g.stage("Ground cover", "V 52/64 to 64/64.");
    const r1 = a.card("Succulent rosette", [0.3, 52.3, 11.7, 63.7], F.rosette, L.spoon, {
      count: 10,
      stems: 5,
      size: 0.46,
      width: 0.42,
      chaos: 0.1,
      droop: 0,
      color: "#93b39a",
      color2: "#5f8a7f",
      stem_color: "#b0798a",
      dead: 0.08,
      rng: 3
    });
    a.card("Plantain rosette", [12.3, 52.3, 23.7, 63.7], F.rosette, L.oval, {
      count: 7,
      stems: 2,
      size: 0.46,
      width: 0.42,
      chaos: 0.4,
      droop: 0.15,
      color: "#7c9a41",
      color2: "#4c6d31",
      stem_color: "#a3ad62",
      dead: 0.3,
      rng: 8
    });
    a.card("Moss sprig", [24.3, 52.3, 33.7, 63.7], F.bough, L.needle, {
      count: 24,
      stems: 7,
      size: 0.085,
      width: 0.24,
      angle: 48,
      chaos: 0.3,
      stem: 0.01,
      color: "#93a53c",
      color2: "#5d732a",
      stem_color: "#6d6a30",
      dead: 0.1,
      rng: 18
    });
    a.card("Clover-like creeper", [34.3, 52.3, 45.7, 63.7], F.rosette, L.heart, {
      count: 5,
      stems: 1,
      size: 0.44,
      width: 0.8,
      chaos: 0.2,
      droop: 0.05,
      color: "#6f9a4a",
      color2: "#3f6c3a",
      stem_color: "#b5c98a",
      dead: 0.1,
      rng: 25
    });
    a.card("Fallen lance leaf", [46.3, 52.3, 54.7, 63.7], F.leaf, L.lance, {
      count: 1,
      size: 0.9,
      width: 0.34,
      bend: 0.3,
      droop: 0.15,
      stem: 0.014,
      color: "#b58a3e",
      color2: "#7d5429",
      stem_color: "#d0b36a",
      dead: 0.7,
      rng: 31
    });
    a.card("Lobed ground leaf", [55.3, 52.3, 63.7, 63.7], F.leaf, L.lobed, {
      count: 1,
      size: 0.9,
      width: 0.6,
      bend: -0.2,
      droop: 0.05,
      stem: 0.016,
      color: "#7d9c44",
      color2: "#4d6f33",
      stem_color: "#a9b56a",
      dead: 0.3,
      rng: 33
    });
    const { sinks, node } = a.finish({ relief: 0.018 });
    g.control("Fern browning", [
      [f1, "dead"],
      [f2, "dead"]
    ]);
    g.control("Sedge droop", [[g1, "droop"]]);
    g.control("Lily colour", [[fl, "color"]]);
    g.control("Succulent rings", [[r1, "stems"]]);
    g.control("Alpha edge softness", [[node, "edge"]], "In texels");
    return sinks;
  }
};
