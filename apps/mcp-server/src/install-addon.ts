import { cpSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ADDON_DIRECTORY = "materialpilot";
export const AUTOLOAD_LINE =
  'MaterialPilotBridge="*res://addons/materialpilot/bridge/bridge_server.gd"';
export const PLUGIN_PATH = "res://addons/materialpilot/plugin.cfg";

export type InstallAddonResult = {
  addonPath: string;
  projectFile: string;
  backupFile: string | null;
  autoloadAdded: boolean;
  pluginEnabled: boolean;
};

/** Finds the bundled GDScript bridge: next to the npm bundle, or in the source checkout. */
export function locateAddonSource(fromUrl: string = import.meta.url): string {
  const here = dirname(fileURLToPath(fromUrl));
  const candidates = [
    resolve(here, "../addon", ADDON_DIRECTORY),
    resolve(here, "../../material-maker-bridge/addon", ADDON_DIRECTORY),
    resolve(here, "../../../apps/material-maker-bridge/addon", ADDON_DIRECTORY)
  ];
  const found = candidates.find((candidate) => existsSync(join(candidate, "plugin.cfg")));
  if (!found)
    throw new Error(`Unable to find the bridge addon. Looked in:\n${candidates.join("\n")}`);
  return found;
}

function upsertSectionLine(
  text: string,
  section: string,
  key: string,
  line: string
): { text: string; changed: boolean } {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/u);
  const header = `[${section}]`;
  const start = lines.findIndex((value) => value.trim() === header);
  if (start === -1) {
    const trimmed = text.replace(/(\r?\n)*$/u, "");
    return { text: `${trimmed}${eol}${eol}${header}${eol}${eol}${line}${eol}`, changed: true };
  }
  let end = lines.findIndex((value, index) => index > start && /^\[.+\]\s*$/u.test(value.trim()));
  if (end === -1) end = lines.length;
  for (let index = start + 1; index < end; index += 1) {
    if (lines[index]?.startsWith(`${key}=`)) {
      if (lines[index] === line) return { text, changed: false };
      lines[index] = line;
      return { text: lines.join(eol), changed: true };
    }
  }
  let insertAt = end;
  while (insertAt > start + 1 && lines[insertAt - 1]?.trim() === "") insertAt -= 1;
  lines.splice(insertAt, 0, line);
  return { text: lines.join(eol), changed: true };
}

function enabledPluginsLine(text: string): string {
  const match = /^enabled=PackedStringArray\((.*)\)\s*$/mu.exec(text);
  const existing = match?.[1]
    ? [...match[1].matchAll(/"([^"]*)"/gu)].map((entry) => entry[1] ?? "")
    : [];
  if (!existing.includes(PLUGIN_PATH)) existing.push(PLUGIN_PATH);
  return `enabled=PackedStringArray(${existing.map((entry) => `"${entry}"`).join(", ")})`;
}

/**
 * Copies the native bridge into a Material Maker source project and registers its autoload and
 * editor plugin in project.godot. Material Maker must be closed while this runs.
 */
export function installAddon(
  materialMakerPath: string,
  addonSource: string = locateAddonSource()
): InstallAddonResult {
  const root = resolve(materialMakerPath);
  const projectFile = join(root, "project.godot");
  if (!existsSync(projectFile) || !statSync(projectFile).isFile()) {
    throw new Error(
      `${root} is not a Material Maker source project (no project.godot). Point this at the folder you launch Material Maker from with Godot.`
    );
  }
  const original = readFileSync(projectFile, "utf8");
  if (!/config\/name="?Material Maker/iu.test(original)) {
    throw new Error(`${projectFile} does not look like Material Maker's project.`);
  }

  const addonPath = join(root, "addons", ADDON_DIRECTORY);
  rmSync(addonPath, { recursive: true, force: true });
  cpSync(addonSource, addonPath, { recursive: true });

  const autoload = upsertSectionLine(original, "autoload", "MaterialPilotBridge", AUTOLOAD_LINE);
  const plugins = upsertSectionLine(
    autoload.text,
    "editor_plugins",
    "enabled",
    enabledPluginsLine(autoload.text)
  );
  let backupFile: string | null = null;
  if (plugins.text !== original) {
    backupFile = `${projectFile}.materialpilot.bak`;
    if (!existsSync(backupFile)) writeFileSync(backupFile, original);
    writeFileSync(projectFile, plugins.text);
  }
  return {
    addonPath,
    projectFile,
    backupFile,
    autoloadAdded: autoload.changed,
    pluginEnabled: plugins.changed
  };
}
