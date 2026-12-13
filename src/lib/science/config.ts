import type { Sub } from "./types.ts";

export const AUFBAU: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [2, 0],
  [2, 1],
  [3, 0],
  [3, 1],
  [4, 0],
  [3, 2],
  [4, 1],
  [5, 0],
  [4, 2],
  [5, 1],
  [6, 0],
  [4, 3],
  [5, 2],
  [6, 1],
  [7, 0],
  [5, 3],
  [6, 2],
  [7, 1],
];

const CORES: Record<string, string> = {
  He: "1s2",
  Ne: "1s2 2s2 2p6",
  Ar: "1s2 2s2 2p6 3s2 3p6",
  Kr: "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6",
  Xe: "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6",
  Rn: "1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6 4f14 5d10 6s2 6p6",
};

export function expandConfig(text: string): string {
  let out = text.trim();
  for (let i = 0; i < 3; i++) {
    out = out.replace(/\[(He|Ne|Ar|Kr|Xe|Rn)\]/g, (_, k: string) => CORES[k] ?? "");
  }
  return out.replace(/\s+/g, " ").trim();
}

export function parseSubs(text: string): Sub[] {
  const expanded = expandConfig(text);
  const subs: Sub[] = [];
  const re = /(\d)([spdf])(\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(expanded))) {
    const n = Number(m[1]);
    const l = "spdf".indexOf(m[2]);
    const e = Number(m[3]);
    const hit = subs.find((s) => s.n === n && s.l === l);
    if (hit) hit.e += e;
    else subs.push({ n, l, e });
  }
  return subs;
}

export function subKey(n: number, l: number): string {
  return `${n}${"spdf"[l] ?? "?"}`;
}

export function sumElectrons(subs: readonly Sub[]): number {
  return subs.reduce((a, s) => a + s.e, 0);
}

export function capacity(l: number): number {
  return 2 * (2 * l + 1);
}

export function aufbauSubs(electrons: number): Sub[] {
  const levels: Sub[] = [];
  let left = electrons;
  for (const [n, l] of AUFBAU) {
    if (left <= 0) break;
    const take = Math.min(capacity(l), left);
    levels.push({ n, l, e: take });
    left -= take;
  }
  return levels;
}

export function removeElectrons(subs: readonly Sub[], count: number): Sub[] {
  const levels = subs.map((s) => ({ ...s }));
  let left = count;
  while (left > 0) {
    let best = -1;
    for (let i = 0; i < levels.length; i++) {
      if (levels[i].e <= 0) continue;
      if (best < 0) {
        best = i;
        continue;
      }
      const a = levels[i];
      const b = levels[best];
      if (a.n > b.n || (a.n === b.n && a.l > b.l)) best = i;
    }
    if (best < 0) break;
    levels[best].e -= 1;
    left -= 1;
  }
  return levels.filter((s) => s.e > 0);
}

export function addElectrons(subs: readonly Sub[], count: number): Sub[] {
  const levels = subs.map((s) => ({ ...s }));
  let left = count;
  let guard = 0;
  while (left > 0 && guard < 80) {
    guard += 1;
    let placed = false;
    for (const [n, l] of AUFBAU) {
      const cap = capacity(l);
      let slot = levels.find((s) => s.n === n && s.l === l);
      if (!slot) {
        slot = { n, l, e: 0 };
        levels.push(slot);
      }
      if (slot.e < cap) {
        slot.e += 1;
        left -= 1;
        placed = true;
        break;
      }
    }
    if (!placed) break;
  }
  return levels.filter((s) => s.e > 0).sort((a, b) => a.n - b.n || a.l - b.l);
}

export function shellsOf(subs: readonly Sub[]): number[] {
  if (subs.length === 0) return [];
  const maxN = Math.max(...subs.map((s) => s.n));
  const shells: number[] = [];
  for (let n = 1; n <= maxN; n++) {
    shells.push(subs.filter((s) => s.n === n).reduce((a, s) => a + s.e, 0));
  }
  while (shells.length > 0 && shells[shells.length - 1] === 0) shells.pop();
  return shells;
}

