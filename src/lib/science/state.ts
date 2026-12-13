import {
  addElectrons,
  removeElectrons,
  shellsOf,
  shorthand,
  subKey,
  valenceElectrons,
} from "./config.ts";
import { getElement } from "./elements.ts";
import { findNuclide } from "./isotopes.ts";
import { photonWavelengthNm, RYDBERG_EV, transitionEnergyEv } from "./quantum.ts";
import type { AtomicState, Sub, Transition } from "./types.ts";

export const MAX_NEUTRONS = 220;
export const MAX_EXTRA_ELECTRONS = 12;

export function massNumber(state: AtomicState): number {
  return state.z + state.n;
}

export function netCharge(state: AtomicState): number {
  return state.z - state.ne;
}

export function cloneState(state: AtomicState): AtomicState {
  return { z: state.z, n: state.n, ne: state.ne, level: state.level };
}

export function neutralGround(z: number): AtomicState {
  const el = getElement(z);
  const ne = z;
  return {
    z,
    n: Math.max(0, el.commonA - z),
    ne,
    level: ne === 1 ? 1 : null,
  };
}

export type ConfigView = {
  subs: Sub[];
  basis: "tabulated-ground" | "predicted-aufbau" | "removal-rule" | "aufbau-addition" | "empty";
  note: string;
  shorthand: string;
  shells: number[];
  valence: number;
};

export function configurationOf(state: AtomicState): ConfigView {
  if (state.ne <= 0) {
    return {
      subs: [],
      basis: "empty",
      note: "No electrons. This is a bare nucleus in the counting model, not a simulated plasma.",
      shorthand: "—",
      shells: [],
      valence: 0,
    };
  }
  const el = getElement(state.z);
  const neutral = el.subs.map((s) => ({ ...s }));
  let subs: Sub[];
  let basis: ConfigView["basis"];
  let note: string;
  if (state.ne === state.z && el.configBasis === "evaluated") {
    subs = neutral;
    basis = "tabulated-ground";
    note = "Tabulated neutral ground configuration, including known exceptions such as chromium and copper. Not rebuilt with a naive Aufbau fill.";
  } else if (state.ne === state.z && el.configBasis === "predicted") {
    subs = neutral;
    basis = "predicted-aufbau";
    note = "Aufbau filling used as a prediction. Superheavy ground configurations are not treated as measured.";
  } else if (state.ne < state.z) {
    subs = removeElectrons(neutral, state.z - state.ne);
    basis = "removal-rule";
    note = "Electrons removed from the highest principal shell first, and from the highest subshell if those tie. This is the usual chemistry rule. It is not a measured spectrum for every ion.";
  } else {
    subs = addElectrons(neutral, state.ne - state.z);
    basis = "aufbau-addition";
    note = "Extra electrons follow Aufbau order. Putting them back does not always restore a neutral exception. Use Neutral ground to return to the tabulated configuration.";
  }
  const short = shorthand(subs);
  const rest = short.rest.map((s) => `${subKey(s.n, s.l)}${s.e}`).join(" ");
  return {
    subs,
    basis,
    note,
    shorthand: short.core ? `[${short.core}]${rest ? ` ${rest}` : ""}` : rest || "—",
    shells: shellsOf(subs),
    valence: valenceElectrons(subs),
  };
}

/** Picture configuration. One-electron excitation draws ns of the chosen level and says so. */
export function displayConfiguration(state: AtomicState): ConfigView {
  const base = configurationOf(state);
  if (state.ne === 1 && state.level != null && state.level > 1) {
    const subs: Sub[] = [{ n: state.level, l: 0, e: 1 }];
    const shells = Array.from({ length: state.level }, (_, i) => (i + 1 === state.level ? 1 : 0));
    return {
      subs,
      basis: base.basis,
      note: `The picture uses the ${state.level}s orbital because this one-electron ion is in principal level n = ${state.level}. A real excited term could be s, p or higher l. Term symbols are not stored.`,
      shorthand: `${state.level}s1`,
      shells,
      valence: 1,
    };
  }
  return base;
}

function nuclideLine(state: AtomicState): { recorded: boolean; line: string } {
  const rec = findNuclide(state.z, massNumber(state));
  if (rec) {
    return {
      recorded: true,
      line:
        rec.stability === "stable"
          ? "This Z and A match a stable nuclide in the installed subset."
          : "This Z and A match a radioactive nuclide in the installed subset.",
    };
  }
  return {
    recorded: false,
    line: "No validated nuclide record for this proton and neutron count is in the installed dataset. That is a missing record, not a verdict of impossible or unstable.",
  };
}

