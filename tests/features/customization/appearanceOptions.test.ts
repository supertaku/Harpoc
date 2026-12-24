import { describe, expect, it } from "@jest/globals";
import type { Appearance } from "../../../src/contracts/appearance";
import {
  limezuAssetProvider,
  placeholderAssetProvider,
} from "../../../src/assets/providers/builtInAssetProviders";
import type { AssetManifest } from "../../../src/assets/types";
import { validateAssetManifest } from "../../../src/assets/validation/manifest";
import { assetLabel } from "../../../src/features/customization/appearanceLabels";
import {
  getAppearanceLayerOptions,
  getCharacterBodyOptions,
  randomizeCharacterAppearance,
} from "../../../src/assets/customization/characterCatalog";

describe("getAppearanceLayerOptions", () => {
  it("keeps wardrobe names short and distinguishes hair variants", () => {
    expect(assetLabel("character.body.adult-tone-08")).toBe("Tone 08");
    expect(assetLabel("character.hair.style-04.variant-02")).toBe("Cut 04 B");
    expect(assetLabel("character.outfit.full.style-12")).toBe("Outfit 12");
  });
  it("gives one-word palette IDs visible labels", () => {
    expect(assetLabel("rose")).toBe("Rose");
  });

  it("keeps generated animation frame textures out of development pack choices and randomization", async () => {
    const manifest = await placeholderAssetProvider.loadManifest();
    const initial: Appearance = {
      id: "animation-options-test",
      bodyAssetId: "character.body.standard",
      topAssetId: "character.top.casual",
      pantsAssetId: "character.pants.jeans",
      footwearAssetId: "character.footwear.sneakers",
    };

    expect(getCharacterBodyOptions(manifest).map(({ id }) => id)).toEqual([
      "character.body.standard",
      "character.body.round",
    ]);
    expect(
      getAppearanceLayerOptions(manifest, "top", "standard", true).map(
        ({ id }) => id,
      ),
    ).toEqual(["character.top.casual", "character.top.sweater"]);
    expect(
      getAppearanceLayerOptions(manifest, "pants", "standard", true).map(
        ({ id }) => id,
      ),
    ).toEqual(["character.pants.jeans", "character.pants.shorts"]);
    expect(
      getAppearanceLayerOptions(manifest, "footwear", "standard", true).map(
        ({ id }) => id,
      ),
    ).toEqual(["character.footwear.sneakers", "character.footwear.boots"]);
    expect(randomizeCharacterAppearance(manifest, initial, () => 0)).toEqual(
      expect.objectContaining({
        bodyAssetId: "character.body.standard",
        topAssetId: "character.top.casual",
        pantsAssetId: "character.pants.jeans",
        footwearAssetId: "character.footwear.sneakers",
      }),
    );
  });

  if (limezuAssetProvider) {
    const premiumProvider = limezuAssetProvider;
    it("keeps every original Premium option while offering more outfits", async () => {
      const manifest = await premiumProvider.loadManifest();

      expect(getCharacterBodyOptions(manifest).map(({ id }) => id)).toEqual([
        "character.body.adult-tone-01",
        "character.body.adult-tone-02",
        "character.body.adult-tone-03",
        "character.body.adult-tone-04",
        "character.body.adult-tone-05",
        "character.body.adult-tone-06",
        "character.body.adult-tone-07",
        "character.body.adult-tone-08",
        "character.body.adult-tone-09",
      ]);
      const outfits = getAppearanceLayerOptions(
        manifest,
        "outfit",
        "adult",
        true,
      ).map(({ id }) => id);
      // Saved characters may wear any of the first outfits, so those must never disappear.
      expect(outfits).toEqual(
        expect.arrayContaining([
          "character.outfit.full.style-01",
          "character.outfit.full.style-02",
          "character.outfit.full.style-03",
          "character.outfit.full.style-04",
          "character.outfit.full.style-05",
          "character.outfit.full.style-06",
          "character.outfit.full.style-07",
          "character.outfit.full.style-08",
          "character.outfit.full.style-09",
          "character.outfit.full.style-10",
          "character.outfit.full.style-11",
          "character.outfit.full.style-12",
          "character.outfit.full.style-13",
          "character.outfit.full.style-14",
          "character.outfit.full.style-15",
          "character.outfit.full.style-16",
          "character.outfit.full.style-17",
          "character.outfit.full.style-18",
          "character.outfit.full.style-19",
          "character.outfit.full.style-20",
          "character.outfit.full.style-21",
          "character.outfit.full.style-22",
          "character.outfit.full.style-23",
          "character.outfit.full.style-24",
        ]),
      );
      expect(outfits).toHaveLength(80);
    });
  } else {
    it("keeps the optional Premium provider absent when private sources are not prepared", () => {
      expect(limezuAssetProvider).toBeUndefined();
    });
  }

  it("requires declared body compatibility for core outfit options while allowing undeclared optional compatibility", async () => {
    const source = await placeholderAssetProvider.loadManifest();
    const undeclaredTop = {
      id: "character.top.undeclared",
      category: "character",
      texturePath: "textures/characters/top-undeclared.png",
      dimensions: { width: 16, height: 12 },
      layerOrder: ["top"],
    } as const;
    const manifest: AssetManifest = {
      ...source,
      assets: [...source.assets, undeclaredTop],
    };

    expect(validateAssetManifest(manifest)).toEqual([]);

    const coreOptions = getAppearanceLayerOptions(
      manifest,
      "top",
      "standard",
      true,
    );
    const optionalOptions = getAppearanceLayerOptions(
      manifest,
      "top",
      "standard",
      false,
    );

    expect(coreOptions.map(({ id }) => id)).toContain("character.top.casual");
    expect(coreOptions.map(({ id }) => id)).not.toContain(
      "character.top.undeclared",
    );
    expect(optionalOptions.map(({ id }) => id)).toContain(
      "character.top.undeclared",
    );
  });
});
