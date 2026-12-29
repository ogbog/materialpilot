import { glsl, f, i, en, inp, out } from "./common.mjs";
const HIN = inp("h", "f", "0.5", "Height so far. 0.5 is the sheet's zero plane.");
const range = [
  f("y0", "Top V", 0, 0, 1, "Top edge of the strip in sheet V.", 0.0001),
  f("y1", "Bottom V", 1, 0, 1, "Bottom edge of the strip in sheet V.", 0.0001)
];
const NOISE = f("rng", "Seed", 1, 0, 100, "Random seed.", 1);
export default [
  {
    id: "tk_sdf_layer",
    title: "SDF Layer",
    group: "height",
    tags: ["sdf", "height", "bevel", "boolean", "stack"],
    desc: "One modelling step: raises, cuts or engraves an SDF shape into the height with an exact bevel. Chain these left to right like a modifier stack. No blur, so edges stay sharp at 4K and 8K.",
    inputs: [
      HIN,
      inp("sdf", "sdf2d", "length($uv-vec2(0.5))-0.3", "Shape to apply."),
      inp("vary", "f", "0.5", "Optional random per cell, used by Height variation.")
    ],
    params: [
      en(
        "op",
        "Operation",
        0,
        ["Raise", "Cut", "Engrave outline", "Raise to level", "Cut to level"],
        "How the shape changes the height."
      ),
      f(
        "amount",
        "Amount",
        0.1,
        0,
        1,
        "Height change; for the level operations, the absolute height."
      ),
      f(
        "bevel",
        "Bevel width",
        0.002,
        0.0002,
        0.2,
        "Bevel width in sheet UV, measured inward from the shape edge.",
        0.0001
      ),
      en(
        "profile",
        "Bevel profile",
        0,
        ["Chamfer", "Round", "Cove", "Smooth", "Double step"],
        "Cross-section of the bevel."
      ),
      f("offset", "Grow", 0, -0.1, 0.1, "Grows or shrinks the shape before applying it.", 0.0001),
      f(
        "line",
        "Outline width",
        0.001,
        0.0002,
        0.05,
        "Groove half width for Engrave outline.",
        0.0001
      ),
      f(
        "variation",
        "Height variation",
        0,
        0,
        1,
        "How much the random per cell input scales the amount."
      )
    ],
    global: glsl(`float tk_prof(float x, float p) {
	x = clamp(x, 0.0, 1.0); if (p < 0.5) return x; if (p < 1.5) return sqrt(max(0.0, 1.0-(1.0-x)*(1.0-x)));
	if (p < 2.5) return 1.0-sqrt(max(0.0, 1.0-x*x)); if (p < 3.5) return x*x*(3.0-2.0*x); return 0.5*(clamp(x*3.0, 0.0, 1.0)+clamp(x*3.0-2.0, 0.0, 1.0));
}
vec2 tk_layer(float h, float d, float vary, float op, float am, float bv, float pr, float off, float ln, float vr) {
	d -= off; float a = am*mix(1.0, vary, vr); if (op > 1.5 && op < 2.5) d = abs(d)-ln;
	float t = tk_prof(-d/bv, pr); float m = tk_aa(d);
	if (op < 0.5) return vec2(h+a*t, m); if (op < 2.5) return vec2(h-a*t, m);
	if (op < 3.5) return vec2(max(h, mix(h, a, t)), m); return vec2(min(h, mix(h, a, t)), m);
}`),
    code: "vec2 $(name_uv)_r = tk_layer($h($uv), $sdf($uv), $vary($uv), $op, $amount, $bevel, $profile, $offset, $line, $variation);",
    outputs: [
      out("f", "$(name_uv)_r.x", "Height", "Height after this step."),
      out("f", "$(name_uv)_r.y", "Mask", "Anti-aliased mask of the shape.")
    ]
  },
  {
    id: "tk_profile",
    title: "Extruded Profile",
    group: "height",
    tags: ["trim", "height", "molding", "edge"],
    desc: "Adds a cross-section extruded along U inside a strip: half round, cove, ogee, 45 degree edge trim, fins or rails. These are the strips you map onto mesh edges.",
    inputs: [HIN],
    params: [
      ...range,
      en(
        "profile",
        "Profile",
        0,
        ["Half round", "Cove", "Ogee", "45 edge trim", "Steps", "Fins", "Double rail"],
        "Cross-section."
      ),
      f("amount", "Amount", 0.2, -1, 1, "Height of the profile; negative cuts."),
      i("count", "Repeats", 1, 1, 64, "Repeats the profile down the strip."),
      f(
        "gutter",
        "Gutter",
        0.001,
        0,
        0.05,
        "Flat margin at both strip edges so mips do not bleed.",
        0.0001
      )
    ],
    global: glsl(`float tk_xprof(float v, float t) {
	float c = abs(v-0.5)*2.0;
	if (t < 0.5) return sqrt(max(0.0, 1.0-c*c)); if (t < 1.5) return 1.0-sqrt(max(0.0, 1.0-(1.0-c)*(1.0-c)));
	if (t < 2.5) return v < 0.45 ? 0.5*sqrt(max(0.0, 1.0-pow(1.0-v/0.45, 2.0))) : v < 0.9 ? 0.5+0.5*(1.0-cos((v-0.45)/0.45*3.14159265))*0.5 : 1.0-smoothstep(0.94, 1.0, v);
	if (t < 3.5) return clamp((1.0-c)*2.5, 0.0, 1.0); if (t < 4.5) return floor(clamp(1.0-c, 0.0, 0.999)*4.0)/3.0*0.9+0.1*fract((1.0-c)*4.0);
	if (t < 5.5) return clamp((1.0-c)*4.0, 0.0, 1.0); float r = abs(c-0.55)/0.3; return sqrt(max(0.0, 1.0-r*r));
}`),
    code: `float $(name_uv)_v = ($uv.y-$y0-$gutter)/max($y1-$y0-2.0*$gutter, 1e-5);
float $(name_uv)_in = step(0.0, $(name_uv)_v)*step($(name_uv)_v, 1.0);
float $(name_uv)_t = $(name_uv)_in*tk_xprof(fract(clamp($(name_uv)_v, 0.0, 0.99999)*$count), $profile);`,
    outputs: [
      out("f", "$h($uv)+$amount*$(name_uv)_t", "Height", "Height with the profile added."),
      out("f", "$(name_uv)_in", "Mask", "Strip mask without the gutter."),
      out("f", "$(name_uv)_t", "Profile", "The bare 0..1 profile.")
    ]
  },
  {
    id: "tk_pipes",
    title: "Pipes & Cables",
    group: "height",
    tags: ["pipe", "cable", "hose", "height", "greeble"],
    desc: "Lays parallel pipes, corrugated hoses, braided cable or sagging wires along U. Cross-sections are true circles for the chosen relief, and nearer runs overlap farther ones.",
    inputs: [HIN],
    params: [
      ...range,
      en(
        "kind",
        "Kind",
        0,
        ["Smooth pipe", "Corrugated hose", "Braided cable", "Flanged pipe", "Loose wires"],
        "Surface of each run."
      ),
      i("count", "Runs", 3, 1, 24, "Number of parallel runs."),
      f("radius", "Radius", 0.4, 0.05, 1.5, "Radius relative to the spacing between runs."),
      f("sag", "Wander", 0, 0, 2, "Sideways wander, in run spacings."),
      i("rings", "Rings / twists", 24, 1, 512, "Corrugations, twists or flanges across the sheet."),
      f(
        "relief",
        "Relief",
        0.04,
        0.001,
        0.5,
        "Must match the PBR Finish relief so pipes stay round."
      ),
      f("floor", "Floor height", 0.2, 0, 1, "Height of the channel the runs sit on."),
      NOISE
    ],
    global:
      glsl(`vec4 tk_pipes(vec2 uv, float y0, float y1, float kind, float n, float rad, float sag, float rings, float relief, float fl, float sd) {
	vec4 best = vec4(-1.0, 0.0, 0.0, 0.0); float sp = (y1-y0)/n;
	for (int k = 0; k < 24; ++k) {
		if (float(k) >= n) break; float fk = float(k); float hr = tk_h3(vec2(fk, 5.0), sd);
		float f1 = 1.0+floor(3.0*tk_h3(vec2(fk, 6.0), sd)); float ph = 6.2831853*tk_h3(vec2(fk, 7.0), sd);
		float cy = y0+(fk+0.5)*sp+sag*sp*(0.6*sin(6.2831853*f1*uv.x+ph)+0.4*sin(6.2831853*(f1+2.0)*uv.x+ph*2.3));
		float r = rad*sp*(kind > 3.5 ? 0.6+0.8*hr : 1.0); cy = clamp(cy, y0+r, y1-r); float dv = uv.y-cy; float x = dv/r; float bump = 0.0; float u = uv.x*rings+hr;
		if (kind > 0.5 && kind < 1.5) r *= 0.86+0.14*sqrt(abs(sin(3.14159265*u)));
		if (kind > 2.5 && kind < 3.5) { float a = abs(tk_wrap(u)); r *= a < 0.06 ? 1.0 : 0.78; }
		x = dv/r; if (abs(x) >= 1.0) continue; float z = sqrt(1.0-x*x); float ang = asin(clamp(x, -1.0, 1.0))/3.14159265;
		if (kind > 1.5 && kind < 2.5) { float q = u+ang*3.0; float q2 = u-ang*3.0; float w = step(0.5, fract(0.5*(floor(q)+floor(q2)))); bump = -0.14*pow(abs(2.0*fract(w > 0.25 ? q : q2)-1.0), 2.0); }
		float h = fl+r*(z+bump+(kind > 3.5 ? hr*0.8 : 0.0)+0.35)/relief; if (h > best.x) best = vec4(h, 1.0, hr, ang+0.5);
	}
	return best;
}`),
    code: `vec4 $(name_uv)_r = tk_pipes($uv, $y0, $y1, $kind, $count, $radius, $sag, $rings, $relief, $floor, $rng);
float $(name_uv)_in = step($y0, $uv.y)*step($uv.y, $y1);`,
    outputs: [
      out(
        "f",
        "$(name_uv)_in > 0.5 ? max($(name_uv)_r.x, $h($uv)) : $h($uv)",
        "Height",
        "Height with the runs laid on top."
      ),
      out(
        "f",
        "$(name_uv)_in*$(name_uv)_r.y*step($h($uv), $(name_uv)_r.x)",
        "Mask",
        "Where a run is visible."
      ),
      out("f", "$(name_uv)_r.z", "Random per run", "A stable random value per run.")
    ]
  },
  {
    id: "tk_micro",
    title: "Micro Surface",
    group: "surface",
    tags: ["noise", "roughness", "detail", "grain"],
    desc: "Tileable material grain for roughness and fine height: brushed metal, casting, orange peel, twill, hammered metal, scratches, leather, concrete, crinkled foil or bark.",
    inputs: [],
    params: [
      en(
        "kind",
        "Kind",
        0,
        [
          "Brushed",
          "Cast grain",
          "Orange peel",
          "Twill fabric",
          "Hammered",
          "Scratches",
          "Leather",
          "Concrete",
          "Crinkled foil",
          "Bark"
        ],
        "Type of grain."
      ),
      i("scale", "Scale", 64, 1, 1024, "Repeats across the sheet."),
      f("contrast", "Contrast", 1, 0, 4, "Contrast around 0.5."),
      NOISE
    ],
    global: glsl(`float tk_micro(vec2 uv, float k, float s, float sd) {
	if (k < 0.5) return 0.6*tk_noise(uv*vec2(4.0, s*8.0), vec2(4.0, s*8.0), sd)+0.4*tk_noise(uv*vec2(16.0, s*4.0), vec2(16.0, s*4.0), sd+3.0);
	if (k < 1.5) return tk_fbm(uv, vec2(s*2.0), 4, 0.7, sd);
	if (k < 2.5) { vec2 q = vec2(s*2.0); return smoothstep(0.1, 0.9, tk_noise(uv*q, q, sd)*0.7+0.3*tk_noise(uv*q*2.0, q*2.0, sd+1.0)); }
	if (k < 3.5) { vec2 p = uv*s*2.0; vec2 i = floor(p); vec2 c = p-i-0.5; float w = mod(i.x+i.y, 4.0) < 2.0 ? 1.0 : 0.0; float a = w > 0.5 ? c.y : c.x; float b = w > 0.5 ? c.x : c.y; return clamp(sqrt(max(0.0, 1.0-3.4*a*a))*(1.0-0.5*b*b)*(0.85+0.15*tk_h3(mod(i, vec2(s*2.0)), sd)), 0.0, 1.0); }
	if (k < 4.5) { vec3 v = tk_vor(uv, vec2(s), sd); return clamp(v.x*v.x*0.9+0.12*v.z, 0.0, 1.0); }
	if (k < 5.5) { float r = 0.0; for (int j = 0; j < 5; ++j) { vec2 sc = vec2(s, s); vec2 q = uv+vec2(0.0, 0.15*sin(6.2831853*uv.x*float(1+j)+float(j)*2.0)/float(1+j)); vec2 p = vec2(q.x*3.0+float(j)*0.37, q.y*s*3.0); if (j == 3) p = vec2(uv.y*4.0, (uv.x+0.05*sin(6.2831853*uv.y))*s*2.0); float row = floor(p.y); float on = step(0.93, tk_h3(vec2(floor(p.x*2.0+tk_h3(vec2(mod(row, s*3.0), 3.0), sd)), mod(row, s*3.0)), sd+float(j))); r = max(r, on*(1.0-abs(fract(p.y)-0.5)*4.0)); } return clamp(r, 0.0, 1.0); }
	if (k < 6.5) { vec2 w = uv+(vec2(tk_noise(uv*s, vec2(s), sd), tk_noise(uv*s, vec2(s), sd+4.0))-0.5)*0.6/s; vec3 v = tk_vor(w, vec2(s*2.0), sd); return smoothstep(0.02, 0.35, v.y-v.x)*(0.8+0.2*v.z); }
	if (k < 7.5) { float a = tk_fbm(uv, vec2(s*0.25), 6, 0.55, sd); vec3 v = tk_vor(uv, vec2(s*2.0), sd+2.0); float pit = smoothstep(0.1, 0.32, v.x/(0.3+v.z*v.z*90.0)+(v.z > 0.09 ? 1.0 : 0.0)); return clamp(a*0.7+0.3, 0.0, 1.0)*mix(0.35, 1.0, pit); }
	if (k < 8.5) { float r = 0.0; float a = 0.52; vec2 q = vec2(max(2.0, floor(s*0.25))); vec2 w = uv+(vec2(tk_noise(uv*q, q, sd+8.0), tk_noise(uv*q, q, sd+9.0))-0.5)*0.7/q; for (int j = 0; j < 4; ++j) { r += a*(1.0-tk_vor(w, q, sd+float(j)).x*1.15); a *= 0.5; q = floor(q*1.9); } return clamp(r, 0.0, 1.0); }
	vec2 bs = vec2(max(2.0, floor(s*0.35)), s); vec2 w = uv+vec2(1.3*(tk_fbm(uv, bs*2.0, 3, 0.55, sd)-0.5)/bs.x, 1.5*(tk_fbm(uv, vec2(bs.x*3.0, s), 4, 0.55, sd+7.0)-0.5)/s);
	vec3 v = tk_vor(w, bs, sd); vec3 v2 = tk_vor(w, bs*vec2(2.0, 2.0), sd+3.0);
	return clamp(smoothstep(0.02, 0.42, v.y-v.x)*(0.42+0.22*v.z)+smoothstep(0.0, 0.3, v2.y-v2.x)*0.16+0.26*(tk_fbm(w, vec2(bs.x*2.0, s*6.0), 4, 0.62, sd)-0.25), 0.0, 1.0);
}`),
    code: "float $(name_uv)_n = clamp((tk_micro($uv, $kind, $scale, $rng)-0.5)*$contrast+0.5, 0.0, 1.0);",
    outputs: [out("f", "$(name_uv)_n", "Grain", "Greyscale grain centred on 0.5.")]
  },
  {
    id: "tk_add_detail",
    title: "Add Detail to Height",
    group: "height",
    tags: ["height", "detail", "noise"],
    desc: "Adds grain, dents or a coat's thickness to the height, optionally only inside a mask.",
    inputs: [
      HIN,
      inp("detail", "f", "0.5", "Detail to add. 0.5 leaves the height unchanged."),
      inp("mask", "f", "1.0", "Where to add it.")
    ],
    params: [
      f("amount", "Amount", 0.01, -1, 1, "Strength.", 0.0001),
      en("center", "Detail zero", 0, ["Around 0.5", "From 0"], "Whether 0.5 or 0 means no change.")
    ],
    global: glsl(""),
    code: "",
    outputs: [
      out(
        "f",
        "$h($uv)+$amount*$mask($uv)*($detail($uv)-0.5*(1.0-$center))",
        "Height",
        "Height with the detail."
      )
    ]
  }
];
