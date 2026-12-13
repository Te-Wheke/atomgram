export type ParticleId = "electron" | "proton" | "neutron" | "photon" | "gluon" | "up" | "down";

export type ParticleRecord = {
  id: ParticleId;
  name: string;
  classification: string;
  elementary: boolean;
  charge: string;
  spin: string;
  mass: string;
  massBasis: string;
  extra: string;
  limitation: string;
};

export const PARTICLES: readonly ParticleRecord[] = [
  {
    id: "electron",
    name: "Electron",
    classification: "Lepton",
    elementary: true,
    charge: "−1 e",
    spin: "1/2",
    mass: "0.511 MeV/c²",
    massBasis: "Rounded Particle Data Group rest energy. Fine for this scale; not the full CODATA digit string.",
    extra: "The light charged lepton in ordinary atoms. A neutral atom has Ne = Z.",
    limitation: "The sphere in the model is a marker. A bound electron in a stationary orbital has no classical orbit.",
  },
  {
    id: "proton",
    name: "Proton",
    classification: "Baryon (composite)",
    elementary: false,
    charge: "+1 e",
    spin: "1/2",
    mass: "938.272 MeV/c²",
    massBasis: "Rounded PDG rest energy.",
    extra: "Valence flavour content uud. The proton also contains gluons and a sea of quark–antiquark pairs.",
    limitation: "Three fixed balls would misrepresent confinement. Valence flavour is not a photograph of the interior.",
  },
  {
    id: "neutron",
    name: "Neutron",
    classification: "Baryon (composite)",
    elementary: false,
    charge: "0",
    spin: "1/2",
    mass: "939.565 MeV/c²",
    massBasis: "Rounded PDG rest energy.",
    extra: "Valence flavour content udd. A free neutron decays; many neutrons bound in nuclei do not.",
    limitation: "Charge zero here is a real neutral charge, not a missing measurement. Interior geometry is not shown.",
  },
  {
    id: "photon",
    name: "Photon",
    classification: "Gauge boson",
    elementary: true,
    charge: "0",
    spin: "1",
    mass: "0",
    massBasis: "Massless in the Standard Model. Zero here means massless, not an unknown mass.",
    extra: "Carries electromagnetic energy. Atomic emission and absorption exchange photons when a transition is allowed.",
    limitation: "This app does not simulate a photon field. It only accounts for photon energy in supported hydrogenic transitions.",
  },
  {
    id: "gluon",
    name: "Gluon",
    classification: "Gauge boson",
    elementary: true,
    charge: "0",
    spin: "1",
    mass: "0",
    massBasis: "Treated as massless in QCD. Zero means massless in that theory, not an unmeasured number.",
    extra: "Carries the strong force between quarks. Not observed as a free particle in an atom.",
    limitation: "Gluons are not drawn inside the nucleus. Showing one as a free marble would be misleading.",
  },
  {
    id: "up",
    name: "Up quark",
    classification: "Quark",
    elementary: true,
    charge: "+2/3 e",
    spin: "1/2",
    mass: "Not shown as a single number",
    massBasis: "Quark masses are scheme- and scale-dependent running parameters. This dataset does not pin a scheme.",
    extra: "Two valence up quarks and one down quark make the proton’s valence flavour.",
    limitation: "Quarks are confined. The model does not show free quarks inside an atom. Colour charge is not a paint colour.",
  },
  {
    id: "down",
    name: "Down quark",
    classification: "Quark",
    elementary: true,
    charge: "−1/3 e",
    spin: "1/2",
    mass: "Not shown as a single number",
    massBasis: "Scheme- and scale-dependent. No single mass is asserted here.",
    extra: "One valence up quark and two down quarks make the neutron’s valence flavour.",
    limitation: "Same confinement limit as the up quark. No spatial quark diagram is treated as data.",
  },
];

export function particleById(id: ParticleId): ParticleRecord {
  const hit = PARTICLES.find((p) => p.id === id);
  if (!hit) throw new Error(id);
  return hit;
}
