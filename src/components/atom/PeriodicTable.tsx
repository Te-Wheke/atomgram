import { ELEMENTS, getElement } from "@/lib/science/elements";
import { selectElement, useAtomStore } from "@/lib/atom-store";

const CATS: { id: string; label: string; color: string }[] = [
  { id: "alkali", label: "Alkali", color: "#3a2428" },
  { id: "alkaline", label: "Alkaline earth", color: "#3a321c" },
  { id: "transition", label: "Transition", color: "#1c2838" },
  { id: "post-transition", label: "Post-transition", color: "#243044" },
  { id: "metalloid", label: "Metalloid", color: "#1a3330" },
  { id: "nonmetal", label: "Nonmetal", color: "#163028" },
  { id: "halogen", label: "Halogen", color: "#332818" },
  { id: "noble", label: "Noble gas", color: "#2a2140" },
  { id: "lanthanide", label: "Lanthanide", color: "#1d3040" },
  { id: "actinide", label: "Actinide", color: "#3a2430" },
];

export function PeriodicTable() {
  const open = useAtomStore((s) => s.ptOpen);
  const z = useAtomStore((s) => s.atom.z);
  const atom = useAtomStore((s) => s.atom);
  const apply = useAtomStore((s) => s.apply);
  const setPtOpen = useAtomStore((s) => s.setPtOpen);
  if (!open) return null;
  return (
    <div className="modal" role="presentation" onClick={() => setPtOpen(false)}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pt-title"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="btn-row" style={{ marginTop: 0 }}>
          <h2 id="pt-title" className="brand" style={{ flex: 1, margin: 0 }}>
            Periodic table
          </h2>
          <button type="button" className="btn" onClick={() => setPtOpen(false)}>
            Close
          </button>
        </div>
        <p className="help">Pick an element to load its neutral starting composition. Colours mark chemical class, not a measured property.</p>
        <div style={{ overflow: "auto" }}>
          <div className="pt" role="grid" aria-label="Elements 1 to 118">
            {ELEMENTS.map((el) => (
              <button
                key={el.z}
                type="button"
                className="el-cell"
                role="gridcell"
                data-cat={el.category}
                data-on={el.z === z}
                style={{ gridRow: el.row, gridColumn: el.col }}
                aria-label={`${el.name}, atomic number ${el.z}`}
                onClick={() => {
                  apply(selectElement(atom, el.z));
                  setPtOpen(false);
                }}
              >
                <i>{el.z}</i>
                <b>{el.symbol}</b>
              </button>
            ))}
          </div>
        </div>
        <div className="legend">
          {CATS.map((c) => (
            <span key={c.id}>
              <i style={{ background: c.color }} />
              {c.label}
            </span>
          ))}
        </div>
        <p className="help">Now showing {getElement(z).name}. Lanthanides and actinides sit on the two lower rows; lanthanum and actinium stay in the main table.</p>
      </div>
    </div>
  );
}
