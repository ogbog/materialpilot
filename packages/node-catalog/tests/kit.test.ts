import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { extractKitCatalog, isPortCompatible, NodeCatalog } from "../src/index.js";

const directory = fileURLToPath(
  new URL("../../../apps/material-maker-bridge/addon/materialpilot/kit", import.meta.url)
);

describe("Trim Kit catalog", () => {
  const catalog = new NodeCatalog();
  const kit = catalog.list().filter((node) => node.typeId.startsWith("mm.kit."));

  it("matches the templates shipped with the bridge", async () => {
    const extracted = await extractKitCatalog(directory);
    expect(extracted).toHaveLength(23);
    expect(new Set(kit.map((node) => node.typeId))).toEqual(
      new Set(extracted.map((node) => node.typeId))
    );
    for (const node of extracted) expect(catalog.get(node.typeId)).toEqual(node);
  });

  it("describes every node, port and parameter in words", () => {
    for (const node of kit) {
      expect(node.description.length, node.typeId).toBeGreaterThan(40);
      for (const parameter of node.parameters)
        expect(parameter.description, `${node.typeId}.${parameter.name}`).not.toBe("");
    }
  });

  it("is found by task words", () => {
    const ids = (query: string) => catalog.search({ query }).map((node) => node.typeId);
    expect(ids("bevel")).toContain("mm.kit.sdf-layer");
    expect(ids("greeble")).toContain("mm.kit.panel-cells");
    expect(ids("foliage")).toContain("mm.kit.plant");
  });

  it("only calls shader helpers that ship in the same template", () => {
    for (const node of kit) {
      const { shader_model: model } = JSON.parse(
        readFileSync(join(directory, `${node.nativeId}.mmg`), "utf8")
      ) as { shader_model: { global: string; code: string; instance: string; outputs: object[] } };
      const source = [model.global, model.code, model.instance, JSON.stringify(model.outputs)].join(
        "\n"
      );
      const defined = new Set(
        [...model.global.matchAll(/^(?:float|void|vec[234]) (\w+)\(/gm)].map((match) => match[1])
      );
      for (const [, name] of source.matchAll(/\b(tk_\w+__\w+)\(/g))
        expect(defined, name).toContain(name);
    }
  });

  it("accepts the colour conversions Material Maker performs", () => {
    expect(isPortCompatible("rgba", "grayscale")).toBe(true);
    expect(isPortCompatible("rgba", "sdf2d")).toBe(false);
  });
});
