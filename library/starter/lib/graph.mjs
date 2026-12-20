// Tiny DSL that compiles a material recipe into one MaterialPilot graph patch.
export const hex = (h, a = 1) => {
  const v = h.replace("#", "");
  const n = (i) => parseInt(v.slice(i, i + 2), 16) / 255;
  return { kind: "color", r: n(0), g: n(2), b: n(4), a };
};
export const grad = (stops) => ({
  kind: "gradient",
  stops: stops.map(([offset, c]) => ({ offset, color: typeof c === "string" ? hex(c) : c }))
});
export const BLEND = {
  normal: 0,
  multiply: 2,
  screen: 3,
  overlay: 4,
  softlight: 6,
  lighten: 9,
  darken: 10,
  add: 12,
  addsub: 13
};
export const MATH = {
  add: 0,
  sub: 1,
  mul: 2,
  div: 3,
  pow: 6,
  abs: 7,
  min: 13,
  max: 14,
  lt: 15,
  smoothstep: 20,
  mod: 23,
  sqrt: 36
};

export class Graph {
  constructor(catalog) {
    this.byNative = new Map(catalog.map((n) => [n.nativeId, n]));
    this.byType = new Map(catalog.map((n) => [n.typeId, n]));
    this.nodes = new Map();
    this.edges = [];
    this.outputs = [];
    this.frames = [];
    this.controls = [];
    this.outputParams = {};
    this.aliases = new Map();
  }
  desc(type) {
    const d = this.byType.get(type) ?? this.byNative.get(type);
    if (!d) throw new Error(`Unknown node type ${type}`);
    return d;
  }
  /** Add a node. `inputs` maps input port -> "node" | "node:port". Returns the id. */
  n(id, type, params = {}, inputs = {}, opts = {}) {
    if (this.nodes.has(id)) throw new Error(`Duplicate node ${id}`);
    const d = this.desc(type);
    for (const k of Object.keys(params))
      if (
        !d.parameters.some(
          (p) =>
            p.name === k ||
            (p.name.includes("#") && new RegExp(`^${p.name.replace("#", "\\d+")}$`).test(k))
        )
      )
        throw new Error(
          `${id}: ${d.nativeId} has no param ${k} (has ${d.parameters.map((p) => p.name)})`
        );
    this.nodes.set(id, {
      id,
      d,
      params,
      frame: opts.frame ?? this.currentFrame,
      genericSize: opts.genericSize
    });
    for (const [port, src] of Object.entries(inputs)) this.c(src, id, port);
    return id;
  }
  /** Clamped linear remap of a greyscale signal built from math nodes with constants kept in 0..1. */
  remap(id, src, inMin, inMax, outMin = 0, outMax = 1) {
    const up = inMax > inMin;
    const steps = [];
    let cur = this.n(
      `${id}_o`,
      "math",
      up ? { op: MATH.sub, default_in2: inMin } : { op: MATH.sub, default_in1: inMin },
      up ? { in1: src } : { in2: src }
    );
    cur = this.n(
      `${id}_s`,
      "math",
      { op: MATH.div, default_in2: Math.abs(inMax - inMin), clamp: true },
      { in1: cur }
    );
    if (outMin === 0 && outMax === 1) return this.alias(id, cur);
    if (outMax > outMin) {
      cur = this.n(`${id}_r`, "math", { op: MATH.mul, default_in2: outMax - outMin }, { in1: cur });
      return outMin
        ? this.n(id, "math", { op: MATH.add, default_in2: outMin, clamp: true }, { in1: cur })
        : this.alias(id, cur);
    }
    cur = this.n(`${id}_r`, "math", { op: MATH.mul, default_in2: outMin - outMax }, { in1: cur });
    return this.n(id, "math", { op: MATH.sub, default_in1: outMin, clamp: true }, { in2: cur });
  }
  alias(id, target) {
    this.aliases.set(id, target);
    return id;
  }
  port(id, port, dir) {
    const node = this.nodes.get(id);
    if (!node) throw new Error(`Unknown node ${id}`);
    const list = dir === "out" ? node.d.outputs : node.d.inputs;
    if (port === undefined) return list[0]?.name ?? 0;
    if (typeof port === "number") return port;
    if (!list.some((p) => p.name === port) && !/^\d+$/.test(port))
      throw new Error(
        `${id} (${node.d.nativeId}) has no ${dir} port ${port}; has ${list.map((p) => p.name)}`
      );
    return /^\d+$/.test(port) ? Number(port) : port;
  }
  c(src, to, toPort) {
    let [from, fromPort] = src.split(":");
    if (this.aliases.has(from)) [from, fromPort = fromPort] = this.aliases.get(from).split(":");
    this.edges.push({ from, fromPort, to, toPort });
  }
  out(channel, src) {
    let [from, fromPort] = src.split(":");
    if (this.aliases.has(from)) [from, fromPort = fromPort] = this.aliases.get(from).split(":");
    this.outputs.push({ channel, from, fromPort });
  }
  frame(title, text) {
    this.currentFrame = title;
    this.frames.push({ title, text });
  }
  control(name, label, links) {
    this.controls.push({
      name,
      label,
      links: links.map(([nodeId, parameter]) => ({ nodeId, parameter }))
    });
  }
  depth() {
    const memo = new Map();
    const preds = new Map();
    for (const e of this.edges) (preds.get(e.to) ?? preds.set(e.to, []).get(e.to)).push(e.from);
    const d = (id, seen = new Set()) => {
      if (memo.has(id)) return memo.get(id);
      if (seen.has(id)) throw new Error(`cycle at ${id}`);
      seen.add(id);
      const v = Math.max(-1, ...(preds.get(id) ?? []).map((p) => d(p, seen))) + 1;
      memo.set(id, v);
      return v;
    };
    for (const id of this.nodes.keys()) d(id);
    return memo;
  }
  operations(outputNodeId) {
    const t = (id) => `t_${id}`;
    const depth = this.depth();
    const rows = new Map();
    const pos = new Map();
    for (const id of this.nodes.keys()) {
      const col = depth.get(id);
      const row = rows.get(col) ?? 0;
      rows.set(col, row + 1);
      pos.set(id, { x: col * 320, y: row * 260 });
    }
    this.positions = pos;
    const maxCol = Math.max(...depth.values());
    const ops = [
      { type: "node.move", nodeId: outputNodeId, position: { x: (maxCol + 1) * 320, y: 0 } }
    ];
    for (const [k, v] of Object.entries(this.outputParams))
      ops.push({ type: "node.set_parameter", nodeId: outputNodeId, parameter: k, value: v });
    // One comment frame per stage, sized to the nodes it holds.
    for (const f of this.frames) {
      const members = [...this.nodes.values()]
        .filter((n) => n.frame === f.title)
        .map((n) => pos.get(n.id));
      if (!members.length) continue;
      const x0 = Math.min(...members.map((p) => p.x)) - 40,
        y0 = Math.min(...members.map((p) => p.y)) - 90;
      const x1 = Math.max(...members.map((p) => p.x)) + 300,
        y1 = Math.max(...members.map((p) => p.y)) + 240;
      ops.push({
        type: "node.create",
        tempId: t(`frame_${f.title}`),
        nodeTypeId: "mm.workflow.comment",
        position: { x: x0, y: y0 },
        displayName: f.title,
        parameters: {},
        comment: { title: f.title, text: f.text ?? "", size: { width: x1 - x0, height: y1 - y0 } }
      });
    }
    for (const n of this.nodes.values())
      ops.push({
        type: "node.create",
        tempId: t(n.id),
        nodeTypeId: n.d.typeId,
        position: pos.get(n.id),
        displayName: n.id,
        parameters: n.params,
        ...(n.genericSize ? { genericSize: n.genericSize } : {})
      });
    for (const e of this.edges)
      ops.push({
        type: "connection.create",
        fromNodeId: t(e.from),
        fromPort: this.port(e.from, e.fromPort, "out"),
        toNodeId: t(e.to),
        toPort: this.port(e.to, e.toPort, "in")
      });
    for (const o of this.outputs)
      ops.push({
        type: "connection.create",
        fromNodeId: t(o.from),
        fromPort: this.port(o.from, o.fromPort, "out"),
        toNodeId: outputNodeId,
        toPort: o.channel
      });
    if (this.controls.length)
      ops.push({
        type: "node.create",
        tempId: "t_controls",
        nodeTypeId: "mm.workflow.remote-controls",
        position: { x: -400, y: 0 },
        displayName: "Controls",
        parameters: {},
        remoteControls: this.controls.map((c) => ({
          ...c,
          description: c.label,
          links: c.links.map((l) => ({ nodeId: t(l.nodeId), parameter: l.parameter }))
        }))
      });
    return ops;
  }
}
