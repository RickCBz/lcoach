import { describe, expect, it } from "vitest";
import { sumPatches } from "./ddragon";

describe("sumPatches", () => {
  it("suma partidas y victorias de todos los parches guardados", () => {
    const m = sumPatches({
      patches: {
        "16.23": { MIDDLE: { Ahri: { Veigar: [10, 6] } } },
        "16.24": { MIDDLE: { Ahri: { Veigar: [30, 15], Zed: [5, 1] } }, TOP: { Darius: { Garen: [8, 4] } } },
      },
    });
    expect(m).toEqual({ MIDDLE: { Ahri: { Veigar: [40, 21], Zed: [5, 1] } }, TOP: { Darius: { Garen: [8, 4] } } });
  });

  it("archivo vacío: sin enfrentamientos", () => {
    expect(sumPatches({ patches: {} })).toEqual({});
  });
});
