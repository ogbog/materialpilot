import { glsl, f, i, en, col, inp, out } from "./common.mjs";
const NOISE = f("rng", "Seed", 1, 0, 100, "Random seed.", 1);
const RELIEF = f(
  "relief",
  "Relief",
  0.04,
  0.001,
  0.5,
  "Real depth of the full 0..1 height range as a fraction of the sheet width. Use one value for the whole material.",
  0.001
);
const MASKS = inp("masks", "rgba", "vec4(0.0, 0.0, 1.0, 0.5)", "Buffered output of Surface Masks.");
const ALB = inp("alb", "rgb", "vec3(0.5)", "Base colour so far.");
const RMH = inp(
  "rmh",
  "rgb",
  "vec3(0.5, 0.0, 0.0)",
  "Roughness, metallic and coat thickness so far, packed in RGB."
);
// Measured reflectance, sRGB 0-255. Sources: Filament material chart; Adobe PBR Guide ranges. Steel, Inconel, bronze and dielectric composites are estimates inside those ranges.
const PRESETS = [
  ["Iron", 192, 189, 186, 1, 0.42],
  ["Steel", 200, 198, 194, 1, 0.32],
  ["Aluminium", 243, 244, 245, 1, 0.35],
  ["Titanium", 206, 200, 194, 1, 0.38],
  ["Copper", 251, 216, 184, 1, 0.3],
  ["Bronze", 236, 204, 158, 1, 0.38],
  ["Brass", 244, 228, 173, 1, 0.28],
  ["Gold", 255, 220, 157, 1, 0.22],
  ["Inconel", 198, 192, 184, 1, 0.4],
  ["Rubber", 53, 53, 53, 0, 0.82],
  ["White ceramic", 222, 220, 214, 0, 0.28],
  ["Concrete", 160, 157, 150, 0, 0.9],
  ["Black polymer", 48, 48, 50, 0, 0.55],
  ["Sandstone", 177, 160, 128, 0, 0.9],
  ["Dark glass", 32, 34, 38, 0, 0.06],
  ["Leather", 92, 60, 42, 0, 0.6]
];
const vec = (p) =>
  `vec3(${p
    .slice(1, 4)
    .map((x) => (x / 255).toFixed(4))
    .join(", ")})`;
