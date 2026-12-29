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
import { grad } from "../lib/graph.mjs";
export default {
  name: "crew_interior",
  title: "Crew Deck Interior",
  metres: 2.5,
  strips: [
    ["Padded leather", 0, 12],
    ["Polymer wall panels", 12, 26],
    ["Screens and controls", 26, 32],
    ["LED light strip", 32, 34],
    ["Rubber grip", 34, 38],
    ["45 degree aluminium trim", 38, 40],
    ["Acoustic panel", 40, 48],
    ["Handrail", 48, 51],
    ["Walnut veneer", 51, 56],
    ["Clean panel with labels", 56, 64]
  ],
  build(g) {
    const relief = 0.03;
    g.stage(
      "Padded leather",
      "V 0/64 to 12/64. The bevel is as wide as half a pad, which makes a true pillow."
    );
    const s = new Stack(g, relief, 0.4);
    const pad = s.cells("Pad cells", 0, 12, 16, 1);
    const padM = s.layer(
      "Inflate the pads",
      s.shape("Leather pads", pad, S.round, { inset: 0.0006, corner: 0.012 }),
      OP.raise,
      0.42,
      0.03,
      { profile: BV.round }
    );
    s.layer(
      "Tuck the pads",
      s.shape("Tuck lines", s.cells("Tuck cells", 0, 12, 1, 3), S.rect, { inset: 0 }),
      OP.engrave,
      0.13,
      0.009,
      { line: 0.0004, profile: BV.smooth }
    );
    const stitch = s.shape("Pad stitches", pad, S.stitches, {
      inset: 0.0046,
      corner: 0.0008,
      pitch: 0.0052,
      fill: 0.62
    });
    s.layer("Sew double stitches", stitch, OP.raise, 0.045, 0.0008, { profile: BV.round });
    g.stage(
      "Polymer walls",
      "V 12/64 to 26/64. Big soft radii and thin shadow gaps, the opposite of the hull."
    );
    const wall = s.panels("Wall panel layout", 12, 26, {
      cols: 2,
      rows: 1,
      depth: 3,
      chance: 0.6,
      snap: 32,
      smallest: 0.07,
      largest: 0.4,
      rng: 12
    });
    const wallM = s.layer(
      "Raise wall panels",
      s.shape("Wall panels", wall, S.round, { inset: 0.0014, corner: 0.014 }),
      OP.raise,
      0.2,
      0.0045,
      { profile: BV.round }
    );
    const niche = s.layer(
      "Sink soft niches",
      s.shape("Soft niches", wall, S.round, {
        inset: 0.018,
        corner: 0.016,
        keep: 0.4,
        pick: 4,
        min_size: 0.09
      }),
      OP.cut,
      0.14,
      0.009,
      { profile: BV.smooth }
    );
    s.layer(
      "Cut air slots",
      s.shape("Air slots", wall, S.slots, {
        inset: 0.024,
        pitch: 0.0098,
        fill: 0.45,
        keep: 0.3,
        pick: 8,
        min_size: 0.07
      }),
      OP.cut,
      0.2,
      0.0018,
      { profile: BV.round }
    );
    s.layer(
      "Add quarter-turn fasteners",
      s.shape("Fasteners", wall, S.bolts, { inset: 0.0105, corner: 0.0024, keep: 0.75, pick: 5 }),
      OP.cut,
      0.04,
      0.0008
    );
    s.layer(
      "Slot the fasteners",
      s.shape("Fastener slots", wall, S.bolts, {
        inset: 0.0105,
        corner: 0.0009,
        keep: 0.75,
        pick: 5
      }),
      OP.cut,
      0.05,
      0.0006
    );
    g.stage("Controls and light", "V 26/64 to 34/64.");
    const conP = s.layer(
      "Raise console plate",
      band(g, "Console plate", 26, 32, 0.0012)[0],
      OP.raise,
      0.16,
      0.003
    );
    const con = s.panels("Console layout", 26.3, 31.7, {
      cols: 6,
      rows: 1,
      depth: 4,
      chance: 0.6,
      snap: 128,
      smallest: 0.018,
      largest: 0.13,
      rng: 24
    });
    const scr = s.shape("Screens", con, S.round, { inset: 0.0042, corner: 0.004, min_size: 0.05 });
    const scrM = s.layer("Sink the screens", scr, OP.cut, 0.07, 0.0014);
    const keysC = s.cells("Key grid", 26.3, 31.7, 72, 6);
    const keys = g.add(
      "Keys only between screens",
      "sdsmoothboolean",
      { op: 1, k: 0.0001 },
      {
        in2: s.shape("Key caps", keysC, S.round, { inset: 0.0013, corner: 0.0016 }),
        in1: s.shape("Screen blocks", con, S.rect, { inset: -0.002, min_size: 0.05 })
      }
    );
    const keyM = s.layer("Raise the keys", keys, OP.raise, 0.13, 0.0014, { profile: BV.round });
    s.layer("Cut light channel", band(g, "Light channel", 32.2, 33.8)[0], OP.cutTo, 0.3, 0.003);
    const tube = band(g, "Light diffuser", 32.55, 33.45);
    s.layer("Seat light diffuser", tube[0], OP.raise, 0.14, 0.006, { profile: BV.round });
    g.stage("Grip and trim", "V 34/64 to 40/64.");
    const gripB = s.layer(
      "Mould the grip base",
      band(g, "Grip base", 34, 38, 0.001)[0],
      OP.raise,
      0.1,
      0.003
    );
    s.layer(
      "Mould grip ribs",
      s.shape("Grip chevrons", s.cells("Grip bay", 34, 38, 1), S.chevron, {
        inset: 0.003,
        pitch: 1 / 80,
        fill: 0.55
      }),
      OP.raise,
      0.18,
      0.0028,
      { profile: BV.round }
    );
    const trim = s.profile("Extrude aluminium trim", 38, 40, PF.edge45, (u(1) * 0.4) / relief, {
      gutter: 0.002
    });
    g.stage("Acoustic panel, handrail", "V 40/64 to 51/64.");
    const ac = s.layer(
      "Raise acoustic panels",
      s.shape("Acoustic panels", s.cells("Acoustic bays", 40, 48, 4), S.round, {
        inset: 0.0014,
        corner: 0.01
      }),
      OP.raise,
      0.2,
      0.003,
      { profile: BV.round }
    );
    s.layer(
      "Punch the holes",
      s.shape(
        "Acoustic holes",
        s.cells("Hole grid", 40.75, 47.25, 80, 8, { stagger: 0.5 }),
        S.circle,
        { inset: 0.001, fill: 0.62 }
      ),
      OP.cut,
      0.3,
      0.0011
    );
    s.layer(
      "Cut handrail recess",
      band(g, "Handrail recess", 48.1, 50.9)[0],
      OP.cutTo,
      0.12,
      0.006,
      { profile: BV.smooth }
    );
    const rail = s.pipes("Mount the handrail", 48.5, 50.5, 0, {
      count: 1,
      radius: 0.42,
      floor: 0.12
    });
    const brkM = s.layer(
      "Add rail brackets",
      s.shape("Rail brackets", s.cells("Bracket bays", 48, 51, 6), S.circle, {
        inset: 0.002,
        fill: 0.95
      }),
      OP.raiseTo,
      0.46,
      0.005,
      { profile: BV.round }
    );
    g.stage("Veneer and clean panel", "V 51/64 to 64/64.");
    const ven = s.layer(
      "Lay veneer planks",
      s.shape("Veneer planks", s.cells("Veneer bays", 51, 56, 3), S.round, {
        inset: 0.0008,
        corner: 0.002
      }),
      OP.raise,
      0.16,
      0.0022,
      { profile: BV.round }
    );
    const cc = s.cells("Clean panel bays", 56, 64, 2);
    const clean = s.layer(
      "Raise clean panels",
      s.shape("Clean panels", cc, S.round, { inset: 0.0014, corner: 0.018 }),
      OP.raise,
      0.2,
      0.0045,
      { profile: BV.round }
    );
    const sm = masks(g, s, { edge_width: 0.0012, ao_radius: 0.018 });
    g.stage(
      "Use and touch",
      "Interiors do not chip like hulls. Hands polish edges and dust stays in corners."
    );
    const hide = micro(g, "Leather grain", MI.leather, 230, 4),
      cast = micro(g, "Moulded grain", MI.peel, 150, 6),
      brushed = micro(g, "Brushed grain", MI.brushed, 110, 3),
      twill = micro(g, "Woven speaker cloth", MI.twill, 200, 2);
    const polish = wearMask(g, "Rubbed leather", sm, 0.55, 0.35, 20, 5, 0.3),
      wear = wearMask(g, "Scuffed paint", sm, 0.18, 0.06, 50, 7);
    const dust = grimeMask(g, "Dust in corners", sm, 0.36, 0.92, 9, 11),
      touch = grimeMask(g, "Greasy hand marks", sm, 0.4, 0, 7, 19);
    const wood = g.add("Wood figure", "fbm4", {
      scale_x: 2,
      scale_y: 32,
      iterations: 6,
      persistence: 0.62
    });
    const woodCol = g.add(
      "Walnut colours",
      "colorize",
      {
        gradient: grad([
          [0.25, "#3b2417"],
          [0.42, "#5d3a24"],
          [0.55, "#7a5033"],
          [0.72, "#936541"]
        ])
      },
      { input: wood }
    );
    g.stage("Material stack", "Bottom to top.");
    const p = new Paint(
      g,
      "Structural polymer",
      N.polymer,
      { grain_rough: 0.2, rough: 0.08 },
      { grain: cast }
    );
    p.coat(
      "Saddle leather",
      "#5e3320",
      0.5,
      padM,
      { grain_tone: 0.25, grain_rough: 0.3 },
      { grain: hide }
    );
    p.coat(
      "Rubbed highlights",
      "#7f4c2c",
      0.34,
      mix(g, "Rubbed pads", MATH.mul, polish, padM),
      { opacity: 0.55, grain_rough: 0.2 },
      { grain: hide }
    );
    p.coat("Waxed thread", "#e0d2b2", 0.7, toMask(g, "Thread mask", stitch));
    p.coat(
      "Warm white polymer",
      "#d6d1c6",
      0.42,
      wallM,
      { color2: "#aeb5b4", two_tone: 0.8, grain_rough: 0.12, grain_tone: 0.015 },
      { grain: cast, vary: [wall, 1] }
    );
    p.coat(
      "Niche soft-touch",
      "#a8532b",
      0.72,
      niche,
      { color2: "#3d5a63", two_tone: 1 },
      { grain: cast, vary: [wall, 1] }
    );
    p.coat("Console black", "#2c2e31", 0.5, conP, { grain_rough: 0.15 }, { grain: cast });
    p.coat("Key caps", "#8f8c84", 0.55, keyM, { color2: "#b04a2a", two_tone: 0 }, { grain: cast });
    p.coat(
      "Accent keys",
      "#b7502c",
      0.5,
      mix(
        g,
        "Some keys",
        MATH.mul,
        toMask(
          g,
          "Accent key mask",
          s.shape("Accent key pick", keysC, S.rect, { keep: 0.1, pick: 5 })
        ),
        keyM
      )
    );
    p.coat("Screen glass", "#202326", 0.06, scrM);
    p.coat("Light diffuser", "#e3e3df", 0.5, tube);
    p.coat("Grip rubber", "#343434", 0.82, gripB, { grain_rough: 0.15 }, { grain: cast });
    p.coat(
      "Aluminium",
      "#eeeff0",
      0.3,
      mix(g, "Trim + rail", MATH.max, trim, rail.mask),
      { metal: 1, grain_rough: 0.35 },
      { grain: brushed }
    );
    p.coat(
      "Rail bracket enamel",
      "#2f3337",
      0.45,
      hidden(g, "Brackets behind the rail", brkM, rail.mask),
      { thick: 0.5 },
      { worn: wear, grain: cast }
    );
    p.coat("Acoustic felt", "#5f6a6c", 0.92, ac, { grain_tone: 0.3 }, { grain: twill });
    p.coat(
      "Oiled walnut",
      "#7a5033",
      0.42,
      ven,
      { grain_rough: 0.25 },
      { map: woodCol, grain: wood }
    );
    p.coat(
      "Clean panel paint",
      "#c9c6bc",
      0.4,
      clean,
      { color2: "#c9c6bc", grain_rough: 0.12, grain_tone: 0.015 },
      { grain: cast }
    );
    p.coat(
      "Panel stripe",
      "#b7502c",
      0.42,
      mix(g, "Stripe on panels", MATH.mul, band(g, "Accent stripe", 61, 61.8), clean),
      { thick: 0.4 },
      { worn: wear }
    );
    p.coat(
      "Printed labels",
      "#33373b",
      0.5,
      mix(
        g,
        "All labels",
        MATH.max,
        toMask(
          g,
          "Panel label mask",
          glyphs(g, "Print panel labels", s.cells("Label cells", 57.2, 60.4, 8), GL.digits, {
            line: 0.0016,
            inset: 0.012,
            keep: 0.5,
            rng: 5
          })
        ),
        mix(
          g,
          "Small wall labels",
          MATH.mul,
          toMask(
            g,
            "Wall label mask",
            glyphs(g, "Print wall labels", wall, GL.text, {
              line: 0.0008,
              inset: 0.017,
              keep: 0.4,
              density: 0.55,
              rng: 31
            })
          ),
          hidden(g, "Walls without niches", wallM, niche)
        )
      ),
      { thick: 0.3 }
    );
    p.weather(
      sm,
      { fade: "#dcd8cc", fadeAmount: 0.1, stain: "#4a4036", stainAmount: 0.12, scale: 4 },
      { grain: cast }
    );
    p.coat("Hand marks", "#5b5249", 0.3, touch, { opacity: 0.1 });
    p.coat("Corner dust", "#6d655a", 0.92, dust, { opacity: 0.6 }, { grain: cast });
    g.stage("Screens and light", "Same shapes as the model, so nothing glows off its frame.");
    const rows = glyphs(g, "Draw the readouts", s.cells("Readout cells", 26.9, 31.1, 24), GL.text, {
      line: 0.001,
      inset: 0.0035,
      density: 0.5,
      rng: 8
    });
    const chart = glyphs(g, "Draw the plots", s.cells("Plot cells", 26.9, 31.1, 12), GL.circuit, {
      line: 0.0006,
      inset: 0.004,
      density: 0.45,
      keep: 0.45,
      rng: 3
    });
    const inScr = (t, d) =>
      g.add(
        t,
        "sdsmoothboolean",
        { op: 2, k: 0.0001 },
        { in1: d, in2: g.add(`${t} frame`, "sdroundedshape", { r: 0 }, { in: scr }) }
      );
    const back = g.add(
      "Backlight the screens",
      "tk_glow",
      { color: "#0d3a44", color2: "#3a1e0c", power: 0.5, spill: 0.001, spill_amount: 0.1, core: 0 },
      { sdf: scr, vary: [con, 1] }
    );
    const text = g.add(
      "Light the readouts",
      "tk_glow",
      {
        color: "#4fe3d0",
        color2: "#ffae4a",
        power: 0.9,
        spill: 0.0012,
        spill_amount: 0.2,
        core: 0.1
      },
      { sdf: inScr("Readouts on screens", rows), vary: [con, 1], prev: back }
    );
    const plots = g.add(
      "Light the plots",
      "tk_glow",
      {
        color: "#ffd27a",
        color2: "#6fb8ff",
        power: 0.8,
        spill: 0.001,
        spill_amount: 0.15,
        core: 0.1
      },
      { sdf: inScr("Plots on screens", chart), vary: [con, 1], prev: text }
    );
    const led = g.add(
      "Light the strip",
      "tk_glow",
      {
        color: "#ffd9a8",
        color2: "#ffd9a8",
        power: 0.95,
        spill: 0.009,
        spill_amount: 0.35,
        core: 0.6
      },
      { sdf: tube[0], prev: plots }
    );
    const { sinks, node } = finish(g, s, sm, p, {
      micro: cast,
      microAmount: 0.0015,
      emission: led,
      extra: [
        ["Emboss leather grain", hide, 0.012, padM],
        ["Weave the felt", twill, 0.012, ac],
        ["Open wood pores", wood, 0.012, ven]
      ]
    });
    g.control("Leather polish", [[polish, "wear"]]);
    g.control("Dust", [[dust, "amount"]]);
    g.control("Wall layout seed", [[wall, "rng"]]);
    g.control("Console layout seed", [[con, "rng"]]);
    g.control("Light brightness", [[led, "power"]]);
    g.control("Normal strength", [[node, "strength"]], "1 is physically correct");
    return sinks;
  }
};
