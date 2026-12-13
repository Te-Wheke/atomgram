import { useMemo, useState } from "react";
import { QUICK_SYMBOLS, findElement, getElement, searchElements } from "@/lib/science/elements";
import { findNuclide, nuclidesFor, NUCLIDE_SOURCE, principalDaughter } from "@/lib/science/isotopes";
import { PARTICLES } from "@/lib/science/particles";
import { APPROXIMATIONS } from "@/lib/science/register";
import { empiricalRadiusFm, ensembleSurvival, semiEmpiricalBinding } from "@/lib/science/nuclear";
import { hydrogenicEnergyEv } from "@/lib/science/quantum";
import { subKey } from "@/lib/science/config";
import {
  describeCharge,
  displayConfiguration,
  massNumber,
  netCharge,
} from "@/lib/science/state";
import {
  selectElement,
  setElectrons,
  setHydrogenicLevel,
  setNeutrons,
  setProtons,
  showDaughter,
  useAtomStore,
  type LensId,
  type TabId,
} from "@/lib/atom-store";
import type { AtomicState, Selection } from "@/lib/science/types";

const TABS: { id: TabId; label: string }[] = [
  { id: "atom", label: "View" },
  { id: "element", label: "Element" },
  { id: "nucleus", label: "Nucleus" },
  { id: "lab", label: "Lab" },
  { id: "lens", label: "Evidence" },
];

const LENSES: { id: LensId; label: string }[] = [
  { id: "established", label: "Recorded" },
  { id: "model", label: "Models" },
  { id: "quantum", label: "Quantum" },
  { id: "nuclear", label: "Nuclear" },
  { id: "hypothetical", label: "Hypothetical" },
  { id: "compare", label: "Compare" },
  { id: "limits", label: "Limits" },
];

const CAT: Record<string, string> = {
  alkali: "Alkali metal",
  alkaline: "Alkaline earth",
  transition: "Transition metal",
  "post-transition": "Post-transition metal",
  metalloid: "Metalloid",
  nonmetal: "Nonmetal",
  halogen: "Halogen",
  noble: "Noble gas",
  lanthanide: "Lanthanide",
  actinide: "Actinide",
};

function trim(n: number): string {
  return String(Math.round(n * 10000) / 10000);
}

function ConfigText({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((tok, i) => {
        const m = tok.match(/^(\d)([spdf])(\d+)$/);
        if (!m) return <span key={i}>{tok} </span>;
        return (
          <span key={i}>
            {m[1]}
            {m[2]}
            <sup>{m[3]}</sup>{" "}
          </span>
        );
      })}
    </>
  );
}

function Stepper({
  label,
  color,
  value,
  onDec,
  onInc,
  dec,
  inc,
}: {
  label: string;
  color: string;
  value: number;
  onDec: () => void;
  onInc: () => void;
  dec: boolean;
  inc: boolean;
}) {
  return (
    <div className="stepper">
      <b>
        <i className="dot" style={{ ["--c" as string]: color }} />
        {label}
      </b>
      <button type="button" className="icon-btn" aria-label={`Fewer ${label.toLowerCase()}`} disabled={!dec} onClick={onDec}>
        −
      </button>
      <output>{value}</output>
      <button type="button" className="icon-btn" aria-label={`More ${label.toLowerCase()}`} disabled={!inc} onClick={onInc}>
        +
      </button>
    </div>
  );
}

