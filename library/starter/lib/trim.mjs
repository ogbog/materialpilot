import { grad, BLEND, MATH } from "./graph.mjs";
import { dome, paintFinish } from "./stylized.mjs";

/**
 * Trim sheet builder. Strips stack top to bottom (MM 1.8 Trimsheet node, vertical).
 * Each strip function gets (g, id, localV) and returns { height, base, rough, metal? } node refs,
 * authored in full-texture UV so rows line up with strip borders.
 * One Trimsheet node per channel keeps every channel in register.
 */
export function buildTrimsheet(g, strips, finish = {}) {
  g.frame(
    "Strip coordinates",
    "Global V from a 1x1 fill; each strip gets a local 0..1 V for bevels and profiles."
  );
  g.n("uv_fill", "bricks3", {
    pattern: 0,
    repeat: 1,
    rows: 1,
    columns: 1,
    row_offset: 0,
    mortar: 0,
    bevel: 0,
    round: 0,
    corner: 0
  });
  g.n("uv_map", "fill_to_uv2", { mode: 0 }, { in: "uv_fill:brick_fill_1" });
  g.n("uv", "decompose", {}, { i: "uv_map" });
  let y = 0;
  const outs = [];
  strips.forEach((s, i) => {
    g.frame(
      `Strip ${i + 1}: ${s.label}`,
      `${s.label}, V ${y.toFixed(4)}..${(y + s.size).toFixed(4)}`
    );
    const y0 = y;
    let vId;
    const v = () => (vId ??= g.remap(`s${i}_v`, "uv:green_1", y0, y0 + s.size));
    outs.push({ ...s.build(g, `s${i}`, v), size: s.size, label: s.label });
    y += s.size;
  });
  if (Math.abs(y - 1) > 1e-6) throw new Error(`strip sizes sum to ${y}`);
  g.frame("Trim sheet", "One Trimsheet node per channel, identical sizes.");
  const params = { d: 1 };
  outs.forEach((o, i) => (params[`size${i + 1}`] = o.size));
  const sheet = (name, key, fallback) => {
    g.n(name, "trimsheet", params, {}, { genericSize: outs.length });
    outs.forEach((o, i) => g.c(o[key] ?? fallback, name, i));
    g.n(`${name}_d`, "decompose", {}, { i: name });
    return `${name}_d:red_0`;
  };
  g.n("zero", "uniform_greyscale", { color: 0 });
  g.n("rough_default", "uniform_greyscale", { color: 0.85 });
  const height = sheet("ts_height", "height");
  g.n("ts_base", "trimsheet", params, {}, { genericSize: outs.length });
  outs.forEach((o, i) => g.c(o.base, "ts_base", i));
  const rough = sheet("ts_rough", "rough", "rough_default");
  const hasMetal = outs.some((o) => o.metal);
  const metal = hasMetal ? sheet("ts_metal", "metal", "zero") : undefined;
  paintFinish(g, { height, base: "ts_base", roughness: rough, metallic: metal, ...finish });
  return outs.map((o) => ({ label: o.label, size: o.size }));
}

/** Rounded bevel across a strip from its local V (0 at borders, 1 inside). */
export function stripBevel(g, id, v, width = 0.15) {
  if (typeof v === "function") v = v();
  g.n(`${id}_flip`, "math", { op: MATH.sub, default_in1: 1 }, { in2: v });
  g.n(`${id}_min`, "math", { op: MATH.min }, { in1: v, in2: `${id}_flip` });
  g.remap(`${id}_ramp`, `${id}_min`, 0, width);
  return dome(g, `${id}_d`, `${id}_ramp`);
}

