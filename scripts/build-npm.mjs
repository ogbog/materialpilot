// Bundles the MCP server and the native bridge addon into a single publishable npm package
// (packaging/npm). Workspace packages are inlined; runtime dependencies stay external.
import { build } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const out = resolve(root, "packaging/npm");
const manifest = JSON.parse(await readFile(resolve(out, "package.json"), "utf8"));

// Every third-party runtime dependency of the bundled workspace packages must be declared, so it
// stays external and is installed by npm instead of being inlined as CommonJS.
const workspaceManifests = [
  "apps/mcp-server",
  "packages/bridge-protocol",
  "packages/domain",
  "packages/graph-engine",
  "packages/node-catalog",
  "packages/ptex",
  "packages/security",
  "packages/validator"
];
for (const dir of workspaceManifests) {
  const pkg = JSON.parse(await readFile(resolve(root, dir, "package.json"), "utf8"));
  for (const [dep, range] of Object.entries(pkg.dependencies ?? {})) {
    if (range.startsWith("workspace:")) continue;
    if (!manifest.dependencies[dep]) {
      throw new Error(`${pkg.name} depends on ${dep}; add it to packaging/npm/package.json`);
    }
  }
}

await rm(resolve(out, "dist"), { recursive: true, force: true });
await rm(resolve(out, "addon"), { recursive: true, force: true });

await build({
  entryPoints: [resolve(root, "apps/mcp-server/src/main.ts")],
  outfile: resolve(out, "dist/main.js"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  external: Object.keys(manifest.dependencies),
  banner: { js: "#!/usr/bin/env node" },
  legalComments: "linked",
  logLevel: "warning"
});

// esbuild keeps the source shebang too; leave exactly one.
const bundlePath = resolve(out, "dist/main.js");
const bundle = await readFile(bundlePath, "utf8");
await writeFile(bundlePath, bundle.replace(/^(#!.*\n)(#!.*\n)/u, "$1"));

await mkdir(resolve(out, "addon"), { recursive: true });
await cp(
  resolve(root, "apps/material-maker-bridge/addon/materialpilot"),
  resolve(out, "addon/materialpilot"),
  { recursive: true }
);
for (const file of ["LICENSE", "NOTICE"]) await cp(resolve(root, file), resolve(out, file));

const serverJson = JSON.parse(await readFile(resolve(root, "server.json"), "utf8"));
if (serverJson.name !== manifest.mcpName) throw new Error("server.json name must match mcpName");
if (serverJson.version !== manifest.version) throw new Error("server.json version mismatch");
if (serverJson.packages?.[0]?.version !== manifest.version) {
  throw new Error("server.json package version mismatch");
}

process.stderr.write(`Built ${manifest.name}@${manifest.version} in ${out}\n`);
