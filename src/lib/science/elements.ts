import { aufbauSubs, parseSubs, sumElectrons } from "./config.ts";
import type { Category, Sub } from "./types.ts";

const SYMBOLS = [
  "H","He","Li","Be","B","C","N","O","F","Ne",
  "Na","Mg","Al","Si","P","S","Cl","Ar","K","Ca",
  "Sc","Ti","V","Cr","Mn","Fe","Co","Ni","Cu","Zn",
  "Ga","Ge","As","Se","Br","Kr","Rb","Sr","Y","Zr",
  "Nb","Mo","Tc","Ru","Rh","Pd","Ag","Cd","In","Sn",
  "Sb","Te","I","Xe","Cs","Ba","La","Ce","Pr","Nd",
  "Pm","Sm","Eu","Gd","Tb","Dy","Ho","Er","Tm","Yb",
  "Lu","Hf","Ta","W","Re","Os","Ir","Pt","Au","Hg",
  "Tl","Pb","Bi","Po","At","Rn","Fr","Ra","Ac","Th",
  "Pa","U","Np","Pu","Am","Cm","Bk","Cf","Es","Fm",
  "Md","No","Lr","Rf","Db","Sg","Bh","Hs","Mt","Ds",
  "Rg","Cn","Nh","Fl","Mc","Lv","Ts","Og",
] as const;

const NAMES = [
  "Hydrogen","Helium","Lithium","Beryllium","Boron","Carbon","Nitrogen","Oxygen","Fluorine","Neon",
  "Sodium","Magnesium","Aluminium","Silicon","Phosphorus","Sulfur","Chlorine","Argon","Potassium","Calcium",
  "Scandium","Titanium","Vanadium","Chromium","Manganese","Iron","Cobalt","Nickel","Copper","Zinc",
  "Gallium","Germanium","Arsenic","Selenium","Bromine","Krypton","Rubidium","Strontium","Yttrium","Zirconium",
  "Niobium","Molybdenum","Technetium","Ruthenium","Rhodium","Palladium","Silver","Cadmium","Indium","Tin",
  "Antimony","Tellurium","Iodine","Xenon","Caesium","Barium","Lanthanum","Cerium","Praseodymium","Neodymium",
  "Promethium","Samarium","Europium","Gadolinium","Terbium","Dysprosium","Holmium","Erbium","Thulium","Ytterbium",
  "Lutetium","Hafnium","Tantalum","Tungsten","Rhenium","Osmium","Iridium","Platinum","Gold","Mercury",
  "Thallium","Lead","Bismuth","Polonium","Astatine","Radon","Francium","Radium","Actinium","Thorium",
  "Protactinium","Uranium","Neptunium","Plutonium","Americium","Curium","Berkelium","Californium","Einsteinium","Fermium",
  "Mendelevium","Nobelium","Lawrencium","Rutherfordium","Dubnium","Seaborgium","Bohrium","Hassium","Meitnerium","Darmstadtium",
  "Roentgenium","Copernicium","Nihonium","Flerovium","Moscovium","Livermorium","Tennessine","Oganesson",
] as const;

/** Conventional mass number used only to choose a starting neutron count. */
const COMMON_A = [
  1,4,7,9,11,12,14,16,19,20,
  23,24,27,28,31,32,35,40,39,40,
  45,48,51,52,55,56,59,58,63,64,
  69,74,75,80,79,84,85,88,89,90,
  93,98,98,102,103,106,107,114,115,120,
  121,130,127,132,133,138,139,140,141,142,
  145,152,153,158,159,164,165,166,169,174,
  175,180,181,184,187,192,193,195,197,202,
  205,208,209,209,210,222,223,226,227,232,
  231,238,237,239,243,247,247,251,252,257,
  258,259,266,267,268,269,270,277,278,281,
  282,285,286,289,290,293,294,294,
] as const;

/**
 * Neutral ground configurations, noble-gas shorthand.
 * Z = 1–103 are tabulated textbook / spectroscopic ground configurations, including known exceptions.
 * Z ≥ 104 are filled with the Aufbau order and marked predicted.
 */
