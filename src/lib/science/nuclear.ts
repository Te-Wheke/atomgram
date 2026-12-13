/**
 * Empirical nuclear-radius estimate R = 1.2 fm × A^(1/3).
 * A broad liquid-drop fit, not a measured radius of this nuclide.
 */
export function empiricalRadiusFm(a: number): number | null {
  if (a < 1) return null;
  return 1.2 * Math.cbrt(a);
}

export type SemfResult = {
  bindingMeV: number;
  perNucleon: number;
  note: string;
};

/**
 * Weizsäcker semi-empirical mass formula with a common textbook coefficient set.
 * A model estimate. Not an Atomic Mass Evaluation mass.
 */
export function semiEmpiricalBinding(z: number, a: number): SemfResult | null {
  if (z < 1 || a < z || a < 1) return null;
  const n = a - z;
  const aV = 15.8;
  const aS = 18.3;
  const aC = 0.714;
  const aA = 23.2;
  const aP = 12;
  let pairing = 0;
  if (z % 2 === 0 && n % 2 === 0) pairing = aP / Math.sqrt(a);
  else if (z % 2 === 1 && n % 2 === 1) pairing = -aP / Math.sqrt(a);
  const binding =
    aV * a -
    aS * a ** (2 / 3) -
    (aC * z * (z - 1)) / a ** (1 / 3) -
    (aA * (z - n) ** 2) / a +
    pairing;
  return {
    bindingMeV: binding,
    perNucleon: binding / a,
    note: "Weizsäcker estimate with textbook coefficients (aV 15.8, aS 18.3, aC 0.714, aA 23.2, aP 12 MeV). Not an evaluated nuclear mass.",
  };
}

export function decayConstantPerSecond(halfLifeSeconds: number): number {
  return Math.LN2 / halfLifeSeconds;
}

/** Ensemble survival. Not the decay time of one nucleus. */
export function ensembleSurvival(halfLifeSeconds: number, elapsedSeconds: number): number {
  return Math.exp(-decayConstantPerSecond(halfLifeSeconds) * elapsedSeconds);
}

export const YEAR_SECONDS = 365.25 * 24 * 3600;
export const DAY_SECONDS = 24 * 3600;
