import { useEffect, useMemo, useRef, useState } from "react";
import { currentHash, useAtomStore } from "@/lib/atom-store";
import { Stage, stageBackdrop, type StageModel } from "@/components/atom/Stage";
import { Panel } from "@/components/atom/Panel";
import { PeriodicTable } from "@/components/atom/PeriodicTable";

const SHORT: Record<StageModel["representation"], string> = {
  bohr: "Bohr view: shell counts, not orbits. Nucleus magnified.",
  orbital: "Orbital view: a probability sample, not a solid shell.",
  nuclear: "Nuclear view: magnified. Dimensions are not to scale.",
  particle: "Particle view: a marker, not a measured radius.",
};

export function AtomGram() {
  const atom = useAtomStore((s) => s.atom);
  const view = useAtomStore((s) => s.view);
  const selection = useAtomStore((s) => s.selection);
  const patchView = useAtomStore((s) => s.patchView);
  const setSelection = useAtomStore((s) => s.setSelection);
  const setPtOpen = useAtomStore((s) => s.setPtOpen);
  const hydrateFromHash = useAtomStore((s) => s.hydrateFromHash);
  const [resetToken, setResetToken] = useState(0);
  const [webgl, setWebgl] = useState(true);
  const hashReady = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      useAtomStore.getState().patchView({ autoRotate: false });
    }
    hydrateFromHash(window.location.hash);
  }, [hydrateFromHash]);

  useEffect(() => {
    if (!hashReady.current) {
      hashReady.current = true;
      return;
    }
    const next = `${window.location.pathname}${window.location.search}#${currentHash()}`;
    window.history.replaceState(null, "", next);
  }, [atom, view.representation, selection]);

  useEffect(() => {
    function onKey(ev: KeyboardEvent) {
      const target = ev.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (ev.key === "Escape") {
        setSelection(null);
        setPtOpen(false);
        return;
      }
      if (ev.key === "1") patchView({ representation: "bohr" });
      else if (ev.key === "2") patchView({ representation: "orbital" });
      else if (ev.key === "3") patchView({ representation: "nuclear" });
      else if (ev.key === "4") patchView({ representation: "particle" });
      else if (ev.key === "l" || ev.key === "L") patchView({ labels: !useAtomStore.getState().view.labels });
      else if (ev.key === "r" || ev.key === "R") setResetToken((n) => n + 1);
      else if (ev.key === " ") {
        ev.preventDefault();
        patchView({ autoRotate: !useAtomStore.getState().view.autoRotate });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [patchView, setPtOpen, setSelection]);

  const model = useMemo<StageModel>(
    () => ({
      atom,
      representation: view.representation,
      style: view.style,
      colorMode: view.colorMode,
      filter: view.filter,
      labels: view.labels,
      autoRotate: view.autoRotate,
      nodes: view.nodes,
      valenceRing: view.valenceRing,
      backdrop: stageBackdrop(view.backdrop, view.customHex),
      selection,
      resetToken,
    }),
    [atom, view, selection, resetToken],
  );

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          AtomGram<small>LOCAL</small>
        </div>
        <p className="top-note">The counts decide the picture. The picture is not the evidence.</p>
      </header>
      <div className="workspace">
        <Panel onResetCamera={() => setResetToken((n) => n + 1)} />
        <div className="viewport">
          <Stage model={model} onPick={setSelection} onFail={() => setWebgl(false)} />
          <p className="hint">Drag to orbit · scroll or pinch to zoom · click a part</p>
          <p className="disclosure">{SHORT[view.representation]} Colours are a convention, not a physical paint.</p>
          {!webgl && (
            <p className="webgl-fail" role="alert">
              This browser did not start WebGL, so the 3D view is off. The counts, records and experiments in the panel still work.
            </p>
          )}
        </div>
      </div>
      <PeriodicTable />
    </div>
  );
}
