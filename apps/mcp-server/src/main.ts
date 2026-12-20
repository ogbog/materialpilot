#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { BridgeClient } from "@materialpilot/bridge-protocol";
import type { PermissionMode } from "@materialpilot/domain";
import { InMemoryBackend, NativeBackend, type MaterialBackend } from "./backend.js";
import { startHttpServer } from "./http.js";
import { installAddon } from "./install-addon.js";
import { createLiveBackend } from "./live-backend.js";
import { createMaterialPilotServer } from "./server.js";

function permissionMode(): PermissionMode {
  const value = process.env.MATERIALPILOT_PERMISSION_MODE ?? "assisted";
  if (!["observe", "assisted", "workspace-autonomous", "developer"].includes(value)) {
    throw new Error(`Invalid MATERIALPILOT_PERMISSION_MODE: ${value}`);
  }
  return value as PermissionMode;
}

async function main(): Promise<void> {
  const mode = permissionMode();
  const backend = await selectBackend(mode);
  const httpPort = process.env.MATERIALPILOT_HTTP_PORT;
  if (httpPort) {
    const token = process.env.MATERIALPILOT_HTTP_TOKEN;
    if (!token) throw new Error("MATERIALPILOT_HTTP_TOKEN is required for Streamable HTTP mode.");
    const http = await startHttpServer({
      port: Number(httpPort),
      token,
      backend,
      permissionMode: mode
    });
    process.stderr.write(`MaterialPilot MCP listening on http://127.0.0.1:${httpPort}/mcp\n`);
    const shutdown = async () => {
      await http.close();
      process.exitCode = 0;
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
    return;
  }
  const { server } = createMaterialPilotServer({ backend, permissionMode: mode });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write("MaterialPilot MCP connected over STDIO\n");
}

async function connectNative(mode: PermissionMode, quiet = false): Promise<MaterialBackend | null> {
  const runtimeFile =
    process.env.MATERIALPILOT_RUNTIME_FILE ?? join(homedir(), ".materialpilot", "bridge.json");
  if (!existsSync(runtimeFile)) return null;
  try {
    const { client, capabilities } = await BridgeClient.connectFromRuntimeFile(runtimeFile);
    process.stderr.write(
      `MaterialPilot connected to native instance ${capabilities.instanceId} (Material Maker ${capabilities.materialMakerVersion}).\n`
    );
    return new NativeBackend(client, capabilities, mode);
  } catch (error) {
    if (!quiet) {
      process.stderr.write(
        `MaterialPilot native bridge connection failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
    return null;
  }
}

async function selectBackend(mode: PermissionMode): Promise<MaterialBackend> {
  if (process.env.MATERIALPILOT_OFFLINE === "1")
    return new InMemoryBackend({ permissionMode: mode });
  const initial = await connectNative(mode);
  if (!initial) {
    process.stderr.write(
      "MaterialPilot native bridge not reachable; offline graph mode is active and MaterialPilot will connect when Material Maker starts.\n"
    );
  }
  return createLiveBackend(initial ?? new InMemoryBackend({ permissionMode: mode }), {
    connect: () => connectNative(mode, true),
    isLive: (backend) => backend instanceof NativeBackend && backend.connected
  });
}

const SERVER_VERSION = "0.2.0";

const USAGE = `material-maker-mcp: MCP server for Material Maker (MaterialPilot)

Usage:
  material-maker-mcp                         Start the MCP server over STDIO
  material-maker-mcp install-addon <mm-dir>  Install the native bridge into a Material Maker source checkout
  material-maker-mcp --version | --help
`;

function runCommand(args: string[]): boolean {
  const [command, ...rest] = args;
  if (command === undefined) return false;
  if (command === "--version" || command === "-v") {
    process.stdout.write(`${SERVER_VERSION}\n`);
    return true;
  }
  if (command === "--help" || command === "-h") {
    process.stdout.write(USAGE);
    return true;
  }
  if (command === "install-addon") {
    const target = rest[0];
    if (!target) throw new Error("install-addon needs the Material Maker source folder.");
    const result = installAddon(target);
    process.stdout.write(
      [
        `Installed the bridge into ${result.addonPath}`,
        result.autoloadAdded || result.pluginEnabled
          ? `Registered the autoload and plugin in ${result.projectFile}` +
            (result.backupFile ? ` (backup: ${result.backupFile})` : "")
          : `${result.projectFile} already registers the bridge`,
        "Start Material Maker, then your MCP client."
      ].join("\n") + "\n"
    );
    return true;
  }
  throw new Error(`Unknown command: ${command}\n\n${USAGE}`);
}

(async () => {
  if (runCommand(process.argv.slice(2))) return;
  await main();
})().catch((error: unknown) => {
  process.stderr.write(
    `MaterialPilot MCP failed: ${error instanceof Error ? error.stack : String(error)}\n`
  );
  process.exitCode = 1;
});
