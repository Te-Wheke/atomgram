const factCache = [1];

function fact(n: number): number {
  if (n < 0) throw new Error("factorial of a negative");
  while (factCache.length <= n) {
    const i = factCache.length;
    factCache[i] = factCache[i - 1] * i;
  }
  return factCache[n];
}

/** Associated Laguerre L_k^α(x) by the standard three-term recurrence. */
export function assocLaguerre(k: number, alpha: number, x: number): number {
  if (k <= 0) return 1;
  let prev = 1;
  let cur = 1 + alpha - x;
  if (k === 1) return cur;
  for (let n = 1; n < k; n++) {
    const next = ((2 * n + 1 + alpha - x) * cur - (n + alpha) * prev) / (n + 1);
    prev = cur;
    cur = next;
  }
  return cur;
}

/**
 * Hydrogenic radial function R_nl(r) in atomic units (a0 = 1).
 * Exact for one-electron atoms. Not an exact multi-electron orbital.
 */
export function radialR(n: number, l: number, z: number, r: number): number {
  if (n < 1 || l < 0 || l >= n || z <= 0 || r < 0) return 0;
  const rho = (2 * z * r) / n;
  const norm = Math.sqrt(
    ((2 * z) / n) ** 3 * (fact(n - l - 1) / (2 * n * fact(n + l))),
  );
  const radialNode = l === 0 ? 1 : rho ** l;
  return norm * Math.exp(-rho / 2) * radialNode * assocLaguerre(n - l - 1, 2 * l + 1, rho);
}

/**
 * Real spherical-harmonic angular factor, cartesian, unnormalised.
 * Sign is the conventional wavefunction sign, not a physical colour.
 * Orbital index: p = px, py, pz; d = dz2, dxz, dyz, dxy, dx2-y2;
 * f = fz3, fxz2, fyz2, fxyz, fz(x2-y2), fx(x2-3y2), fy(3x2-y2).
 */
export function signedAngular(l: number, mi: number, x: number, y: number, z: number): number {
  const r2 = x * x + y * y + z * z;
  if (r2 < 1e-16) return l === 0 ? 1 : 0;
  const r = Math.sqrt(r2);
  if (l === 0) return 1;
  if (l === 1) {
    if (mi === 0) return x / r;
    if (mi === 1) return y / r;
    return z / r;
  }
  if (l === 2) {
    if (mi === 0) return (2 * z * z - x * x - y * y) / r2;
    if (mi === 1) return (x * z) / r2;
    if (mi === 2) return (y * z) / r2;
    if (mi === 3) return (x * y) / r2;
    return (x * x - y * y) / r2;
  }
  const r3 = r2 * r;
  if (mi === 0) return (z * (5 * z * z - 3 * r2)) / r3;
  if (mi === 1) return (x * (5 * z * z - r2)) / r3;
  if (mi === 2) return (y * (5 * z * z - r2)) / r3;
  if (mi === 3) return (x * y * z) / r3;
  if (mi === 4) return (z * (x * x - y * y)) / r3;
  if (mi === 5) return (x * (x * x - 3 * y * y)) / r3;
  return (y * (3 * x * x - y * y)) / r3;
}

/** Rounded Rydberg energy used by the non-relativistic hydrogenic formula. */
export const RYDBERG_EV = 13.598;

export function hydrogenicEnergyEv(z: number, n: number): number {
  return (-RYDBERG_EV * z * z) / (n * n);
}

export function transitionEnergyEv(z: number, nInitial: number, nFinal: number): number {
  return hydrogenicEnergyEv(z, nFinal) - hydrogenicEnergyEv(z, nInitial);
}

/** hc in eV·nm, rounded. Wavelength of a photon with energy ΔE. */
export const HC_EV_NM = 1239.8;

export function photonWavelengthNm(deltaEev: number): number | null {
  const e = Math.abs(deltaEev);
  if (e < 1e-9) return null;
  return HC_EV_NM / e;
}

export type Cloud = {
  positions: Float32Array;
  signs: Int8Array;
  density: Float32Array;
};

const cloudCache = new Map<string, Cloud>();

function volumeDensity(n: number, l: number, mi: number, x: number, y: number, z: number): { d: number; sign: number } {
  const r = Math.sqrt(x * x + y * y + z * z);
  const radial = radialR(n, l, 1, r);
  const ang = signedAngular(l, mi, x, y, z);
  return { d: radial * radial * ang * ang, sign: ang >= 0 ? 1 : -1 };
}

/** Monte Carlo sample of |R Y|² for a hydrogenic orbital at Z = 1. Scale by 1/Zeff to resize. */
export function hydrogenCloud(n: number, l: number, mi: number, count = 640): Cloud {
  const key = `${n}:${l}:${mi}:${count}`;
  const hit = cloudCache.get(key);
  if (hit) return hit;

  const rMax = Math.max(6, n * n * 5.5);
  let maxD = 1e-12;
  for (let i = 0; i < 2500; i++) {
    const r = rMax * Math.cbrt(Math.random());
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const st = Math.sqrt(Math.max(0, 1 - u * u));
    const sample = volumeDensity(n, l, mi, r * st * Math.cos(phi), r * st * Math.sin(phi), r * u);
    if (sample.d > maxD) maxD = sample.d;
  }
  maxD *= 1.25;

  const pos = new Float32Array(count * 3);
  const signs = new Int8Array(count);
  const density = new Float32Array(count);
  let filled = 0;
  let guard = 0;
  while (filled < count && guard < count * 120) {
    guard += 1;
    const r = rMax * Math.cbrt(Math.random());
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const st = Math.sqrt(Math.max(0, 1 - u * u));
    const x = r * st * Math.cos(phi);
    const y = r * st * Math.sin(phi);
    const z = r * u;
    const sample = volumeDensity(n, l, mi, x, y, z);
    if (Math.random() * maxD > sample.d) continue;
    const o = filled * 3;
    pos[o] = x;
    pos[o + 1] = y;
    pos[o + 2] = z;
    signs[filled] = sample.sign;
    density[filled] = sample.d;
    filled += 1;
  }

  const cloud: Cloud = {
    positions: pos.subarray(0, filled * 3),
    signs: signs.subarray(0, filled),
    density: density.subarray(0, filled),
  };
  cloudCache.set(key, cloud);
  return cloud;
}

/** Keep samples near a mid-high density so the draw reads as a boundary, not a solid ball. */
export function isodensityMask(density: Float32Array): boolean[] {
  let maxD = 0;
  for (let i = 0; i < density.length; i++) if (density[i] > maxD) maxD = density[i];
  const lo = maxD * 0.18;
  const hi = maxD * 0.62;
  const mask: boolean[] = [];
  for (let i = 0; i < density.length; i++) mask.push(density[i] >= lo && density[i] <= hi);
  return mask;
}
