export type Sub = { n: number; l: number; e: number };

export type Category =
  | "alkali"
  | "alkaline"
  | "transition"
  | "post-transition"
  | "metalloid"
  | "nonmetal"
  | "halogen"
  | "noble"
  | "lanthanide"
  | "actinide";

export type AtomicState = {
  z: number;
  n: number;
  ne: number;
  /** Principal level for a one-electron (hydrogenic) ion. Null otherwise. */
  level: number | null;
};

export type Selection =
  | null
  | { kind: "proton" }
  | { kind: "neutron" }
  | { kind: "electron"; n: number }
  | { kind: "nucleus" }
  | { kind: "shell"; n: number }
  | { kind: "orbital"; sub: string };

export type Representation = "bohr" | "orbital" | "nuclear" | "particle";

export type DataStatus =
  | "recorded"
  | "counted"
  | "model"
  | "approximate"
  | "predicted"
  | "unavailable"
  | "hypothetical";

export type Transition = {
  ok: boolean;
  state: AtomicState;
  title: string;
  detail: string;
  /** True when the installed dataset has a nuclide record for the result. */
  nuclideRecorded: boolean;
  /** True when this is an exploratory composition, not a demonstrated reaction. */
  hypothetical: boolean;
  energyNote: string | null;
};
