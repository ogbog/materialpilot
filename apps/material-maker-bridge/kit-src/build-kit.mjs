// Compiles kit-src/*.mjs into self-contained Material Maker nodes (addon/materialpilot/kit/*.mmg).
// Each node carries only the shared GLSL it calls, renamed with its own prefix, so any mix of kit
// nodes compiles in one shader and a saved .ptex opens in a Material Maker without this addon.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { COMMON } from "./common.mjs";
import layout from "./layout.mjs";
import height from "./height.mjs";
import surface from "./surface.mjs";
import foliage from "./foliage.mjs";

const outDir = join(fileURLToPath(new URL(".", import.meta.url)), "../addon/materialpilot/kit");
const functions = COMMON.trim()
  .split(/\n(?=[a-z]\w* tk_)/)
  .map((code) => ({ code: code.trim(), name: /(tk_\w+)\s*\(/.exec(code)[1] }));
const calls = (code, name) => new RegExp(`\\b${name}\\s*\\(`).test(code);
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const node of [...layout, ...height, ...surface, ...foliage]) {
  const text = [
    node.global,
    node.instance ?? "",
    node.code,
    ...node.outputs.map((o) => o[o.type])
  ].join("\n");
  const used = new Set();
  const visit = (code) =>
    functions.forEach((fn) => {
      if (!used.has(fn.name) && calls(code, fn.name)) {
        used.add(fn.name);
        visit(fn.code);
      }
    });
  visit(text);
  const rename = (s) => s.replace(/\btk_(\w+)(?=\s*\()/g, `${node.id}__$1`);
  const global = rename(
    [...functions.filter((fn) => used.has(fn.name)).map((fn) => fn.code), node.global]
      .filter(Boolean)
      .join("\n")
  );
  const model = {
    name: node.title,
    kit: node.id,
    group: node.group,
    tags: node.tags,
    shortdesc: node.title,
    longdesc: node.desc,
    global,
    instance: rename(node.instance ?? ""),
    code: rename(node.code),
    inputs: node.inputs,
    outputs: node.outputs.map((o) => ({ ...o, [o.type]: rename(o[o.type]) })),
    parameters: node.params
  };
  writeFileSync(
    join(outDir, `${node.id}.mmg`),
    JSON.stringify(
      {
        name: node.id,
        type: "shader",
        node_position: { x: 0, y: 0 },
        parameters: Object.fromEntries(node.params.map((p) => [p.name, p.default])),
        seed_int: 0,
        shader_model: model
      },
      null,
      "\t"
    ) + "\n"
  );
}

// Refresh the MCP catalog so agents can discover the kit (needs a built @materialpilot/node-catalog).
const { extractKitCatalog } = await import(
  new URL("../../../packages/node-catalog/dist/extractor.js", import.meta.url)
);
const descriptors = await extractKitCatalog(outDir);
writeFileSync(
  fileURLToPath(new URL("../../../packages/node-catalog/src/kit.json", import.meta.url)),
  JSON.stringify({ descriptors }, null, 2) + "\n"
);
process.stdout.write(`Built ${descriptors.length} Trim Kit nodes\n`);
