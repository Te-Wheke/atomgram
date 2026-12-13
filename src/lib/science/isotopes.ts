import { DAY_SECONDS, YEAR_SECONDS } from "./nuclear.ts";

export type NuclideRecord = {
  z: number;
  a: number;
  stability: "stable" | "radioactive";
  abundance: string | null;
  halfLifeLabel: string | null;
  halfLifeSeconds: number | null;
  /** Principal mode only. Branching fractions are not stored. */
  decay: "alpha" | "beta-minus" | "beta-plus" | null;
  note: string | null;
};

const y = (years: number) => years * YEAR_SECONDS;
const d = (days: number) => days * DAY_SECONDS;

/**
 * Curated textbook subset. Not an IAEA LiveChart or ENSDF file.
 * If a nuclide is absent, the app must say the record is not installed.
 */
export const NUCLIDES: readonly NuclideRecord[] = [
  { z: 1, a: 1, stability: "stable", abundance: "about 99.98% of natural hydrogen", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: "Protium. No neutrons." },
  { z: 1, a: 2, stability: "stable", abundance: "about 0.016% of natural hydrogen", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: "Deuterium." },
  { z: 1, a: 3, stability: "radioactive", abundance: null, halfLifeLabel: "12.32 years", halfLifeSeconds: y(12.32), decay: "beta-minus", note: "Tritium." },
  { z: 2, a: 3, stability: "stable", abundance: "trace in natural helium", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 2, a: 4, stability: "stable", abundance: "nearly all natural helium", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 3, a: 6, stability: "stable", abundance: "about 7.6% of natural lithium", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 3, a: 7, stability: "stable", abundance: "about 92.4% of natural lithium", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 6, a: 12, stability: "stable", abundance: "98.93% of natural carbon", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 6, a: 13, stability: "stable", abundance: "1.07% of natural carbon", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 6, a: 14, stability: "radioactive", abundance: null, halfLifeLabel: "about 5,730 years", halfLifeSeconds: y(5730), decay: "beta-minus", note: "Used in radiocarbon dating. The half-life here is the textbook figure, not a fresh evaluation." },
  { z: 7, a: 14, stability: "stable", abundance: "about 99.6% of natural nitrogen", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 7, a: 15, stability: "stable", abundance: "about 0.4% of natural nitrogen", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 8, a: 16, stability: "stable", abundance: "about 99.76% of natural oxygen", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 8, a: 17, stability: "stable", abundance: "about 0.04% of natural oxygen", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 8, a: 18, stability: "stable", abundance: "about 0.2% of natural oxygen", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 11, a: 23, stability: "stable", abundance: "the only stable sodium isotope", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 17, a: 35, stability: "stable", abundance: "about 76% of natural chlorine", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 17, a: 37, stability: "stable", abundance: "about 24% of natural chlorine", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 19, a: 39, stability: "stable", abundance: "about 93.3% of natural potassium", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 19, a: 40, stability: "radioactive", abundance: "about 0.012% of natural potassium", halfLifeLabel: "1.25 billion years", halfLifeSeconds: y(1.25e9), decay: "beta-minus", note: "Also has an electron-capture branch. Only the beta-minus daughter is offered, and it is not the full scheme." },
  { z: 19, a: 41, stability: "stable", abundance: "about 6.7% of natural potassium", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 26, a: 54, stability: "stable", abundance: "about 5.8% of natural iron", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 26, a: 56, stability: "stable", abundance: "about 91.8% of natural iron", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 26, a: 57, stability: "stable", abundance: "about 2.1% of natural iron", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 26, a: 58, stability: "stable", abundance: "about 0.3% of natural iron", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 27, a: 60, stability: "radioactive", abundance: null, halfLifeLabel: "5.27 years", halfLifeSeconds: y(5.27), decay: "beta-minus", note: "Cobalt-60." },
  { z: 29, a: 63, stability: "stable", abundance: "about 69% of natural copper", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 29, a: 65, stability: "stable", abundance: "about 31% of natural copper", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 47, a: 107, stability: "stable", abundance: "about 52% of natural silver", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 47, a: 109, stability: "stable", abundance: "about 48% of natural silver", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 53, a: 127, stability: "stable", abundance: "the only stable iodine isotope", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 53, a: 131, stability: "radioactive", abundance: null, halfLifeLabel: "8.02 days", halfLifeSeconds: d(8.02), decay: "beta-minus", note: "Iodine-131." },
  { z: 55, a: 133, stability: "stable", abundance: "the only stable caesium isotope", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 55, a: 137, stability: "radioactive", abundance: null, halfLifeLabel: "30.1 years", halfLifeSeconds: y(30.1), decay: "beta-minus", note: "Caesium-137." },
  { z: 38, a: 90, stability: "radioactive", abundance: null, halfLifeLabel: "28.8 years", halfLifeSeconds: y(28.8), decay: "beta-minus", note: "Strontium-90." },
  { z: 43, a: 99, stability: "radioactive", abundance: null, halfLifeLabel: "211,000 years", halfLifeSeconds: y(211000), decay: "beta-minus", note: "Technetium-99. Technetium has no stable isotope." },
  { z: 79, a: 197, stability: "stable", abundance: "the only stable gold isotope", halfLifeLabel: null, halfLifeSeconds: null, decay: null, note: null },
  { z: 88, a: 226, stability: "radioactive", abundance: null, halfLifeLabel: "1,600 years", halfLifeSeconds: y(1600), decay: "alpha", note: "Radium-226." },
  { z: 86, a: 222, stability: "radioactive", abundance: null, halfLifeLabel: "3.82 days", halfLifeSeconds: d(3.82), decay: "alpha", note: "Radon-222." },
  { z: 90, a: 232, stability: "radioactive", abundance: "essentially all natural thorium", halfLifeLabel: "14.0 billion years", halfLifeSeconds: y(1.4e10), decay: "alpha", note: "Thorium-232. Half-life rounded." },
  { z: 92, a: 235, stability: "radioactive", abundance: "about 0.72% of natural uranium", halfLifeLabel: "704 million years", halfLifeSeconds: y(7.04e8), decay: "alpha", note: "Uranium-235." },
  { z: 92, a: 238, stability: "radioactive", abundance: "about 99.27% of natural uranium", halfLifeLabel: "4.47 billion years", halfLifeSeconds: y(4.47e9), decay: "alpha", note: "Uranium-238." },
  { z: 94, a: 239, stability: "radioactive", abundance: null, halfLifeLabel: "24,110 years", halfLifeSeconds: y(24110), decay: "alpha", note: "Plutonium-239." },
];

export const NUCLIDE_SOURCE =
  "Curated textbook subset shipped with AtomGram. Not a live IAEA, ENSDF or AMDC file. A missing row means the record is not installed, not that the nuclide has been ruled out.";

export function findNuclide(z: number, a: number): NuclideRecord | undefined {
  return NUCLIDES.find((n) => n.z === z && n.a === a);
}

export function nuclidesFor(z: number): NuclideRecord[] {
  return NUCLIDES.filter((n) => n.z === z).sort((a, b) => a.a - b.a);
}

/** Daughter Z and A from the stored principal mode. Null if the mode is absent or the daughter is off the table. */
export function principalDaughter(rec: NuclideRecord): { z: number; a: number } | null {
  if (rec.decay === "alpha") return { z: rec.z - 2, a: rec.a - 4 };
  if (rec.decay === "beta-minus") return { z: rec.z + 1, a: rec.a };
  if (rec.decay === "beta-plus") return { z: rec.z - 1, a: rec.a };
  return null;
}