function withLevel(state: AtomicState): AtomicState {
  return { ...state, level: state.ne === 1 ? (state.level ?? 1) : null };
}

function finish(
  before: AtomicState,
  after: AtomicState,
  title: string,
  lead: string,
  energyNote: string | null,
): Transition {
  const next = withLevel(after);
  const nuc = nuclideLine(next);
  const changed: string[] = [];
  if (before.z !== next.z) changed.push("element (proton count)");
  if (before.n !== next.n) changed.push("neutron count");
  if (before.ne !== next.ne) changed.push("electron count");
  if (before.level !== next.level) changed.push("hydrogenic level");
  const same: string[] = [];
  if (before.z === next.z) same.push("element");
  if (before.n === next.n) same.push("neutrons");
  if (before.ne === next.ne) same.push("electrons");
  return {
    ok: true,
    state: next,
    title,
    detail: `${lead} Changed: ${changed.join(", ") || "nothing"}. Unchanged: ${same.join(", ") || "nothing"}. ${nuc.line}`,
    nuclideRecorded: nuc.recorded,
    hypothetical: !nuc.recorded,
    energyNote,
  };
}

function reject(state: AtomicState, title: string, detail: string): Transition {
  return {
    ok: false,
    state: cloneState(state),
    title,
    detail,
    nuclideRecorded: nuclideLine(state).recorded,
    hypothetical: false,
    energyNote: null,
  };
}

export function describeCharge(state: AtomicState): string {
  const q = netCharge(state);
  if (q === 0) return "Neutral atom. Electron count equals proton count.";
  if (q > 0) return `Cation. Charge ${q > 0 ? "+" : ""}${q} because ${q} more proton${q === 1 ? "" : "s"} than electrons.`;
  return `Anion. Charge −${Math.abs(q)} because it holds ${Math.abs(q)} more electron${Math.abs(q) === 1 ? "" : "s"} than protons.`;
}

export function selectElement(from: AtomicState, z: number): Transition {
  if (z < 1 || z > 118) return reject(from, "Out of range", "Elements in this dataset run from 1 to 118.");
  const next = neutralGround(z);
  const el = getElement(z);
  return finish(
    from,
    next,
    `${el.name} selected`,
    `Loaded the starting composition: Z = ${z}, A = ${el.commonA}, neutral. The mass number is a ${el.commonABasis} starter, not a claim that every other isotope is absent.`,
    null,
  );
}

export function setProtons(state: AtomicState, z: number): Transition {
  if (z < 1 || z > 118) {
    return reject(state, "Proton change rejected", "Proton count has to stay between 1 and 118 in this table. Z = 0 is not an element here.");
  }
  if (z === state.z) return reject(state, "No change", "Proton count is already that value.");
  const el = getElement(z);
  return finish(
    state,
    { ...state, z },
    "Proton count changed",
    `Element is now ${el.name}. Neutrons and electrons were left as they were. This is a hypothetical nuclear composition, not a demonstrated reaction, unless a nuclide record happens to match.`,
    null,
  );
}

export function setNeutrons(state: AtomicState, n: number): Transition {
  if (n < 0 || n > MAX_NEUTRONS) {
    return reject(state, "Neutron change rejected", `Neutron count has to stay between 0 and ${MAX_NEUTRONS} in this sandbox.`);
  }
  if (n === state.n) return reject(state, "No change", "Neutron count is already that value.");
  return finish(
    state,
    { ...state, n },
    "Neutron count changed",
    "Element and electrons stayed the same. Changing neutrons changes the nuclide, not the element. No reaction energy was calculated.",
    null,
  );
}

