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
  grimeMask,
  buffer
} from "../lib/hard.mjs";
import { grad } from "../lib/graph.mjs";
export default {
  name: "trashtopia_block",
  title: "Trashtopia Megablock",
  metres: 4,
  strips: [
    ["Poster wall", 0, 16],
    ["Air-con and meters", 16, 23],
    ["Neon sign run", 23, 28],
    ["Cable mess", 28, 33],
    ["Roller shutter", 33, 39],
    ["Curb edge trim", 39, 41],
    ["Cracked bathroom tile", 41, 51],
    ["Duct hose", 51, 54],
    ["Stained concrete", 54, 64]
  ],
  build(g) {
    g.stage("Poster wall", "V 0/64 to 16/64. Two generations of posters pasted over each other.");
    const s = new Stack(g, 0.03, 0.4);
    const con = micro(g, "Concrete pores", MI.concrete, 64, 4);
    const old = s.panels("Old poster layout", 0, 16, {
      cols: 5,
      rows: 1,
      depth: 4,
      chance: 0.5,
      snap: 128,
      smallest: 0.05,
      largest: 0.15,
      rng: 61
    });
    const oldM = s.layer(
      "Paste old posters",
      s.shape("Old posters", old, S.rect, { inset: -0.004, keep: 0.8, pick: 6 }),
      OP.raise,
      0.012,
      0.0006
    );
    const neu = s.panels("New poster layout", 0, 16, {
      cols: 3,
      rows: 1,
      depth: 4,
      chance: 0.6,
      snap: 128,
      smallest: 0.055,
      largest: 0.19,
      rng: 19
    });
    const newM = s.layer(
      "Paste new posters",
      s.shape("New posters", neu, S.rect, { inset: 0.005, keep: 0.72, pick: 8 }),
      OP.raise,
      0.014,
      0.0006
    );
    g.stage(
      "Machines and neon",
      "V 16/64 to 28/64. Air-con boxes, meters, then a sign channel with glass tube."
    );
    const ac = s.panels("Machine layout", 16, 23, {
      cols: 6,
      rows: 1,
      depth: 4,
      chance: 0.6,
      snap: 128,
      smallest: 0.032,
      largest: 0.11,
      rng: 12
    });
    const acM = s.layer(
      "Hang machine boxes",
      s.shape("Machine boxes", ac, S.round, { inset: 0.0025, corner: 0.005 }),
      OP.raise,
      0.42,
      0.004,
      { variation: 0.6 },
      [ac, 1]
    );
    s.layer(
      "Cut machine grilles",
      s.shape("Machine grilles", ac, S.slots, {
        inset: 0.0095,
        pitch: 0.0062,
        fill: 0.55,
        keep: 0.5,
        pick: 4
      }),
      OP.cut,
      0.14,
      0.0013
    );
    const fan = s.shape("Fan rings", ac, S.ring, {
      inset: 0.007,
      corner: 0.0022,
      fill: 0.86,
      keep: 0.3,
      pick: 11,
      min_size: 0.05
    });
    s.layer("Add fan rings", fan, OP.raise, 0.08, 0.002, { profile: BV.round });
    s.layer(
      "Add machine screws",
      s.shape("Machine screws", ac, S.bolts, { inset: 0.0068, corner: 0.0014, keep: 0.8, pick: 2 }),
      OP.raise,
      0.03,
      0.001,
      { profile: BV.round }
    );
    s.layer("Cut sign channel", band(g, "Sign channel", 23.4, 27.6)[0], OP.cutTo, 0.22, 0.003);
    const signCells = s.cells("Sign letters", 23.8, 27.2, 14);
    const tube = glyphs(g, "Bend the neon script", signCells, GL.lattice, {
      line: 0.0017,
      inset: 0.0075,
      density: 0.34,
      rng: 7,
      keep: 0.82
    });
    s.layer("Raise neon tube", tube, OP.raise, 0.1, 0.0017, { profile: BV.round });
    g.stage("Cables and shutter", "V 28/64 to 41/64.");
    const wires = s.pipes("Hang loose wires", 28, 33, 4, {
      count: 16,
      radius: 0.5,
      sag: 1.5,
      rings: 8,
      floor: 0.36,
      rng: 23
    });
    const shut = s.profile("Extrude shutter slats", 33, 39, PF.half, 0.24, {
      count: 9,
      gutter: 0.002
    });
    const curb = s.profile("Extrude curb edge", 39, 41, PF.edge45, ((u(1) * 0.4) / 0.03) * 0.6, {
      gutter: 0.002
    });
    g.stage("Tile, duct, concrete", "V 41/64 to 64/64.");
    const tc = s.cells("Tile grid", 41, 51, 32, 5);
    const tileM = s.layer(
      "Set wall tiles",
      s.shape("Wall tiles", tc, S.round, { inset: 0.0011, corner: 0.0016, keep: 0.9, pick: 14 }),
      OP.raise,
      0.1,
      0.0018,
      { profile: BV.round, variation: 0.25 },
      [tc, 1]
    );
    s.layer("Cut duct channel", band(g, "Duct channel", 51, 54)[0], OP.cutTo, 0.2, 0.002);
    const duct = s.pipes("Lay duct hose", 51, 54, 1, {
      count: 1,
      radius: 0.47,
      rings: 72,
      floor: 0.0,
      rng: 3
    });
    const wall = s.cells("Concrete pours", 54, 64, 3);
    s.layer(
      "Cut pour joints",
      s.shape("Pour joints", wall, S.rect, { inset: 0.0005 }),
      OP.raise,
      0.05,
      0.003
    );
    s.layer(
      "Drill form ties",
      s.shape("Form tie holes", s.cells("Form tie grid", 54, 64, 12, 2), S.circle, {
        inset: 0.02,
        fill: 0.18
      }),
      OP.cut,
      0.2,
      0.002,
      { profile: BV.round }
    );
    const bare = mix(
      g,
      "Bare concrete strips",
      MATH.max,
      band(g, "Concrete strip", 54, 64),
      band(g, "Sign backing strip", 23, 28)
    );
    s.detail("Rough up the concrete", con, 0.05, bare);
    const sm = masks(g, s, { edge_width: 0.0012, ao_radius: 0.02 });
    g.stage("Decay", "Runs are used here on purpose: this sheet is made for upright walls.");
    const cast = micro(g, "Paint grain", MI.cast, 110, 9),
      foil = micro(g, "Paper crumple", MI.foil, 40, 5);
    const wear = wearMask(g, "Chip the enamel", sm, 0.46, 0.4, 40, 3),
      tear = wearMask(g, "Tear the paper", sm, 0, 0.52, 14, 12, 0.012),
      tear2 = wearMask(g, "Tear old paper", sm, 0, 0.66, 10, 31, 0.012);
    const shutW = wearMask(g, "Scrape the shutter", sm, 0.06, 0.34, 24, 17);
    const grime = grimeMask(g, "Street grime", sm, 0.52, 0.72, 9, 5),
      runs = grimeMask(g, "Rusty runs", sm, 0.46, 0.9, 8, 22, 0.85);
    g.stage("Poster art", "Each poster picks its own colours from its random value.");
    const pal = g.add(
      "Poster paper palette",
      "colorize",
      {
        gradient: grad([
          [0, "#d8328a"],
          [0.2, "#17a3b8"],
          [0.38, "#e6c21f"],
          [0.55, "#eae3d2"],
          [0.72, "#e2582a"],
          [0.88, "#1d2b52"],
          [1, "#6fc04a"]
        ])
      },
      { input: [neu, 1] }
    );
    const pal2 = g.add(
      "Poster ink palette",
      "colorize",
      {
        gradient: grad([
          [0, "#f0e6d0"],
          [0.2, "#22203a"],
          [0.38, "#c22a63"],
          [0.55, "#d13a2c"],
          [0.72, "#20254a"],
          [0.88, "#f2cf2e"],
          [1, "#25203a"]
        ])
      },
      { input: [neu, 1] }
    );
    const palOld = g.add(
      "Faded paper palette",
      "colorize",
      {
        gradient: grad([
          [0, "#a99c86"],
          [0.3, "#8f9c97"],
          [0.6, "#b58f7c"],
          [1, "#a8a27a"]
        ])
      },
      { input: [old, 1] }
    );
    const big1 = toMask(
        g,
        "Big disc",
        s.shape("Poster disc", neu, S.circle, { inset: 0.012, fill: 0.8, keep: 0.5, pick: 21 })
      ),
      big2 = toMask(
        g,
        "Big chevrons",
        s.shape("Poster chevrons", neu, S.chevron, {
          inset: 0.013,
          pitch: 0.03,
          fill: 0.45,
          keep: 0.34,
          pick: 32
        })
      );
    const logo = toMask(
        g,
        "Logo mask",
        glyphs(g, "Poster logo", neu, GL.lattice, {
          line: 0.004,
          inset: 0.02,
          density: 0.4,
          keep: 0.6,
          rng: 41
        })
      ),
      copy = toMask(
        g,
        "Small print mask",
        glyphs(g, "Poster small print", neu, GL.text, {
          line: 0.0009,
          inset: 0.011,
          density: 0.5,
          keep: 0.75,
          rng: 9
        })
      );
    const oldInk = toMask(
      g,
      "Old ink mask",
      glyphs(g, "Old poster print", old, GL.text, {
        line: 0.0022,
        inset: 0.012,
        density: 0.6,
        keep: 0.8,
        rng: 4
      })
    );
    g.stage("Material stack", "Bottom to top: concrete, tile, machines, paper, ink, tubes, dirt.");
    const p = new Paint(
      g,
      "Raw concrete",
      N.concrete,
      { grain_tone: 0.22, grain_rough: 0.12, tint: "#d6d2c8" },
      { grain: con }
    );
    p.weather(sm, { fade: "#c9c5ba", fadeAmount: 0.3, stainAmount: 0.4, scale: 3 }, { grain: con });
    p.coat(
      "Sign backing",
      "#24262b",
      0.4,
      band(g, "Sign backing mask", 23.4, 27.6),
      { thick: 0.4 },
      { worn: wear, grain: cast }
    );
    p.coat(
      "Tile glaze",
      "#b9c9bf",
      0.16,
      tileM,
      { color2: "#5f9a94", two_tone: 0.5, grain_rough: 0.1 },
      { worn: wearMask(g, "Craze the glaze", sm, 0.3, 0.42, 30, 8), grain: cast, vary: [tc, 1] }
    );
    p.coat(
      "Bare sheet steel",
      "#c6c4bf",
      0.4,
      mix(g, "Machines + shutter", MATH.max, acM, shut),
      { metal: 1, grain_rough: 0.4 },
      { grain: cast }
    );
    p.coat(
      "Machine enamel",
      "#b3ab95",
      0.45,
      acM,
      { color2: "#5f6f6c", two_tone: 1, thick: 0.9 },
      { worn: wear, grain: cast, vary: [ac, 1] }
    );
    p.coat("Shutter paint", "#a5305c", 0.5, shut, { thick: 0.9 }, { worn: shutW, grain: cast });
    p.coat(
      "Shutter tag",
      "#2fc3c9",
      0.42,
      mix(
        g,
        "Tag on shutter",
        MATH.mul,
        toMask(
          g,
          "Tag mask",
          glyphs(g, "Spray the tag", s.cells("Tag bays", 33, 39, 6), GL.lattice, {
            line: 0.0045,
            inset: 0.013,
            density: 0.45,
            rng: 17
          })
        ),
        shut
      ),
      { thick: 1 },
      { worn: shutW }
    );
    p.coat("Curb paint", "#d8a81f", 0.55, curb, { thick: 0.9 }, { worn: wear, grain: cast });
    p.coat(
      "Old poster paper",
      "#a99c86",
      0.85,
      oldM,
      { thick: 0.5, grain_tone: 0.12 },
      { worn: tear2, grain: foil, map: palOld }
    );
    p.coat(
      "Old ink",
      "#5c5750",
      0.85,
      mix(g, "Old ink on paper", MATH.mul, oldInk, oldM),
      { opacity: 0.6 },
      { worn: tear2 }
    );
    p.coat(
      "New poster paper",
      "#d8328a",
      0.62,
      newM,
      { thick: 0.9, grain_tone: 0.1 },
      { worn: tear, grain: foil, map: pal }
    );
    const ink = (t, m) =>
      p.coat(
        t,
        "#22203a",
        0.55,
        mix(g, `${t} on paper`, MATH.mul, m, newM),
        {},
        { worn: tear, map: pal2 }
      );
    ink("Disc ink", big1);
    ink("Chevron ink", big2);
    ink("Logo ink", logo);
    ink("Small print", copy);
    const wireCol = g.add(
      "Wire colours",
      "colorize",
      {
        gradient: grad([
          [0, "#2c2c2e"],
          [0.45, "#3a3a3c"],
          [0.6, "#a3271e"],
          [0.75, "#2b5fa8"],
          [0.9, "#c79a24"],
          [1, "#e0dccf"]
        ])
      },
      { input: wires.id }
    );
    p.coat("Wire insulation", "#2f2f30", 0.52, wires.mask, {}, { map: wireCol, grain: cast });
    p.coat(
      "Duct foil",
      "#d8d8d6",
      0.36,
      duct.mask,
      { metal: 1, grain_rough: 0.4 },
      { grain: foil }
    );
    p.coat(
      "Rusty runs",
      "#6b3a1d",
      0.88,
      runs,
      { opacity: 0.55, color2: "#3c2a1c", two_tone: 0 },
      { grain: cast }
    );
    p.coat("Street grime", "#2a251f", 0.86, grime, { opacity: 0.85 }, { grain: cast });
    p.coat("Neon glass", "#e9e4e6", 0.1, toMask(g, "Tube mask", tube));
    g.stage("Light", "Neon tube and machine status lights.");
    const neonCol = g.add(
      "Neon colours",
      "colorize",
      {
        gradient: grad([
          [0, "#ff2f8e"],
          [0.45, "#ff5a3c"],
          [0.55, "#28e0ff"],
          [1, "#8a5bff"]
        ])
      },
      { input: [signCells, 1] }
    );
    const neon = g.add(
      "Switch on the neon",
      "tk_glow",
      { power: 1, spill: 0.012, spill_amount: 0.4, core: 0.6, off: 0.12, color2: "#ff2f8e" },
      { sdf: tube, vary: g.add("All tubes lit", "uniform_greyscale", { color: 0.3 }), map: neonCol }
    );
    const led = g.add(
      "Status lights",
      "tk_glow",
      {
        color: "#5dff7a",
        color2: "#ff4a3c",
        power: 1,
        spill: 0.003,
        spill_amount: 0.25,
        off: 0.45
      },
      {
        sdf: s.shape("Status light spots", s.cells("Status light grid", 21.4, 22.2, 48), S.circle, {
          inset: 0.001,
          fill: 0.36,
          keep: 0.4,
          pick: 7
        }),
        vary: [ac, 1],
        prev: neon
      }
    );
    const { sinks, node } = finish(g, s, sm, p, { micro: cast, microAmount: 0.003, emission: led });
    g.control("Paper damage", [[tear, "chips"]]);
    g.control("Enamel wear", [[wear, "wear"]]);
    g.control("Grime", [[grime, "amount"]]);
    g.control("Rust runs", [[runs, "runs"]]);
    g.control("Poster layout seed", [[neu, "rng"]]);
    g.control("Neon brightness", [[neon, "power"]]);
    g.control("Normal strength", [[node, "strength"]], "1 is physically correct");
    return sinks;
  }
};
