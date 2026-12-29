// Recipe DSL: compiles a readable material description into one Material Maker MCP graph patch.
// Every node gets a sentence-like title, every stage a frame, and columns run left to right.
export const hex = (h) => {
  const n = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
  return { kind: "color", r: n(1), g: n(3), b: n(5), a: 1 };
};
export const grad = (stops) => ({
  kind: "gradient",
  stops: stops.map(([offset, c]) => ({ offset, color: hex(c) }))
});

export class Graph {
  constructor(catalog) {
    this.types = new Map(
      catalog.flatMap((d) => [
        [d.typeId, d],
        [d.nativeId, d]
      ])
    );
    this.nodes = [];
    this.edges = [];
    this.stages = [];
    this.controls = [];
    this.output = {};
  }
  /** Start a frame. Nodes added until the next stage() belong to it. */
  stage(title, note = "") {
    this.current = { title, note, nodes: [] };
    this.stages.push(this.current);
  }
  /** Add a node. `wires` maps input name -> node or [node, outputIndex]. Returns the node. */
  add(title, type, params = {}, wires = {}) {
    const d = this.types.get(type);
    if (!d) throw new Error(`Unknown node type ${type}`);
    const values = {};
    for (const [k, v] of Object.entries(params)) {
      const p = d.parameters.find((q) => q.name === k);
      if (!p)
        throw new Error(
          `${title}: ${type} has no parameter ${k} (${d.parameters.map((q) => q.name)})`
        );
      values[k] = typeof v === "string" && v.startsWith("#") ? hex(v) : v;
    }
    const node = { title, d, params: values, id: `t_${this.nodes.length}`, stage: this.current };
    this.nodes.push(node);
    this.current.nodes.push(node);
    for (const [port, src] of Object.entries(wires)) if (src) this.wire(src, node, port);
    return node;
  }
  wire(src, node, port) {
    const [from, out] = Array.isArray(src) ? src : [src, 0];
    const index = node.d.inputs.findIndex((p) => p.name === port);
    if (index < 0)
      throw new Error(
        `${node.title}: ${node.d.nativeId} has no input ${port} (${node.d.inputs.map((p) => p.name)})`
      );
    if (!from?.id) throw new Error(`${node.title}.${port}: bad source`);
    this.edges.push({ from, out, node, index });
  }
  /** A control on the Remote panel that drives one parameter on one or more nodes. */
  control(label, links, description = "") {
    this.controls.push({ label, links, description });
  }
  operations(outputNodeId, sinks) {
    const W = 400,
      H = 330,
      ops = [];
    let x0 = 0;
    const pos = new Map();
    for (const s of this.stages.filter((q) => q.nodes.length)) {
      const inside = new Set(s.nodes),
        depth = new Map();
      const d = (n) => {
        if (!depth.has(n)) {
          depth.set(n, 0);
          depth.set(
            n,
            Math.max(
              -1,
              ...this.edges.filter((e) => e.node === n && inside.has(e.from)).map((e) => d(e.from))
            ) + 1
          );
        }
        return depth.get(n);
      };
      s.nodes.forEach(d);
      const rows = new Map();
      for (const n of s.nodes) {
        // Wrap long chains into rows of six so frames stay screen sized.
        const c = depth.get(n) % 6,
          band = Math.floor(depth.get(n) / 6),
          key = `${band}:${c}`,
          r = rows.get(key) ?? 0;
        rows.set(key, r + 1);
        n.slot = { c, band, r };
      }
      const bandRows = [];
      for (const n of s.nodes)
        bandRows[n.slot.band] = Math.max(bandRows[n.slot.band] ?? 0, n.slot.r + 1);
      let cols = 0,
        height = 0;
      for (const n of s.nodes) {
        const above = bandRows.slice(0, n.slot.band).reduce((a, b) => a + b, 0);
        pos.set(n, { x: x0 + 40 + n.slot.c * W, y: 120 + (above + n.slot.r) * H });
        cols = Math.max(cols, n.slot.c + 1);
        height = Math.max(height, (above + n.slot.r + 1) * H);
      }
      ops.push({
        type: "node.create",
        tempId: `t_f${ops.length}`,
        nodeTypeId: "mm.workflow.comment",
        position: { x: x0, y: 0 },
        displayName: `Stage ${s.title}`,
        parameters: {},
        comment: {
          title: s.title,
          text: s.note,
          size: { width: cols * W + 60, height: height + 150 }
        }
      });
      x0 += cols * W + 140;
    }
    ops.unshift({ type: "node.move", nodeId: outputNodeId, position: { x: x0, y: 120 } });
    for (const [k, v] of Object.entries(this.output))
      ops.push({ type: "node.set_parameter", nodeId: outputNodeId, parameter: k, value: v });
    for (const n of this.nodes)
      ops.push({
        type: "node.create",
        tempId: n.id,
        nodeTypeId: n.d.typeId,
        position: pos.get(n),
        displayName: n.title,
        parameters: n.params
      });
    for (const e of this.edges)
      ops.push({
        type: "connection.create",
        fromNodeId: e.from.id,
        fromPort: e.out,
        toNodeId: e.node.id,
        toPort: e.index
      });
    for (const [channel, src] of Object.entries(sinks)) {
      const [from, out] = Array.isArray(src) ? src : [src, 0];
      ops.push({
        type: "connection.create",
        fromNodeId: from.id,
        fromPort: out,
        toNodeId: outputNodeId,
        toPort: channel
      });
    }
    if (this.controls.length)
      ops.push({
        type: "node.create",
        tempId: "t_controls",
        nodeTypeId: "mm.workflow.remote-controls",
        position: { x: -460, y: 0 },
        displayName: "Art direction",
        parameters: {},
        remoteControls: this.controls.map((c, i) => ({
          name: `param${i}`,
          label: c.label,
          description: c.description || c.label,
          links: c.links.map(([n, parameter]) => ({ nodeId: n.id, parameter }))
        }))
      });
    return ops;
  }
}
