import {
  N,
  S,
  OP,
  BV,
  MI,
  GL,
  MATH,
  Stack,
  Paint,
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
  name: "universal_machinery",
  title: "Universal Machinery",
  metres: 4,
  strips: [["Tiles in U and V. Box-map it, or drop UVs on it afterwards.", 0, 64]],
  build(g) {
    g.stage(
      "Deep machinery",
      "The lowest layer. It tiles both ways and only shows through gaps in the armour above."
    );
    const s = new Stack(g, 0.045, 0.16);
    const fine = s.panels("Machinery layout", 0, 64, {
      cols: 6,
      rows: 6,
      depth: 6,
      chance: 0.6,
      snap: 256,
      smallest: 0.013,
      largest: 0.09,
      rng: 8
    });
    s.layer(
      "Raise machinery blocks",
      s.shape("Machinery blocks", fine, S.notched, { inset: 0.0012, corner: 0.003, fill: 0.5 }),
      OP.raise,
      0.24,
      0.003,
      { variation: 0.9 },
      [fine, 1]
    );
    s.layer(
      "Stack second tier",
      s.shape("Second tier", fine, S.chamfer, { inset: 0.007, corner: 0.003, keep: 0.45, pick: 4 }),
      OP.raise,
      0.08,
      0.002
    );
    s.layer(
      "Cut cooling slots",
      s.shape("Cooling slots", fine, S.slots, {
        inset: 0.006,
        pitch: 0.006,
        fill: 0.5,
        keep: 0.4,
        pick: 9
      }),
      OP.cut,
      0.09,
      0.0012
    );
    s.layer(
      "Add round ports",
      s.shape("Round ports", fine, S.ring, {
        inset: 0.004,
        corner: 0.0016,
        fill: 0.62,
        keep: 0.28,
        pick: 13
      }),
      OP.raise,
      0.07,
      0.0014,
      { profile: BV.round }
    );
    s.layer(
      "Add machinery bolts",
      s.shape("Machinery bolts", fine, S.bolts, {
        inset: 0.0048,
        corner: 0.0014,
        keep: 0.6,
        pick: 17
      }),
      OP.raise,
      0.03,
      0.001,
      { profile: BV.round }
    );
    g.stage(
      "Pipe runs",
      "Laid before the armour, so plates cover them and they reappear on the other side."
    );
    const a = s.pipes("Lay main pipes", 11, 15, 3, {
      count: 3,
      radius: 0.46,
      rings: 12,
      floor: 0.3,
      rng: 2
    });
    const b = s.pipes("Lay hoses", 34, 39, 1, {
      count: 4,
      radius: 0.42,
      sag: 0.35,
      rings: 220,
      floor: 0.28,
      rng: 5
    });
    const c = s.pipes("Lay braided cable", 52, 54.5, 2, {
      count: 3,
      radius: 0.48,
      sag: 0.12,
      rings: 160,
      floor: 0.3,
      rng: 9
    });
    g.stage(
      "Armour plates",
      "Two tiers of plates with different seeds give big, medium and small shapes."
    );
    const big = s.panels("Armour layout", 0, 64, {
      cols: 2,
      rows: 2,
      depth: 5,
      chance: 0.75,
      snap: 64,
      smallest: 0.06,
      largest: 0.28,
      rng: 27
    });
    const plate = s.layer(
      "Bolt on armour",
      s.shape("Armour plates", big, S.notched, {
        inset: 0.0025,
        corner: 0.009,
        fill: 0.55,
        keep: 0.68,
        pick: 3
      }),
      OP.raiseTo,
      0.62,
      0.004,
      { variation: 0.1 },
      [big, 1]
    );
    s.layer(
      "Engrave plate border",
      s.shape("Plate border", big, S.chamfer, { inset: 0.013, corner: 0.008, keep: 0.68, pick: 3 }),
      OP.engrave,
      0.03,
      0.001,
      { line: 0.0012 }
    );
    const hatch = s.layer(
      "Raise hatches",
      s.shape("Hatches", big, S.round, {
        inset: 0.026,
        corner: 0.012,
        keep: 0.4,
        pick: 3,
        min_size: 0.075
      }),
      OP.raise,
      0.06,
      0.0028
    );
    s.layer(
      "Cut armour vents",
      s.shape("Armour vents", big, S.slots, {
        inset: 0.036,
        pitch: 0.013,
        fill: 0.55,
        keep: 0.24,
        pick: 3,
        min_size: 0.09
      }),
      OP.cut,
      0.16,
      0.003
    );
    s.layer(
      "Add plate bolts",
      s.shape("Plate bolts", big, S.edgeBolts, {
        inset: 0.0078,
        corner: 0.0021,
        pitch: 0.03,
        keep: 0.68,
        pick: 3
      }),
      OP.raise,
      0.035,
      0.0012,
      { profile: BV.round }
    );
    s.layer(
      "Slot the bolts",
      s.shape("Bolt sockets", big, S.edgeBolts, {
        inset: 0.0078,
        corner: 0.0009,
        pitch: 0.03,
        keep: 0.68,
        pick: 3
      }),
      OP.cut,
      0.03,
      0.0006
    );
    const sm = masks(g, s, { edge_width: 0.0014, ao_radius: 0.03, ao_strength: 1.1 });
    g.stage("Wear and dirt", "All masks come from the model.");
    const cast = micro(g, "Cast grain", MI.cast, 96, 3),
      brushed = micro(g, "Brushed grain", MI.brushed, 96, 7),
      scr = micro(g, "Scratches", MI.scratches, 40, 2);
    const wear = wearMask(
      g,
      "Chip the paint",
      sm,
      0.42,
      0.24,
      52,
      5,
      0.02,
      mix(g, "Scratches add wear", MATH.add, mix(g, "Soften scratches", MATH.mul, scr, 0.35), 0.45)
    );
    const grime = grimeMask(g, "Settle grime", sm, 0.46, 0.85, 12, 3),
      film = grimeMask(g, "Oil film", sm, 0.27, 0.2, 5, 14);
    g.stage(
      "Material stack",
      "Kept neutral so one tint per asset turns it into a tank, a plane or a building."
    );
    const p = new Paint(
      g,
      "Bare steel",
      N.steel,
      { grain_rough: 0.35, panel_tone: 0.06 },
      { grain: brushed, vary: [fine, 1] }
    );
    p.coat(
      "Dark machine paint",
      "#43484c",
      0.5,
      toMask(
        g,
        "Painted block mask",
        s.shape("Painted blocks", fine, S.rect, { inset: 0, keep: 0.72, pick: 40 })
      ),
      { color2: "#6a5f4c", two_tone: 0.7, thick: 0.5 },
      { worn: wear, grain: cast, vary: [fine, 1] }
    );
    p.coat(
      "Hose rubber",
      "#383838",
      0.78,
      hidden(g, "Hoses not under plates", b.mask, plate),
      {},
      { grain: cast }
    );
    p.coat(
      "Copper pipe",
      "#f0c8a4",
      0.34,
      hidden(g, "Pipes not under plates", a.mask, plate),
      { metal: 1, grain_rough: 0.3 },
      { grain: brushed }
    );
    p.coat(
      "Cable sleeve",
      "#8a3b22",
      0.7,
      hidden(g, "Cable not under plates", c.mask, plate),
      {},
      { grain: cast }
    );
    p.coat(
      "Armour primer",
      "#6e5a48",
      0.68,
      plate,
      { thick: 0.35 },
      { worn: wearMask(g, "Chip the primer less", sm, 0.3, 0.14, 52, 5), grain: cast }
    );
    p.coat(
      "Armour paint",
      "#8d918c",
      0.46,
      plate,
      { color2: "#737c80", two_tone: 0.8, thick: 0.9, grain_rough: 0.25, grain_tone: 0.08 },
      { worn: wear, grain: cast, vary: [big, 1] }
    );
    p.weather(
      sm,
      { fade: "#b9bdb4", fadeAmount: 0.24, stainAmount: 0.34, scale: 3 },
      { grain: cast }
    );
    p.coat(
      "Hatch accent",
      "#b5662b",
      0.44,
      hatch,
      { color2: "#8d918c", two_tone: 1, thick: 1 },
      { worn: wear, grain: cast, vary: [big, 1] }
    );
    p.coat(
      "Stencils",
      "#dcd6c6",
      0.5,
      mix(
        g,
        "Stencils on armour",
        MATH.mul,
        toMask(
          g,
          "Stencil mask",
          glyphs(g, "Stencil serials", big, GL.digits, {
            line: 0.0016,
            inset: 0.02,
            keep: 0.45,
            rng: 12
          })
        ),
        hidden(g, "Plates without hatches", plate, hatch)
      ),
      { thick: 1 },
      { worn: wear }
    );
    p.coat("Oil film", "#4a4238", 0.4, film, { opacity: 0.3 }, { grain: cast });
    p.coat("Packed grime", "#30281f", 0.88, grime, { opacity: 0.85 }, { grain: cast });
    const { sinks, node } = finish(g, s, sm, p, { micro: cast, microAmount: 0.0035 });
    g.control("Paint wear", [[wear, "wear"]]);
    g.control("Paint chips", [[wear, "chips"]]);
    g.control("Grime", [[grime, "amount"]]);
    g.control("Armour layout seed", [[big, "rng"]]);
    g.control("Machinery layout seed", [[fine, "rng"]]);
    g.control("Normal strength", [[node, "strength"]], "1 is physically correct");
    return sinks;
  }
};