export function valenceElectrons(subs: readonly Sub[]): number {
  const shells = shellsOf(subs);
  for (let i = shells.length - 1; i >= 0; i--) {
    if (shells[i] > 0) return shells[i];
  }
  return 0;
}

/** Highest principal shell, plus any partly filled d or f subshell. */
export function isOuterSub(sub: Sub, subs: readonly Sub[]): boolean {
  if (subs.length === 0) return false;
  const maxN = Math.max(...subs.map((s) => s.n));
  if (sub.n === maxN) return true;
  if (sub.l >= 2 && sub.e > 0 && sub.e < capacity(sub.l)) return true;
  return false;
}

export function formatSubs(subs: readonly Sub[]): string {
  return [...subs]
    .sort((a, b) => a.n - b.n || a.l - b.l)
    .map((s) => `${s.n}${"spdf"[s.l]}${s.e}`)
    .join(" ");
}

export function shorthand(subs: readonly Sub[]): { core: string | null; rest: Sub[] } {
  const order = ["Rn", "Xe", "Kr", "Ar", "Ne", "He"] as const;
  const have = new Map(subs.map((s) => [`${s.n}:${s.l}`, s.e]));
  for (const name of order) {
    const core = parseSubs(`[${name}]`);
    if (core.every((c) => (have.get(`${c.n}:${c.l}`) ?? 0) >= c.e)) {
      const left = new Map(have);
      for (const c of core) left.set(`${c.n}:${c.l}`, (left.get(`${c.n}:${c.l}`) ?? 0) - c.e);
      const rest = [...left.entries()]
        .filter(([, e]) => e > 0)
        .map(([k, e]) => {
          const [n, l] = k.split(":").map(Number);
          return { n, l, e };
        })
        .sort((a, b) => a.n - b.n || a.l - b.l);
      return { core: name, rest };
    }
  }
  return { core: null, rest: [...subs] };
}

/**
 * Slater shielding for one electron in `target`.
 * Textbook grouping: (1s)(2s,2p)(3s,3p)(3d)(4s,4p)…
 * Same-group others 0.35 (0.30 in 1s). For s/p, n−1 contributes 0.85 and deeper 1.
 * For d/f, every inner electron contributes 1. Electrons in a higher shell contribute 0.
 */
export function slaterZeff(target: Sub, subs: readonly Sub[], z: number): number {
  let sigma = 0;
  let skippedSelf = false;
  for (const s of subs) {
    for (let i = 0; i < s.e; i++) {
      const sameOrbital = s.n === target.n && s.l === target.l;
      if (sameOrbital && !skippedSelf) {
        skippedSelf = true;
        continue;
      }
      sigma += slaterSigma(target, s.n, s.l);
    }
  }
  return Math.max(0.65, z - sigma);
}

function sameSlaterGroup(target: Sub, n: number, l: number): boolean {
  if (target.l >= 2) return n === target.n && l === target.l;
  return target.l <= 1 && n === target.n && l <= 1;
}

function slaterSigma(target: Sub, n: number, l: number): number {
  if (n > target.n) return 0;
  if (sameSlaterGroup(target, n, l)) return target.n === 1 ? 0.3 : 0.35;
  if (target.l <= 1) {
    if (n === target.n - 1) return 0.85;
    if (n < target.n - 1) return 1;
    return 0;
  }
  if (n < target.n || (n === target.n && l < target.l)) return 1;
  return 0;
}

/** Hund occupancy: one electron per orbital, then pairs. Order is px, py, pz… */
export function hundOccupancy(l: number, electrons: number): number[] {
  const orbitals = 2 * l + 1;
  const occ = Array.from({ length: orbitals }, () => 0);
  let left = Math.max(0, Math.min(electrons, capacity(l)));
  for (let i = 0; i < orbitals && left > 0; i++) {
    occ[i] = 1;
    left -= 1;
  }
  for (let i = 0; i < orbitals && left > 0; i++) {
    occ[i] = 2;
    left -= 1;
  }
  return occ;
}
