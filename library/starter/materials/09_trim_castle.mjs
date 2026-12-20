import { buildTrimsheet, strips } from "../lib/trim.mjs";
export default {
  name: "trim_castle",
  title: "Castle Trim Sheet",
  kind: "trimsheet",
  description:
    "Stylized castle trim sheet (horizontal strips, tile in U). 1024 px = 2 m at 512 px/m. Strips top to bottom: big stone blocks, bullnose molding, wood beam, iron strap, small bricks, plaster.",
  build(g) {
    this.strips = buildTrimsheet(
      g,
      [
        { label: "Stone blocks", size: 0.25, build: strips.stoneBlocks({ rows: 4, cols: 4 }) },
        { label: "Bullnose molding", size: 0.125, build: strips.molding({}) },
        { label: "Wood beam", size: 0.125, build: strips.woodBeam({}) },
        {
          label: "Iron strap",
          size: 0.0625,
          build: strips.ironStrap({ rivetRows: 16, rivetCols: 24 })
        },
        {
          label: "Small bricks",
          size: 0.1875,
          build: strips.stoneBlocks({
            rows: 16,
            cols: 8,
            palette: ["#7a3a2a", "#9a5234", "#b06a40"],
            seed: 0.66
          })
        },
        { label: "Plaster", size: 0.25, build: strips.plaster({}) }
      ],
      { rimAmount: 0.4 }
    );
  }
};
