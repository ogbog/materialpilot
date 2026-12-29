import {
  u,
  N,
  S,
  OP,
  BV,
  PF,
  MI,
  GL,
  MATH,
  Stack,
  Paint,
  band,
  micro,
  mix,
  masks,
  finish,
  toMask,
  glyphs,
  wearMask,
  grimeMask
} from "../lib/hard.mjs";
export default {
  name: "precursor_reliquary",
  title: "Precursor Reliquary",
  metres: 6,
  strips: [
    ["Precursor monolith", 0, 20],
    ["Script band", 20, 26],
    ["Ogee moulding", 26, 29],
    ["Sun medallions", 29, 36],
    ["Gilded edge trim", 36, 38],
    ["Settler masonry", 38, 50],
    ["Hammered bronze belt", 50, 55],
    ["Hemp rope", 55, 57],
    ["Wind-worn sandstone", 57, 64]
  ],
  build(g) {
    g.stage(
      "Precursor monolith",
      "V 0/64 to 20/64. Seamless black ceramic from the vanished culture, with metal traces running through it."
    );
    const s = new Stack(g, 0.03, 0.42);
    const mono = s.panels("Monolith layout", 0, 20, {
      cols: 2,
      rows: 1,
      depth: 4,
      chance: 0.6,
      snap: 32,
      smallest: 0.08,
      largest: 0.34,
      rng: 45
    });
    const monoM = s.layer(
      "Raise monolith slabs",
      s.shape("Monolith slabs", mono, S.chamfer, { inset: 0.0012, corner: 0.02 }),
      OP.raise,
      0.18,
      0.004,
      { variation: 0.5 },
      [mono, 1]
    );
    const steps = s.shape("Inner terraces", mono, S.chamfer, {
      inset: 0.018,
      corner: 0.018,
      keep: 0.75,
      pick: 5
    });
    s.layer("Step the slabs inward", steps, OP.cut, 0.09, 0.007, { profile: BV.step });
    const trace = glyphs(g, "Route the traces", mono, GL.circuit, {
      line: 0.0012,
      inset: 0.026,
      density: 0.62,
      rng: 6
    });
    s.layer("Inlay the traces", trace, OP.cut, 0.03, 0.0008);
    g.stage("Script and moulding", "V 20/64 to 29/64.");
    const sc = s.cells("Script cells", 20.6, 25.4, 16);
    s.layer("Raise script band", band(g, "Script band", 20, 26, 0.0015)[0], OP.raise, 0.14, 0.004);
    const script = glyphs(g, "Carve the lost script", sc, GL.lattice, {
      line: 0.0028,
      inset: 0.009,
      density: 0.5,
      rng: 14
    });
    s.layer("Cut the script", script, OP.cut, 0.14, 0.0022);
    const og = s.profile("Extrude ogee moulding", 26, 29, PF.ogee, 0.5, { gutter: 0.002 });
    g.stage(
      "Sun medallions",
      "V 29/64 to 36/64. Drawn with Material Maker's own SDF nodes, then stamped into cells without stretching."
    );
    const mc = s.cells("Medallion cells", 29, 36, 8);
    s.layer(
      "Raise medallion plinths",
      s.shape("Medallion plinths", mc, S.chamfer, { inset: 0.0018, corner: 0.006 }),
      OP.raise,
      0.1,
      0.003
    );
    const ray = g.add("One sun ray", "sdrhombus", { w: 0.035, h: 0.16, cx: 0, cy: 0.28 });
    const rays = g.add("Repeat rays in a circle", "sdcirclerepeat", { c: 16 }, { in: ray });
    const star = g.add("Centre star", "sdhexagram", { r: 0.1 });
    const sun = g.add(
      "Join rays and star",
      "sdsmoothboolean",
      { op: 0, k: 0.02 },
      { in1: rays, in2: star }
    );
    const sunP = g.add("Stamp the suns", "tk_place", { scale: 0.9 }, { src: sun, cells: mc });
    const ringP = s.shape("Medallion rings", mc, S.ring, {
      inset: 0.004,
      corner: 0.0035,
      fill: 0.93
    });
    const ringM = s.layer("Raise medallion rings", ringP, OP.raise, 0.14, 0.0035, {
      profile: BV.round
    });
    const sunM = s.layer("Raise the suns", sunP, OP.raise, 0.16, 0.006, { profile: BV.round });
    const edge = s.profile("Extrude gilded edge", 36, 38, PF.edge45, ((u(1) * 0.4) / 0.03) * 0.7, {
      gutter: 0.002
    });
    g.stage(
      "Settler masonry",
      "V 38/64 to 50/64. Later people built inside the ruin with hand-cut stone."
    );
    const br = s.panels("Stone course layout", 38, 50, {
      cols: 5,
      rows: 3,
      depth: 2,
      chance: 0.4,
      snap: 256,
      smallest: 0.05,
      largest: 0.16,
      rng: 51
    });
    const warp = micro(g, "Chisel marks", MI.hammered, 60, 3),
      stone = micro(g, "Stone pores", MI.concrete, 60, 8);
    const stoneM = s.layer(
      "Lay the stones",
      s.shape("Cut stones", br, S.round, { inset: 0.0028, corner: 0.007 }),
      OP.raise,
      0.3,
      0.008,
      { profile: BV.round, variation: 0.5 },
      [br, 1]
    );
    const relief = glyphs(g, "Copy the old script badly", br, GL.lattice, {
      line: 0.0032,
      inset: 0.012,
      density: 0.35,
      keep: 0.45,
      rng: 3
    });
    s.layer("Chisel copied glyphs", relief, OP.cut, 0.07, 0.003, { profile: BV.round });
    g.stage("Bronze, rope and sand", "V 50/64 to 64/64.");
    const belt = s.layer(
      "Wrap the bronze belt",
      band(g, "Bronze belt", 50, 55, 0.0015)[0],
      OP.raise,
      0.2,
      0.004,
      { profile: BV.round }
    );
    const studs = s.layer(
      "Rivet the belt",
      s.shape("Belt studs", s.cells("Stud cells", 50, 55, 24), S.edgeBolts, {
        inset: 0.0095,
        corner: 0.0032,
        pitch: 0.05
      }),
      OP.raise,
      0.1,
      0.0032,
      { profile: BV.round }
    );
    s.layer(
      "Chase the belt lines",
      s.shape("Belt panels", s.cells("Belt bays", 50, 55, 6), S.chamfer, {
        inset: 0.018,
        corner: 0.01
      }),
      OP.engrave,
      0.06,
      0.0016,
      { line: 0.0018 }
    );
    const rope = s.pipes("Tie the hemp rope", 55, 57, 2, {
      count: 1,
      radius: 0.46,
      rings: 46,
      floor: 0.2,
      rng: 2
    });
    const dune = g.add("Wind ripples", "fbm4", {
      scale_x: 3,
      scale_y: 28,
      iterations: 5,
      persistence: 0.45
    });
    const sandM = band(g, "Worn sandstone", 57, 64);
    s.detail("Erode the sandstone", dune, 0.28, sandM);
    const sm = masks(g, s, { edge_width: 0.0016, ao_radius: 0.022 });
    g.stage(
      "Age",
      "Sand polishes the ceramic, verdigris grows in the bronze, dust sits in the script."
    );
    const cast = micro(g, "Fine grain", MI.cast, 110, 5),
      ham = micro(g, "Hammer dents", MI.hammered, 72, 9),
      peel = micro(g, "Ceramic ripple", MI.peel, 40, 4);
    const chipC = wearMask(g, "Chip the ceramic", sm, 0.18, 0.1, 26, 7, 0.01),
      gildW = wearMask(g, "Rub off the gilding", sm, 0.2, 0.42, 34, 4, 0.05);
    const sand = grimeMask(g, "Blow sand into corners", sm, 0.4, 0.9, 7, 9),
      verd = grimeMask(g, "Grow verdigris", sm, 0.62, 0.72, 16, 13);
    g.stage(
      "Material stack",
      "Bottom to top: sandstone, ceramic, gold, bronze, rope, verdigris, sand."
    );
    const p = new Paint(
      g,
      "Local sandstone",
      N.sandstone,
      { grain_tone: 0.35, panel_tone: 0.3, tint: "#e6d6c6" },
      { grain: stone, vary: [br, 1] }
    );
    p.weather(
      sm,
      { fade: "#e6d9bf", fadeAmount: 0.35, stain: "#5a4330", stainAmount: 0.42, scale: 3 },
      { grain: stone }
    );
    p.coat(
      "Settlers' faded fresco",
      "#84452f",
      0.88,
      mix(
        g,
        "Fresco on some stones",
        MATH.mul,
        toMask(g, "Fresco mask", s.shape("Painted stones", br, S.rect, { keep: 0.45, pick: 12 })),
        stoneM
      ),
      { color2: "#3b6470", two_tone: 1, thick: 0.4, opacity: 0.7 },
      {
        worn: wearMask(g, "Flake the fresco", sm, 0.35, 0.62, 20, 26, 0.03),
        grain: stone,
        vary: [br, 1]
      }
    );
    const alien = mix(g, "Slabs + script band", MATH.max, monoM, band(g, "Script ceramic", 20, 26));
    p.coat(
      "Black star ceramic",
      "#24282d",
      0.14,
      alien,
      { color2: "#33363f", two_tone: 0.8, grain_rough: 0.12 },
      { worn: chipC, grain: peel, vary: [mono, 1] }
    );
    p.coat(
      "Trace gold",
      "#ffdc9d",
      0.24,
      mix(g, "Traces on slabs", MATH.mul, toMask(g, "Trace mask", trace), monoM),
      { metal: 1 }
    );
    const gildMask = mix(g, "Moulding + edge", MATH.max, og, edge),
      gild2 = mix(g, "+ suns", MATH.max, gildMask, mix(g, "Suns + rings", MATH.max, sunM, ringM));
    p.coat("Red bole under gilding", "#7c3524", 0.7, gild2, { thick: 0.3 }, { grain: cast });
    p.coat(
      "Gold leaf",
      "#ffdc9d",
      0.27,
      gild2,
      { metal: 1, thick: 0.6, grain_rough: 0.3 },
      { worn: gildW, grain: ham }
    );
    p.coat(
      "Hammered bronze",
      "#e6bd8c",
      0.36,
      belt,
      { metal: 1, grain_rough: 0.3 },
      { grain: ham }
    );
    p.coat(
      "Brown patina",
      "#4d3626",
      0.5,
      belt,
      { grain_tone: 0.3, color2: "#4d3626" },
      { worn: wearMask(g, "Polished by hands", sm, 0.8, 0.45, 24, 19, 0.08), grain: ham }
    );
    p.coat(
      "Verdigris",
      "#5f9c86",
      0.85,
      mix(g, "Verdigris on bronze", MATH.mul, verd, belt),
      { color2: "#3f7a74", two_tone: 0.4, opacity: 0.9, thick: 0.3 },
      { grain: cast }
    );
    p.coat("Hemp", "#9c8058", 0.92, rope.mask, { grain_tone: 0.2 }, { grain: cast });
    p.coat("Blown sand", "#b29c78", 0.95, sand, { opacity: 0.85, thick: 0.25 }, { grain: cast });
    g.stage("Residual power", "A few script cells still glow after all this time.");
    const glow = g.add(
      "Wake some glyphs",
      "tk_glow",
      {
        color: "#3fe0c8",
        color2: "#7df0ff",
        power: 0.9,
        spill: 0.006,
        spill_amount: 0.3,
        off: 0.55,
        core: 0.3
      },
      { sdf: script, vary: [sc, 1] }
    );
    const { sinks, node } = finish(g, s, sm, p, {
      micro: cast,
      microAmount: 0.002,
      emission: glow,
      extra: [
        ["Dent the bronze", ham, 0.05, belt],
        ["Pit the stone", stone, 0.07, mix(g, "All stone", MATH.max, stoneM, sandM)],
        ["Leave chisel marks", warp, 0.05, stoneM]
      ]
    });
    g.control("Sand", [[sand, "amount"]]);
    g.control("Verdigris", [[verd, "amount"]]);
    g.control("Gilding loss", [[gildW, "chips"]]);
    g.control("Awake glyphs", [[glow, "off"]], "Lower wakes more");
    g.control("Monolith layout seed", [[mono, "rng"]]);
    g.control("Normal strength", [[node, "strength"]], "1 is physically correct");
    return sinks;
  }
};