const SHORT: Record<number, string> = {
  1: "1s1",
  2: "1s2",
  3: "[He] 2s1",
  4: "[He] 2s2",
  5: "[He] 2s2 2p1",
  6: "[He] 2s2 2p2",
  7: "[He] 2s2 2p3",
  8: "[He] 2s2 2p4",
  9: "[He] 2s2 2p5",
  10: "[He] 2s2 2p6",
  11: "[Ne] 3s1",
  12: "[Ne] 3s2",
  13: "[Ne] 3s2 3p1",
  14: "[Ne] 3s2 3p2",
  15: "[Ne] 3s2 3p3",
  16: "[Ne] 3s2 3p4",
  17: "[Ne] 3s2 3p5",
  18: "[Ne] 3s2 3p6",
  19: "[Ar] 4s1",
  20: "[Ar] 4s2",
  21: "[Ar] 3d1 4s2",
  22: "[Ar] 3d2 4s2",
  23: "[Ar] 3d3 4s2",
  24: "[Ar] 3d5 4s1",
  25: "[Ar] 3d5 4s2",
  26: "[Ar] 3d6 4s2",
  27: "[Ar] 3d7 4s2",
  28: "[Ar] 3d8 4s2",
  29: "[Ar] 3d10 4s1",
  30: "[Ar] 3d10 4s2",
  31: "[Ar] 3d10 4s2 4p1",
  32: "[Ar] 3d10 4s2 4p2",
  33: "[Ar] 3d10 4s2 4p3",
  34: "[Ar] 3d10 4s2 4p4",
  35: "[Ar] 3d10 4s2 4p5",
  36: "[Ar] 3d10 4s2 4p6",
  37: "[Kr] 5s1",
  38: "[Kr] 5s2",
  39: "[Kr] 4d1 5s2",
  40: "[Kr] 4d2 5s2",
  41: "[Kr] 4d4 5s1",
  42: "[Kr] 4d5 5s1",
  43: "[Kr] 4d5 5s2",
  44: "[Kr] 4d7 5s1",
  45: "[Kr] 4d8 5s1",
  46: "[Kr] 4d10",
  47: "[Kr] 4d10 5s1",
  48: "[Kr] 4d10 5s2",
  49: "[Kr] 4d10 5s2 5p1",
  50: "[Kr] 4d10 5s2 5p2",
  51: "[Kr] 4d10 5s2 5p3",
  52: "[Kr] 4d10 5s2 5p4",
  53: "[Kr] 4d10 5s2 5p5",
  54: "[Kr] 4d10 5s2 5p6",
  55: "[Xe] 6s1",
  56: "[Xe] 6s2",
  57: "[Xe] 5d1 6s2",
  58: "[Xe] 4f1 5d1 6s2",
  59: "[Xe] 4f3 6s2",
  60: "[Xe] 4f4 6s2",
  61: "[Xe] 4f5 6s2",
  62: "[Xe] 4f6 6s2",
  63: "[Xe] 4f7 6s2",
  64: "[Xe] 4f7 5d1 6s2",
  65: "[Xe] 4f9 6s2",
  66: "[Xe] 4f10 6s2",
  67: "[Xe] 4f11 6s2",
  68: "[Xe] 4f12 6s2",
  69: "[Xe] 4f13 6s2",
  70: "[Xe] 4f14 6s2",
  71: "[Xe] 4f14 5d1 6s2",
  72: "[Xe] 4f14 5d2 6s2",
  73: "[Xe] 4f14 5d3 6s2",
  74: "[Xe] 4f14 5d4 6s2",
  75: "[Xe] 4f14 5d5 6s2",
  76: "[Xe] 4f14 5d6 6s2",
  77: "[Xe] 4f14 5d7 6s2",
  78: "[Xe] 4f14 5d9 6s1",
  79: "[Xe] 4f14 5d10 6s1",
  80: "[Xe] 4f14 5d10 6s2",
  81: "[Xe] 4f14 5d10 6s2 6p1",
  82: "[Xe] 4f14 5d10 6s2 6p2",
  83: "[Xe] 4f14 5d10 6s2 6p3",
  84: "[Xe] 4f14 5d10 6s2 6p4",
  85: "[Xe] 4f14 5d10 6s2 6p5",
  86: "[Xe] 4f14 5d10 6s2 6p6",
  87: "[Rn] 7s1",
  88: "[Rn] 7s2",
  89: "[Rn] 6d1 7s2",
  90: "[Rn] 6d2 7s2",
  91: "[Rn] 5f2 6d1 7s2",
  92: "[Rn] 5f3 6d1 7s2",
  93: "[Rn] 5f4 6d1 7s2",
  94: "[Rn] 5f6 7s2",
  95: "[Rn] 5f7 7s2",
  96: "[Rn] 5f7 6d1 7s2",
  97: "[Rn] 5f9 7s2",
  98: "[Rn] 5f10 7s2",
  99: "[Rn] 5f11 7s2",
  100: "[Rn] 5f12 7s2",
  101: "[Rn] 5f13 7s2",
  102: "[Rn] 5f14 7s2",
  103: "[Rn] 5f14 7s2 7p1",
};

/**
 * Abridged textbook atomic weights in u for normal materials.
 * Not a CIAAW import: interval uncertainties are omitted. Missing entries stay missing.
 */
const WEIGHTS: Record<number, number> = {
  1: 1.008,
  2: 4.0026,
  3: 6.94,
  6: 12.011,
  7: 14.007,
  8: 15.999,
  9: 18.998,
  11: 22.99,
  12: 24.305,
  13: 26.982,
  14: 28.085,
  15: 30.974,
  16: 32.06,
  17: 35.45,
  19: 39.098,
  20: 40.078,
  26: 55.845,
  29: 63.546,
  47: 107.868,
  79: 196.967,
  82: 207.2,
  92: 238.029,
};

/**
 * Rounded textbook first ionisation energies in eV, neutral atoms only.
 * Not a NIST ASD extract. Higher ionisation energies are not in this dataset.
 */
