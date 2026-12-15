import { describe, expect, it } from "vitest";

import { buildFoodIndex, normalizeSearchText, searchFoodIndex, type CatalogFood } from "./food-search";

function food(id: string, name: string, keywords = ""): CatalogFood {
  return { id, name, keywords, group: "", kcal: 100, protein: 1, carbs: 1, fat: 1, sugars: 0, fibre: 0, satFat: 0, salt: 0, portions: [] };
}

const index = buildFoodIndex([
  food("1", "Brânză telemea de vacă"),
  food("2", "Cartofi prăjiți (pommes frites)", "cartof"),
  food("3", "Piept de pui, fără piele, fiert", "piept pui"),
  food("4", "Supă de pui cu tăiței"),
  food("5", "Roșii, crude", "tomate pătlăgele"),
  food("6", "Pui întreg, fript"),
  food("7", "Ou de găină, fiert"),
]);

describe("normalizeSearchText", () => {
  it("drops case and diacritics, including the cedilla forms", () => {
    expect(normalizeSearchText("Brânză ŞŢ șț, Ăă!")).toBe("branza st st aa");
  });
});

describe("searchFoodIndex", () => {
  it("finds a food without diacritics", () => {
    expect(searchFoodIndex(index, "branza", 10).map((f) => f.id)).toEqual(["1"]);
  });

  it("needs every word, matched at the start of a word", () => {
    expect(searchFoodIndex(index, "pui fiert", 10).map((f) => f.id)).toEqual(["3"]);
    expect(searchFoodIndex(index, "ui", 10)).toEqual([]);
  });

  it("finds a singular name from its plural", () => {
    expect(searchFoodIndex(index, "oua", 10).map((f) => f.id)).toEqual(["7"]);
  });

  it("searches the synonyms too", () => {
    expect(searchFoodIndex(index, "tomate", 10).map((f) => f.id)).toEqual(["5"]);
  });

  it("ranks names that start with the query first", () => {
    expect(searchFoodIndex(index, "pui", 10)[0].id).toBe("6");
  });

  it("returns nothing for an empty query and respects the limit", () => {
    expect(searchFoodIndex(index, "  ", 10)).toEqual([]);
    expect(searchFoodIndex(index, "pui", 1)).toHaveLength(1);
  });
});
