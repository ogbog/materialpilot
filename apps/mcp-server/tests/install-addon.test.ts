import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  AUTOLOAD_LINE,
  PLUGIN_PATH,
  installAddon,
  locateAddonSource
} from "../src/install-addon.js";

const roots: string[] = [];

function fakeMaterialMaker(projectText: string): string {
  const root = mkdtempSync(join(tmpdir(), "mm-install-"));
  roots.push(root);
  writeFileSync(join(root, "project.godot"), projectText);
  return root;
}

const PROJECT = `config_version=5

[application]

config/name="Material Maker"

[autoload]

mm_globals="*res://material_maker/globals.gd"

[rendering]

renderer/rendering_method="gl_compatibility"
`;

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("install-addon", () => {
  it("finds the bridge addon in a source checkout", () => {
    expect(existsSync(join(locateAddonSource(), "plugin.cfg"))).toBe(true);
  });

  it("copies the addon and registers the autoload and plugin once", () => {
    const root = fakeMaterialMaker(PROJECT);
    const first = installAddon(root);
    expect(existsSync(join(root, "addons/materialpilot/bridge/bridge_server.gd"))).toBe(true);
    expect(first.autoloadAdded).toBe(true);
    expect(first.pluginEnabled).toBe(true);
    expect(readFileSync(`${join(root, "project.godot")}.materialpilot.bak`, "utf8")).toBe(PROJECT);

    const text = readFileSync(join(root, "project.godot"), "utf8");
    const autoload = text.slice(text.indexOf("[autoload]"), text.indexOf("[rendering]"));
    expect(autoload).toContain("mm_globals=");
    expect(autoload).toContain(AUTOLOAD_LINE);
    expect(text).toContain(`[editor_plugins]\n\nenabled=PackedStringArray("${PLUGIN_PATH}")`);

    const second = installAddon(root);
    expect(second.autoloadAdded).toBe(false);
    expect(second.pluginEnabled).toBe(false);
    expect(readFileSync(join(root, "project.godot"), "utf8")).toBe(text);
  });

  it("keeps other enabled plugins and CRLF line endings", () => {
    const root = fakeMaterialMaker(
      PROJECT.replace(/\n/gu, "\r\n") +
        '\r\n[editor_plugins]\r\n\r\nenabled=PackedStringArray("res://addons/other/plugin.cfg")\r\n'
    );
    installAddon(root);
    const text = readFileSync(join(root, "project.godot"), "utf8");
    expect(text).toContain(
      `enabled=PackedStringArray("res://addons/other/plugin.cfg", "${PLUGIN_PATH}")`
    );
    expect(text.replace(/\r\n/gu, "")).not.toContain("\n");
  });

  it("refuses folders that are not Material Maker", () => {
    const empty = mkdtempSync(join(tmpdir(), "mm-install-"));
    roots.push(empty);
    expect(() => installAddon(empty)).toThrow(/project.godot/u);
    const other = fakeMaterialMaker('[application]\nconfig/name="Some Game"\n');
    mkdirSync(join(other, "addons"));
    expect(() => installAddon(other)).toThrow(/Material Maker/u);
  });
});
