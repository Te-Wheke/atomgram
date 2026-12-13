import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hundOccupancy, slaterZeff } from "./config.ts";
import { ELEMENTS, getElement, neutralElectronCount, tableCell } from "./elements.ts";
import { parseHash } from "./hash.ts";
import { ensembleSurvival } from "./nuclear.ts";
import { radialR, signedAngular } from "./quantum.ts";
import {
  configurationOf,
  massNumber,
  netCharge,
  neutralGround,
  selectElement,
  setElectrons,
  setNeutrons,
  setProtons,
} from "./state.ts";

describe("element table", () => {
  it("covers Z = 1 to 118 once, with unique symbols and names", () => {
    assert.equal(ELEMENTS.length, 118);
    const zs = new Set(ELEMENTS.map((e) => e.z));
    const symbols = new Set(ELEMENTS.map((e) => e.symbol));
    const names = new Set(ELEMENTS.map((e) => e.name));
    assert.equal(zs.size, 118);
    assert.equal(symbols.size, 118);
    assert.equal(names.size, 118);
    assert.equal(ELEMENTS[0].symbol, "H");
    assert.equal(ELEMENTS[117].symbol, "Og");
  });

  it("places every element on a unique periodic-table cell", () => {
    const cells = new Set(ELEMENTS.map((e) => `${e.row}:${e.col}`));
    assert.equal(cells.size, 118);
    assert.deepEqual(tableCell(6), { row: 2, col: 14 });
    assert.deepEqual(tableCell(2), { row: 1, col: 18 });
    assert.deepEqual(tableCell(26), { row: 4, col: 8 });
  });

  it("neutral configurations contain exactly Z electrons", () => {
    for (const el of ELEMENTS) {
      assert.equal(neutralElectronCount(el), el.z, el.symbol);
      assert.ok(el.commonA >= el.z, el.symbol);
    }
  });

  it("keeps chromium and copper exceptions out of naive Aufbau", () => {
    const cr = configurationOf(neutralGround(24));
    assert.match(cr.shorthand, /3d5/);
    assert.match(cr.shorthand, /4s1/);
    assert.equal(cr.basis, "tabulated-ground");
    const cu = configurationOf(neutralGround(29));
    assert.match(cu.shorthand, /3d10/);
    assert.match(cu.shorthand, /4s1/);
  });
});

describe("atomic state", () => {
  it("holds A = Z + N and q = Z − Ne", () => {
    const c = neutralGround(6);
    assert.equal(massNumber(c), 12);
    assert.equal(c.n, 6);
    assert.equal(netCharge(c), 0);
  });

  it("changes charge without changing the nucleus", () => {
    const na = neutralGround(11);
    const ion = setElectrons(na, 10, null);
    assert.equal(ion.ok, true);
    assert.equal(ion.state.z, 11);
    assert.equal(ion.state.n, na.n);
    assert.equal(ion.state.ne, 10);
    assert.equal(netCharge(ion.state), 1);
    assert.deepEqual(configurationOf(ion.state).shells, [2, 8]);
  });

  it("builds chloride as 2, 8, 8 without changing Z", () => {
    const cl = neutralGround(17);
    const ion = setElectrons(cl, 18, null);
    assert.equal(ion.state.z, 17);
    assert.equal(ion.state.n, cl.n);
    assert.equal(netCharge(ion.state), -1);
    assert.deepEqual(configurationOf(ion.state).shells, [2, 8, 8]);
  });

  it("makes Fe2+ by clearing 4s and leaving 3d6", () => {
    const fe = neutralGround(26);
    assert.deepEqual(configurationOf(fe).shells, [2, 8, 14, 2]);
    const once = setElectrons(fe, 25, null);
    const twice = setElectrons(once.state, 24, null);
    assert.equal(twice.state.z, 26);
    assert.equal(twice.state.n, fe.n);
    assert.deepEqual(configurationOf(twice.state).shells, [2, 8, 14]);
    assert.match(configurationOf(twice.state).shorthand, /3d6/);
  });

  it("does not change the element when neutrons change", () => {
    const c = neutralGround(6);
    const next = setNeutrons(c, 8);
    assert.equal(next.state.z, 6);
    assert.equal(getElement(next.state.z).symbol, "C");
    assert.equal(massNumber(next.state), 14);
    assert.equal(next.nuclideRecorded, true);
  });

  it("changes the element when protons change and keeps N and Ne", () => {
    const c = neutralGround(6);
    const next = setProtons(c, 7);
    assert.equal(next.state.z, 7);
    assert.equal(next.state.n, c.n);
    assert.equal(next.state.ne, c.ne);
    assert.equal(getElement(next.state.z).name, "Nitrogen");
  });

  it("rejects an ionisation below the stored threshold", () => {
    const na = neutralGround(11);
    const denied = setElectrons(na, 10, 2);
    assert.equal(denied.ok, false);
    assert.equal(denied.state.ne, 11);
    const allowed = setElectrons(na, 10, 10);
    assert.equal(allowed.ok, true);
    assert.equal(allowed.state.ne, 10);
    assert.match(allowed.energyNote ?? "", /KE/);
  });

  it("resets to the tabulated neutral ground state", () => {
    const cr = neutralGround(24);
    const stripped = setElectrons(cr, 22, null);
    const back = selectElement(stripped.state, 24);
    assert.equal(back.state.ne, 24);
    assert.match(configurationOf(back.state).shorthand, /3d5/);
    assert.match(configurationOf(back.state).shorthand, /4s1/);
  });

  it("does not invent a record for an arbitrary neutron count", () => {
    const c = neutralGround(6);
    const odd = setNeutrons(c, 40);
    assert.equal(odd.nuclideRecorded, false);
    assert.match(odd.detail, /not installed|No validated/);
  });
});

