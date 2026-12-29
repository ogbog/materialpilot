// Shared building blocks for the hard-surface trims.
export const u = (n) => n / 64; // strip positions are 64ths of the sheet: 64 px at 4K, 1 px at the 64 px mip
export const N = {
  iron: 0,
  steel: 1,
  aluminium: 2,
  titanium: 3,
  copper: 4,
  bronze: 5,
  brass: 6,
  gold: 7,
  inconel: 8,
  rubber: 9,
  ceramic: 10,
  concrete: 11,
  polymer: 12,
  sandstone: 13,
  glass: 14,
  leather: 15
};
export const S = {
  rect: 0,
  round: 1,
  chamfer: 2,
  bolts: 3,
  slots: 4,
  circle: 5,
  hex: 6,
  ring: 7,
  chevron: 8,
  brace: 9,
  bars: 10,
  notched: 11,
  edgeBolts: 12,
  stitches: 13
};
export const OP = { raise: 0, cut: 1, engrave: 2, raiseTo: 3, cutTo: 4 };
export const BV = { chamfer: 0, round: 1, cove: 2, smooth: 3, step: 4 };
export const PF = { half: 0, cove: 1, ogee: 2, edge45: 3, steps: 4, fins: 5, rail: 6 };
export const MI = {
  brushed: 0,
  cast: 1,
  peel: 2,
  twill: 3,
  hammered: 4,
  scratches: 5,
  leather: 6,
  concrete: 7,
  foil: 8,
  bark: 9
};
export const GL = { lattice: 0, circuit: 1, barcode: 2, digits: 3, hazard: 4, text: 5 };

/** Height stack: each call is one modelling step, titled with what it makes. */
export class Stack {
  constructor(g, relief, base = 0.4) {
    this.g = g;
    this.relief = relief;
    this.h = g.add("Zero plane", "uniform_greyscale", { color: base });
  }
  cells(title, y0, y1, cols, rows = 1, more = {}) {
    return this.g.add(title, "tk_strip_cells", { y0: u(y0), y1: u(y1), cols, rows, ...more });
  }
  panels(title, y0, y1, p) {
    return this.g.add(title, "tk_panel_cells", { y0: u(y0), y1: u(y1), ...p });
  }
  shape(title, cells, shape, p = {}) {
    return this.g.add(title, "tk_cell_shape", { shape, ...p }, { cells });
  }
  layer(title, sdf, op, amount, bevel, p = {}, vary) {
    this.h = this.g.add(
      title,
      "tk_sdf_layer",
      { op, amount, bevel, ...p },
      { h: this.h, sdf, vary }
    );
    return [this.h, 1];
  }
  profile(title, y0, y1, profile, amount, p = {}) {
    this.h = this.g.add(
      title,
      "tk_profile",
      { y0: u(y0), y1: u(y1), profile, amount, ...p },
      { h: this.h }
    );
    return [this.h, 1];
  }
  pipes(title, y0, y1, kind, p = {}) {
    const n = this.g.add(
      title,
      "tk_pipes",
      { y0: u(y0), y1: u(y1), kind, relief: this.relief, ...p },
      { h: this.h }
    );
    this.h = n;
    return { mask: [n, 1], id: [n, 2] };
  }
  detail(title, detail, amount, mask, center = 0) {
    this.h = this.g.add(title, "tk_add_detail", { amount, center }, { h: this.h, detail, mask });
  }
}
export const band = (g, title, y0, y1, inset = 0) => [
  g.add(title, "tk_band", { y0: u(y0), y1: u(y1), inset }),
  1
];
export const micro = (g, title, kind, scale, rng = 1, contrast = 1) =>
  g.add(title, "tk_micro", { kind, scale, rng, contrast });
export const MATH = { add: 0, sub: 1, mul: 2, min: 13, max: 14 };
export const mix = (g, title, op, a, b) =>
  g.add(
    title,
    "math",
    { op, ...(typeof b === "number" ? { default_in2: b } : {}) },
    { in1: a, ...(typeof b === "number" ? {} : { in2: b }) }
  );
/** Keeps the parts of mask a that b does not cover. */
export const hidden = (g, title, a, b) => mix(g, title, MATH.sub, a, b);
export const buffer = (g, title, src, f32 = false) =>
  g.add(title, "buffer", { size: 12, f32 }, { in: src });
export const toMask = (g, title, sdf) =>
  g.add(title, "sdshow", { base: 0.5, bevel: 0.0005 }, { in: sdf });