const FIRST_IE: Record<number, number> = {
  1: 13.598,
  2: 24.587,
  3: 5.392,
  4: 9.323,
  5: 8.298,
  6: 11.26,
  7: 14.534,
  8: 13.618,
  9: 17.423,
  10: 21.565,
  11: 5.139,
  12: 7.646,
  13: 5.986,
  14: 8.152,
  15: 10.487,
  16: 10.36,
  17: 12.968,
  18: 15.76,
  19: 4.341,
  20: 6.113,
};

export type ElementRecord = {
  z: number;
  symbol: string;
  name: string;
  category: Category;
  categoryBasis: "established" | "by-group";
  row: number;
  col: number;
  group: number | null;
  commonA: number;
  commonABasis: "conventional" | "illustrative";
  weight: number | null;
  configText: string;
  configBasis: "evaluated" | "predicted";
  subs: Sub[];
  firstIonisationEv: number | null;
};

export function tableCell(z: number): { row: number; col: number } {
  if (z === 1) return { row: 1, col: 1 };
  if (z === 2) return { row: 1, col: 18 };
  if (z >= 58 && z <= 71) return { row: 8, col: z - 54 };
  if (z >= 90 && z <= 103) return { row: 9, col: z - 86 };
  if (z >= 72 && z <= 86) return { row: 6, col: z - 68 };
  if (z >= 104 && z <= 118) return { row: 7, col: z - 100 };
  if (z >= 55 && z <= 57) return { row: 6, col: z - 54 };
  if (z >= 87 && z <= 89) return { row: 7, col: z - 86 };
  if (z >= 3 && z <= 10) {
    const idx = z - 3;
    return { row: 2, col: idx < 2 ? idx + 1 : idx + 11 };
  }
  if (z >= 11 && z <= 18) {
    const idx = z - 11;
    return { row: 3, col: idx < 2 ? idx + 1 : idx + 11 };
  }
  if (z >= 19 && z <= 36) return { row: 4, col: z - 18 };
  if (z >= 37 && z <= 54) return { row: 5, col: z - 36 };
  throw new Error(`no cell for Z=${z}`);
}

function categoryOf(z: number): Category {
  if ([1, 6, 7, 8, 15, 16, 34].includes(z)) return "nonmetal";
  if ([5, 14, 32, 33, 51, 52].includes(z)) return "metalloid";
  if ([9, 17, 35, 53, 85, 117].includes(z)) return "halogen";
  if ([2, 10, 18, 36, 54, 86, 118].includes(z)) return "noble";
  if ([3, 11, 19, 37, 55, 87].includes(z)) return "alkali";
  if ([4, 12, 20, 38, 56, 88].includes(z)) return "alkaline";
  if (z >= 57 && z <= 71) return "lanthanide";
  if (z >= 89 && z <= 103) return "actinide";
  if ([13, 31, 49, 50, 81, 82, 83, 84, 113, 114, 115, 116].includes(z)) return "post-transition";
  return "transition";
}

function build(z: number): ElementRecord {
  const predicted = z >= 104;
  const short = SHORT[z];
  const subs = predicted || !short ? aufbauSubs(z) : parseSubs(short);
  const cell = tableCell(z);
  return {
    z,
    symbol: SYMBOLS[z - 1],
    name: NAMES[z - 1],
    category: categoryOf(z),
    categoryBasis: z >= 104 ? "by-group" : "established",
    row: cell.row,
    col: cell.col,
    group: cell.row >= 8 ? null : cell.col,
    commonA: COMMON_A[z - 1],
    commonABasis: z >= 95 ? "illustrative" : "conventional",
    weight: WEIGHTS[z] ?? null,
    configText: short ?? "",
    configBasis: predicted ? "predicted" : "evaluated",
    subs,
    firstIonisationEv: FIRST_IE[z] ?? null,
  };
}

export const ELEMENTS: readonly ElementRecord[] = Array.from({ length: 118 }, (_, i) => build(i + 1));

export function getElement(z: number): ElementRecord {
  const el = ELEMENTS[z - 1];
  if (!el || el.z !== z) throw new Error(`unknown Z ${z}`);
  return el;
}

export function findElement(query: string): ElementRecord | undefined {
  const q = query.trim();
  if (!q) return undefined;
  const asNumber = Number(q);
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= 118) return getElement(asNumber);
  const exact = ELEMENTS.find((e) => e.symbol.toLowerCase() === q.toLowerCase());
  if (exact) return exact;
  return ELEMENTS.find((e) => e.name.toLowerCase() === q.toLowerCase());
}

export function searchElements(query: string): ElementRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ELEMENTS.filter(
    (e) =>
      e.symbol.toLowerCase().startsWith(q) ||
      e.name.toLowerCase().includes(q) ||
      String(e.z) === q,
  ).slice(0, 8);
}

export function neutralElectronCount(el: ElementRecord): number {
  return sumElectrons(el.subs);
}

export const QUICK_SYMBOLS = [
  "H","He","Li","C","N","O","F","Ne","Na","Mg","Al","Si","P","S","Cl","K","Ca","Fe","Cu","Zn","Ag","Au","Hg","U",
] as const;
