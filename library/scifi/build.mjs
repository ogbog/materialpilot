// Builds the sci-fi trim sheets in a running Material Maker through the MCP and saves the .ptex graphs.
// Usage: node build.mjs [material ...]
import { readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { homedir } from "node:os";
import { randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Graph } from "./lib/graph.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const imp = (p) => import(pathToFileURL(resolve(here, "../..", p)).href);
const { BridgeClient } = await imp("packages/bridge-protocol/dist/index.js");
const { NativeBackend } = await imp("apps/mcp-server/dist/backend.js");
const { createMaterialPilotServer } = await imp("apps/mcp-server/dist/server.js");
const sdk = "apps/mcp-server/node_modules/@modelcontextprotocol/sdk/dist/esm";
const { Client } = await imp(`${sdk}/client/index.js`);
const { InMemoryTransport } = await imp(`${sdk}/inMemory.js`);

const { client: bridge, capabilities } = await BridgeClient.connectFromRuntimeFile(
  process.env.MATERIALPILOT_RUNTIME_FILE ?? join(homedir(), ".materialpilot", "bridge.json")
);
const request = bridge.request.bind(bridge);
bridge.request = (method, params, timeout) =>
  request(method, params, Math.max(timeout ?? 0, 180000));
const backend = new NativeBackend(bridge, capabilities, "workspace-autonomous");
const { server } = createMaterialPilotServer({
  backend,
  permissionMode: "workspace-autonomous",
  workspaceRoot: here
});
const [a, b] = InMemoryTransport.createLinkedPair();
const mcp = new Client({ name: "scifi-trims", version: "1" });
await Promise.all([server.connect(b), mcp.connect(a)]);
const call = async (name, args) => {
  const r = await mcp.callTool({ name, arguments: args });
  const text = r.content?.find((c) => c.type === "text")?.text ?? "";
  if (r.isError) throw new Error(`${name}: ${text.slice(0, 1500)}`);
  return JSON.parse(text);
};
const catalog = backend.catalog.list();
const wanted = process.argv.slice(2);
let failed = 0;
for (const file of (await readdir(join(here, "materials"))).sort()) {
  const recipe = (await import(pathToFileURL(join(here, "materials", file)).href)).default;
  if (wanted.length && !wanted.includes(recipe.name)) continue;
  const started = Date.now();
  try {
    const g = new Graph(catalog);
    g.output = { size: 12, depth_scale: 0.2, ...recipe.output };
    const sinks = recipe.build(g);
    const key = () => `scifi-${recipe.name}-${randomUUID()}`;
    const created = await call("project_create_material", {
      name: recipe.name,
      idempotencyKey: key()
    });
    const projectId = created.project?.id ?? created.id;
    const snapshot = await backend.getSnapshot(projectId);
    const material = snapshot.nodes.find((n) => n.typeId === "mm.output.material");
    await call("graph_apply_patch", {
      patch: {
        patchVersion: "1",
        projectId,
        expectedRevision: snapshot.revision,
        idempotencyKey: key(),
        label: `Build ${recipe.title}`,
        dryRun: false,
        operations: g.operations(material.id, sinks),
        validationPolicy: "structural"
      }
    });
    await call("project_save", {
      projectId,
      path: join(here, "ptex", `${recipe.name}.ptex`),
      expectedRevision: (await backend.getSnapshot(projectId)).revision,
      idempotencyKey: key(),
      overwrite: true
    });
    const report = await call("diagnostics_validate_standard", { projectId });
    const issues = (report.diagnostics ?? [])
      .filter((d) => d.severity !== "info")
      .map((d) => `${d.code}: ${d.message}`);
    process.stdout.write(
      `${recipe.name}: ${g.nodes.length} nodes, ${g.edges.length} wires, ${g.stages.length} stages, ${g.controls.length} controls, ${((Date.now() - started) / 1000).toFixed(1)} s, ${issues.length} lint\n${issues
        .slice(0, 8)
        .map((i) => `  ${i}\n`)
        .join("")}`
    );
  } catch (error) {
    failed = 1;
    process.stdout.write(`${recipe.name}: FAILED ${String(error).slice(0, 1800)}\n`);
  }
}
await mcp.close();
await server.close();
bridge.close();
process.exit(failed);
