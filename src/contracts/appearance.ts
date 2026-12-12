import type { AppearanceId } from './world';

/** A resident's visual configuration. It contains no account or credential state. */
export interface Appearance {
  readonly id: AppearanceId;
  readonly bodyAssetId: string;
  /** Premium catalog eye layer. Legacy providers continue to use their required face/body asset. */
  readonly eyeAssetId?: string;
  /** Premium complete outfit layer; this is not a separate top, pants, or footwear choice. */
  readonly outfitAssetId?: string;
  readonly hairAssetIds?: readonly string[];
  readonly topAssetId: string;
  readonly pantsAssetId: string;
  readonly footwearAssetId: string;
  readonly accessoryAssetIds?: readonly string[];
  /** Palette names keyed by their base semantic asset ID. */
  readonly paletteSelections?: Readonly<Record<string, string>>;
}
