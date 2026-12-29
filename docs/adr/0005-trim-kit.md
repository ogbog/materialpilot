# ADR 0005: Trim Kit shader templates

Status: accepted.

Material Maker's stock nodes cannot do some trim-sheet work without long, unreadable chains: bevels in physical units, irregular panel layouts, metallic-safe coats, plant cards with distance-based alpha. Custom shaders solve this, but custom-code writes stay disabled by default (ADR 0004).

The bridge therefore ships 23 reviewed shader templates in `addons/materialpilot/kit`. A client sends only a known id such as `mm.kit.sdf-layer` plus parameter values. The bridge looks the id up in that folder and never accepts GLSL, file paths or unknown ids from a client.

Material Maker stores each node inline in the `.ptex`, so finished graphs open in a stock Material Maker without this addon. Offline saving of kit nodes is refused, because the shader text lives in the bridge.
