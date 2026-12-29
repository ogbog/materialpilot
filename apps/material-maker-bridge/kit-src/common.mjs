// Shared GLSL + helpers for the Trim Kit. Every distance is in sheet UV units, so a bevel of 0.002
// is the same physical width on every strip.
export const COMMON = `
float tk_h(vec2 p) { vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float tk_h3(vec2 p, float s) { return tk_h(p+vec2(s*17.31+3.7, s*7.93+11.1)); }
float tk_wrap(float x) { return x-floor(x+0.5); }
float tk_noise(vec2 p, vec2 per, float s) {
	vec2 i = floor(p); vec2 f = p-i; f = f*f*f*(f*(f*6.0-15.0)+10.0);
	vec2 a = mod(i, per); vec2 b = mod(i+1.0, per);
	return mix(mix(tk_h3(a, s), tk_h3(vec2(b.x, a.y), s), f.x), mix(tk_h3(vec2(a.x, b.y), s), tk_h3(b, s), f.x), f.y);
}
float tk_fbm(vec2 uv, vec2 sc, int oct, float gain, float s) {
	float a = 0.5; float r = 0.0; float n = 0.0;
	for (int i = 0; i < oct; ++i) { r += a*tk_noise(uv*sc, sc, s+float(i)*1.7); n += a; a *= gain; sc *= 2.0; }
	return r/n;
}
vec3 tk_vor(vec2 uv, vec2 sc, float s) {
	vec2 p = uv*sc; vec2 i = floor(p); vec2 f = p-i; float d1 = 9.0; float d2 = 9.0; float id = 0.0;
	for (int y = -1; y <= 1; ++y) for (int x = -1; x <= 1; ++x) {
		vec2 o = vec2(float(x), float(y)); vec2 c = mod(i+o, sc);
		vec2 q = o+vec2(tk_h3(c, s), tk_h3(c, s+5.0))-f; float d = dot(q, q);
		if (d < d1) { d2 = d1; d1 = d; id = tk_h3(c, s+9.0); } else if (d < d2) d2 = d;
	}
	return vec3(sqrt(d1), sqrt(d2), id);
}
float tk_box(vec2 p, vec2 b) { vec2 d = abs(p)-b; return length(max(d, vec2(0.0)))+min(max(d.x, d.y), 0.0); }
float tk_rbox(vec2 p, vec2 b, float r) { r = min(r, min(b.x, b.y)); return tk_box(p, b-vec2(r))-r; }
float tk_cbox(vec2 p, vec2 b, float c) { c = min(c, min(b.x, b.y)); vec2 q = abs(p); return max(tk_box(p, b), (q.x+q.y-(b.x+b.y-c))*0.70710678); }
float tk_seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p-a; vec2 ba = b-a; return length(pa-ba*clamp(dot(pa, ba)/max(dot(ba, ba), 1e-9), 0.0, 1.0)); }
vec2 tk_rot(vec2 p, float a) { float c = cos(a); float s = sin(a); return vec2(c*p.x+s*p.y, -s*p.x+c*p.y); }
float tk_aa(float d) { return clamp(0.5-d*2048.0, 0.0, 1.0); }
vec2 tk_cell_p(vec2 uv, vec4 c) { return vec2(tk_wrap(uv.x-c.x), uv.y-c.y); }
float tk_cell_id(vec4 c, float s) { return tk_h3(floor(c.xy*4096.0+0.5), s); }
`;
export const glsl = (s) => s.trim();
export const f = (name, label, def, min, max, desc, step = 0.001) => ({
  name,
  label,
  type: "float",
  default: def,
  min,
  max,
  step,
  control: "None",
  shortdesc: label,
  longdesc: desc
});
export const i = (name, label, def, min, max, desc) => f(name, label, def, min, max, desc, 1);
export const b = (name, label, def, desc) => ({
  name,
  label,
  type: "boolean",
  default: def,
  shortdesc: label,
  longdesc: desc
});
export const col = (name, label, hex, desc) => {
  const n = (k) => Math.round((parseInt(hex.slice(k, k + 2), 16) / 255) * 1e6) / 1e6;
  return {
    name,
    label,
    type: "color",
    default: { r: n(1), g: n(3), b: n(5), a: 1 },
    shortdesc: label,
    longdesc: desc
  };
};
/** Enum whose value is the option index as a float, so one GLSL function can switch on it. */
export const en = (name, label, def, options, desc) => ({
  name,
  label,
  type: "enum",
  default: def,
  shortdesc: label,
  longdesc: `${desc} Options by index: ${options.map((o, k) => `${k}=${o}`).join(", ")}.`,
  values: options.map((o, k) => ({ name: o, value: `${k}.0` }))
});
export const inp = (name, type, def, desc, fn = false) => ({
  name,
  label: "",
  type,
  default: def,
  shortdesc: desc.split(".")[0],
  longdesc: desc,
  ...(fn ? { function: true } : {})
});
export const out = (type, expr, label, desc) => ({
  type,
  [type]: expr,
  shortdesc: label,
  longdesc: desc
});