function selectionCard(selection: Selection, atom: AtomicState): { title: string; body: string } | null {
  if (!selection) return null;
  if (selection.kind === "proton") {
    return {
      title: "Proton",
      body: "Charge +1. Composite baryon, valence flavour uud, plus gluons and a quark sea. The sphere is a marker, not an interior map. Count of protons is the element.",
    };
  }
  if (selection.kind === "neutron") {
    return {
      title: "Neutron",
      body: "Charge 0, and that zero is a real neutral charge. Valence flavour udd. Changing the neutron count changes the nuclide, not the element.",
    };
  }
  if (selection.kind === "nucleus") {
    return {
      title: "Nucleus",
      body: `Z = ${atom.z}, N = ${atom.n}, A = ${massNumber(atom)}. Almost all of the mass sits here. On screen the nucleus is magnified so you can see the count.`,
    };
  }
  if (selection.kind === "electron") {
    return {
      title: `Electron in shell ${selection.n}`,
      body: "Charge −1. In the Bohr view the marker sits on a shell ring. That ring is a count of electrons, not a path the electron travels.",
    };
  }
  if (selection.kind === "shell") {
    const conf = displayConfiguration(atom);
    const count = conf.shells[selection.n - 1] ?? 0;
    const cap = 2 * selection.n * selection.n;
    return {
      title: `Shell n = ${selection.n}`,
      body: `${count} electron${count === 1 ? "" : "s"} in this picture. The shell-capacity rule is 2n² = ${cap}. Capacity is not the order electrons actually fill.`,
    };
  }
  return {
    title: `Subshell ${selection.sub}`,
    body: "The cloud is a sample of a hydrogenic probability density, resized with a Slater effective charge. It is not a solid shell and not a photograph.",
  };
}

export function Panel({ onResetCamera }: { onResetCamera: () => void }) {
  const atom = useAtomStore((s) => s.atom);
  const view = useAtomStore((s) => s.view);
  const selection = useAtomStore((s) => s.selection);
  const log = useAtomStore((s) => s.log);
  const compare = useAtomStore((s) => s.compare);
  const energy = useAtomStore((s) => s.energy);
  const past = useAtomStore((s) => s.past.length);
  const future = useAtomStore((s) => s.future.length);
  const apply = useAtomStore((s) => s.apply);
  const undo = useAtomStore((s) => s.undo);
  const redo = useAtomStore((s) => s.redo);
  const resetGround = useAtomStore((s) => s.resetGround);
  const patchView = useAtomStore((s) => s.patchView);
  const setEnergy = useAtomStore((s) => s.setEnergy);
  const setPtOpen = useAtomStore((s) => s.setPtOpen);
  const setSelection = useAtomStore((s) => s.setSelection);
  const pinCompare = useAtomStore((s) => s.pinCompare);
  const clearCompare = useAtomStore((s) => s.clearCompare);

  const el = getElement(atom.z);
  const q = netCharge(atom);
  const a = massNumber(atom);
  const conf = displayConfiguration(atom);
  const nuclide = findNuclide(atom.z, a);
  const picked = selectionCard(selection, atom);
  const [query, setQuery] = useState("");
  const matches = useMemo(() => searchElements(query), [query]);

  return (
    <aside className="panel" aria-label="Atom controls">
      <div className="panel-top">
        <p className="iso" aria-live="polite">
          <sup>{a}</sup>
          {el.symbol}
          {q !== 0 && <sup>{Math.abs(q) === 1 ? (q > 0 ? "+" : "−") : `${Math.abs(q)}${q > 0 ? "+" : "−"}`}</sup>}
        </p>
        <p className="subline">
          {el.name}-{a} · {q === 0 ? "neutral" : q > 0 ? "cation" : "anion"}
        </p>
        <p className="counts">
          Z {atom.z} · N {atom.n} · A {a} · electrons {atom.ne} · q {q > 0 ? `+${q}` : q}
        </p>
        <p className="status-line">
          {nuclide
            ? nuclide.stability === "stable"
              ? "Installed subset: recorded stable nuclide."
              : "Installed subset: recorded radioactive nuclide."
            : "No validated nuclide record in the installed dataset."}
        </p>
        <Stepper
          label="Protons"
          color="var(--color-proton)"
          value={atom.z}
          dec={atom.z > 1}
          inc={atom.z < 118}
          onDec={() => apply(setProtons(atom, atom.z - 1))}
          onInc={() => apply(setProtons(atom, atom.z + 1))}
        />
        <Stepper
          label="Neutrons"
          color="var(--color-neutron)"
          value={atom.n}
          dec={atom.n > 0}
          inc={atom.n < 220}
          onDec={() => apply(setNeutrons(atom, atom.n - 1))}
          onInc={() => apply(setNeutrons(atom, atom.n + 1))}
        />
        <Stepper
          label="Electrons"
          color="var(--color-electron)"
          value={atom.ne}
          dec={atom.ne > 0}
          inc={atom.ne < atom.z + 12}
          onDec={() => apply(setElectrons(atom, atom.ne - 1, null))}
          onInc={() => apply(setElectrons(atom, atom.ne + 1, null))}
        />
        <p className="help">Protons set the element. Neutrons set the nuclide. Electrons set the charge. Steppers are count changes, not simulated collisions.</p>
      </div>
      <div className="panel-scroll">
        <div className="tabs" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="tab"
              role="tab"
              aria-selected={view.tab === tab.id}
              onClick={() => patchView({ tab: tab.id })}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {picked && (
          <div className="card">
            <b>{picked.title}</b>
            <p>{picked.body}</p>
            <button type="button" className="btn" onClick={() => setSelection(null)}>
              Clear selection
            </button>
          </div>
        )}

        {view.tab === "atom" && <ViewTab onResetCamera={onResetCamera} />}
        {view.tab === "element" && (
          <ElementTab
            query={query}
            setQuery={setQuery}
            matches={matches}
            onOpen={() => setPtOpen(true)}
          />
        )}
        {view.tab === "nucleus" && <NucleusTab />}
        {view.tab === "lab" && <LabTab energy={energy} setEnergy={setEnergy} past={past} future={future} undo={undo} redo={redo} resetGround={resetGround} />}
        {view.tab === "lens" && (
          <LensTab
            pinCompare={pinCompare}
            clearCompare={clearCompare}
            compare={compare}
          />
        )}

        <p className="help">
          {CAT[el.category]}
          {el.categoryBasis === "by-group" ? " · class follows the group, not a measured chemistry set" : ""}. Config{" "}
          <ConfigText text={conf.shorthand} />. {describeCharge(atom)}
        </p>
      </div>
    </aside>
  );
}

