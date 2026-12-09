import { describe, expect, it } from "vitest";
import champs from "../coach/fixtures/champion.json";
import { COUNTERS } from "./counters";
import { SYNERGIES } from "./synergies";

const ids = new Set(Object.keys(champs.data));
const texts = [...Object.values(COUNTERS).flat().map((c) => c.why), ...SYNERGIES.map((s) => s.why)];

describe("tablas", () => {
  it("todos los ids de COUNTERS y SYNERGIES existen en champion.json", () => {
    const used = [...Object.keys(COUNTERS), ...Object.values(COUNTERS).flat().map((c) => c.by), ...SYNERGIES.flatMap((s) => [s.a, s.b])];
    expect(used.filter((id) => !ids.has(id))).toEqual([]);
  });

  it("no hay counters repetidos para el mismo campeón ni pares de sinergia repetidos", () => {
    const dup = Object.entries(COUNTERS).filter(([, list]) => new Set(list.map((c) => c.by)).size !== list.length);
    expect(dup.map(([k]) => k)).toEqual([]);
    const pairs = SYNERGIES.map((s) => [s.a, s.b].sort().join("+"));
    expect(pairs.filter((p, i) => pairs.indexOf(p) !== i)).toEqual([]);
    // Nadie se contrarresta ni combina consigo mismo.
    expect(Object.entries(COUNTERS).filter(([k, list]) => list.some((c) => c.by === k))).toEqual([]);
    expect(SYNERGIES.filter((s) => s.a === s.b)).toEqual([]);
  });

  it("cada motivo tiene es, en y pt sin vaciar", () => {
    expect(texts.filter((t) => !t.es?.trim() || !t.en?.trim() || !t.pt?.trim())).toEqual([]);
  });

  it("trae los ejemplos del usuario: Veigar ← Katarina; Briar ← Warwick y Nocturne (su W, el «Velo»)", () => {
    expect(COUNTERS["Veigar"].map((c) => c.by)).toContain("Katarina");
    expect(COUNTERS["Briar"].map((c) => c.by)).toEqual(expect.arrayContaining(["Warwick", "Nocturne"]));
  });

  it("cubre a la gran mayoría de los campeones", () => {
    expect(Object.keys(COUNTERS).length).toBeGreaterThanOrEqual(140);
    expect(SYNERGIES.length).toBeGreaterThanOrEqual(50);
  });
});