describe("quantum checks", () => {
  it("gives the hydrogen 1s radial function R(0) = 2", () => {
    assert.ok(Math.abs(radialR(1, 0, 1, 0) - 2) < 1e-9);
  });

  it("gives the 2s radial function a node", () => {
    assert.ok(radialR(2, 0, 1, 0.5) > 0);
    assert.ok(radialR(2, 0, 1, 4) < 0);
  });

  it("keeps |ψ|² non-negative and 1s spherically even", () => {
    const samples = [
      [0.4, 0, 0],
      [-0.4, 0, 0],
      [0, 0.4, 0],
      [0, 0, -0.4],
    ];
    const values = samples.map(([x, y, z]) => {
      const r = Math.hypot(x, y, z);
      const a = signedAngular(0, 0, x, y, z);
      const radial = radialR(1, 0, 1, r);
      const density = radial * radial * a * a;
      assert.ok(density >= 0);
      return density;
    });
    for (const v of values) assert.ok(Math.abs(v - values[0]) < 1e-9);
  });

  it("puts a nodal plane through pz", () => {
    assert.equal(signedAngular(1, 2, 1, 0, 0), 0);
    assert.ok(signedAngular(1, 2, 0, 0, 1) > 0);
    assert.ok(signedAngular(1, 2, 0, 0, -1) < 0);
    const plus = signedAngular(1, 2, 0, 0, 1) ** 2;
    const minus = signedAngular(1, 2, 0, 0, -1) ** 2;
    assert.ok(Math.abs(plus - minus) < 1e-12);
  });

  it("uses Hund occupancy for carbon 2p", () => {
    assert.deepEqual(hundOccupancy(1, 2), [1, 1, 0]);
  });

  it("estimates a carbon 2p Slater charge near 3.25", () => {
    const subs = getElement(6).subs;
    const zeff = slaterZeff({ n: 2, l: 1, e: 2 }, subs, 6);
    assert.ok(Math.abs(zeff - 3.25) < 0.02, String(zeff));
  });
});

describe("decay statistics and hash", () => {
  it("keeps half of an ensemble after one half-life", () => {
    const t = 5730 * 365.25 * 24 * 3600;
    const p = ensembleSurvival(t, t);
    assert.ok(Math.abs(p - 0.5) < 1e-12);
  });

  it("reads an element hash", () => {
    const parsed = parseHash("#el=Fe&a=56&ne=24&view=orbital&sel=proton");
    assert.equal(parsed.z, 26);
    assert.equal(parsed.a, 56);
    assert.equal(parsed.ne, 24);
    assert.equal(parsed.view, "orbital");
    assert.deepEqual(parsed.sel, { kind: "proton" });
  });
});
