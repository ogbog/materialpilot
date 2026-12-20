// Build the starter library through the Material Maker MCP (MaterialPilot) against a running Material Maker 1.8.
// Usage: node build.mjs [materialName ...]   (default: every recipe in ./materials)
import { readdir, mkdir, writeFile, readFile, rm, mkdtemp, copyFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { homedir, tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { Graph } from "./lib/graph.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const repo = resolve(here, "../..");
const godotRoot = join(here, "godot");
const size = Number(process.env.LIB_SIZE ?? 1024);
const imp = (p) => import(pathToFileURL(join(repo, p)).href);
const { BridgeClient } = await imp("packages/bridge-protocol/dist/index.js");
const { NativeBackend } = await imp("apps/mcp-server/dist/backend.js");
const { createMaterialPilotServer } = await imp("apps/mcp-server/dist/server.js");
const { Client } = await imp(
  "apps/mcp-server/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js"
);
const { InMemoryTransport } = await imp(
  "apps/mcp-server/node_modules/@modelcontextprotocol/sdk/dist/esm/inMemory.js"
);

const { client: bridge, capabilities } = await BridgeClient.connectFromRuntimeFile(
  process.env.MATERIALPILOT_RUNTIME_FILE ?? join(homedir(), ".materialpilot", "bridge.json")
);
// Big graphs keep Material Maker's main thread busy compiling shaders (minutes on a software GPU); allow it.
const bridgeTimeout = Number(process.env.LIB_BRIDGE_TIMEOUT_MS ?? 180000);
const request = bridge.request.bind(bridge);
bridge.request = (method, params, timeoutMs) =>
  request(method, params, Math.max(timeoutMs ?? 0, bridgeTimeout));
const backend = new NativeBackend(bridge, capabilities, "workspace-autonomous");
const { server } = createMaterialPilotServer({
  backend,
  permissionMode: "workspace-autonomous",
  workspaceRoot: here
});
const [a, b] = InMemoryTransport.createLinkedPair();
const client = new Client({ name: "starter-library", version: "1" });
await Promise.all([server.connect(b), client.connect(a)]);
const raw = async (name, args) => {
  const r = await client.callTool({ name, arguments: args });
  if (r.isError) throw new Error(`${name}: ${r.content?.[0]?.text?.slice(0, 4000)}`);
  return r;
};
const call = async (name, args) => {
  const text = (await raw(name, args)).content?.find((c) => c.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};
const rev = async (id) => (await backend.getSnapshot(id)).revision;
const pascal = (s) =>
  s
    .split(/[_-]/)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");

// Material Maker's own CLI exporter renders buffered nodes (AO, curvature, emboss) reliably; drive it per material.
const mmDir = process.env.MM_DIR ?? join(homedir(), "mm-src");
const godotBin = process.env.GODOT_BIN ?? join(homedir(), "godot", "godot");
async function exportGodot(recipe, ptex, dir, asset) {
  const tmp = await mkdtemp(join(tmpdir(), "mmexport-"));
  const r = spawnSync(
    process.platform === "win32" ? godotBin : "xvfb-run",
    [
      ...(process.platform === "win32" ? [] : ["-a", godotBin]),
      "--path",
      mmDir,
      "--rendering-driver",
      "vulkan",
      "--export-material",
      "-t",
      "Godot/Godot 4 Standard",
      "-o",
      tmp,
      "--size",
      String(size),
      ptex
    ],
    { encoding: "utf8", timeout: 300000 }
  );
  const stem = join(tmp, recipe.name);
  const maps = {
    albedo: "Albedo",
    orm: "ORM",
    normal: "Normal",
    heightmap: "Height",
    emission: "Emission"
  };
  const have = {};
  for (const [k, v] of Object.entries(maps)) {
    try {
      await copyFile(`${stem}_${k}.png`, join(dir, `${asset}_${v}.png`));
      have[k] = `${asset}_${v}.png`;
    } catch {}
  }
  if (!have.albedo) {
    const why = `${r.stdout ?? ""}\n${r.stderr ?? ""}`
      .split("\n")
      .filter((l) => /SCRIPT ERROR|syntax error|instance:/.test(l))
      .join(" | ");
    throw new Error(`MM export failed for ${recipe.name}: ${why.slice(0, 600)}`);
  }
  if (!recipe.emission && have.emission) {
    await rm(join(dir, have.emission));
    delete have.emission;
  }
  const rel = `res://materials/${recipe.name}/`;
  const ext = Object.entries(have).map(
    ([k, f], i) => `[ext_resource type="Texture2D" path="${rel}${f}" id="${i + 1}_${k}"]`
  );
  const id = (k) => `ExtResource("${Object.keys(have).indexOf(k) + 1}_${k}")`;
  const lines = [
    `[gd_resource type="ORMMaterial3D" load_steps=${ext.length + 1} format=3]`,
    "",
    ...ext,
    "",
    "[resource]",
    `resource_name = "M_${asset.slice(2)}"`,
    `albedo_texture = ${id("albedo")}`,
    `orm_texture = ${id("orm")}`,
    "normal_enabled = true",
    `normal_texture = ${id("normal")}`
  ];
  if (have.heightmap && recipe.heightScale !== 0)
    lines.push(
      "heightmap_enabled = true",
      `heightmap_scale = ${recipe.heightScale ?? 1.5}`,
      `heightmap_texture = ${id("heightmap")}`
    );
  if (have.emission) lines.push("emission_enabled = true", `emission_texture = ${id("emission")}`);
  if (recipe.uv1Scale) lines.push(`uv1_scale = Vector3(${recipe.uv1Scale}, ${recipe.uv1Scale}, 1)`);
  await writeFile(join(dir, `M_${asset.slice(2)}.tres`), lines.join("\n") + "\n");
  await rm(tmp, { recursive: true, force: true });
}

const catalog = await call("catalog_list_nodes", { limit: 2000 });
const wanted = process.argv.slice(2);
const files = (await readdir(join(here, "materials"))).filter((f) => f.endsWith(".mjs")).sort();
const manifest = [];
for (const f of files) {
  const recipe = (await import(pathToFileURL(join(here, "materials", f)).href + `?t=${Date.now()}`))
    .default;
  if (wanted.length && !wanted.includes(recipe.name)) continue;
  const t0 = Date.now();
  try {
    const g = new Graph(catalog);
    g.outputParams = { size: Math.log2(size), depth_scale: 0.5, ...(recipe.output ?? {}) };
    recipe.build(g);
    const created = await call("project_create_material", {
      name: recipe.name,
      idempotencyKey: `lib-${recipe.name}-${randomUUID()}`
    });
    const projectId = created.project?.id ?? created.id;
    const snap = await backend.getSnapshot(projectId);
    const outNode = snap.nodes.find((n) => n.typeId === "mm.output.material");
    await call("graph_apply_patch", {
      patch: {
        patchVersion: "1",
        projectId,
        expectedRevision: snap.revision,
        idempotencyKey: `lib-${recipe.name}-${randomUUID()}`,
        label: `Build ${recipe.title}`,
        dryRun: false,
        operations: g.operations(outNode.id),
        validationPolicy: "structural"
      }
    });
    const asset = `T_${pascal(recipe.name)}`;
    const dir = join(godotRoot, "materials", recipe.name);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    await mkdir(join(here, "ptex"), { recursive: true });
    await call("project_save", {
      projectId,
      path: join(here, "ptex", `${recipe.name}.ptex`),
      expectedRevision: await rev(projectId),
      idempotencyKey: `lib-save-${recipe.name}-${randomUUID()}`,
      overwrite: true
    });
    if (process.env.LIB_DEBUG) {
      const dbg = join("/tmp/dbg", recipe.name);
      await rm(dbg, { recursive: true, force: true });
      await mkdir(dbg, { recursive: true });
      const s2 = await backend.getSnapshot(projectId);
      const byPos = new Map([...g.positions].map(([id, p]) => [`${p.x},${p.y}`, id]));
      for (const n of s2.nodes) {
        const label = byPos.get(`${n.position.x},${n.position.y}`);
        if (!label || n.typeId.includes("comment")) continue;
        try {
          const r = await raw("preview_render_node_output", {
            projectId,
            nodeId: n.id,
            outputPort: 0,
            resolution: 128
          });
          const img = r.content.find((c) => c.type === "image");
          await writeFile(join(dbg, `${label}.png`), Buffer.from(img.data, "base64"));
        } catch (e) {
          process.stderr.write(`  dbg ${label}: ${String(e).slice(0, 200)}\n`);
        }
      }
    }
    await exportGodot(recipe, join(here, "ptex", `${recipe.name}.ptex`), dir, asset);
    const report = await call("diagnostics_validate_standard", { projectId }).catch((e) => ({
      error: String(e)
    }));
    const issues = (report.diagnostics ?? [])
      .filter((d) => d.severity !== "info")
      .map((d) => `${d.code}: ${d.message}`);
    manifest.push({
      name: recipe.name,
      title: recipe.title,
      kind: recipe.kind,
      description: recipe.description,
      nodes: g.nodes.size,
      issues
    });
    process.stderr.write(
      `[lib] ${recipe.name}: ${g.nodes.size} nodes, ${((Date.now() - t0) / 1000).toFixed(1)} s${issues.length ? `, ${issues.length} lint` : ""}\n`
    );
    for (const i of issues) process.stderr.write(`      ${i}\n`);
  } catch (e) {
    process.stderr.write(`[lib] ${recipe.name}: FAILED ${String(e).slice(0, 600)}\n`);
    manifest.push({ name: recipe.name, failed: String(e).slice(0, 600) });
  }
}
await writeFile(
  join(here, `build-report${wanted.length ? "-partial" : ""}.json`),
  JSON.stringify(manifest, null, 2)
);
await client.close();
await server.close();
bridge.close();
process.exit(0);
