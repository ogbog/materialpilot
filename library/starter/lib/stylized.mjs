import { grad, hex, BLEND, MATH } from "./graph.mjs";

/**
 * Shared hand-painted finish (painter agent rules: value first, baked top-left light,
 * exaggerated rims, dark cavities). Takes a master HEIGHT and a flat BASE colour and wires
 * albedo, roughness, normal, AO and depth to the material output.
 */
export function paintFinish(g, o) {
  const p = o.prefix ?? "fin";
  g.frame(
    "Masks",
    "Curvature rims, occlusion cavities and an emboss light pass, all from the one HEIGHT."
  );
  g.n(
    `${p}_curv`,
    "smooth_curvature2",
    { param0: 10, param2: o.curvStrength ?? 1.5, param3: o.curvRadius ?? 1 },
    { heightmap: o.height }
  );
  g.remap(`${p}_rim`, `${p}_curv`, o.rimLo ?? 0.55, o.rimHi ?? 0.85);
  g.n(
    `${p}_ao`,
    "occlusion2",
    { param0: 10, param1: o.aoRadius ?? 18, param2: o.aoStrength ?? 1.4 },
    { port0: o.height }
  );
  g.n(
    `${p}_light`,
    "emboss",
    { param0: 10, param1: 135, param2: o.lightAmount ?? 2.5, param3: o.lightWidth ?? 1.5 },
    { port0: o.height }
  );
  g.frame("Albedo", "Painted light over the flat base, rim highlights, then cavity darks.");
  g.n(
    `${p}_shade`,
    "colorize",
    {
      gradient: grad([
        [0, o.shadowColor ?? "#3c3f52"],
        [0.5, "#808080"],
        [1, o.lightColor ?? "#ffe9c2"]
      ])
    },
    { input: `${p}_light` }
  );
  g.n(
    `${p}_lit`,
    "blend",
    { blend_type: BLEND.overlay, amount: o.light ?? 0.85 },
    { foreground: `${p}_shade`, background: o.base }
  );
  g.n(
    `${p}_rimcol`,
    "colorize",
    {
      gradient: grad([
        [0, "#000000"],
        [1, o.rimColor ?? "#d9c29a"]
      ])
    },
    { input: `${p}_rim` }
  );
  g.n(
    `${p}_rimmed`,
    "blend",
    { blend_type: BLEND.screen, amount: o.rimAmount ?? 0.45 },
    { foreground: `${p}_rimcol`, background: `${p}_lit` }
  );
  g.n(
    `${p}_aocol`,
    "colorize",
    {
      gradient: grad([
        [0, o.cavityColor ?? "#3a2f3a"],
        [1, "#ffffff"]
      ])
    },
    { input: `${p}_ao` }
  );
  g.n(
    `${p}_albedo`,
    "blend",
    { blend_type: BLEND.multiply, amount: o.cavity ?? 0.9 },
    { foreground: `${p}_aocol`, background: `${p}_rimmed` }
  );
  let albedo = `${p}_albedo`;
  if (o.post) albedo = o.post(albedo);
  g.frame(
    "PBR",
    "Normal, AO and depth share the HEIGHT; roughness from rims and an optional mask."
  );
  g.n(
    `${p}_normal`,
    "normal_map2",
    { strength: o.normalStrength ?? 1.2, buffer: 1, size: 10 },
    { input: o.height }
  );
  const rough =
    o.roughness ?? g.remap(`${p}_rough`, `${p}_rim`, 0, 1, o.roughHi ?? 0.92, o.roughLo ?? 0.75);
  g.out("albedo", albedo);
  g.out("roughness", rough);
  g.out("normal", `${p}_normal:normal`);
  g.out("ao", `${p}_ao`);
  g.out("depth", o.height);
  if (o.metallic) g.out("metallic", o.metallic);
  g.control("rim_light", "Rim highlight", [[`${p}_rimmed`, "amount"]]);
  g.control("painted_light", "Painted light", [[`${p}_lit`, "amount"]]);
  return { albedo, rim: `${p}_rim`, ao: `${p}_ao` };
}

/** Rounded dome profile from a 0..1 ramp: sqrt(1 - (1 - x)^2). */
export function dome(g, id, src) {
  g.n(`${id}_inv`, "math", { op: MATH.sub, default_in1: 1 }, { in2: src });
  return g.n(id, "math", { op: 19, clamp: true }, { in1: `${id}_inv` });
}
export { grad, hex, BLEND, MATH };
