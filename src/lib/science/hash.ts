import { findElement } from "./elements.ts";
import type { Representation, Selection } from "./types.ts";

export type HashState = {
  z?: number;
  a?: number;
  ne?: number;
  view?: Representation;
  sel?: Selection;
};

const VIEWS = new Set<Representation>(["bohr", "orbital", "nuclear", "particle"]);

export function parseHash(raw: string): HashState {
  const text = raw.replace(/^#/, "");
  if (!text) return {};
  const params = new URLSearchParams(text);
  const out: HashState = {};
  const el = params.get("el");
  if (el) {
    const found = findElement(el);
    if (found) out.z = found.z;
  }
  const a = Number(params.get("a"));
  if (Number.isInteger(a) && a > 0) out.a = a;
  const ne = Number(params.get("ne"));
  if (Number.isInteger(ne) && ne >= 0) out.ne = ne;
  const view = params.get("view");
  if (view && VIEWS.has(view as Representation)) out.view = view as Representation;
  const sel = params.get("sel");
  if (sel === "proton" || sel === "neutron" || sel === "nucleus") out.sel = { kind: sel };
  else if (sel?.startsWith("shell-")) {
    const n = Number(sel.slice(6));
    if (Number.isInteger(n) && n > 0) out.sel = { kind: "shell", n };
  } else if (sel?.startsWith("orbital-")) {
    out.sel = { kind: "orbital", sub: sel.slice(8) };
  } else if (sel === "electron") out.sel = { kind: "electron", n: 1 };
  return out;
}

export function buildHash(input: {
  symbol: string;
  a: number;
  ne: number;
  view: Representation;
  sel: Selection;
}): string {
  const params = new URLSearchParams();
  params.set("el", input.symbol);
  params.set("a", String(input.a));
  params.set("ne", String(input.ne));
  params.set("view", input.view);
  if (input.sel) {
    if (input.sel.kind === "shell") params.set("sel", `shell-${input.sel.n}`);
    else if (input.sel.kind === "orbital") params.set("sel", `orbital-${input.sel.sub}`);
    else if (input.sel.kind === "electron") params.set("sel", "electron");
    else params.set("sel", input.sel.kind);
  }
  return params.toString();
}