export const strips = {
  stoneBlocks:
    ({ rows, cols, palette = ["#5e5b5a", "#7d766c", "#9a8f7c"], seed = 0.1 }) =>
    (g, id) => {
      g.n(`${id}_br`, "bricks3", {
        pattern: 0,
        repeat: 1,
        rows,
        columns: cols,
        row_offset: 0.5,
        mortar: 0.04,
        bevel: 0.12,
        round: 0.08,
        corner: 0.1
      });
      g.n(`${id}_id`, "fill_to_random_grey2", {}, { in: `${id}_br:brick_fill_1` });
      g.n(`${id}_n`, "fbm2", {
        noise: 2,
        scale_x: 16,
        scale_y: 16,
        iterations: 4,
        persistence: 0.55,
        offset: seed
      });
      dome(g, `${id}_dome`, `${id}_br:bricks_pattern_0`);
      g.n(`${id}_nh`, "math", { op: MATH.mul, default_in2: 0.1 }, { in1: `${id}_n` });
      g.n(`${id}_lift`, "math", { op: MATH.mul, default_in2: 0.12 }, { in1: `${id}_id` });
      g.n(`${id}_h1`, "math", { op: MATH.add }, { in1: `${id}_dome`, in2: `${id}_nh` });
      g.n(`${id}_h`, "math", { op: MATH.add, clamp: true }, { in1: `${id}_h1`, in2: `${id}_lift` });
      g.n(
        `${id}_c0`,
        "colorize",
        {
          gradient: grad([
            [0, palette[0]],
            [0.5, palette[1]],
            [1, palette[2]]
          ])
        },
        { input: `${id}_id` }
      );
      g.n(
        `${id}_cn`,
        "colorize",
        {
          gradient: grad([
            [0, "#5a5660"],
            [1, "#b0a088"]
          ])
        },
        { input: `${id}_n` }
      );
      g.n(
        `${id}_c1`,
        "blend",
        { blend_type: BLEND.softlight, amount: 0.6 },
        { foreground: `${id}_cn`, background: `${id}_c0` }
      );
      g.remap(`${id}_mort`, `${id}_br:bricks_pattern_0`, 0.06, 0);
      g.n(
        `${id}_mc`,
        "colorize",
        {
          gradient: grad([
            [0, "#4a3f36"],
            [1, "#6a5c4c"]
          ])
        },
        { input: `${id}_n` }
      );
      g.n(
        `${id}_c`,
        "blend",
        { blend_type: BLEND.normal, amount: 1 },
        { foreground: `${id}_mc`, background: `${id}_c1`, opacity: `${id}_mort` }
      );
      return { height: `${id}_h`, base: `${id}_c` };
    },
  molding:
    ({ palette = ["#6f6a62", "#a09682"] }) =>
    (g, id, v) => {
      const b = stripBevel(g, `${id}_lip`, v, 0.25);
      g.n(`${id}_c`, "math", { op: MATH.sub, default_in2: 0.5 }, { in1: v() });
      g.n(`${id}_a`, "math", { op: MATH.abs }, { in1: `${id}_c` });
      g.remap(`${id}_r`, `${id}_a`, 0.3, 0.0);
      dome(g, `${id}_bull`, `${id}_r`);
      g.n(`${id}_bh`, "math", { op: MATH.mul, default_in2: 0.75 }, { in1: `${id}_bull` });
      g.n(`${id}_lh`, "math", { op: MATH.mul, default_in2: 0.25 }, { in1: b });
      g.n(`${id}_h`, "math", { op: MATH.add, clamp: true }, { in1: `${id}_bh`, in2: `${id}_lh` });
      g.n(`${id}_n`, "fbm2", {
        noise: 2,
        scale_x: 24,
        scale_y: 8,
        iterations: 4,
        persistence: 0.5,
        offset: 0.33
      });
      g.n(
        `${id}_col`,
        "colorize",
        {
          gradient: grad([
            [0, palette[0]],
            [1, palette[1]]
          ])
        },
        { input: `${id}_n` }
      );
      return { height: `${id}_h`, base: `${id}_col` };
    },
  woodBeam:
    ({ palette = ["#4a2c1a", "#7a4e2c", "#a8743f"], boards = 1, globalRows = 8 }) =>
    (g, id, v) => {
      const b = stripBevel(g, `${id}_bev`, v, 0.12);
      g.n(`${id}_g`, "fbm2", {
        noise: 2,
        scale_x: 1,
        scale_y: 32,
        iterations: 5,
        persistence: 0.6,
        offset: 0.52
      });
      g.n(`${id}_gh`, "math", { op: MATH.mul, default_in2: 0.12 }, { in1: `${id}_g` });
      g.n(`${id}_bh`, "math", { op: MATH.mul, default_in2: 0.8 }, { in1: b });
      g.n(`${id}_h`, "math", { op: MATH.add, clamp: true }, { in1: `${id}_bh`, in2: `${id}_gh` });
      g.n(
        `${id}_col`,
        "colorize",
        {
          gradient: grad([
            [0, palette[0]],
            [0.55, palette[1]],
            [1, palette[2]]
          ])
        },
        { input: `${id}_g` }
      );
      return { height: `${id}_h`, base: `${id}_col`, rough: "rough_default" };
    },
  ironStrap:
    ({ rivetRows, rivetCols }) =>
    (g, id, v) => {
      const b = stripBevel(g, `${id}_bev`, v, 0.2);
      g.n(`${id}_dots`, "bricks3", {
        pattern: 0,
        repeat: 1,
        rows: rivetRows,
        columns: rivetCols,
        row_offset: 0,
        mortar: 0.2,
        bevel: 0.25,
        round: 0.5,
        corner: 0
      });
      g.n(
        `${id}_dinv`,
        "math",
        { op: MATH.sub, default_in1: 1 },
        { in2: `${id}_dots:bricks_pattern_0` }
      );
      g.n(`${id}_riv`, "math", { op: 19, clamp: true }, { in1: `${id}_dinv` });
      g.n(`${id}_rh`, "math", { op: MATH.mul, default_in2: 0.35 }, { in1: `${id}_riv` });
      g.n(`${id}_bh`, "math", { op: MATH.mul, default_in2: 0.6 }, { in1: b });
      g.n(`${id}_h`, "math", { op: MATH.add, clamp: true }, { in1: `${id}_bh`, in2: `${id}_rh` });
      g.n(`${id}_n`, "fbm2", {
        noise: 2,
        scale_x: 30,
        scale_y: 6,
        iterations: 4,
        persistence: 0.6,
        offset: 0.77
      });
      g.n(
        `${id}_col`,
        "colorize",
        {
          gradient: grad([
            [0, "#7c7f86"],
            [0.6, "#a3a7ad"],
            [1, "#c4c7cb"]
          ])
        },
        { input: `${id}_n` }
      );
      g.remap(`${id}_r`, `${id}_n`, 0, 1, 0.35, 0.6);
      g.n(`${id}_m`, "uniform_greyscale", { color: 1 });
      return { height: `${id}_h`, base: `${id}_col`, rough: `${id}_r`, metal: `${id}_m` };
    },
  plaster:
    ({ palette = ["#b9ab92", "#d8cbb0"], seed = 0.9 }) =>
    (g, id) => {
      g.n(`${id}_n`, "fbm2", {
        noise: 2,
        scale_x: 6,
        scale_y: 6,
        iterations: 5,
        persistence: 0.55,
        offset: seed
      });
      g.n(`${id}_cr`, "voronoi2", {
        scale_x: 6,
        scale_y: 6,
        stretch_x: 1,
        stretch_y: 1,
        intensity: 1,
        randomness: 1
      });
      g.remap(`${id}_crack`, `${id}_cr:borders_1`, 0.035, 0.005);
      g.remap(`${id}_keep`, `${id}_n`, 0.55, 0.6);
      g.n(`${id}_ck`, "math", { op: MATH.mul }, { in1: `${id}_crack`, in2: `${id}_keep` });
      g.n(`${id}_nh`, "math", { op: MATH.mul, default_in2: 0.25 }, { in1: `${id}_n` });
      g.n(`${id}_h0`, "math", { op: MATH.add, default_in2: 0.45 }, { in1: `${id}_nh` });
      g.n(`${id}_cd`, "math", { op: MATH.mul, default_in2: 0.3 }, { in1: `${id}_ck` });
      g.n(`${id}_h`, "math", { op: MATH.sub, clamp: true }, { in1: `${id}_h0`, in2: `${id}_cd` });
      g.n(
        `${id}_c0`,
        "colorize",
        {
          gradient: grad([
            [0, palette[0]],
            [1, palette[1]]
          ])
        },
        { input: `${id}_n` }
      );
      g.n(
        `${id}_cc`,
        "colorize",
        {
          gradient: grad([
            [0, "#5a4a3a"],
            [1, "#5a4a3a"]
          ])
        },
        { input: `${id}_n` }
      );
      g.n(
        `${id}_c`,
        "blend",
        { blend_type: BLEND.normal, amount: 1 },
        { foreground: `${id}_cc`, background: `${id}_c0`, opacity: `${id}_ck` }
      );
      return { height: `${id}_h`, base: `${id}_c`, rough: "rough_default" };
    }
};
