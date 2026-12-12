export type AssetCategory = string;

export interface TextureDimensions {
  readonly width: number;
  readonly height: number;
}

export interface AssetRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface AssetPoint {
  readonly x: number;
  readonly y: number;
}

export interface AssetDefinition {
  readonly id: string;
  readonly category: AssetCategory;
  readonly texturePath: string;
  readonly dimensions: TextureDimensions;
  readonly frame?: AssetRectangle;
  readonly anchor?: AssetPoint;
  readonly pivot?: AssetPoint;
  readonly collisionBounds?: AssetRectangle;
  readonly supportedPalettes?: readonly string[];
  /** Maps an explicitly available palette name to a pre-colored semantic asset ID. */
  readonly paletteVariants?: Readonly<Record<string, string>>;
  readonly layerOrder?: readonly string[];
  /** Top-left offset in body-local native pixels for a composited character part. */
  readonly layerOffset?: AssetPoint;
  readonly bodyType?: string;
  readonly compatibleBodyTypes?: readonly string[];
  /** Optional pixel-exact frame rectangles for adult idle/walk character sheets. */
  readonly animationFrames?: Readonly<Partial<Record<AnimationState, Readonly<Partial<Record<AnimationDirection, readonly AssetRectangle[]>>>>>>;
}

export interface CharacterCombination {
  readonly id: string;
  readonly bodyAssetId: string;
  readonly outfitAssetIds: readonly string[];
}

export interface AssetManifest {
  readonly schemaVersion: number;
  readonly pack: {
    readonly id: string;
    readonly version: string;
  };
  readonly license: {
    readonly name: string;
    readonly url?: string;
  };
  readonly attribution: {
    readonly creator: string;
    readonly source: string;
    readonly url?: string;
  };
  readonly layers?: readonly string[];
  readonly assets: readonly AssetDefinition[];
  readonly animations?: readonly AnimationDefinition[];
  readonly fallbacks: Readonly<Record<string, string>> & { readonly default: string };
  readonly characterCombinations?: readonly CharacterCombination[];
}

export type AnimationDirection = 'north' | 'east' | 'south' | 'west';
export type AnimationState = 'idle' | 'walk';

export interface AnimationDefinition {
  readonly id: string;
  readonly direction: AnimationDirection;
  /** Ordered semantic body/default frame assets for this animation. */
  readonly frames: readonly string[];
  /** Duration of each frame in milliseconds. */
  readonly duration: number;
  readonly loop: boolean;
  /** Optional per-frame assets for synchronized composited layers. */
  readonly layerFrames?: Readonly<Record<string, readonly string[]>>;
}

/** Providers expose semantic definitions; texture loading stays with the renderer. */
export interface AssetProvider {
  readonly id: string;
  loadManifest(): Promise<AssetManifest>;
  resolveAsset(id: string): AssetDefinition | undefined;
}

export interface AssetResolution {
  readonly requestedId: string;
  readonly definition: AssetDefinition | undefined;
  readonly providerId: string;
  readonly usedFallback: boolean;
}