export function setElectrons(state: AtomicState, ne: number, suppliedEv: number | null): Transition {
  if (ne < 0 || ne > state.z + MAX_EXTRA_ELECTRONS) {
    return reject(
      state,
      "Electron change rejected",
      `Electron count has to stay between 0 and ${state.z + MAX_EXTRA_ELECTRONS} here.`,
    );
  }
  if (ne === state.ne) return reject(state, "No change", "Electron count is already that value.");
  const removing = ne < state.ne;
  const oneFromNeutral = removing && state.ne === state.z && ne === state.z - 1;
  const ie = oneFromNeutral ? getElement(state.z).firstIonisationEv : null;

  if (suppliedEv != null) {
    if (!oneFromNeutral || ie == null) {
      return reject(
        state,
        "Energy not applied",
        oneFromNeutral
          ? "No first ionisation energy is installed for this element, so a supplied energy cannot be tested. Leave the energy blank for a count-only change."
          : "A threshold is installed only for removing one electron from the neutral atom, and only where a first ionisation energy is on file. Higher ions and electron attachment have no energy test here.",
      );
    }
    if (suppliedEv < ie) {
      return reject(
        state,
        "Ionisation rejected",
        `Supplied ${formatEv(suppliedEv)} is below the first ionisation energy ${formatEv(ie)}. The atom was left unchanged.`,
      );
    }
    const ke = suppliedEv - ie;
    return finish(
      state,
      { ...state, ne },
      "Ionisation accepted",
      `One electron removed from the neutral atom. Threshold ${formatEv(ie)}. Under a one-electron photoionisation bookkeeping model, leftover electron kinetic energy is ${formatEv(ke)}.`,
      `KE = E − IE = ${formatEv(ke)}. This ignores molecular environment, selection rules and multi-electron shake-off.`,
    );
  }

  const energyNote =
    oneFromNeutral && ie != null
      ? `Count-only change. The first ionisation energy on file is ${formatEv(ie)}. No energy was supplied, so this is not a simulated ionisation event.`
      : "Count-only change. No ionisation energy was applied.";
  return finish(
    state,
    { ...state, ne },
    removing ? "Electron removed" : "Electron added",
    removing
      ? "Electron count fell. The nucleus did not change. Charge became more positive."
      : "Electron count rose. The nucleus did not change. Charge became more negative.",
    energyNote,
  );
}

export function setHydrogenicLevel(state: AtomicState, nFinal: number): Transition {
  if (state.ne !== 1) {
    return reject(
      state,
      "Excitation unavailable",
      "No evaluated excitation ladder is installed for multi-electron atoms. Nothing was changed. A hydrogenic formula is used only when exactly one electron is present.",
    );
  }
  if (nFinal < 1 || nFinal > 8) {
    return reject(state, "Level rejected", "Hydrogenic levels in this model run from n = 1 to n = 8.");
  }
  const n0 = state.level ?? 1;
  if (nFinal === n0) return reject(state, "No change", "The electron is already in that level.");
  const delta = transitionEnergyEv(state.z, n0, nFinal);
  const lambda = photonWavelengthNm(delta);
  const kind = nFinal > n0 ? "Absorption" : "Emission";
  const wave = lambda == null ? "" : ` Photon wavelength about ${lambda < 1 ? `${(lambda * 1000).toFixed(1)} pm` : `${lambda.toFixed(1)} nm`}.`;
  return finish(
    state,
    { ...state, level: nFinal },
    nFinal > n0 ? "Electron excited" : "Electron relaxed",
    `${kind} between hydrogenic levels n = ${n0} and n = ${nFinal}. ΔE = ${delta.toFixed(3)} eV using E = −${RYDBERG_EV} Z²/n².${wave} Fine structure, lifetimes and line strengths are not in this model.`,
    `Non-relativistic one-electron formula. Valid as a teaching calculation for H, He⁺, Li²⁺ and other one-electron ions. Not a multi-electron result.`,
  );
}

export function showDaughter(state: AtomicState): Transition {
  const rec = findNuclide(state.z, massNumber(state));
  if (!rec || !rec.decay) {
    return reject(state, "No decay path on file", "This composition has no principal decay mode in the installed subset. No daughter was invented.");
  }
  if (rec.decay === "alpha") {
    const z = rec.z - 2;
    const a = rec.a - 4;
    if (z < 1) return reject(state, "Daughter off the table", "The alpha daughter would fall below Z = 1.");
    return finish(
      state,
      { ...state, z, n: a - z },
      "Principal daughter shown",
      `Alpha counting from the installed principal mode: Z decreases by 2 and A by 4. Electrons were not changed, so the ionic charge may no longer match a neutral atom. Branching fractions are not stored. This is not a timed decay of one nucleus. Half-life on file: ${rec.halfLifeLabel}.`,
      "No Q-value is calculated. Masses needed for a reaction energy are not both evaluated records here.",
    );
  }
  if (rec.decay === "beta-minus") {
    const z = rec.z + 1;
    if (z > 118) return reject(state, "Daughter off the table", "The beta-minus daughter is past Z = 118.");
    return finish(
      state,
      { ...state, z, n: rec.a - z },
      "Principal daughter shown",
      `Beta-minus counting: a neutron becomes a proton, so Z increases by 1 and A stays ${rec.a}. Electrons were not changed. Other branches, if any, are not stored. Half-life on file: ${rec.halfLifeLabel}. An individual nucleus does not decay on a schedule.`,
      null,
    );
  }
  return reject(state, "Mode not wired", "That decay mode has no daughter rule in this build.");
}

function formatEv(n: number): string {
  return `${n.toFixed(3)} eV`;
}
