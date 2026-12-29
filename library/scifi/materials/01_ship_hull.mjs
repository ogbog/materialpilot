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
  name: "ship_hull",
  title: "Long-Haul Ship Hull",
  metres: 4,
  strips: [
    ["Hull plating", 0, 18],
    ["Service greebles", 18, 26],
    ["Lit windows", 26, 30],
    ["Exposed conduits", 30, 34],
    ["Louvres", 34, 37],
    ["45 degree edge trim", 37, 39],
    ["Fine edge trim", 39, 40],
    ["Markings", 40, 44],
    ["Thermal tiles", 44, 52],
    ["Bumper rail", 52, 55],
    ["Seam", 55, 56],
    ["Clean plate", 56, 64]
  ],
  build(g) {
    const relief = 0.03;
    g.stage("Hull plating", "V 0/64 to 18/64. Large painted plates for fuselage and wings.");
    const s = new Stack(g, relief);
    const hull = s.panels("Hull plate layout", 0, 18, {
      cols: 2,
      rows: 1,
      depth: 6,
      chance: 0.86,
      snap: 64,
      smallest: 0.04,
      largest: 0.17,
      rng: 14
    });
    const plates = s.layer(
      "Raise hull plates",
      s.shape("Hull plates", hull, S.chamfer, { inset: 0.0011, corner: 0.006 }),
      OP.raise,
      0.1,
      0.0016,
      { variation: 0.3 },
      [hull, 1]
    );
    s.layer(
      "Engrave access hatches",
      s.shape("Access hatches", hull, S.round, {
        inset: 0.013,
        corner: 0.009,
        keep: 0.42,
        min_size: 0.05,
        pick: 5
      }),
      OP.engrave,
      0.05,
      0.0008,
      { line: 0.0011 }
    );
    s.layer(
      "Cut hull vents",
      s.shape("Hull vents", hull, S.slots, {
        inset: 0.014,
        pitch: 0.0105,
        fill: 0.55,
        keep: 0.2,
        min_size: 0.045,
        pick: 9
      }),
      OP.cut,
      0.13,
      0.0014,
      { profile: BV.round }
    );
    s.layer(
      "Sink plate screws",
      s.shape("Plate screws", hull, S.edgeBolts, {
        inset: 0.0056,
        corner: 0.0015,
        pitch: 0.031,
        keep: 0.7,
        min_size: 0.035,
        pick: 2
      }),
      OP.engrave,
      0.035,
      0.0006,
      { line: 0.0004 }
    );
    g.stage(
      "Service greebles",
      "V 18/64 to 26/64. Dense bare-metal machinery for trenches and gaps."
    );
    const serv = s.panels("Greeble layout", 18, 26, {
      cols: 5,
      rows: 1,
      depth: 7,
      chance: 0.55,
      snap: 256,
      smallest: 0.013,
      largest: 0.07,
      rng: 33
    });
    s.layer(
      "Raise greeble blocks",
      s.shape("Greeble blocks", serv, S.notched, { inset: 0.0012, corner: 0.0026, fill: 0.5 }),
      OP.raise,
      0.42,
      0.003,
      { variation: 0.85 },
      [serv, 1]
    );
    s.layer(
      "Stack second tier",
      s.shape("Second tier", serv, S.chamfer, { inset: 0.006, corner: 0.003, keep: 0.5, pick: 21 }),
      OP.raise,
      0.12,
      0.002
    );
    s.layer(
      "Cut greeble slots",
      s.shape("Greeble slots", serv, S.slots, {
        inset: 0.0055,
        pitch: 0.0055,
        fill: 0.5,
        keep: 0.42,
        pick: 27
      }),
      OP.cut,
      0.11,
      0.001
    );
    s.layer(
      "Add greeble bolts",
      s.shape("Greeble bolts", serv, S.bolts, {
        inset: 0.0044,
        corner: 0.0013,
        keep: 0.6,
        pick: 23
      }),
      OP.raise,
      0.04,
      0.0009,
      { profile: BV.round }
    );
    g.stage(
      "Windows and conduits",
      "V 26/64 to 34/64. Lit cabin windows, then pipes in a recessed channel."
    );
    const winPlate = s.layer(
      "Raise window frame",
      s.shape("Window frame", s.cells("Window bays", 26, 30, 8), S.chamfer, {
        inset: 0.0011,
        corner: 0.008
      }),
      OP.raise,
      0.1,
      0.0016
    );
    const winCells = s.cells("Window grid", 26.7, 29.3, 32);
    const win = s.shape("Windows", winCells, S.round, { inset: 0.0052, corner: 0.0085 });
    s.layer("Bevel window surrounds", win, OP.raise, 0.06, 0.0015, { offset: 0.0028 });
    const glass = s.layer("Cut window glass", win, OP.cutTo, 0.36, 0.0014);
    s.layer(
      "Cut conduit channel",
      band(g, "Conduit channel", 30.1, 33.9)[0],
      OP.cutTo,
      0.02,
      0.002
    );
    s.pipes("Lay coolant pipes", 30.2, 33.8, 3, {
      count: 4,
      radius: 0.46,
      rings: 16,
      floor: 0.04,
      rng: 4
    });
    g.stage(
      "Louvres and edge trims",
      "V 34/64 to 40/64. Edge strips are true 45 degree slopes for bevelled mesh edges."
    );
    s.profile("Extrude louvres", 34, 37, PF.fins, 0.34, { count: 4, gutter: 0.0015 });
    s.layer(
      "Block louvre ribs",
      s.shape("Louvre ribs", s.cells("Louvre rib bays", 34, 37, 16), S.rect, { inset: 0.02 }),
      OP.raiseTo,
      0.5,
      0.002,
      { offset: -0.0005 }
    );
    const edgeA = s.profile("Extrude wide edge trim", 37, 39, PF.edge45, (u(1) * 0.4) / relief, {
      gutter: 0.002
    });
    s.profile("Extrude fine edge trim", 39, 40, PF.edge45, (u(0.5) * 0.4) / relief, {
      gutter: 0.002
    });
    g.stage(
      "Markings and thermal tiles",
      "V 40/64 to 52/64. Flat decal strip, then black ceramic heat shield."
    );
    const markCells = s.cells("Marking bays", 40, 44, 4);
    const markPlate = s.layer(
      "Raise marking plate",
      s.shape("Marking plate", markCells, S.chamfer, { inset: 0.0011, corner: 0.004 }),
      OP.raise,
      0.1,
      0.0016
    );
    const tileCells = s.cells("Heat tile grid", 44, 52, 24, 3, { stagger: 0.5 });
    const tiles = s.layer(
      "Raise heat tiles",
      s.shape("Heat tiles", tileCells, S.round, { inset: 0.0009, corner: 0.003 }),
      OP.raise,
      0.16,
      0.0022,
      { profile: BV.round, variation: 0.14 },
      [tileCells, 1]
    );
    g.stage(
      "Rails and clean plate",
      "V 52/64 to 64/64. Bumper rail, seam and a calm plate for large flat areas."
    );
    const rail = s.profile("Extrude bumper rail", 52, 55, PF.half, 0.5, { gutter: 0.002 });
    s.layer(
      "Clamp bumper rail",
      s.shape("Rail clamps", s.cells("Rail clamp bays", 52, 55, 12), S.rect, { inset: 0.02 }),
      OP.raise,
      0.07,
      0.0015,
      { offset: 0.002 }
    );
    s.profile("Cut seam", 55, 56, PF.half, -0.22, { gutter: 0.004 });
    const cleanCells = s.cells("Clean plate bays", 56, 64, 2);
    const clean = s.layer(
      "Raise clean plate",
      s.shape("Clean plates", cleanCells, S.chamfer, { inset: 0.0011, corner: 0.01 }),
      OP.raise,
      0.1,
      0.0016
    );
    s.layer(
      "Sink clean plate screws",
      s.shape("Clean plate screws", cleanCells, S.edgeBolts, {
        inset: 0.007,
        corner: 0.0017,
        pitch: 0.0415
      }),
      OP.engrave,
      0.035,
      0.0006,
      { line: 0.0004 }
    );

    const sm = masks(g, s, { edge_width: 0.0011, ao_radius: 0.018 });

    g.stage(
      "Wear and dirt",
      "Every mask comes from the model itself, so damage always lands on real edges."
    );
    const brushed = micro(g, "Brushed grain", MI.brushed, 96, 3);
    const cast = micro(g, "Fine cast grain", MI.cast, 128, 8);
    const wear = wearMask(g, "Chip the hull paint", sm, 0.34, 0.2);
    const wearPrimer = wearMask(g, "Chip the primer less", sm, 0.2, 0.12);
    const wearMark = wearMask(g, "Chip the markings", sm, 0.45, 0.34, 72, 9);
    const grime = grimeMask(g, "Settle grime in cavities", sm, 0.42, 0.88);
    const soot = grimeMask(g, "Smoke film", sm, 0.27, 0.15, 4, 16);

    g.stage("Paint zones", "Which strips carry which coat.");
    let painted = mix(g, "Plates + windows", MATH.max, plates, winPlate);
    painted = mix(g, "+ marking plate", MATH.max, painted, markPlate);
    painted = mix(g, "+ clean plate", MATH.max, painted, clean);
    painted = mix(g, "+ wide edge trim", MATH.max, painted, edgeA);
    const stripe = mix(
      g,
      "Stripe on plates only",
      MATH.mul,
      band(g, "Racing stripe", 3, 5.2),
      plates
    );
    const digits = toMask(
      g,
      "Registry mask",
      glyphs(g, "Stencil the registry", markCells, GL.digits, {
        line: 0.0024,
        inset: 0.011,
        keep: 0.6,
        rng: 3
      })
    );
    const hazard = toMask(
      g,
      "Hazard mask",
      glyphs(g, "Mask the hazard tape", s.cells("Hazard bays", 40, 44, 4), GL.hazard, {
        line: 0.0032,
        inset: 0.009,
        rng: 4,
        keep: 0.45
      })
    );
    const text = mix(
      g,
      "Lettering on plates",
      MATH.mul,
      toMask(
        g,
        "Small text mask",
        glyphs(g, "Letter the hatches", hull, GL.text, {
          line: 0.00062,
          inset: 0.015,
          keep: 0.22,
          density: 0.62,
          rng: 5
        })
      ),
      plates
    );

    g.stage(
      "Material stack",
      "Bottom to top: bare aluminium, primer, hull paint, markings, tiles, glass, dirt."
    );
    const p = new Paint(
      g,
      "Bare aluminium",
      N.aluminium,
      { grain_rough: 0.3, grain_tone: 0.05, rough: 0.02, tint: "#dfe2e6" },
      { grain: brushed, vary: [serv, 1] }
    );
    p.coat(
      "Grey primer",
      "#6f746c",
      0.62,
      painted,
      { thick: 0.35 },
      { worn: wearPrimer, grain: cast }
    );
    p.coat(
      "Hull paint",
      "#d9d5c8",
      0.42,
      painted,
      { color2: "#9aa3a8", two_tone: 0.85, thick: 0.8, grain_rough: 0.3, grain_tone: 0.08 },
      { worn: wear, grain: cast, vary: [hull, 1] }
    );
    p.coat(
      "Odd replacement plates",
      "#7e8a86",
      0.55,
      mix(
        g,
        "Replaced plates",
        MATH.mul,
        toMask(
          g,
          "Replacement mask",
          s.shape("Replacement plates", hull, S.rect, { keep: 0.12, pick: 44 })
        ),
        plates
      ),
      { color2: "#a8773f", two_tone: 0.8, thick: 0.8, grain_rough: 0.3 },
      { worn: wear, grain: cast, vary: [hull, 1] }
    );
    p.coat(
      "Anodised greebles",
      "#3f464d",
      0.42,
      toMask(
        g,
        "Painted greeble mask",
        s.shape("Painted greebles", serv, S.rect, { keep: 0.6, pick: 61 })
      ),
      { color2: "#6b5a3e", two_tone: 0.8, thick: 0.5, grain_rough: 0.3 },
      { worn: wear, grain: cast, vary: [serv, 1] }
    );
    p.weather(sm, { fade: "#e9e6da", fadeAmount: 0.22, stainAmount: 0.26 }, { grain: cast });
    p.coat(
      "Racing stripe paint",
      "#c2401f",
      0.38,
      stripe,
      { thick: 1 },
      { worn: wearMark, grain: cast }
    );
    p.coat(
      "Registry paint",
      "#2b2f36",
      0.45,
      digits,
      { thick: 1 },
      { worn: wearMark, grain: cast }
    );
    p.coat("Hazard yellow", "#d99a1c", 0.45, hazard, { thick: 1 }, { worn: wearMark, grain: cast });
    p.coat("Hatch lettering", "#3a3f47", 0.5, text, { thick: 0.9 }, { worn: wearMark });
    p.coat(
      "Heat tile ceramic",
      "#33363a",
      0.74,
      tiles,
      { color2: "#4a4a48", two_tone: 0.7, grain_rough: 0.25 },
      { grain: cast, vary: [tileCells, 1] }
    );
    p.coat("Rail rubber", "#353535", 0.8, rail, {}, { grain: cast });
    p.coat("Window glass", "#202428", 0.08, glass);
    p.coat("Smoke film", "#4c453d", 0.7, soot, { opacity: 0.34 }, { grain: cast });
    p.coat("Packed grime", "#33291f", 0.86, grime, { opacity: 0.8 }, { grain: cast });

    g.stage(
      "Lights",
      "Emission reads the same window shape as the height, so glow and frame always line up."
    );
    const glow = g.add(
      "Light the cabins",
      "tk_glow",
      {
        color: "#ffb765",
        color2: "#9fd0ff",
        off: 0.28,
        power: 0.95,
        spill: 0.003,
        spill_amount: 0.12,
        core: 0.25
      },
      { sdf: g.add("Inset the glow", "sdroundedshape", { r: 0 }, { in: win }), vary: [winCells, 1] }
    );
    const { sinks, node } = finish(g, s, sm, p, {
      micro: cast,
      microAmount: 0.0035,
      emission: glow
    });
    g.control("Paint wear", [[wear, "wear"]], "How far bare metal shows on edges");
    g.control("Paint chips", [[wear, "chips"]], "Flaked patches");
    g.control("Grime", [[grime, "amount"]], "Dirt in cavities");
    g.control("Hull layout seed", [[hull, "rng"]], "New plate arrangement");
    g.control("Unlit windows", [[glow, "off"]], "Fraction of dark windows");
    g.control("Normal strength", [[node, "strength"]], "1 is physically correct");
    return sinks;
  }
};
