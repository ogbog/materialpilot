import { glsl, f, i, en, inp, out } from "./common.mjs";
const seed = f(
  "rng",
  "Seed",
  1,
  0,
  100,
  "Layout seed. Link several nodes to one control to keep them in register.",
  1
);
const range = [
  f("y0", "Top V", 0, 0, 1, "Top edge of the region in sheet V (0 = top of sheet).", 0.0001),
  f("y1", "Bottom V", 1, 0, 1, "Bottom edge of the region in sheet V.", 0.0001)
];
export default [
  {
    id: "tk_strip_cells",
    title: "Strip Cells",
    group: "layout",
    tags: ["trim", "layout", "grid"],
    desc: "Splits a horizontal strip into an even grid of cells that tiles in U. Feed the cells into Shape in Cells, Glyphs in Cells or Place SDF.",
    inputs: [],
    params: [
      ...range,
      i(
        "cols",
        "Columns",
        8,
        1,
        256,
        "Cells across the full sheet width (integer keeps U tiling)."
      ),
      i("rows", "Rows", 1, 1, 128, "Cells down the region."),
      f("stagger", "Row stagger", 0, 0, 1, "Offsets every second row by this fraction of a cell."),
      seed
    ],
    global:
      glsl(`vec4 tk_strip_cells(vec2 uv, float y0, float y1, float cols, float rows, float st) {
	float v = (uv.y-y0)/(y1-y0); float r = clamp(floor(v*rows), 0.0, rows-1.0);
	float o = mod(r, 2.0)*st; float cx = floor(uv.x*cols-o);
	return vec4(fract((cx+0.5+o)/cols), y0+(r+0.5)/rows*(y1-y0), 0.5/cols, 0.5*(y1-y0)/rows);
}`),
    code: "vec4 $(name_uv)_c = tk_strip_cells($uv, $y0, $y1, $cols, $rows, $stagger);",
    outputs: [
      out(
        "rgba",
        "$(name_uv)_c",
        "Cells",
        "Cell under the pixel: centre XY and half size XY, in sheet UV."
      ),
      out(
        "f",
        "($uv.y < $y0 || $uv.y > $y1) ? 0.5 : tk_cell_id($(name_uv)_c, $rng)",
        "Random per cell",
        "A stable random value per cell."
      )
    ]
  },
  {
    id: "tk_panel_cells",
    title: "Panel Cells",
    group: "layout",
    tags: ["trim", "layout", "panels", "greeble", "bsp"],
    desc: "Recursively splits a region into irregular rectangles, like hull plating. Always cuts the longer side and snaps to a design grid, so panels read as engineered instead of random.",
    inputs: [],
    params: [
      ...range,
      i("cols", "Start columns", 2, 1, 32, "Regular columns before splitting."),
      i("rows", "Start rows", 1, 1, 32, "Regular rows before splitting."),
      i("depth", "Split depth", 4, 0, 9, "How many times each cell may split."),
      f("chance", "Split chance", 0.8, 0, 1, "Chance that a cell keeps splitting at each level."),
      i("snap", "Design grid", 64, 4, 512, "Cuts snap to this many lines across the sheet."),
      f("smallest", "Smallest side", 0.03, 0.002, 0.5, "Cells never get narrower than this."),
      f("largest", "Largest side", 0.25, 0.01, 1, "Cells longer than this always split again."),
      seed
    ],
    global:
      glsl(`vec4 tk_panel_cells(vec2 uv, float y0, float y1, float cols, float rows, float depth, float ch, float snap, float mn, float mx, float sd) {
	vec2 p = vec2(fract(uv.x), clamp(uv.y, y0+1e-5, y1-1e-5)); vec2 n = vec2(1.0/cols, (y1-y0)/rows);
	vec2 g = floor((p-vec2(0.0, y0))/n); vec2 lo = vec2(0.0, y0)+g*n; vec2 hi = lo+n;
	for (int k = 0; k < 9; ++k) {
		if (float(k) >= depth) break;
		vec2 key = floor((lo+hi)*2048.0+0.5); float s = sd+float(k)*3.1; vec2 sz = hi-lo;
		if (max(sz.x, sz.y) <= mx && tk_h3(key, s) > ch) break;
		bool vx = sz.x*(0.75+0.5*tk_h3(key, s+0.7)) > sz.y;
		float a = vx ? lo.x : lo.y; float b = vx ? hi.x : hi.y;
		float m = floor(mix(a, b, 0.25+0.5*tk_h3(key, s+1.3))*snap+0.5)/snap;
		if (m-a < mn || b-m < mn) { m = 0.5*(a+b); if (m-a < mn) break; }
		if (vx) { if (p.x < m) hi.x = m; else lo.x = m; } else { if (p.y < m) hi.y = m; else lo.y = m; }
	}
	return vec4(0.5*(lo+hi), 0.5*(hi-lo));
}`),
    code: "vec4 $(name_uv)_c = tk_panel_cells($uv, $y0, $y1, $cols, $rows, $depth, $chance, $snap, $smallest, $largest, $rng);",
    outputs: [
      out(
        "rgba",
        "$(name_uv)_c",
        "Cells",
        "Cell under the pixel: centre XY and half size XY, in sheet UV."
      ),
      out(
        "f",
        "($uv.y < $y0 || $uv.y > $y1) ? 0.5 : tk_cell_id($(name_uv)_c, $rng)",
        "Random per cell",
        "A stable random value per panel."
      )
    ]
  },
  {
    id: "tk_band",
    title: "Strip Band",
    group: "layout",
    tags: ["trim", "mask", "sdf", "strip"],
    desc: "The strip itself as a signed distance band between two V positions. Use it to intersect shapes with a strip or as a material mask.",
    inputs: [],
    params: [
      ...range,
      f(
        "inset",
        "Inset",
        0,
        -0.1,
        0.1,
        "Pulls both edges inward; this is the strip's gutter.",
        0.0001
      )
    ],
    global: glsl(""),
    code: "float $(name_uv)_d = max($y0+$inset-$uv.y, $uv.y-($y1-$inset));",
    outputs: [
      out("sdf2d", "$(name_uv)_d", "Band SDF", "Signed distance to the band."),
      out("f", "tk_aa($(name_uv)_d)", "Mask", "Anti-aliased mask."),
      out(
        "f",
        "clamp(($uv.y-$y0)/($y1-$y0), 0.0, 1.0)",
        "Local V",
        "0 at the top of the strip, 1 at the bottom."
      )
    ]
  },
  {
    id: "tk_cell_shape",
    title: "Shape in Cells",
    group: "sdf",
    tags: ["sdf", "panel", "vent", "bolt", "greeble"],
    desc: "Draws one kind of hard-surface shape inside every cell as an exact signed distance field. Sizes are absolute, so shapes never stretch with the cell.",
    inputs: [
      inp("cells", "rgba", "vec4(0.5, 0.5, 0.5, 0.5)", "Cells from Strip Cells or Panel Cells.")
    ],
    params: [
      en(
        "shape",
        "Shape",
        1,
        [
          "Rectangle",
          "Rounded panel",
          "Chamfered panel",
          "Corner bolts",
          "Vent slots",
          "Circle",
          "Hexagon",
          "Ring",
          "Chevrons",
          "Cross brace",
          "Slanted bars",
          "Notched panel",
          "Edge bolts",
          "Stitches"
        ],
        "What to draw in each cell."
      ),
      f("inset", "Inset", 0.002, -0.05, 0.2, "Gap between the cell border and the shape.", 0.0001),
      f(
        "corner",
        "Corner / radius",
        0.004,
        0,
        0.2,
        "Corner radius, chamfer size, bolt radius or ring thickness.",
        0.0001
      ),
      f(
        "pitch",
        "Pitch",
        0.012,
        0.001,
        0.2,
        "Spacing for slots, bars, chevrons, stitches and edge bolts.",
        0.0001
      ),
      f(
        "fill",
        "Fill",
        0.5,
        0.02,
        0.98,
        "Solid fraction of each pitch, or relative size of single shapes."
      ),
      f("keep", "Keep", 1, 0, 1, "Fraction of the cells that get the shape."),
      f(
        "min_size",
        "Min cell size",
        0,
        0,
        0.3,
        "Skips cells whose short side is smaller than this."
      ),
      f("pick", "Pick seed", 1, 0, 100, "Which cells are kept.", 1)
    ],
    global:
      glsl(`float tk_rep(float x, float half_len, float pitch) { float n = max(floor(2.0*half_len/pitch), 1.0); float w = 2.0*half_len/n; float k = clamp(floor((x+half_len)/w), 0.0, n-1.0); return x+half_len-(k+0.5)*w; }
float tk_cell_shape(vec2 uv, vec4 c, float t, float inset, float r, float pitch, float fill, float keep, float mn, float pick) {
	vec2 p = tk_cell_p(uv, c); vec2 b = c.zw-vec2(inset); if (c.z > 0.499) b.x = 8.0; float m = min(b.x, b.y); float o = min(c.z, c.w);
	if (m <= 0.0 || 2.0*o < mn || tk_cell_id(c, pick+31.0) > keep) return 0.05+max(0.0, -m);
	vec2 q = p; vec2 bb = b; if (b.y > b.x) { q = p.yx; bb = b.yx; }
	if (t < 0.5) return tk_box(p, b);
	if (t < 1.5) return tk_rbox(p, b, r);
	if (t < 2.5) return tk_cbox(p, b, r);
	if (t < 3.5) return length(abs(p)-b)-r;
	if (t < 4.5) { float w = min(pitch, 2.0*bb.x); float x = tk_rep(q.x, bb.x, w); float h = 0.5*w*fill; return tk_rbox(vec2(x, q.y), vec2(h, bb.y), h); }
	if (t < 5.5) return length(p)-m*fill;
	if (t < 6.5) { vec2 a = abs(p); return max(a.x*0.8660254+a.y*0.5, a.y)-m*fill; }
	if (t < 7.5) return abs(length(p)-m*fill)-r;
	if (t < 8.5) { float x = tk_wrap((q.x+abs(q.y))/pitch)*pitch*0.70710678; return max(abs(x)-0.5*pitch*fill*0.70710678, tk_box(q, bb)); }
	if (t < 9.5) { vec2 a = abs(p); return max(min(tk_seg(a, vec2(0.0), b), tk_box(p, vec2(m*fill*0.4)))-r, tk_box(p, b)); }
	if (t < 10.5) { float x = tk_wrap((q.x+q.y)/pitch)*pitch*0.70710678; return max(abs(x)-0.5*pitch*fill*0.70710678, tk_box(q, bb)); }
	if (t < 11.5) { float d = tk_cbox(p, b, r); float s = tk_h3(floor(c.xy*4096.0), pick) < 0.5 ? -1.0 : 1.0; return max(d, -tk_cbox(q-vec2(bb.x*0.35*s, bb.y*s), vec2(bb.x*fill*0.6, r*1.5), r)); }
	if (t < 12.5) { float dx = length(vec2(tk_rep(p.x, b.x, pitch), abs(p.y)-b.y)); float dy = length(vec2(abs(p.x)-b.x, tk_rep(p.y, b.y, pitch))); return min(dx, dy)-r; }
	vec2 a = abs(p); float hx = tk_box(vec2(tk_rep(p.x, b.x, pitch), a.y-b.y), vec2(0.5*pitch*fill-r, 0.0))-r; float hy = tk_box(vec2(a.x-b.x, tk_rep(p.y, b.y, pitch)), vec2(0.0, 0.5*pitch*fill-r))-r; return min(hx, hy);
}`),
    code: "vec4 $(name_uv)_c = $cells($uv);",
    outputs: [
      out(
        "sdf2d",
        "tk_cell_shape($uv, $(name_uv)_c, $shape, $inset, $corner, $pitch, $fill, $keep, $min_size, $pick)",
        "Shape SDF",
        "Signed distance, in sheet UV units."
      ),
      out(
        "f",
        "tk_cell_id($(name_uv)_c, $pick+3.0)",
        "Random per cell",
        "A stable random value per cell."
      )
    ]
  },
  {
    id: "tk_glyphs",
    title: "Glyphs in Cells",
    group: "sdf",
    tags: ["sdf", "decal", "glyph", "marking"],
    desc: "Fills cells with generated markings as signed distance fields: alien lattice script, circuit traces, barcodes, stencil digits, hazard stripes or dashes.",
    inputs: [
      inp("cells", "rgba", "vec4(0.5, 0.5, 0.5, 0.5)", "Cells from Strip Cells or Panel Cells.")
    ],
    params: [
      en(
        "style",
        "Style",
        0,
        [
          "Lattice script",
          "Circuit traces",
          "Barcode",
          "Stencil digits",
          "Hazard stripes",
          "Text lines"
        ],
        "Marking style."
      ),
      f("inset", "Inset", 0.004, 0, 0.2, "Margin inside the cell.", 0.0001),
      f("line", "Line width", 0.0015, 0.0002, 0.05, "Stroke half width.", 0.0001),
      f("density", "Density", 0.55, 0, 1, "How many strokes are drawn."),
      f("keep", "Keep", 1, 0, 1, "Fraction of the cells that get a marking."),
      seed
    ],
    global: glsl(`float tk_digit(vec2 p, vec2 b, float n) {
	int m = int[10](119, 18, 93, 91, 58, 107, 111, 82, 127, 123)[int(clamp(n, 0.0, 9.0))]; vec2 a = b; float d = 1.0;
	if ((m&64) != 0) d = min(d, tk_seg(p, vec2(-a.x, -a.y), vec2(a.x, -a.y)));
	if ((m&32) != 0) d = min(d, tk_seg(p, vec2(-a.x, -a.y), vec2(-a.x, 0.0)));
	if ((m&16) != 0) d = min(d, tk_seg(p, vec2(a.x, -a.y), vec2(a.x, 0.0)));
	if ((m&8) != 0) d = min(d, tk_seg(p, vec2(-a.x, 0.0), vec2(a.x, 0.0)));
	if ((m&4) != 0) d = min(d, tk_seg(p, vec2(-a.x, 0.0), vec2(-a.x, a.y)));
	if ((m&2) != 0) d = min(d, tk_seg(p, vec2(a.x, 0.0), vec2(a.x, a.y)));
	if ((m&1) != 0) d = min(d, tk_seg(p, vec2(-a.x, a.y), vec2(a.x, a.y)));
	return d;
}
float tk_glyphs(vec2 uv, vec4 c, float t, float inset, float w, float dens, float keep, float sd) {
	vec2 p = tk_cell_p(uv, c); vec2 b = c.zw-vec2(inset); float m = min(b.x, b.y); vec2 key = floor(c.xy*4096.0+0.5);
	if (m <= w || tk_h3(key, sd+41.0) > keep) return 0.05;
	float clipd = tk_box(p, b); float d = 0.05;
	if (t < 0.5) {
		vec2 g = vec2(1.0, 1.0)*m; float s = 0.0;
		for (int k = 0; k < 14; ++k) {
			s = sd+float(k)*2.3; if (k > 1 && tk_h3(key, s) > dens) continue;
			vec2 a = floor(vec2(tk_h3(key, s+0.3), tk_h3(key, s+0.6))*3.0)-1.0; float dir = floor(tk_h3(key, s+0.9)*4.0);
			vec2 e = dir < 1.0 ? vec2(1.0, 0.0) : dir < 2.0 ? vec2(0.0, 1.0) : dir < 3.0 ? vec2(1.0, 1.0) : vec2(1.0, -1.0);
			vec2 z = clamp(a+e, vec2(-1.0), vec2(1.0)); d = min(d, tk_seg(p, a*(g-w), z*(g-w)));
			if (k == 3) d = min(d, abs(length(p-a*(g-w)*0.5)-m*0.3));
		}
		return d-w;
	}
	if (t < 1.5) {
		float cs = max(w*5.0, 1e-4); vec2 q = p/cs; vec2 i = floor(q); vec2 f = q-i-0.5;
		
		for (int y = -1; y <= 1; ++y) for (int x = -1; x <= 1; ++x) {
			vec2 o = vec2(float(x), float(y)); vec2 ic = i+o; vec2 zn = floor((ic+vec2(0.0, 0.0))/vec2(9.0, 7.0)); float zr = tk_h3(zn+key, sd+6.0); float lane = zr < 0.5 ? ic.y : ic.x; float lk = tk_h3(vec2(lane, zn.x*7.0+zn.y)+key, sd+2.0); if (lk > dens || zr > 0.86) continue;
			float jog = tk_h3(ic+key, sd); vec2 ee = zr < 0.5 ? vec2(1.0, 0.0) : vec2(0.0, 1.0); if (jog > 0.94) ee = vec2(1.0); if (jog < 0.03) continue;
			d = min(d, tk_seg(f-o, vec2(0.0), ee)*cs); if (tk_h3(ic+key, sd+4.0) < 0.045) d = min(d, abs(length(f-o)*cs-w*1.4)+w*0.4);
		}
		return max(d-w, clipd);
	}
	if (t < 2.5) {
		float x = (p.x+b.x)/(2.0*w); float i = floor(x); float dd = 0.05;
		for (int k = -1; k <= 1; ++k) if (tk_h3(vec2(i+float(k), key.x+key.y), sd) < dens) dd = min(dd, (abs(x-i-float(k)-0.5)-0.5)*2.0*w);
		return max(dd, clipd);
	}
	if (t < 3.5) {
		float hy = min(b.y, w*9.0); if (hy < b.y) { p += vec2(b.x-min(b.x, hy*4.4), b.y-hy); b = vec2(min(b.x, hy*4.4), hy); if (abs(p.x) > b.x || abs(p.y) > b.y) return 0.02; } float n = max(1.0, floor(b.x/(b.y*0.72))); float cw = 2.0*b.x/n; float i = clamp(floor((p.x+b.x)/cw), 0.0, n-1.0);
		vec2 q = vec2(p.x+b.x-(i+0.5)*cw, p.y); d = tk_digit(q, vec2(b.y*0.42, b.y-w), floor(tk_h3(key+vec2(i, 0.0), sd)*10.0));
		return max(d-w, -(abs(q.x)-w*0.35));
	}
	if (t < 4.5) { float pt = max(w*6.0, 1e-4); return max((abs(tk_wrap((p.x+p.y)/pt))-0.25)*pt*0.70710678, clipd); }
	float lh = w*4.0; float i = floor((p.y+b.y)/lh); float y = (p.y+b.y)-(i+0.5)*lh; float x = (p.x+b.x)/(w*3.2); float j = floor(x);
	float on = step(i, 2.0+floor(5.0*tk_h3(key, sd+5.0)))*step(tk_h3(vec2(i, j)+key, sd), dens+0.25)*step(x*w*3.2, 2.0*b.x*(0.55+0.45*tk_h3(vec2(i, 77.0)+key, sd)));
	return max(on > 0.5 ? tk_box(vec2((x-j-0.5)*w*3.2, y), vec2(w*(0.9+0.6*tk_h3(vec2(i, j)+key, sd+1.0)), w*0.9)) : 0.02, clipd);
}`),
    code: "vec4 $(name_uv)_c = $cells($uv);",
    outputs: [
      out(
        "sdf2d",
        "tk_glyphs($uv, $(name_uv)_c, $style, $inset, $line, $density, $keep, $rng)",
        "Glyph SDF",
        "Signed distance to the markings."
      ),
      out(
        "f",
        "tk_cell_id($(name_uv)_c, $rng+3.0)",
        "Random per cell",
        "A stable random value per cell."
      )
    ]
  },
  {
    id: "tk_place",
    title: "Place SDF in Cells",
    group: "sdf",
    tags: ["sdf", "instance", "place"],
    desc: "Stamps any Material Maker 2D SDF, drawn in its usual 0..1 square, into every cell without stretching it and with its distances corrected to sheet units.",
    inputs: [
      inp(
        "src",
        "sdf2d",
        "length($uv-vec2(0.5))-0.4",
        "Shape to stamp, authored in a 0..1 square.",
        true
      ),
      inp("cells", "rgba", "vec4(0.5, 0.5, 0.5, 0.5)", "Cells from Strip Cells or Panel Cells.")
    ],
    params: [
      f("scale", "Scale", 1, 0.05, 4, "Size relative to the cell's short side."),
      f("keep", "Keep", 1, 0, 1, "Fraction of the cells that get the shape."),
      i(
        "turn",
        "Random quarter turns",
        0,
        0,
        1,
        "1 rotates each copy by a random multiple of 90 degrees."
      ),
      seed
    ],
    global: glsl(""),
    code: `vec4 $(name_uv)_c = $cells($uv);
float $(name_uv)_s = 2.0*min($(name_uv)_c.z, $(name_uv)_c.w)*$scale;
vec2 $(name_uv)_p = tk_rot(tk_cell_p($uv, $(name_uv)_c), $turn*1.57079633*floor(4.0*tk_cell_id($(name_uv)_c, $rng+8.0)))/$(name_uv)_s;
float $(name_uv)_o = max(abs($(name_uv)_p.x), abs($(name_uv)_p.y))-0.5;
float $(name_uv)_d = tk_cell_id($(name_uv)_c, $rng) > $keep ? 0.05 : ($(name_uv)_o > 0.5 ? $(name_uv)_o : $src(clamp($(name_uv)_p, vec2(-1.0), vec2(1.0))+vec2(0.5)))*$(name_uv)_s;`,
    outputs: [out("sdf2d", "$(name_uv)_d", "Placed SDF", "Signed distance in sheet units.")]
  },
  {
    id: "tk_place_image",
    title: "Place Image in Cells",
    group: "layout",
    tags: ["decal", "poster", "text", "place"],
    desc: "Stamps a colour image (text, poster, screen) into every cell, stretched to the cell. Outputs the image and its mask.",
    inputs: [
      inp("src", "rgba", "vec4($uv, 0.0, 1.0)", "Image in a 0..1 square.", true),
      inp("cells", "rgba", "vec4(0.5, 0.5, 0.5, 0.5)", "Cells from Strip Cells or Panel Cells.")
    ],
    params: [
      f("inset", "Inset", 0.002, 0, 0.1, "Margin inside the cell.", 0.0001),
      f("keep", "Keep", 1, 0, 1, "Fraction of the cells that get the image."),
      seed
    ],
    global: glsl(""),
    code: `vec4 $(name_uv)_c = $cells($uv);
vec2 $(name_uv)_b = $(name_uv)_c.zw-vec2($inset);
vec2 $(name_uv)_p = tk_cell_p($uv, $(name_uv)_c);
float $(name_uv)_m = tk_cell_id($(name_uv)_c, $rng) > $keep ? 0.0 : tk_aa(tk_box($(name_uv)_p, $(name_uv)_b));
vec4 $(name_uv)_i = $src(clamp($(name_uv)_p/(2.0*$(name_uv)_b)+vec2(0.5), vec2(0.001), vec2(0.999)));`,
    outputs: [
      out("rgba", "$(name_uv)_i", "Image", "The stamped image."),
      out("f", "$(name_uv)_m", "Mask", "Where the image is.")
    ]
  }
];
