# Material Maker MCP

An MCP server that lets AI agents (Claude, Codex, Cursor and other MCP clients) build, edit,
validate, preview and export real, editable procedural materials in
[Material Maker](https://github.com/RodZill4/material-maker) 1.7 and 1.8.

It drives Material Maker's native graph and undo APIs through an authenticated local bridge, so the
node graph stays editable for artists. 151 typed tools cover nodes, connections, validation,
previews, engine export profiles (Godot, Unreal, Unity HDRP/URP, Blender), channel packing, trim
sheets, texel density, VRAM budgets and Auto Export live links.

Material Maker MCP is a fork of [MaterialPilot](https://github.com/SS-360/materialpilot) by Sam
Sankar, under the Apache License 2.0. See `NOTICE`.

## Setup

1. Run Material Maker from source (the bridge is a Godot addon), then close it.
2. Install the bridge into that checkout:

   ```bash
   npx material-maker-mcp install-addon /path/to/material-maker
   ```

3. Add the server to your MCP client, for example Claude Desktop:

   ```json
   {
     "mcpServers": {
       "material-maker": {
         "command": "npx",
         "args": ["-y", "material-maker-mcp"],
         "env": {
           "MATERIALPILOT_PERMISSION_MODE": "workspace-autonomous",
           "MATERIALPILOT_WORKSPACE_ROOTS": "/path/to/textures"
         }
       }
     }
   }
   ```

4. Start Material Maker. The server connects automatically, even if your client started first.

Permission modes: `observe`, `assisted` (default), `workspace-autonomous`, `developer`.
`MATERIALPILOT_WORKSPACE_ROOTS` lists folders it may save and export into (`;` on Windows, `:`
elsewhere).

Full documentation: https://github.com/ogbog/materialpilot
