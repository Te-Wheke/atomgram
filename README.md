# AtomiGram — Interactive 3D Atomic, Nuclear & Subatomic Explorer

AtomiGram is a client-side, local-first, single-page scientific visualization workbench for exploring atomic structure, nuclear composition, subatomic constituents (protons, neutrons, quarks, gluons), and quantum field frameworks. It is built with strict epistemic transparency so that every visualization is explicitly labeled as a **model**—never mistaken for a direct physical photograph or raw measurement.

## Public Static Edition

A public static edition of AtomiGram is available to explore in a web browser:

**[Launch AtomiGram — Public Demo](https://huggingface.co/spaces/TheWheke/atomigram/)**

The public edition allows anyone to view and test the AtomiGram graphical interface before deciding whether to install and run the complete local system. It is a separately published static build hosted on Hugging Face Spaces; this repository remains the source for the complete local AtomiGram system.

---


## Table of Contents

- [Public Static Edition](#public-static-edition)
- [Core Design Principles](#core-design-principles)
- [Architecture & Data-Flow](#architecture--data-flow)
- [Repository Tree](#repository-tree)
- [Levels of Scientific Accuracy](#levels-of-scientific-accuracy)
- [Keyboard & Viewport Controls](#keyboard--viewport-controls)
- [Local Setup & Deployment](#local-setup--deployment)

---

## Core Design Principles

### 1. Epistemic & Modelling Honesty (`Lens` & `Register`)

- Every visual representation is governed by an explicit **Register** that defines what the model *can* and *cannot* claim. For example:
  - Bohr rings are energy-level schemata, not planetary trajectories.
  - Nuclei are magnified thousands of times relative to atomic radii.
  - Quark colour charge is a quantum $\text{SU}(3)_c$ convention, not visible optical colour.
- Missing nuclide records are explicitly reported as `"record not installed"` rather than fabricated or silently interpolated.

### 2. Controlled State & Physics Constraints (`Transition`)

- All composition edits (protons, neutrons, electrons) pass through deterministic `Transition` validators with physical and numerical guardrails—for example, neutron upper bounds, excess-electron bounds, and colour-confinement rules that block free isolated quarks.
- Disallowed transitions are logged in the change log with scientific explanations instead of silently mutating state.

### 3. Local-First & Zero-Backend Runtime

- Runs as a single-route (`/`) client application using Zustand state mirrored to the URL hash (`symbol`, mass number, electron count, view mode, active selection), so any composition can be bookmarked or shared via URL.
- No user accounts, external APIs, or live database queries are required (`VITE_AUTH_ENABLED=false`).

---

## Architecture & Data-Flow

```mermaid
flowchart TD
    User["User Interaction<br/>(Mouse / Touch / Keyboard 1-4, L, R, Space, Esc)"] --> UI

    subgraph UI["Presentation Layer (src/routes/index.tsx & src/components/atom/)"]
        Stage["Stage.tsx<br/>Three.js WebGL Viewport & Projected Labels"]
        Panel["Panel.tsx<br/>Tabs: Atom | Element | Nucleus | Lab | Lens"]
        PTable["PeriodicTable.tsx<br/>118-Element Selector"]
    end

    UI -->|"Dispatch Edit / View Change"| Store

    subgraph Store["Client State & Guardrails (src/lib/atom-store.ts)"]
        Zustand["Zustand Store<br/>Composition, View, Selection, Compare Pin"]
        Trans["Transition Validator<br/>Bounds & Confinement Checks"]
        History["Undo / Redo Stack (40 steps) & Change Log"]
        HashSync["URL Hash Mirror<br/>(#symbol, A, e-, view, selection)"]
    end

    Trans -->|"Allowed"| Zustand
    Trans -->|"Blocked + Reason"| History
    Zustand <--> HashSync

    subgraph Science["Science Engine (src/lib/science/)"]
        Elements["Elements (1–118)<br/>Coordinates & Search"]
        Configs["Configurations<br/>Aufbau, Hund, Noble Gas, Slater Z_eff"]
        Quantum["Quantum Models<br/>Hydrogenic Orbitals, Rydberg, Photon λ"]
        Nuclear["Nuclear Models<br/>Empirical Radius, SEMF Binding, Decay"]
        Isotopes["Isotopes Subset<br/>Curated Nuclides (1H – 239Pu)"]
        Particles["Particles & Fields<br/>e-, p, n, γ, g, u/d Quarks & Field Context"]
        Register["Epistemic Register<br/>Allowed Claims & Scale Disclaimers"]
    end

    Science -->|"Validated State & Claims"| Store
    Store -->|"Render Models & Register Notes"| UI
```

---

## Repository Tree

```text
atomigram/
├── index.html                        # Application HTML shell
├── package.json                      # Dependencies, build, and test scripts
├── tsconfig.json                     # TypeScript compiler configuration
├── vite.config.ts                    # Vite bundler configuration
├── .gitignore                        # Excludes node_modules/, dist/, .vercel/, .env
├── public/                           # Static icons, favicons, and PWA assets
└── src/
    ├── styles.css                    # Dark laboratory theme, responsive panels & typography
    ├── router.tsx                    # Client router configuration
    ├── routes/
    │   ├── __root.tsx                # Root shell wrapper
    │   └── index.tsx                 # Single-page entry route (/) mounting AtomGram
    ├── components/
    │   └── atom/
    │       ├── Stage.tsx             # Three.js 3D scene, orbit/zoom/select, on-canvas labels
    │       ├── Panel.tsx             # 5-tab inspector (Atom, Element, Nucleus, Lab, Lens)
    │       └── PeriodicTable.tsx     # Interactive 118-element periodic table picker
    ├── lib/
    │   ├── atom-store.ts             # Zustand store, Transition gate, 40-step undo/redo, URL hash sync
    │   └── science/                  # Core scientific datasets, equations & epistemic rules
    │       ├── elements.ts           # All 118 chemical elements & periodic coordinates
    │       ├── configurations.ts     # Aufbau filling (through 7p), Hund's rule, Slater Z_eff
    │       ├── quantum.ts            # Hydrogenic radial/angular sampling, Rydberg transitions
    │       ├── nuclear.ts            # Nuclear radius, semi-empirical mass formula, decay constants
    │       ├── isotopes.ts           # Curated textbook nuclide subset & principal decay modes
    │       ├── particles.ts          # Subatomic records (e-, p, n, γ, g, quarks) & field context
    │       ├── register.ts           # Epistemic claims register & representation disclaimers
    │       └── *.test.ts             # Unit tests for transitions, configs, nuclear & particle rules
    └── [platform scaffold]           # Unused App Builder auth/db/multiplayer modules (disabled)
```

> **Note:** If initialized from the App Builder snapshot, inactive platform scaffolding under `src/lib/auth/`, `src/lib/db.ts`, `src/lib/app-data/`, and `src/lib/multiplayer/` remains disabled via `VITE_AUTH_ENABLED=false` and is never queried by AtomiGram.

---

## Levels of Scientific Accuracy

AtomiGram separates **established physical quantities** from **mathematical approximations** and **pedagogical visualisations**. Every view and data field maps to an explicit accuracy tier surfaced in the **Lens** tab and **Register**.

| Accuracy Tier | Epistemic Status | What It Covers in AtomiGram | Explicit Limitations & Guardrails |
| :--- | :--- | :--- | :--- |
| **Tier 1: Established Counts & Definitions** | `EXPERIMENTALLY OBSERVED` / `EXACT DEFINITION` | Atomic numbers ($Z = 1\text{–}118$), proton/neutron counts ($Z, N, A$), elementary electric charges ($+1e, -1e, +\frac{2}{3}e, -\frac{1}{3}e$), spin quantum numbers, and SI exact constants ($c$). | Discrete integer counts and conserved quantum numbers are exact within the Standard Model, but they do not describe spatial geometry. |
| **Tier 2: Measured Curated Reference Data** | `EXPERIMENTALLY MEASURED` (Curated Subset) | Standard atomic weights, curated textbook nuclide half-lives ($^{1}\text{H}$ through $^{239}\text{Pu}$), principal decay modes, and Rydberg spectroscopic constants. | Uses a curated textbook subset rather than a live ENSDF/IAEA database; minor decay branching fractions are omitted, and uninstalled nuclides report `"record not installed"`. |
| **Tier 3: Analytical & Semi-Empirical Models** | `MODEL-DEPENDENT` / `APPROXIMATE` | Aufbau electron configurations, Slater effective nuclear charge ($Z_{\text{eff}}$), empirical nuclear radius ($R \approx R_0 A^{1/3}$), and semi-empirical binding energy (SEMF). | Multi-electron orbitals use Slater-scaled hydrogenic wavefunctions rather than full multi-body Dirac/Hartree–Fock solvers; SEMF smooths over shell closures and nuclear deformation. |
| **Tier 4: Theoretical & QCD-Inferred Regimes** | `THEORETICALLY PREDICTED` / `SCHEME-DEPENDENT` | Quark flavour properties ($u, d$ and heavier flavours), current vs. constituent quark masses, gluon $\text{SU}(3)_c$ colour states, colour confinement, and quantum field descriptions (EM, Strong/QCD, Higgs). | Quarks and gluons are never observed as free asymptotic particles at low energy; current quark masses depend on the renormalization scheme and energy scale. |
| **Tier 5: Schematic & Illustrative Visuals** | `SCHEMATIC` / `ILLUSTRATIVE` | 3D Bohr shell rings, sampled probability-density point clouds, magnified nucleon clusters, quark/gluon hadron diagrams, and field overlays. | **Never to be read as literal geometry or scale.** Nuclei are enlarged by orders of magnitude for visibility; colour-coding is a UI convention; quantum fields represent operator-valued field concepts rather than physical meshes. |

---

## Keyboard & Viewport Controls

| Input | Action |
| :--- | :--- |
| **Drag / Pinch / Scroll** | Orbit 3D camera and zoom across scales |
| **Click** | Select constituent or inspect entity in the right-hand panel |
| **`1` / `2` / `3` / `4`** | Switch representation: `1` Bohr, `2` Orbital, `3` Nuclear, `4` Particle |
| **`L`** | Toggle on-canvas display labels (elements, nucleons, quarks, gluons) |
| **`Space`** | Toggle camera auto-rotation |
| **`R`** | Reset camera to default framing |
| **`Esc`** | Clear active selection |

---

## Local Setup & Deployment

### Prerequisites

- Node.js (LTS recommended) and `npm`

### Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`) in a WebGL-capable browser.

### Verify & Build for Production

```bash
# Run science engine and state transition tests
npm test

# Build static production bundle
npm run build
```

Because AtomiGram requires no backend or database (`VITE_AUTH_ENABLED=false`), the compiled static output can be deployed directly to any static host—Vercel, Netlify, Cloudflare Pages, or GitHub Pages.

---

## Summary of Improvements

| Area | Change |
| :--- | :--- |
| **Structure** | Added a Table of Contents for navigation; grouped the three design principles under explicit `###` subheadings. |
| **Headings** | Renamed "Data-Flow Flowchart" → "Architecture & Data-Flow" and "Epistemic Classification" → "Levels of Scientific Accuracy" for clarity. |
| **Prose** | Tightened sentences, converted parenthetical asides into em-dash clauses and bullet lists (e.g., the Bohr-ring / nuclear-scale / quark-colour examples). |
| **Tables** | Consistent punctuation and capitalization across the accuracy-tier and controls tables; standardized en-dashes for ranges ($1\text{–}118$) and proper $\text{LaTeX}$ subscripts/superscripts. |
| **Code blocks** | Preserved the Mermaid diagram and repository tree verbatim; normalized comment alignment in the tree. |
| **Note block** | Converted the parenthetical platform-scaffold note into a blockquote for visual separation. |
| **Markdown hygiene** | Consistent bold/italic usage, code-span formatting for file paths and flags (`VITE_AUTH_ENABLED=false`), and a closing summary table documenting the edits. |
