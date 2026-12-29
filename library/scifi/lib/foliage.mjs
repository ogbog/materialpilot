import { u, buffer } from "./hard.mjs";
export const FORM = { twig: 0, bough: 1, fern: 2, rosette: 3, grass: 4, leaf: 5 };
export const LEAF = {
  lance: 0,
  oval: 1,
  heart: 2,
  lobed: 3,
  serrated: 4,
  pinnate: 5,
  needle: 6,
  spoon: 7
};
/** Plant atlas: every call draws one card into the sheet. Rectangles are in 64ths, stems start at the bottom edge. */
export class Atlas {
  constructor(g) {
    this.g = g;
  }
  strip(title, y0, y1, colour, h, p = {}) {
    this.link(
      this.g.add(
        title,
        "tk_atlas_strip",
        { y0: u(y0), y1: u(y1), ...p },
        { alb: this.alb, surf: this.surf, strip: colour, h }
      )
    );
  }
  card(title, [x0, y0, x1, y1], form, leaf, p) {
    return this.link(
      this.g.add(
        title,
        "tk_plant",
        { x0: u(x0), y0: u(y0), x1: u(x1), y1: u(y1), form, leaf, ...p },
        { alb: this.alb, surf: this.surf }
      )
    );
  }
  link(n) {
    this.alb = [n, 0];
    this.surf = [n, 1];
    return n;
  }
  finish(p = {}) {
    const g = this.g;
    g.stage(
      "Output",
      "Alpha comes from distance, so cards stay full in the distance instead of thinning out."
    );
    const f = g.add(
      "Foliage finish",
      "tk_foliage_finish",
      { res: 12, ...p },
      {
        alb: buffer(g, "Cached colour", this.alb),
        surf: buffer(g, "Cached surface data", this.surf, true)
      }
    );
    return {
      sinks: {
        albedo_tex: [f, 0],
        opacity_tex: [f, 1],
        roughness_tex: [f, 2],
        normal_tex: [f, 3],
        ao_tex: [f, 4],
        sss_tex: [f, 5],
        depth_tex: [f, 6]
      },
      node: f
    };
  }
}