export const presetNames = PRESETS.map((p) => p[0]);
export default [
  {
    id: "tk_surface_masks",
    title: "Surface Masks",
    group: "surface",
    tags: ["mask", "curvature", "ao", "cavity", "wear"],
    desc: "Reads a buffered height once and returns every mask the finish needs: exposed edges, cavities, ambient occlusion and broad edge falloff. Relief aware, so results do not change with height scale. Buffer the output.",
    inputs: [inp("h", "f", "0.5", "Buffered height (32 bit buffer recommended).", true)],
    params: [
      RELIEF,
      f(
        "edge_width",
        "Edge width",
        0.0012,
        0.0002,
        0.02,
        "Radius used to find exposed edges, in sheet UV.",
        0.0001
      ),
      f("ao_radius", "AO radius", 0.02, 0.001, 0.2, "Occlusion search radius in sheet UV."),
      f("ao_strength", "AO strength", 1, 0, 3, "Multiplies the occlusion.")
    ],
    global: glsl(""),
    instance: `vec4 $(name)_masks(vec2 uv, float rl, float ew, float ar, float as) {
	float c = $h(uv); float s1 = 0.0; float s2 = 0.0; float occ = 0.0;
	for (int k = 0; k < 12; ++k) {
		float a = 6.2831853*(float(k)+0.5)/12.0; vec2 d = vec2(cos(a), sin(a));
		s1 += $h(uv+d*ew); s2 += $h(uv+d*ew*4.0); float hz = 0.0;
		for (int j = 1; j <= 5; ++j) { float t = float(j)/5.0; float r = ar*t*t; vec2 q = uv+d*r; if (q.y < 0.0 || q.y > 1.0) break; float dh = ($h(q)-c)*rl; hz = max(hz, dh/sqrt(dh*dh+r*r)*(1.0-0.7*t*t)); }
		occ += hz;
	}
	float c1 = (c-s1/12.0)*rl/ew; float c2 = (c-s2/12.0)*rl/(ew*4.0);
	float edge = clamp(max(c1, c2*0.8)*3.0, 0.0, 1.0); float cav = clamp(max(-c1, -c2)*3.0, 0.0, 1.0);
	return vec4(edge, cav, clamp(1.0-as*occ/12.0*1.6, 0.0, 1.0), clamp(0.5+c2*2.0, 0.0, 1.0));
}`,
    code: "vec4 $(name_uv)_m = $(name)_masks($uv, $relief, $edge_width, $ao_radius, $ao_strength);",
    outputs: [
      out(
        "rgba",
        "$(name_uv)_m",
        "Masks",
        "R exposed edges, G cavities, B ambient occlusion, A broad curvature."
      )
    ]
  },
  {
    id: "tk_edge_wear",
    title: "Edge Wear & Chips",
    group: "surface",
    tags: ["mask", "wear", "chips", "damage"],
    desc: "Turns Surface Masks into a crisp worn-away mask: rubbed edges broken up by noise, plus flaked chips that cluster near edges. 1 means the coat is gone.",
    inputs: [MASKS, inp("bias", "f", "0.5", "Optional extra wear map. 0.5 is neutral.")],
    params: [
      f("wear", "Edge wear", 0.5, 0, 1, "How far wear creeps from exposed edges."),
      f("chips", "Chips", 0.3, 0, 1, "Amount of flaked patches."),
      i("scale", "Breakup scale", 48, 4, 512, "Size of the breakup; higher is finer."),
      f(
        "soft",
        "Softness",
        0.03,
        0.002,
        0.5,
        "0 gives hard paint chips, high values give a polished rub."
      ),
      NOISE
    ],
    global:
      glsl(`float tk_wear(vec2 uv, vec4 m, float bias, float w, float ch, float sc, float sf, float sd) {
	float n = tk_fbm(uv, vec2(sc), 5, 0.62, sd); float n2 = tk_fbm(uv, vec2(sc*0.25), 4, 0.6, sd+9.0);
	float zone = smoothstep(0.34, 0.62, tk_fbm(uv, vec2(max(3.0, floor(sc*0.09))), 3, 0.55, sd+21.0)); float e = (m.r*1.1+max(0.0, m.a-0.5)*0.7)*(0.3+0.8*zone); float a = e*(0.35+w)+(n-0.5)*0.9*step(0.001, w)+(n2-0.5)*0.5+(bias-0.5)*0.8;
	float r = smoothstep(0.62-w*0.32, 0.62-w*0.32+sf, a)*step(0.001, w);
	float c = n*0.62+n2*0.38+max(0.0, m.a-0.5)*0.35+m.r*0.12+(bias-0.5)*0.5; float t = 0.86-ch*0.36;
	return max(r, smoothstep(t, t+sf, c)*step(0.001, ch));
}`),
    code: "",
    outputs: [
      out(
        "f",
        "tk_wear($uv, $masks($uv), $bias($uv), $wear, $chips, $scale, $soft, $rng)",
        "Worn mask",
        "1 where the coat is worn away."
      )
    ]
  },
  {
    id: "tk_grime",
    title: "Grime & Dust",
    group: "surface",
    tags: ["mask", "dirt", "dust", "leak"],
    desc: "Dirt mask that settles in cavities and occluded areas, with cloudy breakup and optional vertical runs. Keep runs at 0 on strips you plan to rotate.",
    inputs: [MASKS],
    params: [
      f("amount", "Amount", 0.5, 0, 1, "Overall coverage."),
      f("cavity", "Cavity bias", 0.7, 0, 1, "0 spreads dirt evenly, 1 keeps it in corners."),
      f("runs", "Vertical runs", 0, 0, 1, "Streaks that run down the sheet."),
      i("scale", "Scale", 12, 1, 256, "Cloud scale."),
      NOISE
    ],
    global:
      glsl(`float tk_grime(vec2 uv, vec4 m, float am, float cv, float rn, float sc, float sd) {
	float n = tk_fbm(uv, vec2(sc), 6, 0.6, sd); float oc = 1.0-m.b; float c = clamp(oc*1.6+m.g*0.7, 0.0, 1.0);
	float st = tk_fbm(uv, vec2(sc*12.0, max(2.0, floor(sc*0.35))), 3, 0.5, sd+4.0); st = smoothstep(0.52, 0.8, st)*tk_fbm(uv, vec2(sc*2.0, sc), 3, 0.5, sd+6.0)*2.0;
	float a = mix(1.0, c, cv)*(0.35+1.3*n); a = max(a, st*rn); return smoothstep(1.0-am, 1.35-am*0.7, a+0.35*am)*step(0.001, am);
}`),
    code: "",
    outputs: [
      out(
        "f",
        "tk_grime($uv, $masks($uv), $amount, $cavity, $runs, $scale, $rng)",
        "Dirt mask",
        "Dirt coverage."
      )
    ]
  },
  {
    id: "tk_substrate",
    title: "PBR Substrate",
    group: "material",
    tags: ["pbr", "metal", "base", "material"],
    desc: "The bottom of the material stack: a measured metal or a plausible dielectric. Metallic is always 0 or 1 and base colours come from reflectance charts.",
    inputs: [
      inp("grain", "f", "0.5", "Micro Surface grain; drives roughness and slight tone."),
      inp("vary", "f", "0.5", "Random per panel for tone and roughness shifts.")
    ],
    params: [
      en("preset", "Material", 1, presetNames, "Measured material."),
      col(
        "tint",
        "Tint",
        "#ffffff",
        "Multiplies the measured colour. Keep it near white for metals."
      ),
      f("rough", "Roughness offset", 0, -0.5, 0.5, "Shifts the preset roughness."),
      f("grain_rough", "Grain in roughness", 0.2, 0, 1, "How much the grain changes roughness."),
      f("grain_tone", "Grain in colour", 0.06, 0, 1, "How much the grain changes the colour."),
      f("panel_tone", "Panel variation", 0.05, 0, 1, "Per panel tone and roughness differences.")
    ],
    global: glsl(`void tk_preset(float t, out vec3 c, out float m, out float r) {
	c = ${vec(PRESETS[0])}; m = 1.0; r = ${PRESETS[0][5]};
${PRESETS.slice(1)
  .map((p, k) => `	if (t > ${k}.5) { c = ${vec(p)}; m = ${p[4]}.0; r = ${p[5]}; }`)
  .join("\n")}
}`),
    code: `vec3 $(name_uv)_c; float $(name_uv)_m; float $(name_uv)_r; tk_preset($preset, $(name_uv)_c, $(name_uv)_m, $(name_uv)_r);
float $(name_uv)_g = $grain($uv)-0.5; float $(name_uv)_v = $vary($uv)-0.5;
$(name_uv)_c *= $tint.rgb*(1.0+$(name_uv)_g*$grain_tone*2.0+$(name_uv)_v*$panel_tone*2.0);
$(name_uv)_r = clamp($(name_uv)_r+$rough+$(name_uv)_g*$grain_rough+$(name_uv)_v*$panel_tone, 0.04, 1.0);`,
    outputs: [
      out("rgb", "$(name_uv)_c", "Base colour", "sRGB base colour."),
      out(
        "rgb",
        "vec3($(name_uv)_r, $(name_uv)_m, 0.0)",
        "Rough / Metal / Coat",
        "R roughness, G metallic, B coat thickness."
      )
    ]
  },
  {
    id: "tk_coat",
    title: "PBR Coat",
    group: "material",
    tags: ["pbr", "paint", "layer", "dirt", "material"],
    desc: "One layer in the material stack: paint, primer, dust, rust, a decal or an inlay. Colour, roughness and metallic all change through the same mask, so channels cannot drift apart.",
    inputs: [
      ALB,
      RMH,
      inp("mask", "f", "1.0", "Where the coat is."),
      inp("worn", "f", "0.0", "Where the coat is worn away."),
      inp("grain", "f", "0.5", "Grain for tone and roughness."),
      inp("vary", "f", "0.5", "Random per panel."),
      inp("map", "rgb", "$color.rgb", "Optional colour image that replaces the Colour setting.")
    ],
    params: [
      col("color", "Colour", "#8a8f94", "sRGB colour of the coat."),
      col(
        "color2",
        "Second colour",
        "#8a8f94",
        "Panels blend towards this colour by their random value."
      ),
      f("rough", "Roughness", 0.5, 0.02, 1, "Coat roughness."),
      en("metal", "Metallic", 0, ["Dielectric", "Metal"], "Metallic is binary by design."),
      f("opacity", "Opacity", 1, 0, 1, "Coverage."),
      f("grain_rough", "Grain in roughness", 0.15, 0, 1, "How much the grain changes roughness."),
      f("grain_tone", "Grain in colour", 0.05, 0, 1, "How much the grain changes the colour."),
      f(
        "two_tone",
        "Second colour amount",
        0,
        0,
        1,
        "How far panels move towards the second colour."
      ),
      en(
        "paint_only",
        "Covers",
        0,
        ["Everything", "Paint only"],
        "Paint only leaves bare metal untouched, for fading and stains."
      ),
      f(
        "thick",
        "Thickness",
        0,
        0,
        1,
        "Coat thickness written to the coat channel. Add it to the height for real chipped edges."
      )
    ],
    global: glsl(""),
    code: `float $(name_uv)_k = clamp($mask($uv)*(1.0-$worn($uv))*$opacity*(1.0-$paint_only*step(0.5, $rmh($uv).y)), 0.0, 1.0);
float $(name_uv)_g = $grain($uv)-0.5;
vec3 $(name_uv)_c = mix($map($uv), $color2.rgb, $two_tone*smoothstep(0.2, 0.8, $vary($uv)))*(1.0+$(name_uv)_g*$grain_tone*2.0);
vec3 $(name_uv)_b = $rmh($uv);`,
    outputs: [
      out("rgb", "mix($alb($uv), $(name_uv)_c, $(name_uv)_k)", "Base colour", "sRGB base colour."),
      out(
        "rgb",
        "vec3(mix($(name_uv)_b.x, clamp($rough+$(name_uv)_g*$grain_rough, 0.02, 1.0), $(name_uv)_k), mix($(name_uv)_b.y, $metal, smoothstep(0.46, 0.54, $(name_uv)_k)), max($(name_uv)_b.z*(1.0-$(name_uv)_k), $(name_uv)_k*$thick))",
        "Rough / Metal / Coat",
        "R roughness, G metallic, B coat thickness."
      ),
      out("f", "$(name_uv)_k", "Coverage", "Final coverage of this coat.")
    ]
  },
  {
    id: "tk_heat_tint",
    title: "Heat Tint",
    group: "material",
    tags: ["pbr", "metal", "titanium", "thruster", "iridescent"],
    desc: "Thin-film oxide colours on heated titanium or steel. Straw, purple, blue and green appear in the order they do on real metal as the oxide thickens.",
    inputs: [ALB, RMH, inp("heat", "f", "$uv.x", "0 is cold, 1 is the hottest.")],
    params: [
      f("film", "Film thickness", 105, 0, 900, "Oxide thickness in nanometres at full heat.", 1),
      f(
        "ior",
        "Film index",
        2.4,
        1.3,
        3,
        "Refractive index of the oxide; about 2.4 for titanium dioxide."
      ),
      f("strength", "Strength", 0.75, 0, 1, "Saturation of the interference colours.")
    ],
    global: glsl(
      `vec3 tk_film(float nm, float n) { vec3 l = vec3(630.0, 532.0, 465.0); return 0.5+0.5*cos(12.5663706*n*nm/l); }`
    ),
    code: "float $(name_uv)_t = clamp($heat($uv), 0.0, 1.0); vec3 $(name_uv)_m = $rmh($uv);",
    outputs: [
      out(
        "rgb",
        "$alb($uv)*mix(vec3(1.0), 0.14+0.86*pow(tk_film($(name_uv)_t*$film, $ior), vec3(1.5)), $strength*$(name_uv)_m.y*smoothstep(0.0, 0.15, $(name_uv)_t))",
        "Base colour",
        "Tinted metal colour."
      ),
      out(
        "rgb",
        "$(name_uv)_m+vec3(0.08*$(name_uv)_t*$(name_uv)_m.y, 0.0, 0.0)",
        "Rough / Metal / Coat",
        "Slightly rougher where hot."
      )
    ]
  },
  {
    id: "tk_glow",
    title: "Emissive Shape",
    group: "material",
    tags: ["emission", "light", "screen", "window"],
    desc: "Turns an SDF into a light: a bright core, coloured falloff and optional per-cell dimming, so rows of windows look occupied instead of uniform.",
    inputs: [
      inp("sdf", "sdf2d", "0.05", "Shape of the light."),
      inp("vary", "f", "1.0", "Random per cell for dimming."),
      inp("prev", "rgb", "vec3(0.0)", "Emission so far; lights add up."),
      inp("map", "rgb", "$color.rgb", "Optional colour image that replaces the Colour setting.")
    ],
    params: [
      col("color", "Colour", "#ffb45a", "Light colour."),
      col("color2", "Second colour", "#ffb45a", "Colour of cells with a high random value."),
      f("power", "Power", 1, 0, 1, "Brightness."),
      f("spill", "Spill", 0.004, 0, 0.1, "Width of the soft halo outside the shape.", 0.0001),
      f("spill_amount", "Spill amount", 0.15, 0, 1, "Brightness of the halo."),
      f("off", "Unlit cells", 0, 0, 1, "Fraction of cells that are dark."),
      f("core", "White core", 0.4, 0, 1, "How much the centre clips to white.")
    ],
    global: glsl(""),
    code: `float $(name_uv)_d = $sdf($uv); float $(name_uv)_v = $vary($uv);
float $(name_uv)_on = step($off, $(name_uv)_v)*mix(0.55, 1.0, fract($(name_uv)_v*7.31));
float $(name_uv)_i = tk_aa($(name_uv)_d);
vec3 $(name_uv)_c = mix($map($uv), $color2.rgb, step(0.6, fract($(name_uv)_v*3.77)));
vec3 $(name_uv)_e = mix($(name_uv)_c, vec3(1.0), $core*smoothstep(0.0, 0.004, -$(name_uv)_d))*$(name_uv)_i+$(name_uv)_c*$spill_amount*exp(-max($(name_uv)_d, 0.0)/max($spill, 1e-5))*(1.0-$(name_uv)_i);`,
    outputs: [
      out(
        "rgb",
        "$prev($uv)+$(name_uv)_e*$(name_uv)_on*$power",
        "Emission",
        "Accumulated emission."
      ),
      out("f", "$(name_uv)_i", "Mask", "Shape of the light.")
    ]
  },
  {
    id: "tk_finish",
    title: "PBR Finish",
    group: "material",
    tags: ["pbr", "finish", "normal", "orm"],
    desc: "Final step. Derives a physically scaled OpenGL normal from the buffered height, keeps base colour inside measured PBR ranges, and outputs one wire per Material channel.",
    inputs: [ALB, RMH, inp("h", "f", "0.5", "Final buffered height (32 bit).", true), MASKS],
    params: [
      RELIEF,
      {
        name: "res",
        label: "Normal resolution",
        type: "size",
        first: 8,
        last: 13,
        default: 12,
        shortdesc: "Normal resolution",
        longdesc: "Resolution used for the slope taps; match the height buffer."
      },
      f("strength", "Normal strength", 1, 0, 4, "1 is physically correct for the relief."),
      f(
        "clamp_pbr",
        "PBR range guard",
        1,
        0,
        1,
        "Keeps dielectrics in 30-240 sRGB and metals above 170 sRGB."
      )
    ],
    global: glsl(`vec3 tk_guard(vec3 c, float m, float k) {
	float l = dot(c, vec3(0.299, 0.587, 0.114)); float lo = mix(0.125, 0.69, step(0.5, m)); float up = max(1.0, lo/max(l, 0.02));
	vec3 r = clamp(mix(c, c*up, 0.85)+vec3(max(0.0, lo-l)*0.15), 0.0, mix(0.94, 1.0, m)); return mix(c, r, k);
}`),
    instance: `vec3 $(name)_nrm(vec2 uv, float e, float s) {
	float x = ($h(uv+vec2(e, 0.0))-$h(uv-vec2(e, 0.0)))*2.0+$h(uv+vec2(e, e))-$h(uv+vec2(-e, e))+$h(uv+vec2(e, -e))-$h(uv+vec2(-e, -e));
	float y = ($h(uv+vec2(0.0, e))-$h(uv-vec2(0.0, e)))*2.0+$h(uv+vec2(e, e))-$h(uv+vec2(e, -e))+$h(uv+vec2(-e, e))-$h(uv+vec2(-e, -e));
	return normalize(vec3(x*s/(8.0*e), y*s/(8.0*e), -1.0))*0.5+0.5;
}`,
    code: "vec3 $(name_uv)_r = $rmh($uv); vec4 $(name_uv)_m = $masks($uv);",
    outputs: [
      out(
        "rgb",
        "tk_guard($alb($uv), $(name_uv)_r.y, $clamp_pbr)",
        "Albedo",
        "Base colour, no baked light."
      ),
      out("f", "$(name_uv)_r.y", "Metallic", "Metallic mask."),
      out("f", "clamp($(name_uv)_r.x, 0.04, 1.0)", "Roughness", "Roughness."),
      out(
        "rgb",
        "$(name)_nrm($uv, 1.0/$res, $relief*$strength)",
        "Normal",
        "Tangent normal in Material Maker's convention; exports as OpenGL or DirectX per target."
      ),
      out("f", "$(name_uv)_m.b", "AO", "Ambient occlusion."),
      out("f", "clamp(1.0-$h($uv), 0.0, 1.0)", "Depth", "Inverted height for parallax.")
    ]
  }
];