export const glyphs = (g, title, cells, style, p) => [
  g.add(title, "tk_glyphs", { style, ...p }, { cells }),
  0
];
export const wearMask = (g, title, sm, wear, chips, scale = 56, rng = 5, soft = 0.02, bias) =>
  g.add(title, "tk_edge_wear", { wear, chips, scale, soft, rng }, { masks: sm.m, bias });
export const grimeMask = (g, title, sm, amount, cavity, scale = 10, rng = 6, runs = 0) =>
  g.add(title, "tk_grime", { amount, cavity, scale, rng, runs }, { masks: sm.m });

/** Material stack: albedo and packed rough/metal/coat always move together. */
export class Paint {
  constructor(g, title, preset, p = {}, wires = {}) {
    this.g = g;
    const n = g.add(title, "tk_substrate", { preset, ...p }, wires);
    this.alb = [n, 0];
    this.rmh = [n, 1];
  }
  coat(title, color, rough, mask, p = {}, wires = {}) {
    const n = this.g.add(
      title,
      "tk_coat",
      { color, color2: p.color2 ?? color, rough, ...p },
      { alb: this.alb, rmh: this.rmh, mask, ...wires }
    );
    this.alb = [n, 0];
    this.rmh = [n, 1];
    return [n, 2];
  }
  /** Large, quiet value shifts: bleached areas and old stains. They stop big flat strips from looking filled. */
  weather(
    sm,
    {
      fade = "#ffffff",
      stain = "#3a342c",
      fadeAmount = 0.16,
      stainAmount = 0.22,
      scale = 4,
      rng = 40
    } = {},
    wires = {}
  ) {
    this.coat(
      "Bleached areas",
      fade,
      0.62,
      grimeMask(this.g, "Where it bleached", sm, 0.3, 0, scale, rng),
      { opacity: fadeAmount * 1.15, paint_only: 1 },
      wires
    );
    this.coat(
      "Old stains",
      stain,
      0.5,
      grimeMask(this.g, "Where it stained", sm, 0.28, 0.1, scale * 3, rng + 7),
      { opacity: stainAmount * 1.35, paint_only: 1 },
      wires
    );
  }
  heat(title, heat, p = {}) {
    const n = this.g.add(title, "tk_heat_tint", p, { alb: this.alb, rmh: this.rmh, heat });
    this.alb = [n, 0];
    this.rmh = [n, 1];
    return n;
  }
}
export function masks(g, stack, p = {}) {
  g.stage(
    "Surface analysis",
    "The height is cached at 32 bits, then read once for edges, cavities and occlusion."
  );
  const h = buffer(g, "Cached model height", stack.h, true);
  const m = g.add(
    "Find edges, cavities and AO",
    "tk_surface_masks",
    { relief: stack.relief, ...p },
    { h }
  );
  return { h, m: buffer(g, "Cached masks", m), analysis: m };
}
/** Adds coat thickness and grain to the height, then outputs one wire per channel. */
export function finish(
  g,
  stack,
  sm,
  paint,
  { micro: grain, microAmount = 0.004, coat = 0.03, emission, mask, extra = [] } = {}
) {
  g.stage(
    "Output",
    "Coat thickness and grain go back into the height, so chipped paint has a real edge in the normal map."
  );
  const rm = buffer(g, "Cached rough, metal, coat", paint.rmh);
  const thick = g.add("Read coat thickness", "decompose", {}, { i: rm });
  const s = Object.assign(Object.create(Stack.prototype), { g, h: sm.h, relief: stack.relief });
  s.detail("Add paint thickness", [thick, 2], coat, undefined, 1);
  if (grain) s.detail("Add surface grain", grain, microAmount, mask);
  for (const [title, detail, amount, m, center] of extra)
    s.detail(title, detail, amount, m, center);
  const h = buffer(g, "Cached final height", s.h, true);
  const f = g.add(
    "PBR finish",
    "tk_finish",
    { relief: stack.relief, res: 12 },
    { alb: paint.alb, rmh: rm, h, masks: sm.m }
  );
  return {
    sinks: {
      albedo_tex: [f, 0],
      metallic_tex: [f, 1],
      roughness_tex: [f, 2],
      normal_tex: [f, 3],
      ao_tex: [f, 4],
      depth_tex: [f, 5],
      ...(emission ? { emission_tex: emission } : {})
    },
    node: f
  };
}