function ViewTab({ onResetCamera }: { onResetCamera: () => void }) {
  const view = useAtomStore((s) => s.view);
  const atom = useAtomStore((s) => s.atom);
  const patchView = useAtomStore((s) => s.patchView);
  const setSelection = useAtomStore((s) => s.setSelection);
  const conf = displayConfiguration(atom);
  const subs = conf.subs.filter((s) => s.e > 0);
  const disclosure =
    view.representation === "bohr"
      ? "Simplified shell picture. Rings are not trajectories. The nucleus is drawn far too large."
      : view.representation === "orbital"
        ? "Probability sample of a hydrogenic |ψ|², scaled by a Slater charge. A surface here is an isodensity subset of those samples, not a solid object. Phase colours are a sign convention."
        : view.representation === "nuclear"
          ? "Magnified nuclear representation. The on-screen size is not the femtometre radius, and the balls are not a measured shape."
          : "A marker for one particle. It is not a measured radius and not a photo of quarks.";

  return (
    <div>
      <h2 className="h">Representation</h2>
      <div className="seg" role="radiogroup" aria-label="Representation">
        {(["bohr", "orbital", "nuclear", "particle"] as const).map((id) => (
          <button key={id} type="button" role="radio" aria-checked={view.representation === id} onClick={() => patchView({ representation: id })}>
            {id === "bohr" ? "Bohr" : id === "orbital" ? "Orbital" : id === "nuclear" ? "Nuclear" : "Particle"}
          </button>
        ))}
      </div>
      <p className="help">{disclosure}</p>
      {view.representation === "orbital" && (
        <>
          <h2 className="h">Orbital display</h2>
          <div className="seg" role="radiogroup" aria-label="Orbital style">
            <button type="button" role="radio" aria-checked={view.style === "cloud"} onClick={() => patchView({ style: "cloud" })}>
              Cloud
            </button>
            <button type="button" role="radio" aria-checked={view.style === "isodensity"} onClick={() => patchView({ style: "isodensity" })}>
              Isodensity
            </button>
          </div>
          <div className="seg" style={{ marginTop: "0.4rem" }} role="radiogroup" aria-label="Colour">
            <button type="button" role="radio" aria-checked={view.colorMode === "type"} onClick={() => patchView({ colorMode: "type" })}>
              Subshell
            </button>
            <button type="button" role="radio" aria-checked={view.colorMode === "phase"} onClick={() => patchView({ colorMode: "phase" })}>
              Wave sign
            </button>
          </div>
          <h2 className="h">Which orbitals</h2>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={view.filter === "valence"} onClick={() => patchView({ filter: "valence" })}>
              Valence
            </button>
            <button type="button" className="chip" aria-pressed={view.filter === "all"} onClick={() => patchView({ filter: "all" })}>
              All
            </button>
            {subs.map((s) => {
              const key = subKey(s.n, s.l);
              return (
                <button key={key} type="button" className="chip" aria-pressed={view.filter === key} onClick={() => patchView({ filter: key })}>
                  {key}
                </button>
              );
            })}
          </div>
          <p className="help">Valence draws the outer shell and any partly filled d or f subshell. Inner filled shells stay faint. {conf.note}</p>
        </>
      )}
      <h2 className="h">Display</h2>
      <label className="row-check">
        <input type="checkbox" checked={view.labels} onChange={(ev) => patchView({ labels: ev.target.checked })} />
        Labels
      </label>
      <label className="row-check">
        <input type="checkbox" checked={view.valenceRing} onChange={(ev) => patchView({ valenceRing: ev.target.checked })} />
        Highlight outer shell
      </label>
      <label className="row-check">
        <input type="checkbox" checked={view.nodes} onChange={(ev) => patchView({ nodes: ev.target.checked })} />
        p-orbital nodal guides
      </label>
      <label className="row-check">
        <input type="checkbox" checked={view.autoRotate} onChange={(ev) => patchView({ autoRotate: ev.target.checked })} />
        Orbit the camera
      </label>
      <p className="help">Camera motion is not electron motion. Space pauses it. R resets the camera.</p>
      <button type="button" className="btn wide" onClick={onResetCamera}>
        Reset camera
      </button>
      <h2 className="h">Backdrop</h2>
      <div className="chips">
        {(
          [
            ["pitch", "Pitch black"],
            ["slate", "Deep slate"],
            ["charcoal", "Charcoal"],
            ["custom", "Custom"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className="chip" aria-pressed={view.backdrop === id} onClick={() => patchView({ backdrop: id })}>
            {label}
          </button>
        ))}
      </div>
      {view.backdrop === "custom" && (
        <label className="field">
          Hex colour
          <input value={view.customHex} maxLength={7} onChange={(ev) => patchView({ customHex: ev.target.value })} />
        </label>
      )}
      <h2 className="h">Inspect</h2>
      <div className="chips">
        <button type="button" className="chip" onClick={() => setSelection({ kind: "nucleus" })}>Nucleus</button>
        <button type="button" className="chip" onClick={() => setSelection({ kind: "proton" })}>Proton</button>
        <button type="button" className="chip" onClick={() => setSelection({ kind: "neutron" })}>Neutron</button>
        <button type="button" className="chip" onClick={() => { setSelection({ kind: "electron", n: conf.shells.length || 1 }); patchView({ representation: "bohr" }); }}>Electron</button>
      </div>
    </div>
  );
}

function ElementTab({
  query,
  setQuery,
  matches,
  onOpen,
}: {
  query: string;
  setQuery: (v: string) => void;
  matches: ReturnType<typeof searchElements>;
  onOpen: () => void;
}) {
  const atom = useAtomStore((s) => s.atom);
  const apply = useAtomStore((s) => s.apply);
  const el = getElement(atom.z);
  return (
    <div>
      <h2 className="h">Current element</h2>
      <div className="btn-row">
        <button type="button" className="btn" disabled={atom.z <= 1} onClick={() => apply(selectElement(atom, atom.z - 1))}>
          Previous
        </button>
        <button type="button" className="btn" disabled={atom.z >= 118} onClick={() => apply(selectElement(atom, atom.z + 1))}>
          Next
        </button>
      </div>
      <p className="help">
        {el.name}, atomic number {el.z}. Choosing an element loads a neutral starter. It does not keep the previous ion or neutron count.
      </p>
      <button type="button" className="btn wide primary" onClick={onOpen}>
        Open the periodic table
      </button>
      <h2 className="h">Find</h2>
      <label className="search field">
        Name, symbol or number
        <input value={query} onChange={(ev) => setQuery(ev.target.value)} placeholder="Carbon, C or 6" />
      </label>
      <div className="chips" style={{ marginTop: "0.4rem" }}>
        {matches.map((hit) => (
          <button key={hit.z} type="button" className="chip" onClick={() => apply(selectElement(atom, hit.z))}>
            <small>{hit.z}</small>
            {hit.symbol}
          </button>
        ))}
      </div>
      {query && matches.length === 0 && <p className="help">No element matches.</p>}
      <h2 className="h">Common</h2>
      <div className="quick">
        {QUICK_SYMBOLS.map((sym) => {
          const hit = findElement(sym);
          if (!hit) return null;
          return (
            <button key={sym} type="button" className="chip" aria-pressed={hit.z === atom.z} aria-label={hit.name} onClick={() => apply(selectElement(atom, hit.z))}>
              <small>{hit.z}</small>
              {hit.symbol}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NucleusTab() {
  const atom = useAtomStore((s) => s.atom);
  const apply = useAtomStore((s) => s.apply);
  const [halves, setHalves] = useState(1);
  const a = massNumber(atom);
  const rec = findNuclide(atom.z, a);
  const list = nuclidesFor(atom.z);
  const radius = empiricalRadiusFm(a);
  const semf = semiEmpiricalBinding(atom.z, a);
  const survival = ensembleSurvival(1, halves);
  const daughter = rec ? principalDaughter(rec) : null;

  return (
    <div>
      <h2 className="h">This composition</h2>
      <p className="help">{NUCLIDE_SOURCE}</p>
      {rec ? (
        <div className="card">
          <span className="badge">{rec.stability}</span>
          <b>
            A = {rec.a}
          </b>
          <p>
            {rec.abundance ? `${rec.abundance}. ` : ""}
            {rec.halfLifeLabel ? `Half-life ${rec.halfLifeLabel}. ` : ""}
            {rec.decay ? `Principal mode on file: ${rec.decay}. ` : ""}
            {rec.note ?? ""}
          </p>
        </div>
      ) : (
        <div className="card">
          <span className="badge missing">Unavailable</span>
          <b>No validated record</b>
          <p>No installed row for Z = {atom.z}, A = {a}. This is not labelled stable, unstable or nonexistent.</p>
        </div>
      )}
      {rec?.halfLifeSeconds != null && (
        <>
          <h2 className="h">Ensemble, not one nucleus</h2>
          <label className="field">
            Half-lives elapsed: {trim(halves)}
            <input type="range" min={0} max={4} step={0.25} value={halves} onChange={(ev) => setHalves(Number(ev.target.value))} />
          </label>
          <p className="help">
            About {trim(survival * 100)}% of a large sample is still undecayed. One nucleus does not have an appointment to decay at the half-life.
          </p>
        </>
      )}
      {daughter && rec?.decay && (
        <button type="button" className="btn wide" onClick={() => apply(showDaughter(atom))}>
          Show principal daughter
        </button>
      )}
      <h2 className="h">Installed isotopes of this element</h2>
      {list.length === 0 && <p className="help">None for this element. The starter mass number is only a display default.</p>}
      <div className="chips">
        {list.map((row) => (
          <button
            key={row.a}
            type="button"
            className="chip"
            aria-pressed={row.a === a}
            onClick={() => apply(setNeutrons(atom, row.a - atom.z))}
          >
            <small>{row.stability === "stable" ? "stable" : "radioactive"}</small>
            {row.a}
          </button>
        ))}
      </div>
      <h2 className="h">Model numbers</h2>
      <p className="help">
        <span className="badge model">Model</span>
        {radius == null ? "Radius unavailable." : `R ≈ ${trim(radius)} fm from 1.2 × A^(1/3). Not a measured radius.`}
      </p>
      <p className="help">
        {semf
          ? `Binding estimate ${trim(semf.bindingMeV)} MeV (${trim(semf.perNucleon)} MeV per nucleon). ${semf.note}`
          : "No binding estimate for this count."}
      </p>
    </div>
  );
}

function LabTab({
  energy,
  setEnergy,
  past,
  future,
  undo,
  redo,
  resetGround,
}: {
  energy: string;
  setEnergy: (v: string) => void;
  past: number;
  future: number;
  undo: () => void;
  redo: () => void;
  resetGround: () => void;
}) {
  const atom = useAtomStore((s) => s.atom);
  const apply = useAtomStore((s) => s.apply);
  const log = useAtomStore((s) => s.log);
  const el = getElement(atom.z);
  const [note, setNote] = useState<string | null>(null);
  const [quizPick, setQuizPick] = useState<number | null>(null);

  function ionise() {
    const raw = energy.trim();
    if (raw === "") {
      apply(setElectrons(atom, Math.max(0, atom.ne - 1), null));
      setNote(null);
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) {
      setNote("Enter a blank field or a non-negative energy in eV.");
      return;
    }
    setNote(null);
    apply(setElectrons(atom, atom.ne - 1, n));
  }

  const question = {
    prompt: "What are the Bohr rings?",
    options: [
      "Measured electron paths",
      "A shell count, not a trajectory",
      "A photograph of the atom",
      "The nuclear radius to scale",
    ],
    answer: 1,
  };

  return (
    <div>
      <h2 className="h">Ionisation test</h2>
      <p className="help">
        {el.firstIonisationEv != null
          ? `First ionisation energy on file for neutral ${el.name}: ${trim(el.firstIonisationEv)} eV. It is used only when one electron is removed from the neutral atom.`
          : `No first ionisation energy is installed for ${el.name}. A blank energy still changes the count. A filled energy is rejected rather than guessed.`}
      </p>
      <label className="field">
        Energy supplied (eV). Leave blank for a count-only change.
        <input inputMode="decimal" value={energy} onChange={(ev) => setEnergy(ev.target.value)} placeholder="eV" />
      </label>
      <button type="button" className="btn wide primary" onClick={ionise} disabled={atom.ne <= 0}>
        Remove one electron
      </button>
      {note && <p className="help">{note}</p>}
      <button type="button" className="btn wide" disabled={atom.ne >= atom.z + 12} onClick={() => apply(setElectrons(atom, atom.ne + 1, null))}>
        Add one electron
      </button>

      <h2 className="h">One-electron levels</h2>
      {atom.ne === 1 ? (
        <>
          <p className="help">
            Level n = {atom.level ?? 1}. Energy {trim(hydrogenicEnergyEv(atom.z, atom.level ?? 1))} eV from E = −13.598 Z²/n². Fine structure is omitted.
          </p>
          <div className="chips">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={(atom.level ?? 1) === n} onClick={() => apply(setHydrogenicLevel(atom, n))}>
                n={n}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="help">Excitation is unavailable. This build only has a hydrogenic ladder, and only when exactly one electron is present. Nothing is animated to fill the gap.</p>
      )}

      <h2 className="h">History</h2>
      <div className="btn-row">
        <button type="button" className="btn" disabled={past === 0} onClick={undo}>Undo</button>
        <button type="button" className="btn" disabled={future === 0} onClick={redo}>Redo</button>
        <button type="button" className="btn" onClick={resetGround}>Neutral ground</button>
      </div>
      <ul className="log">
        {log.map((entry) => (
          <li key={entry.id}>
            <b className={entry.ok ? undefined : "bad"}>{entry.title}</b>
            <p>{entry.detail}</p>
          </li>
        ))}
      </ul>

      <h2 className="h">Check</h2>
      <p className="help">{question.prompt}</p>
      {question.options.map((opt, i) => (
        <button key={opt} type="button" className="btn quiz-opt" onClick={() => setQuizPick(i)}>
          {opt}
          {quizPick === i ? (i === question.answer ? " · right" : " · not this one") : ""}
        </button>
      ))}
    </div>
  );
}

function LensTab({
  pinCompare,
  clearCompare,
  compare,
}: {
  pinCompare: () => void;
  clearCompare: () => void;
  compare: AtomicState | null;
}) {
  const atom = useAtomStore((s) => s.atom);
  const view = useAtomStore((s) => s.view);
  const patchView = useAtomStore((s) => s.patchView);
  const el = getElement(atom.z);
  const conf = displayConfiguration(atom);
  const a = massNumber(atom);
  const q = netCharge(atom);
  const rec = findNuclide(atom.z, a);
  const semf = semiEmpiricalBinding(atom.z, a);
  const radius = empiricalRadiusFm(a);

  return (
    <div>
      <div className="chips">
        {LENSES.map((lens) => (
          <button key={lens.id} type="button" className="chip" aria-pressed={view.lens === lens.id} onClick={() => patchView({ lens: lens.id })}>
            {lens.label}
          </button>
        ))}
      </div>

      {view.lens === "established" && (
        <>
          <h2 className="h">Counted from this composition</h2>
          <table className="table-wrap">
            <tbody>
              <tr><th>Protons Z</th><td>{atom.z}</td></tr>
              <tr><th>Neutrons N</th><td>{atom.n}</td></tr>
              <tr><th>Mass number A</th><td>{a} = Z + N</td></tr>
              <tr><th>Electrons</th><td>{atom.ne}</td></tr>
              <tr><th>Charge q</th><td>{q} = Z − electrons</td></tr>
            </tbody>
          </table>
          <h2 className="h">From the installed records</h2>
          <p className="help">
            <span className="badge">{el.weight == null ? "missing" : "textbook"}</span>
            {el.weight == null
              ? "No standard atomic weight in this dataset. The mass number is not a substitute."
              : `${trim(el.weight)} u, abridged textbook weight for ordinary material. No uncertainty interval is stored.`}
          </p>
          <p className="help">
            <span className="badge">{el.firstIonisationEv == null ? "missing" : "textbook"}</span>
            {el.firstIonisationEv == null
              ? "No first ionisation energy on file."
              : `${trim(el.firstIonisationEv)} eV, rounded textbook value, neutral atom only.`}
          </p>
          <p className="help">
            {rec ? (
              <>
                <span className="badge">recorded</span>
                {rec.stability}. {rec.halfLifeLabel ?? "No half-life stored, which is expected for a stable entry."} {rec.abundance ?? ""}
              </>
            ) : (
              <>
                <span className="badge missing">unavailable</span>
                No nuclide row for this Z and A.
              </>
            )}
          </p>
        </>
      )}

      {view.lens === "model" && (
        <>
          <p className="help">{conf.note}</p>
          <p className="help">Shells in the picture: {conf.shells.filter((n) => n > 0).join(", ") || "none"}. Basis: {conf.basis}.</p>
          <p className="help">
            Hydrogenic energy, one electron only: E = −13.598 Z²/n² eV. Photon energy matches the difference. Wavelength uses hc ≈ 1239.8 eV·nm.
          </p>
          <p className="help">Nuclear radius model: R = 1.2 fm × A^(1/3). Binding uses the Weizsäcker formula with the coefficients named in the nucleus tab.</p>
        </>
      )}

      {view.lens === "quantum" && (
        <>
          <p className="help">
            Valence count here means electrons in the highest occupied principal shell: {conf.valence}. For transition metals, d electrons also bond. This number is not a full chemical valence.
          </p>
          <table className="table-wrap">
            <thead>
              <tr><th>Subshell</th><th>n</th><th>l</th><th>Electrons</th></tr>
            </thead>
            <tbody>
              {conf.subs.map((s) => (
                <tr key={subKey(s.n, s.l)}>
                  <td>{subKey(s.n, s.l)}</td>
                  <td>{s.n}</td>
                  <td>{s.l}</td>
                  <td>{s.e}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="help">Each orbital holds at most 2 electrons. Hund’s rule is used when the cloud splits a subshell: one electron per orbital, then pairs. Spin is not drawn.</p>
          {atom.ne === 1 && (
            <p className="help">
              This ion has one electron, so the hydrogenic ladder applies. n = {atom.level ?? 1}, E = {trim(hydrogenicEnergyEv(atom.z, atom.level ?? 1))} eV.
            </p>
          )}
        </>
      )}

      {view.lens === "nuclear" && (
        <>
          <p className="help">
            Proton valence flavour uud. Neutron valence flavour udd. Those are flavour counts, not a static three-ball geometry. Gluons and the quark sea are not drawn.
          </p>
          <p className="help">
            {radius ? `Empirical radius ${trim(radius)} fm. ` : ""}
            {semf ? `Model binding ${trim(semf.perNucleon)} MeV per nucleon.` : "Binding model unavailable."}
          </p>
          <p className="help">{rec?.decay ? `Principal decay on file: ${rec.decay}.` : "No decay mode on file for this composition."}</p>
        </>
      )}

      {view.lens === "hypothetical" && (
        <div className="card">
          <span className="badge hypo">Exploratory</span>
          <b>{rec ? "The nucleus is in the installed subset" : "The nucleus is not in the installed subset"}</b>
          <p>
            {rec
              ? "You can still be outside a measured ion or excited state. Electron counts other than the neutral ground state use a filling rule, not a spectrum."
              : "Do not read a missing row as a proof that the nuclide cannot exist. Do not read a drawn nucleus as a discovery. No reaction Q-value is claimed."}
          </p>
        </div>
      )}

      {view.lens === "compare" && (
        <>
          <div className="btn-row">
            <button type="button" className="btn primary" onClick={pinCompare}>Pin current</button>
            <button type="button" className="btn" onClick={clearCompare} disabled={!compare}>Clear pin</button>
          </div>
          {!compare && <p className="help">Pin this composition, then change protons, neutrons or electrons. The pin stays put.</p>}
          {compare && (
            <table className="table-wrap">
              <thead>
                <tr><th></th><th>Pinned</th><th>Now</th></tr>
              </thead>
              <tbody>
                <tr><th>Element</th><td>{getElement(compare.z).symbol}</td><td>{el.symbol}</td></tr>
                <tr><th>Z</th><td>{compare.z}</td><td>{atom.z}</td></tr>
                <tr><th>N</th><td>{compare.n}</td><td>{atom.n}</td></tr>
                <tr><th>A</th><td>{massNumber(compare)}</td><td>{a}</td></tr>
                <tr><th>Electrons</th><td>{compare.ne}</td><td>{atom.ne}</td></tr>
                <tr><th>Charge</th><td>{netCharge(compare)}</td><td>{q}</td></tr>
              </tbody>
            </table>
          )}
        </>
      )}

      {view.lens === "limits" && (
        <ul className="limits">
          {APPROXIMATIONS.map((item) => (
            <li key={item.id}>
              <b>{item.concept}.</b> {item.limit}
            </li>
          ))}
          <li>
            Particle catalogue: {PARTICLES.map((p) => p.name).join(", ")}. Quark masses are omitted because they need a renormalisation scheme.
          </li>
        </ul>
      )}
    </div>
  );
}
