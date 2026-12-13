export type Approximation = {
  id: string;
  concept: string;
  assessment: "supported" | "justified-approximation" | "educational" | "hypothetical" | "illustrative";
  limit: string;
};

export const APPROXIMATIONS: readonly Approximation[] = [
  {
    id: "bohr-rings",
    concept: "Bohr shells",
    assessment: "educational",
    limit: "Rings show how many electrons each principal shell holds. They are not orbits and they do not move as planets.",
  },
  {
    id: "nucleus-scale",
    concept: "Nucleus size in the atom views",
    assessment: "educational",
    limit: "The nucleus is drawn thousands of times too large. A true scale would hide it. The nuclear view is a separate magnification, not a zoom of the same scale.",
  },
  {
    id: "nucleon-balls",
    concept: "Proton and neutron spheres",
    assessment: "illustrative",
    limit: "Spheres mark identity and count. They are not a measured nuclear density or a packing photo.",
  },
  {
    id: "hydrogenic-cloud",
    concept: "Orbital cloud",
    assessment: "justified-approximation",
    limit: "Points are samples of a hydrogenic |ψ|² resized with a Slater effective charge. Exact for one electron. For many electrons it is a mean-field shape, not a full wavefunction.",
  },
  {
    id: "phase-colour",
    concept: "Wave sign colours",
    assessment: "educational",
    limit: "Teal and coral mark the conventional sign of the angular factor. A global sign flip would not change |ψ|². The colours are not physical paint.",
  },
  {
    id: "ion-config",
    concept: "Ion electron configurations",
    assessment: "justified-approximation",
    limit: "Cations drop electrons from the highest shell first. That matches many textbook ions and is not a substitute for a measured spectrum.",
  },
  {
    id: "superheavy-config",
    concept: "Z ≥ 104 configurations",
    assessment: "hypothetical",
    limit: "Filled by Aufbau order and labelled predicted.",
  },
  {
    id: "semf",
    concept: "Binding energy",
    assessment: "justified-approximation",
    limit: "Weizsäcker formula with fixed textbook coefficients. Not an evaluated mass.",
  },
  {
    id: "radius",
    concept: "Nuclear radius",
    assessment: "justified-approximation",
    limit: "R ≈ 1.2 fm × A^(1/3). An empirical range, not a measurement of the selected nuclide.",
  },
  {
    id: "isotope-subset",
    concept: "Nuclide list",
    assessment: "supported",
    limit: "A small curated subset. Missing means not installed. Stability is never inferred from a proton/neutron ratio.",
  },
  {
    id: "weights-ie",
    concept: "Atomic weights and ionisation energies",
    assessment: "supported",
    limit: "Abridged textbook figures for a few elements. Uncertainties and the rest of the table are left blank on purpose.",
  },
  {
    id: "decay-stats",
    concept: "Half-life calculator",
    assessment: "supported",
    limit: "P = exp(−λt) is the ensemble survival. One nucleus has no countdown.",
  },
  {
    id: "no-tdse",
    concept: "Time-dependent motion",
    assessment: "illustrative",
    limit: "There is no time-dependent Schrödinger, ab initio, or nuclear many-body solver. Camera rotation is not particle motion.",
  },
];
