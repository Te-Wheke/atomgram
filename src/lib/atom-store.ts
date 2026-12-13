import { create } from "zustand";
import { buildHash, parseHash } from "@/lib/science/hash";
import { getElement } from "@/lib/science/elements";
import {
  configurationOf,
  displayConfiguration,
  massNumber,
  neutralGround,
  selectElement,
  setElectrons,
  setHydrogenicLevel,
  setNeutrons,
  setProtons,
  showDaughter,
} from "@/lib/science/state";
import { subKey } from "@/lib/science/config";
import type { AtomicState, Representation, Selection, Transition } from "@/lib/science/types";

export type TabId = "atom" | "element" | "nucleus" | "lab" | "lens";
export type LensId = "established" | "model" | "quantum" | "nuclear" | "hypothetical" | "compare" | "limits";
export type BackdropId = "pitch" | "slate" | "charcoal" | "custom";

export type LogEntry = {
  id: number;
  title: string;
  detail: string;
  ok: boolean;
};

type ViewState = {
  representation: Representation;
  style: "cloud" | "isodensity";
  colorMode: "type" | "phase";
  filter: string;
  labels: boolean;
  autoRotate: boolean;
  nodes: boolean;
  valenceRing: boolean;
  backdrop: BackdropId;
  customHex: string;
  tab: TabId;
  lens: LensId;
};

type AtomStore = {
  atom: AtomicState;
  past: AtomicState[];
  future: AtomicState[];
  selection: Selection;
  log: LogEntry[];
  compare: AtomicState | null;
  energy: string;
  ptOpen: boolean;
  seq: number;
  view: ViewState;
  apply: (t: Transition) => void;
  undo: () => void;
  redo: () => void;
  resetGround: () => void;
  setSelection: (selection: Selection) => void;
  patchView: (patch: Partial<ViewState>) => void;
  setEnergy: (energy: string) => void;
  setPtOpen: (open: boolean) => void;
  pinCompare: () => void;
  clearCompare: () => void;
  hydrateFromHash: (hash: string) => void;
};

function keepFilter(filter: string, state: AtomicState): string {
  if (filter === "valence" || filter === "all") return filter;
  const subs = displayConfiguration(state).subs;
  return subs.some((s) => subKey(s.n, s.l) === filter) ? filter : "valence";
}

function pushLog(log: LogEntry[], seq: number, t: Transition): { log: LogEntry[]; seq: number } {
  return {
    seq: seq + 1,
    log: [{ id: seq + 1, title: t.title, detail: t.detail, ok: t.ok }, ...log].slice(0, 14),
  };
}

export const useAtomStore = create<AtomStore>((set, get) => ({
  atom: neutralGround(6),
  past: [],
  future: [],
  selection: null,
  log: [],
  compare: null,
  energy: "",
  ptOpen: false,
  seq: 0,
  view: {
    representation: "bohr",
    style: "cloud",
    colorMode: "type",
    filter: "valence",
    labels: false,
    autoRotate: true,
    nodes: false,
    valenceRing: true,
    backdrop: "pitch",
    customHex: "#000000",
    tab: "atom",
    lens: "established",
  },
  apply: (t) => {
    const s = get();
    if (!t.ok) {
      set(pushLog(s.log, s.seq, t));
      return;
    }
    set({
      past: [...s.past, s.atom].slice(-40),
      future: [],
      atom: t.state,
      view: { ...s.view, filter: keepFilter(s.view.filter, t.state) },
      ...pushLog(s.log, s.seq, t),
    });
  },
  undo: () => {
    const s = get();
    const prev = s.past[s.past.length - 1];
    if (!prev) return;
    set({
      past: s.past.slice(0, -1),
      future: [s.atom, ...s.future].slice(0, 40),
      atom: prev,
      view: { ...s.view, filter: keepFilter(s.view.filter, prev) },
    });
  },
  redo: () => {
    const s = get();
    const next = s.future[0];
    if (!next) return;
    set({
      future: s.future.slice(1),
      past: [...s.past, s.atom].slice(-40),
      atom: next,
      view: { ...s.view, filter: keepFilter(s.view.filter, next) },
    });
  },
  resetGround: () => {
    const s = get();
    get().apply(selectElement(s.atom, s.atom.z));
  },
  setSelection: (selection) => set({ selection }),
  patchView: (patch) => set((s) => ({ view: { ...s.view, ...patch } })),
  setEnergy: (energy) => set({ energy }),
  setPtOpen: (ptOpen) => set({ ptOpen }),
  pinCompare: () => set((s) => ({ compare: { ...s.atom } })),
  clearCompare: () => set({ compare: null }),
  hydrateFromHash: (hash) => {
    const parsed = parseHash(hash);
    if (!parsed.z && !parsed.view && !parsed.sel) return;
    const s = get();
    let atom = s.atom;
    if (parsed.z) {
      atom = neutralGround(parsed.z);
      if (parsed.a != null && parsed.a >= parsed.z) atom = { ...atom, n: parsed.a - parsed.z };
      if (parsed.ne != null) {
        const ne = Math.max(0, Math.min(parsed.z + 12, parsed.ne));
        atom = { ...atom, ne, level: ne === 1 ? 1 : null };
      }
    }
    set({
      atom,
      selection: parsed.sel ?? s.selection,
      view: {
        ...s.view,
        representation: parsed.view ?? s.view.representation,
        filter: keepFilter(s.view.filter, atom),
      },
    });
  },
}));

export function backdropHex(view: ViewState): string {
  if (view.backdrop === "slate") return "#070b12";
  if (view.backdrop === "charcoal") return "#111622";
  if (view.backdrop === "custom" && /^#[0-9a-fA-F]{6}$/.test(view.customHex)) return view.customHex;
  return "#000000";
}

export function currentHash(): string {
  const s = useAtomStore.getState();
  return buildHash({
    symbol: getElement(s.atom.z).symbol,
    a: massNumber(s.atom),
    ne: s.atom.ne,
    view: s.view.representation,
    sel: s.selection,
  });
}

export function suppliedEnergy(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export { configurationOf, setElectrons, setHydrogenicLevel, setNeutrons, setProtons, showDaughter, selectElement };
