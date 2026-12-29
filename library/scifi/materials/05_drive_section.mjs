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
  hidden
} from "../lib/hard.mjs";
export default {
  name: "drive_section",
  title: "Fusion Drive Section",
  metres: 3,
  strips: [
    ["Heat-tinted titanium nozzle", 0, 14],
    ["Inconel cooling ribs", 14, 19],
    ["Gold foil insulation", 19, 31],
    ["Copper feed lines", 31, 36],
    ["Turbine blades", 36, 42],
    ["45 degree edge trim", 42, 44],
    ["Flange and bolts", 44, 49],
    ["Braided hoses", 49, 53],
    ["Hex injector plate", 53, 64]
  ],
  build(g) {
    const relief = 0.04;
    g.stage(
      "Nozzle petals",
      "V 0/64 to 14/64. The hot end is the bottom edge, so put it at the nozzle lip."
    );
    const s = new Stack(g, relief, 0.4);
    const pc = s.cells("Petal cells", 0, 14, 12);
    s.layer(
      "Shape the petals",
      s.shape("Nozzle petals", pc, S.chamfer, { inset: 0.0012, corner: 0.012 }),
      OP.raise,
      0.14,
      0.004,
      { profile: BV.round }
    );
    s.layer(
      "Press petal stiffeners",
      s.shape("Petal stiffeners", pc, S.round, { inset: 0.017, corner: 0.02 }),
      OP.cut,
      0.1,
      0.006,
      { profile: BV.smooth }
    );
    s.layer(
      "Weld the petal seams",
      s.shape("Petal rivets", pc, S.edgeBolts, { inset: 0.0065, corner: 0.0013, pitch: 0.0137 }),
      OP.raise,
      0.03,
      0.001,
      { profile: BV.round }
    );
    g.stage(
      "Ribs and foil",
      "V 14/64 to 31/64. Machined ribs, then crinkled foil sewn into quilted blankets."
    );
    s.profile("Extrude cooling ribs", 14, 19, PF.fins, 0.42, { count: 7, gutter: 0.0015 });
    s.layer(
      "Tie the ribs",
      s.shape("Rib ties", s.cells("Rib tie bays", 14, 19, 10), S.rect, { inset: 0.045 }),
      OP.raiseTo,
      0.7,
      0.002,
      { offset: 0.038 }
    );
    const fc = s.panels("Blanket layout", 19, 31, {
      cols: 3,
      rows: 1,
      depth: 3,
      chance: 0.6,
      snap: 32,
      smallest: 0.08,
      largest: 0.24,
      rng: 9
    });
    const foilM = s.layer(
      "Puff up the blankets",
      s.shape("Foil blankets", fc, S.round, { inset: 0.0012, corner: 0.008 }),
      OP.raise,
      0.3,
      0.022,
      { profile: BV.round, variation: 0.35 },
      [fc, 1]
    );
    const seam = s.shape("Blanket seams", fc, S.stitches, {
      inset: 0.009,
      corner: 0.0009,
      pitch: 0.006,
      fill: 0.62
    });
    s.layer(
      "Press the seam line",
      s.shape("Seam line", fc, S.round, { inset: 0.009, corner: 0.006 }),
      OP.engrave,
      0.05,
      0.003,
      { line: 0.0018, profile: BV.smooth }
    );
    s.layer("Sew the seams", seam, OP.raise, 0.05, 0.0009, { profile: BV.round });
    const crinkle = micro(g, "Crinkled foil", MI.foil, 44, 6, 1.5),
      crinkle2 = micro(g, "Fine crinkles", MI.foil, 130, 15, 1.4);
    s.detail("Crinkle the foil", crinkle, 0.3, foilM);
    s.detail("Add fine crinkles", crinkle2, 0.09, foilM);
    g.stage("Feed lines and turbine", "V 31/64 to 44/64.");
    s.layer("Cut feed channel", band(g, "Feed channel", 31.2, 35.8)[0], OP.cutTo, 0.08, 0.003);
    const feed = s.pipes("Lay copper feed lines", 31.3, 35.7, 3, {
      count: 3,
      radius: 0.47,
      rings: 10,
      floor: 0.08,
      rng: 11
    });
    s.layer("Cut turbine channel", band(g, "Turbine channel", 36.3, 41.7)[0], OP.cutTo, 0.1, 0.003);
    const blades = s.shape("Turbine blades", s.cells("Turbine bay", 36.3, 41.7, 1), S.bars, {
      inset: 0,
      pitch: 1 / 40,
      fill: 0.62
    });
    s.layer("Raise turbine blades", blades, OP.raise, 0.55, 0.0085, { profile: BV.round });
    const edge = s.profile("Extrude edge trim", 42, 44, PF.edge45, (u(1) * 0.4) / relief, {
      gutter: 0.002
    });
    g.stage("Flange, hoses, injector", "V 44/64 to 64/64.");
    const fl = s.layer(
      "Raise the flange",
      band(g, "Flange", 44, 49, 0.0015)[0],
      OP.raise,
      0.22,
      0.004
    );
    const bolts = s.cells("Flange bolt cells", 44, 49, 20);
    s.layer(
      "Counterbore the bolts",
      s.shape("Counterbores", bolts, S.circle, { fill: 0.72, inset: 0.0045 }),
      OP.cut,
      0.12,
      0.0016
    );
    const boltM = s.layer(
      "Seat hex bolts",
      s.shape("Hex bolts", bolts, S.hex, { fill: 0.56, inset: 0.0045 }),
      OP.raise,
      0.26,
      0.002
    );
    s.layer(
      "Drill hex sockets",
      s.shape("Hex sockets", bolts, S.hex, { fill: 0.28, inset: 0.0045 }),
      OP.cut,
      0.15,
      0.001
    );
    s.layer("Cut hose channel", band(g, "Hose channel", 49.2, 52.8)[0], OP.cutTo, 0.06, 0.003);
    const hose = s.pipes("Lay braided hoses", 49.3, 52.7, 2, {
      count: 2,
      radius: 0.46,
      rings: 120,
      floor: 0.06,
      sag: 0.05,
      rng: 8
    });
    const inj = s.cells("Injector grid", 53, 64, 28, 5, { stagger: 0.5 });
    const injB = s.layer(
      "Raise injector plate",
      band(g, "Injector plate", 53, 64, 0.0015)[0],
      OP.raise,
      0.1,
      0.003
    );
    s.layer(
      "Drill hex cells",
      s.shape("Hex cells", inj, S.hex, { inset: 0.0012, fill: 0.93 }),
      OP.cut,
      0.32,
      0.0028
    );
    const noz = s.shape("Injector posts", inj, S.ring, {
      inset: 0.0012,
      corner: 0.0016,
      fill: 0.42
    });
    const nozM = s.layer("Seat injector posts", noz, OP.raise, 0.26, 0.0014, { profile: BV.round });
    const sm = masks(g, s, { edge_width: 0.0012, ao_radius: 0.022 });
    g.stage(
      "Heat and soot",
      "Heat follows strip position, so the colours land in the order they do on a real nozzle."
    );
    const brushed = micro(g, "Turned grain", MI.brushed, 110, 5),
      cast = micro(g, "Cast grain", MI.cast, 120, 8);
    const cloud = g.add("Uneven heating", "fbm4", {
      scale_x: 12,
      scale_y: 5,
      iterations: 4,
      persistence: 0.5
    });
    const petals = band(g, "Petal strip", 0, 14);
    const local = [petals[0], 2];
    const heat = mix(
      g,
      "Heat on petals",
      MATH.mul,
      mix(
        g,
        "Heat with drift",
        MATH.add,
        mix(g, "Heat ramp", MATH.mul, local, 0.86),
        mix(g, "Heat drift", MATH.mul, cloud, 0.22)
      ),
      petals
    );
    const injHeat = mix(
      g,
      "Injector heat",
      MATH.mul,
      mix(g, "Mottled injector heat", MATH.mul, cloud, 0.75),
      injB
    );
    const soot = grimeMask(g, "Soot in recesses", sm, 0.4, 0.82, 9, 5),
      film = grimeMask(g, "Exhaust film", sm, 0.28, 0.1, 4, 21);
    const wear = wearMask(g, "Chip the coatings", sm, 0.4, 0.2, 50, 6);
    g.stage("Material stack", "Real metals first. Only the edge trim and labels are painted.");
    const p = new Paint(
      g,
      "Inconel",
      N.inconel,
      { grain_rough: 0.35, grain_tone: 0.08 },
      { grain: brushed }
    );
    p.coat(
      "Titanium petals",
      "#cec8c2",
      0.34,
      petals,
      { metal: 1, grain_rough: 0.35, color2: "#b8b2ac", two_tone: 0.6 },
      { grain: brushed, vary: [pc, 1] }
    );
    const tint = p.heat("Heat-tint the titanium", mix(g, "All heat", MATH.max, heat, injHeat), {
      film: 100,
      strength: 0.95
    });
    p.coat(
      "Gold foil",
      "#ffd98f",
      0.2,
      foilM,
      { metal: 1, grain_rough: 0.25, color2: "#f2c27a", two_tone: 0.8 },
      { grain: crinkle2, vary: [fc, 1] }
    );
    p.coat("Seam thread", "#d9cfb4", 0.85, toMask(g, "Thread mask", seam), {}, { grain: cast });
    p.coat(
      "Copper lines",
      "#fbd8b8",
      0.26,
      feed.mask,
      { metal: 1, grain_rough: 0.3 },
      { grain: brushed }
    );
    p.coat(
      "Copper tarnish",
      "#5a3524",
      0.55,
      mix(g, "Tarnish on copper", MATH.mul, film, feed.mask),
      { opacity: 0.8 },
      { grain: cast }
    );
    p.coat(
      "Flange enamel",
      "#30363c",
      0.45,
      hidden(g, "Flange without bolts", fl, boltM),
      { thick: 0.8, grain_rough: 0.25 },
      { worn: wear, grain: cast }
    );
    p.coat("Edge trim yellow", "#c98a14", 0.46, edge, { thick: 0.9 }, { worn: wear, grain: cast });
    p.coat("Brass injector posts", "#f4e4ad", 0.3, nozM, { metal: 1 }, { grain: cast });
    p.coat("Exhaust film", "#4a423a", 0.6, film, { opacity: 0.22 }, { grain: cast });
    p.coat("Packed soot", "#26221f", 0.92, soot, { opacity: 0.85 }, { grain: cast });
    g.stage("Drive glow", "The injector is still lit behind its posts.");
    const glow = g.add(
      "Light the injector",
      "tk_glow",
      {
        color: "#58c8ff",
        color2: "#b06bff",
        power: 0.9,
        spill: 0.002,
        spill_amount: 0.3,
        core: 0.7,
        off: 0.25
      },
      {
        sdf: s.shape("Injector bores", inj, S.circle, { inset: 0.0012, fill: 0.3 }),
        vary: [inj, 1]
      }
    );
    const { sinks, node } = finish(g, s, sm, p, {
      micro: brushed,
      microAmount: 0.002,
      emission: glow
    });
    g.control("Heat", [[tint, "film"]], "Oxide thickness in nm at the lip");
    g.control("Soot", [[soot, "amount"]]);
    g.control("Paint wear", [[wear, "wear"]]);
    g.control("Blanket layout seed", [[fc, "rng"]]);
    g.control("Drive power", [[glow, "power"]]);
    g.control("Normal strength", [[node, "strength"]], "1 is physically correct");
    return sinks;
  }
};
