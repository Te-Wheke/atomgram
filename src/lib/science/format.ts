const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";

export function sup(value: string | number): string {
  return String(value)
    .split("")
    .map((c) => {
      if (c === "-") return "⁻";
      if (c === "+") return "⁺";
      const d = c.charCodeAt(0) - 48;
      return d >= 0 && d <= 9 ? SUP[d] : c;
    })
    .join("");
}

export function chargeSup(q: number): string {
  if (q === 0) return "";
  const sign = q > 0 ? "+" : "-";
  const mag = Math.abs(q);
  return sup(mag === 1 ? sign : `${mag}${sign}`);
}

export function massSup(a: number): string {
  return sup(a);
}

export function signedCharge(q: number): string {
  if (q === 0) return "0";
  return q > 0 ? `+${q}` : `−${Math.abs(q)}`;
}
