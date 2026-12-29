import { glsl, f, i, en, col, inp, out } from "./common.mjs";
const NOISE = f("rng", "Seed", 1, 0, 100, "Random seed.", 1);
export default [
  {
    id: "tk_plant",
    title: "Plant Card",
    group: "foliage",
    tags: ["foliage", "leaf", "branch", "alpha", "atlas"],
    desc: "Draws one plant element into a rectangle of an atlas: a leafy branch, fern frond, conifer spray, rosette flower, grass tuft or single leaf. Leaves are distance fields, so colour already bleeds past the silhouette and the alpha stays crisp in mips. Chain cards to fill the atlas.",
    inputs: [
      inp("alb", "rgb", "vec3(0.25, 0.3, 0.15)", "Colour of the atlas so far."),
      inp("surf", "rgba", "vec4(0.0, 0.1, 0.0, 0.0)", "Surface data of the atlas so far.")
    ],
    params: [
      f("x0", "Left U", 0, 0, 1, "Left edge of the card.", 0.0001),
      f("x1", "Right U", 0.25, 0, 1, "Right edge.", 0.0001),
      f("y0", "Top V", 0, 0, 1, "Top edge.", 0.0001),
      f("y1", "Bottom V", 0.5, 0, 1, "Bottom edge; stems start here.", 0.0001),
      en(
        "form",
        "Growth form",
        0,
        ["Leafy branch", "Bough", "Fern frond", "Rosette", "Grass tuft", "Single leaf"],
        "How leaves are arranged."
      ),
      en(
        "leaf",
        "Leaf shape",
        0,
        ["Lance", "Oval", "Heart", "Lobed", "Serrated", "Pinnate", "Needle", "Spoon petal"],
        "Outline of each leaf."
      ),
      i("count", "Leaves", 14, 1, 40, "Leaves per stem."),
      i("stems", "Side stems", 1, 1, 9, "Side twigs for boughs, rings for rosettes."),
      f("size", "Leaf length", 0.35, 0.02, 1.2, "Relative to the card height."),
      f("width", "Leaf width", 0.3, 0.02, 1, "Relative to leaf length."),
      f("angle", "Leaf angle", 55, 0, 120, "Degrees away from the stem.", 1),
      f("bend", "Stem bend", 0.1, -1, 1, "Sideways curve of the stem."),
      f("droop", "Leaf droop", 0.15, -1, 1, "Curl along each leaf."),
      f("chaos", "Variation", 0.3, 0, 1, "Random size, angle and tone."),
      f("stem", "Stem width", 0.006, 0, 0.1, "Relative to the card height.", 0.0001),
      col("color", "Young colour", "#7f9445", "Colour of fresh leaves."),
      col("color2", "Old colour", "#4d6231", "Colour of older leaves."),
      col("stem_color", "Stem / vein colour", "#8d8450", "Stem and vein colour."),
      f("dead", "Browning", 0.15, 0, 1, "Dry tips and edges."),
      NOISE
    ],
    global: glsl(`float tk_leafw(float s, float t) {
	s = clamp(s, 0.0, 1.0);
	if (t < 0.5) return pow(s, 0.55)*pow(1.0-s, 0.85)*1.75; if (t < 1.5) return sqrt(max(0.0, s*(1.0-s)))*2.0*(1.0-0.25*s);
	if (t < 2.5) return pow(s, 0.3)*pow(1.0-s, 0.8)*1.55; if (t < 3.5) return sqrt(max(0.0, s*(1.02-s)))*2.0*(0.76+0.24*cos(s*23.0-1.2))*smoothstep(0.0, 0.12, s+0.02);
	if (t < 4.5) { float w = pow(s, 0.5)*pow(1.0-s, 0.8)*1.75; return w*(0.9+0.14*fract(-s*17.0)); }
	if (t < 5.5) return pow(s+0.02, 0.35)*pow(1.0-s, 0.65)*1.45*(0.18+0.82*pow(abs(sin(s*56.5)), 0.6));
	if (t < 6.5) return smoothstep(0.0, 0.05, s)*smoothstep(1.0, 0.8, s); return pow(s, 0.9)*sqrt(max(0.0, 1.0-s*s*s))*1.35;
}
void tk_plant(vec2 uv, vec4 r, vec4 sh, vec4 sz, vec4 mv, float stw, vec3 c1, vec3 c2, vec3 cs, float dead, float sd, inout vec3 alb, inout vec4 surf) {
	vec2 c = 0.5*(r.xy+r.zw); vec2 hs = 0.5*(r.zw-r.xy); if (abs(uv.x-c.x) > hs.x || abs(uv.y-c.y) > hs.y) return;
	float H = 2.0*hs.y; vec2 p = vec2(uv.x-c.x, r.w-uv.y)/H; float form = sh.x; float lf = sh.y; float n = sh.z; float ns = form > 0.5 && form < 1.5 || form > 2.5 && form < 3.5 ? sh.w : 1.0; float asp = hs.x/H;
	float pad = 0.03; float bd = 1.0; float z = -1.0; vec4 L = vec4(0.0); float above = 1.0; bool hit = false; float bid = 0.0; float bw = 1.0;
	bool ros = form > 2.5 && form < 3.5; bool gr = form > 3.5 && form < 4.5; bool one = form > 4.5; vec2 org = ros ? vec2(0.0, 0.5) : vec2(0.0, pad); float SL = 1.0-2.0*pad; if (form < 1.5) SL /= 1.0+sz.x*(form < 0.5 ? 0.62 : 0.5); if (one) { org.y = pad+0.13; SL -= 0.13; }
	float ds = 1.0; float ss = 0.0;
	if (!ros && !gr && !one) { float t = clamp((p.y-org.y)/SL, 0.0, 1.0); float x = mv.x*t*t*asp; ds = length(vec2(p.x-x, p.y-clamp(p.y, org.y, org.y+SL*0.93)))-stw*(1.0-0.75*t); ss = t; }
	if (one) ds = tk_seg(p, vec2(0.0, pad), vec2(0.0, org.y+0.05))-stw*0.8; if (ros) ds = length(p-org)-stw*5.0;
	for (int j = 0; j < 9; ++j) {
		if (float(j) >= ns) break; float fj = float(j); vec2 o2 = org; float a2 = 0.0; float l2 = SL;
		if (form > 0.5 && form < 1.5) {
			float t = j == int(ns)-1 ? 0.62 : 0.1+0.62*fj/max(ns-1.0, 1.0); float sg = mod(fj, 2.0) < 0.5 ? 1.0 : -1.0; o2 = vec2(mv.x*t*t*asp, org.y+SL*t); a2 = j == int(ns)-1 ? 0.0 : sg*(1.05-0.4*t); l2 = j == int(ns)-1 ? 0.36 : min(0.5, asp*1.05)*(1.05-0.55*t);
			vec2 q = tk_rot(p-o2, -a2); float dd = tk_seg(q, vec2(0.0), vec2(0.0, l2*0.9))-stw*0.5*(1.0-0.6*clamp(q.y/l2, 0.0, 1.0)); if (dd < ds) { ds = dd; ss = t; }
		}
		for (int k = 0; k < 40; ++k) {
			if (float(k) >= n) break; float fk = float(k); vec2 key = vec2(fk+1.0, fj+3.0); float h1 = tk_h3(key, sd); float h2 = tk_h3(key, sd+1.7); float h3 = tk_h3(key, sd+3.3);
			vec2 o; float a; float len = sz.x*(1.0-0.45*mv.z*h1); float t = 0.5; float bias = 0.0;
			if (ros) { float ring = fj/max(ns, 1.0); a = 6.2831853*(fk+0.5*mod(fj, 2.0))/n+(h2-0.5)*mv.z*0.6; len *= mix(0.45, 1.0, (fj+1.0)/ns); o = org+vec2(sin(a), cos(a))*0.02; t = ring; bias = 1.0-ring; }
			else if (gr) { float u = (fk+0.5)/n*2.0-1.0; o = vec2(u*asp*0.35*(0.4+h3), org.y); a = u*sz.z*0.6+(h2-0.5)*mv.z*0.9; len = sz.x*(1.0-0.55*h1*max(mv.z, 0.35)); bias = h3; }
			else if (one) { o = org; a = mv.x*0.4; len = SL; }
			else {
				bool tip = k == int(n)-1; float pr = floor(fk*0.5); float np = max(1.0, floor((n-1.0)*0.5)); t = tip ? 0.92 : (0.1+0.82*(pr+0.35*mod(fk, 2.0)*step(0.01, mv.z))/np); float sg = mod(fk, 2.0) < 0.5 ? 1.0 : -1.0;
				a = tip ? 0.0 : sg*(sz.z*(1.08-0.35*t)+(h2-0.5)*mv.z*0.7); float env = form > 1.5 && form < 2.5 ? pow(sin(3.14159265*clamp(t*0.9+0.1, 0.0, 1.0)), 0.8)*1.05 : 1.0-0.4*t; len *= env;
				if (form > 0.5 && form < 1.5) { o = o2+tk_rot(vec2(0.0, l2*t), a2); a += a2; } else o = vec2(mv.x*t*t*asp, org.y+SL*t*0.96); if (form < 1.5) len = min(len, 0.9); bias = h3*0.5+t*0.5;
			}
			vec2 q = tk_rot(p-o, -a); float s = q.y/len; if (s < -0.35 || s > 1.35) continue; float cc = clamp(s, 0.0, 1.0); float dr = mv.y*len*cc*cc*(ros ? (h3-0.5)*2.0 : (a < 0.0 ? -1.0 : 1.0)); float x = q.x+dr; float W = 0.5*sz.y*len*(1.0-0.3*mv.z*h2); float w = W*tk_leafw(cc, lf); if (abs(x) > W*1.2+0.12) continue;
			float d = abs(x)-w; float ov = max(-s, s-1.0)*len; if (ov > 0.0) d = length(vec2(ov, max(d, 0.0))); else d *= 0.8;
			if (d < 0.0) { float o3 = bias+h1*0.3; if (o3 > z) { if (hit) above = min(above, 1.0); z = o3; hit = true; bd = d; L = vec4(cc, x/max(W, 1e-4), h1, t); bid = h3; bw = w; } }
			else if (!hit && d < bd) { bd = d; L = vec4(cc, x/max(W, 1e-4), h1, t); bid = h3; bw = max(w, 1e-4); }
			if (d > 0.0) above = min(above, d+0.25*(1.0-bias));
		}
	}
	bool stem = ds < 0.0 && (!hit || bid < 0.5 || ros) || (!hit && ds < bd); float d = min(hit ? bd : min(bd, 1.0), ds); float ax = abs(L.y); float vein; float hgt; vec3 cl; float tr; float rg;
	float sv = abs(fract(L.x*9.0-ax*1.6)-0.5)*2.0; if (gr || lf > 5.5 && lf < 6.5) sv = abs(fract(L.y*2.5)-0.5)*2.0; vein = max(smoothstep(0.09, 0.0, ax), smoothstep(0.2, 0.0, 1.0-sv)*(gr ? 0.25 : 0.6)*step(lf, 5.5)); float ew = clamp(-bd/max(bw, 0.002)*2.0, 0.0, 1.0);
	cl = mix(c1, c2, clamp(0.5+(L.z-0.5)*(0.6+mv.z)+0.35*(0.5-L.w), 0.0, 1.0)); cl *= 0.94+0.12*tk_noise(uv*vec2(420.0), vec2(420.0), sd); cl = mix(cl, cs, vein*0.35); cl *= mix(0.9, 1.06, sv*(1.0-vein));
	float br = smoothstep(0.62, 0.95, L.x*0.75+(1.0-ew)*0.35+0.5*(tk_fbm(uv, vec2(48.0), 4, 0.6, sd)-0.5)+0.25*bid)*dead*1.6; cl = mix(cl, vec3(0.43, 0.31, 0.17), clamp(br, 0.0, 0.92));
	hgt = 0.35+0.3*z*0.6+0.12*sqrt(ew)-0.05*vein+0.03*sv; tr = (0.85-0.5*vein)*(1.0-0.6*br); rg = 0.52+0.18*vein+0.2*br;
	if (stem) { float e = clamp(-ds/max(stw, 0.001), 0.0, 1.0); hgt = 0.5+0.2*sqrt(e); cl = cs*(0.75+0.25*tk_noise(vec2(uv.x*600.0, uv.y*90.0), vec2(600.0, 90.0), sd)); tr = 0.05; rg = 0.72; }
	alb = cl; surf = vec4(hgt, d*H, tr, rg);
}`),
    code: `vec3 $(name_uv)_a = $alb($uv); vec4 $(name_uv)_s = $surf($uv);
tk_plant($uv, vec4($x0, $y0, $x1, $y1), vec4($form, $leaf, $count, $stems), vec4($size, $width, $angle*0.01745329, 0.0), vec4($bend, $droop, $chaos, 0.0), $stem, $color.rgb, $color2.rgb, $stem_color.rgb, $dead, $rng, $(name_uv)_a, $(name_uv)_s);`,
    outputs: [
      out("rgb", "$(name_uv)_a", "Colour", "Leaf colour, extended past the silhouette."),
      out(
        "rgba",
        "$(name_uv)_s",
        "Surface data",
        "R height, G signed distance to the silhouette, B translucency, A roughness."
      )
    ]
  },
  {
    id: "tk_atlas_strip",
    title: "Strip Into Atlas",
    group: "foliage",
    tags: ["foliage", "atlas", "trim", "bark"],
    desc: "Drops an opaque tiling strip, such as bark, into a foliage atlas so trunk and leaves share one material.",
    inputs: [
      inp("alb", "rgb", "vec3(0.25, 0.3, 0.15)", "Colour of the atlas so far."),
      inp("surf", "rgba", "vec4(0.0, 0.1, 0.0, 0.0)", "Surface data of the atlas so far."),
      inp("strip", "rgb", "vec3(0.4, 0.33, 0.25)", "Colour of the strip.", true),
      inp("h", "f", "0.5", "Height of the strip.", true)
    ],
    params: [
      f("y0", "Top V", 0, 0, 1, "Top edge of the strip.", 0.0001),
      f("y1", "Bottom V", 0.2, 0, 1, "Bottom edge of the strip.", 0.0001),
      i(
        "repeat",
        "Repeats in U",
        2,
        1,
        16,
        "How often the source tile repeats along the strip. The source's full height is fitted into the strip, so a tiling bark also wraps seamlessly around a trunk."
      ),
      f("rough", "Roughness", 0.88, 0, 1, "Strip roughness."),
      f("rough_height", "Height in roughness", 0.1, 0, 1, "High parts get smoother by this much.")
    ],
    global: glsl(""),
    code: "bool $(name_uv)_i = $uv.y >= $y0 && $uv.y < $y1; vec2 $(name_uv)_q = vec2($uv.x*$repeat, ($uv.y-$y0)/($y1-$y0)); float $(name_uv)_h = $h($(name_uv)_q);",
    outputs: [
      out("rgb", "$(name_uv)_i ? $strip($(name_uv)_q) : $alb($uv)", "Colour", "Atlas colour."),
      out(
        "rgba",
        "$(name_uv)_i ? vec4($(name_uv)_h, -0.1, 0.0, clamp($rough-$rough_height*($(name_uv)_h-0.5), 0.0, 1.0)) : $surf($uv)",
        "Surface data",
        "Atlas surface data."
      )
    ]
  },
  {
    id: "tk_foliage_finish",
    title: "Foliage Finish",
    group: "foliage",
    tags: ["foliage", "alpha", "normal", "translucency"],
    desc: "Turns plant data into game-ready channels: a distance-based alpha that survives alpha test and mips, soft leaf normals, translucency for backlight, and self-shadowing AO.",
    inputs: [
      inp("alb", "rgb", "vec3(0.3)", "Colour from the last Plant Card."),
      inp("surf", "rgba", "vec4(0.0, 0.1, 0.0, 0.5)", "Buffered surface data (32 bit).", true)
    ],
    params: [
      f(
        "relief",
        "Relief",
        0.02,
        0.001,
        0.2,
        "Depth of the full height range as a fraction of the sheet."
      ),
      {
        name: "res",
        label: "Normal resolution",
        type: "size",
        first: 8,
        last: 13,
        default: 12,
        shortdesc: "Normal resolution",
        longdesc: "Resolution used for the slope taps."
      },
      f(
        "edge",
        "Alpha edge",
        1.5,
        0.5,
        16,
        "Width of the alpha ramp in texels. Alpha 0.5 is always the true silhouette.",
        0.1
      ),
      f("ao", "AO strength", 0.7, 0, 2, "Shadowing between leaves.")
    ],
    global: glsl(""),
    instance: `vec3 $(name)_nrm(vec2 uv, float e, float s) {
	float c = $surf(uv).x; vec4 r = $surf(uv+vec2(e, 0.0)); vec4 l = $surf(uv-vec2(e, 0.0)); vec4 d = $surf(uv+vec2(0.0, e)); vec4 u = $surf(uv-vec2(0.0, e));
	float x = (r.y < 0.0 ? r.x : c)-(l.y < 0.0 ? l.x : c); float y = (d.y < 0.0 ? d.x : c)-(u.y < 0.0 ? u.x : c);
	return normalize(vec3(x*s/(2.0*e), y*s/(2.0*e), -1.0))*0.5+0.5;
}
float $(name)_ao(vec2 uv, float k) {
	float c = $surf(uv).x; float o = 0.0; for (int i = 0; i < 16; ++i) { float a = 2.39996*float(i); float r = 0.0008*sqrt(float(i)+0.5)*2.2; vec4 q = $surf(uv+r*vec2(cos(a), sin(a))); o += q.y < 0.0 ? clamp((q.x-c)*5.0, 0.0, 1.0) : 0.0; }
	return clamp(1.0-k*o/16.0, 0.0, 1.0);
}`,
    code: "vec4 $(name_uv)_s = $surf($uv);",
    outputs: [
      out(
        "rgb",
        "clamp($alb($uv), vec3(0.1), vec3(0.94))",
        "Albedo",
        "Base colour with built-in edge padding."
      ),
      out(
        "f",
        "clamp(0.5-$(name_uv)_s.y*$res/$edge, 0.0, 1.0)",
        "Opacity",
        "Alpha; 0.5 is the true edge."
      ),
      out("f", "$(name_uv)_s.w", "Roughness", "Roughness."),
      out(
        "rgb",
        "$(name)_nrm($uv, 1.0/$res, $relief)",
        "Normal",
        "Tangent normal in Material Maker's convention; exports as OpenGL or DirectX per target."
      ),
      out("f", "$(name)_ao($uv, $ao)", "AO", "Occlusion between leaves."),
      out(
        "f",
        "$(name_uv)_s.z",
        "Translucency",
        "Light passing through the leaf; use as backlight or subsurface."
      ),
      out("f", "1.0-$(name_uv)_s.x", "Depth", "Inverted height.")
    ]
  }
];
