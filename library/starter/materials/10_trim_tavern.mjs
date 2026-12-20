import { buildTrimsheet, strips } from "../lib/trim.mjs";
export default {
  name: "trim_tavern",
  title: "Tavern Trim Sheet",
  kind: "trimsheet",
  description:
    "Warm timber-frame trim sheet (horizontal strips, tile in U). Strips: dark beam, plaster, light board, iron band, stone plinth, roof-edge board.",
  build(g) {
    this.strips = buildTrimsheet(
      g,
      [
        {
          label: "Dark beam",
          size: 0.1875,
          build: strips.woodBeam({ palette: ["#2e1a10", "#4e3020", "#6e4a2e"] })
        },
        {
          label: "Plaster",
          size: 0.3125,
          build: strips.plaster({ palette: ["#c9b48e", "#e6d6b4"], seed: 0.31 })
        },
        {
          label: "Light board",
          size: 0.125,
          build: strips.woodBeam({ palette: ["#6a4426", "#9a6a3a", "#c4925a"] })
        },
        {
          label: "Iron band",
          size: 0.0625,
          build: strips.ironStrap({ rivetRows: 16, rivetCols: 16 })
        },
        {
          label: "Stone plinth",
          size: 0.25,
          build: strips.stoneBlocks({
            rows: 16,
            cols: 8,
            palette: ["#5d5a58", "#77716a", "#958b7d"],
            seed: 0.47
          })
        },
        {
          label: "Edge board",
          size: 0.0625,
          build: strips.woodBeam({ palette: ["#4a2c1a", "#7a4e2c", "#a8743f"] })
        }
      ],
      { rimAmount: 0.4 }
    );
  }
};
