export interface ValidationIssue {
  readonly path: string;
  readonly code: string;
  readonly message: string;
}

type RecordValue = Record<string, unknown>;

interface AssetReference {
  readonly index: number;
  readonly value: RecordValue;
  readonly category?: string;
}

const semanticIdPattern = /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*){2,}$/;
const slugPattern = /^[a-z][a-z0-9-]*$/;
const directions = new Set(['north', 'east', 'south', 'west']);
const animationStates = new Set(['idle', 'walk']);
export const MAX_TEXTURE_DECODED_RGBA_BYTES = 16 * 1024 * 1024;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(record: RecordValue, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isSemanticId(value: unknown): value is string {
  return typeof value === 'string' && semanticIdPattern.test(value);
}

function isSafeTexturePath(value: string): boolean {
  if (
    value.length === 0 ||
    value !== value.trim() ||
    /[\\\u0000-\u001f\u007f]/.test(value) ||
    value.startsWith('/') ||
    value.startsWith('~') ||
    /^[a-z][a-z0-9+.-]*:/i.test(value)
  ) {
    return false;
  }

  const segments = value.split('/');
  return segments.every((segment) => {
    if (segment.length === 0 || segment === '.' || segment === '..') {
      return false;
    }

    // Encoded separators and dot segments can still escape after URL decoding.
    const decoded = segment.replace(/%2e/gi, '.').replace(/%2f|%5c/gi, '/');
    return decoded !== '.' && decoded !== '..' && !decoded.includes('/');
  });
}

function validPixel(value: unknown, maximum: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= maximum;
}

function validCoordinate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Returns every independently detectable issue without trusting the input shape. */
export function validateAssetManifest(input: unknown): readonly ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (path: string, code: string, message: string) => {
    issues.push({ path, code, message });
  };

  try {
    if (!isRecord(input)) {
      return [{ path: '$', code: 'invalid_manifest', message: 'Manifest must be an object.' }];
    }

    if (!Number.isInteger(input.schemaVersion) || input.schemaVersion !== 1) {
      add(
        'schemaVersion',
        input.schemaVersion === undefined ? 'missing_schema_version' : 'unsupported_schema_version',
        'Manifest schemaVersion must be 1.',
      );
    }

    if (!isRecord(input.pack)) {
      add('pack', 'missing_pack', 'Manifest pack metadata is required.');
    } else {
      if (!isNonEmptyString(input.pack.id) || !slugPattern.test(input.pack.id)) {
        add('pack.id', 'invalid_pack_id', 'Pack id must be a lowercase slug.');
      }
      if (!isNonEmptyString(input.pack.version)) {
        add('pack.version', 'invalid_pack_version', 'Pack version must be a non-empty string.');
      }
    }

    if (!isRecord(input.license)) {
      add('license', 'missing_license', 'License metadata is required.');
    } else if (!isNonEmptyString(input.license.name)) {
      add('license.name', 'invalid_license', 'License name must be a non-empty string.');
    }

    if (!isRecord(input.attribution)) {
      add('attribution', 'missing_attribution', 'Attribution metadata is required.');
    } else {
      if (!isNonEmptyString(input.attribution.creator)) {
        add('attribution.creator', 'invalid_attribution', 'Attribution creator is required.');
      }
      if (!isNonEmptyString(input.attribution.source)) {
        add('attribution.source', 'invalid_attribution', 'Attribution source is required.');
      }
    }

    const declaredLayers = new Set<string>();
    if (hasOwn(input, 'layers')) {
      if (!Array.isArray(input.layers)) {
        add('layers', 'invalid_layer_definitions', 'Layers must be an array of names.');
      } else {
        input.layers.forEach((layer: unknown, index: number) => {
          const path = `layers[${index}]`;
          if (!isNonEmptyString(layer) || !slugPattern.test(layer)) {
            add(path, 'invalid_layer_definition', 'Layer names must be lowercase slugs.');
          } else if (declaredLayers.has(layer)) {
            add(path, 'duplicate_layer_definition', 'Layer names must be unique.');
          } else {
            declaredLayers.add(layer);
          }
        });
      }
    }

    const assetReferences = new Map<string, AssetReference>();
    const assetCategories = new Set<string>();
    if (!Array.isArray(input.assets)) {
      add('assets', 'invalid_assets', 'Assets must be an array.');
    } else {
      input.assets.forEach((candidate: unknown, index: number) => {
        const path = `assets[${index}]`;
        if (!isRecord(candidate)) {
          add(path, 'invalid_asset', 'Asset definitions must be objects.');
          return;
        }

        const id = candidate.id;
        if (!isSemanticId(id)) {
          add(`${path}.id`, 'invalid_asset_id', 'Asset id must be a lowercase semantic id.');
        }
        if (typeof id === 'string' && id.length > 0) {
          if (assetReferences.has(id)) {
            add(`${path}.id`, 'duplicate_asset_id', 'Asset ids must be unique.');
          } else {
            const category = isNonEmptyString(candidate.category) ? candidate.category : undefined;
            assetReferences.set(id, { index, value: candidate, category });
          }
        }

        if (!isNonEmptyString(candidate.category) || !slugPattern.test(candidate.category)) {
          add(`${path}.category`, 'invalid_asset_category', 'Asset category must be a lowercase slug.');
        } else {
          assetCategories.add(candidate.category);
          if (isSemanticId(id) && id.split('.')[0] !== candidate.category) {
            add(
              `${path}.category`,
              'asset_category_mismatch',
              'Asset category must match the first segment of its semantic id.',
            );
          }
        }

        if (!isNonEmptyString(candidate.texturePath)) {
          add(`${path}.texturePath`, 'invalid_texture_path', 'Texture path must be a non-empty relative path.');
        } else if (!isSafeTexturePath(candidate.texturePath)) {
          add(`${path}.texturePath`, 'unsafe_texture_path', 'Texture path must stay inside the pack root.');
        }

        let textureWidth: number | undefined;
        let textureHeight: number | undefined;
        if (!isRecord(candidate.dimensions)) {
          add(`${path}.dimensions`, 'invalid_texture_dimensions', 'Texture dimensions are required.');
        } else {
          textureWidth = validPixel(candidate.dimensions.width, 8192) ? candidate.dimensions.width : undefined;
          textureHeight = validPixel(candidate.dimensions.height, 8192) ? candidate.dimensions.height : undefined;
          if (textureWidth === undefined) {
            add(`${path}.dimensions.width`, 'invalid_texture_dimensions', 'Texture width must be an integer in (0, 8192].');
          }
          if (textureHeight === undefined) {
            add(`${path}.dimensions.height`, 'invalid_texture_dimensions', 'Texture height must be an integer in (0, 8192].');
          }
          if (
            textureWidth !== undefined &&
            textureHeight !== undefined &&
            textureWidth * textureHeight * 4 > MAX_TEXTURE_DECODED_RGBA_BYTES
          ) {
            add(
              `${path}.dimensions`,
              'texture_memory_limit_exceeded',
              'Estimated decoded RGBA texture data must not exceed 16 MiB.',
            );
          }
        }

        let frameWidth = textureWidth;
        let frameHeight = textureHeight;
        if (hasOwn(candidate, 'frame')) {
          const frame = candidate.frame;
          if (
            !isRecord(frame) ||
            !validCoordinate(frame.x) || !Number.isInteger(frame.x) || frame.x < 0 ||
            !validCoordinate(frame.y) || !Number.isInteger(frame.y) || frame.y < 0 ||
            !validPixel(frame.width, 8192) || !validPixel(frame.height, 8192)
          ) {
            add(`${path}.frame`, 'frame_out_of_bounds', 'Frame must have positive dimensions and non-negative integer offsets.');
          } else {
            frameWidth = frame.width;
            frameHeight = frame.height;
            if (
              (textureWidth !== undefined && frame.x + frame.width > textureWidth) ||
              (textureHeight !== undefined && frame.y + frame.height > textureHeight)
            ) {
              add(`${path}.frame`, 'frame_out_of_bounds', 'Frame must fit within the texture dimensions.');
            }
          }
        }

        for (const pointName of ['anchor', 'pivot'] as const) {
          if (!hasOwn(candidate, pointName)) continue;
          const point = candidate[pointName];
          if (
            !isRecord(point) ||
            !validCoordinate(point.x) || !validCoordinate(point.y) ||
            frameWidth === undefined || frameHeight === undefined ||
            point.x < 0 || point.y < 0 || point.x > frameWidth || point.y > frameHeight
          ) {
            const code = pointName === 'anchor' ? 'anchor_out_of_bounds' : 'pivot_out_of_bounds';
            add(`${path}.${pointName}`, code, `${pointName} must fall inside the declared frame.`);
          }
        }

        if (hasOwn(candidate, 'collisionBounds')) {
          const bounds = candidate.collisionBounds;
          if (
            !isRecord(bounds) ||
            !validCoordinate(bounds.x) || !validCoordinate(bounds.y) ||
            !validPixel(bounds.width, 8192) || !validPixel(bounds.height, 8192) ||
            frameWidth === undefined || frameHeight === undefined ||
            bounds.x < 0 || bounds.y < 0 || bounds.x + bounds.width > frameWidth || bounds.y + bounds.height > frameHeight
          ) {
            add(`${path}.collisionBounds`, 'collision_bounds_out_of_bounds', 'Collision bounds must fit inside the declared frame.');
          }
        }

        if (hasOwn(candidate, 'layerOrder')) {
          if (!Array.isArray(candidate.layerOrder)) {
            add(`${path}.layerOrder`, 'invalid_layer_order', 'Layer order must be an array of layer names.');
          } else {
            const seenLayers = new Set<string>();
            candidate.layerOrder.forEach((layer: unknown, layerIndex: number) => {
              const layerPath = `${path}.layerOrder[${layerIndex}]`;
              if (!isNonEmptyString(layer)) {
                add(layerPath, 'invalid_layer_reference', 'Layer references must be non-empty strings.');
                return;
              }
              if (seenLayers.has(layer)) {
                add(layerPath, 'duplicate_layer_order', 'Layer order must not repeat a layer.');
              }
              seenLayers.add(layer);
              if (!declaredLayers.has(layer)) {
                add(layerPath, 'unknown_layer_reference', 'Layer reference is not declared by the manifest.');
              }
            });
          }
        }

        if (hasOwn(candidate, 'layerOffset')) {
          const offset = candidate.layerOffset;
          if (
            !isRecord(offset) ||
            !validCoordinate(offset.x) ||
            !validCoordinate(offset.y)
          ) {
            add(`${path}.layerOffset`, 'invalid_layer_offset', 'Layer offset coordinates must be finite numbers.');
          }
        }

        if (hasOwn(candidate, 'supportedPalettes')) {
          if (!Array.isArray(candidate.supportedPalettes)) {
            add(`${path}.supportedPalettes`, 'invalid_supported_palettes', 'Supported palettes must be an array of names.');
          } else {
            const seenPalettes = new Set<string>();
            candidate.supportedPalettes.forEach((palette: unknown, paletteIndex: number) => {
              const palettePath = `${path}.supportedPalettes[${paletteIndex}]`;
              if (!isNonEmptyString(palette) || !slugPattern.test(palette)) {
                add(palettePath, 'invalid_palette_reference', 'Palette names must be lowercase slugs.');
              } else if (seenPalettes.has(palette)) {
                add(palettePath, 'duplicate_palette_reference', 'Supported palettes must be unique.');
              } else {
                seenPalettes.add(palette);
              }
            });
          }
        }

        if (hasOwn(candidate, 'paletteVariants')) {
          if (!isRecord(candidate.paletteVariants)) {
            add(`${path}.paletteVariants`, 'invalid_palette_variants', 'Palette variants must map palette names to semantic asset ids.');
          } else {
            Object.entries(candidate.paletteVariants).forEach(([palette, assetId]) => {
              const palettePath = `${path}.paletteVariants.${palette}`;
              const supportedPalettes = candidate.supportedPalettes;
              if (!slugPattern.test(palette)) {
                add(palettePath, 'invalid_palette_variant_name', 'Palette names must be lowercase slugs.');
              }
              if (Array.isArray(supportedPalettes) && !supportedPalettes.includes(palette)) {
                add(palettePath, 'undeclared_palette_variant', 'Palette variants must also be listed in supportedPalettes when that list is present.');
              }
              if (!isSemanticId(assetId)) {
                add(palettePath, 'invalid_palette_variant_asset', 'Palette variants must reference semantic asset ids.');
              }
            });
          }
        }

        if (hasOwn(candidate, 'compatibleBodyTypes')) {
          if (!Array.isArray(candidate.compatibleBodyTypes) || candidate.compatibleBodyTypes.some((item: unknown) => !isNonEmptyString(item))) {
            add(`${path}.compatibleBodyTypes`, 'invalid_outfit_compatibility', 'Compatible body types must be an array of names.');
          }
        }

        if (hasOwn(candidate, 'animationFrames')) {
          const animationFrames = candidate.animationFrames;
          if (candidate.category !== 'character') {
            add(`${path}.animationFrames`, 'invalid_animation_frame_asset', 'Animation frames are supported only for character assets.');
          }
          if (!isRecord(animationFrames)) {
            add(`${path}.animationFrames`, 'invalid_animation_frame_map', 'Animation frames must map idle/walk states to directions.');
          } else {
            Object.entries(animationFrames).forEach(([state, directionFrames]) => {
              const statePath = `${path}.animationFrames.${state}`;
              if (!animationStates.has(state)) {
                add(statePath, 'invalid_animation_frame_state', 'Character animation states must be idle or walk.');
              }
              if (!isRecord(directionFrames)) {
                add(statePath, 'invalid_animation_direction_frames', 'Animation frames must map directions to ordered frame lists.');
                return;
              }
              Object.entries(directionFrames).forEach(([direction, frames]) => {
                const directionPath = `${statePath}.${direction}`;
                if (!directions.has(direction)) {
                  add(directionPath, 'invalid_animation_direction', 'Animation direction must be north, east, south, or west.');
                }
                if (!Array.isArray(frames) || frames.length === 0) {
                  add(directionPath, 'invalid_animation_frame_list', 'Each animation direction must have a non-empty ordered frame list.');
                  return;
                }
                frames.forEach((frame: unknown, frameIndex: number) => {
                  const framePath = `${directionPath}[${frameIndex}]`;
                  if (
                    !isRecord(frame)
                    || !validCoordinate(frame.x) || !Number.isInteger(frame.x) || frame.x < 0
                    || !validCoordinate(frame.y) || !Number.isInteger(frame.y) || frame.y < 0
                    || !validPixel(frame.width, 8192)
                    || !validPixel(frame.height, 8192)
                  ) {
                    add(framePath, 'invalid_animation_frame_rectangle', 'Animation frames must have positive dimensions and non-negative integer offsets.');
                    return;
                  }
                  if (
                    (textureWidth !== undefined && frame.x + frame.width > textureWidth)
                    || (textureHeight !== undefined && frame.y + frame.height > textureHeight)
                  ) {
                    add(framePath, 'animation_frame_out_of_bounds', 'Animation frame must fit within the texture dimensions.');
                  }
                });
              });
            });
          }
        }
      });
    }

    if (Array.isArray(input.assets)) {
      input.assets.forEach((candidate: unknown, index: number) => {
        if (!isRecord(candidate) || !isRecord(candidate.paletteVariants)) return;
        Object.entries(candidate.paletteVariants).forEach(([palette, assetId]) => {
          const path = `assets[${index}].paletteVariants.${palette}`;
          if (!isSemanticId(assetId)) return;

          const base = assetReferences.get(typeof candidate.id === 'string' ? candidate.id : '');
          const variant = assetReferences.get(assetId);
          if (!variant) {
            add(path, 'unknown_palette_variant_asset', 'Palette variant must reference a declared asset.');
            return;
          }
          if (!base || base.category !== 'character' || variant.category !== 'character') {
            add(path, 'invalid_palette_variant_category', 'Palette variants must map character assets to character assets.');
            return;
          }

          const baseLayers = base.value.layerOrder;
          const variantLayers = variant.value.layerOrder;
          if (
            !Array.isArray(baseLayers) || !Array.isArray(variantLayers) ||
            baseLayers.length !== variantLayers.length ||
            baseLayers.some((layer: unknown, layerIndex: number) => layer !== variantLayers[layerIndex])
          ) {
            add(path, 'palette_variant_layer_mismatch', 'Palette variants must preserve the source asset layer order.');
          }

          if (base.value.bodyType !== variant.value.bodyType) {
            add(path, 'palette_variant_body_mismatch', 'Palette variants must preserve the source asset body type.');
          }

          const baseCompatible = base.value.compatibleBodyTypes;
          const variantCompatible = variant.value.compatibleBodyTypes;
          const sameCompatibility =
            Array.isArray(baseCompatible) && Array.isArray(variantCompatible)
              ? baseCompatible.length === variantCompatible.length && baseCompatible.every((bodyType: unknown) => variantCompatible.includes(bodyType))
              : baseCompatible === variantCompatible;
          if (!sameCompatibility) {
            add(path, 'palette_variant_compatibility_mismatch', 'Palette variants must preserve the source asset body compatibility.');
          }
        });
      });
    }

    if (hasOwn(input, 'animations')) {
      if (!Array.isArray(input.animations)) {
        add('animations', 'invalid_animations', 'Animations must be an array.');
      } else {
        const animationIds = new Set<string>();
        input.animations.forEach((candidate: unknown, index: number) => {
          const path = `animations[${index}]`;
          if (!isRecord(candidate)) {
            add(path, 'invalid_animation', 'Animation definitions must be objects.');
            return;
          }
          if (!isSemanticId(candidate.id)) {
            add(`${path}.id`, 'invalid_animation_id', 'Animation id must be a lowercase semantic id.');
          } else if (animationIds.has(candidate.id)) {
            add(`${path}.id`, 'duplicate_animation_id', 'Animation ids must be unique.');
          } else {
            animationIds.add(candidate.id);
          }
          if (typeof candidate.direction !== 'string' || !directions.has(candidate.direction)) {
            add(`${path}.direction`, 'invalid_animation_direction', 'Animation direction must be north, east, south, or west.');
          }
          if (!Array.isArray(candidate.frames) || candidate.frames.length === 0) {
            add(`${path}.frames`, 'invalid_animation_frames', 'Animation frames must be a non-empty ordered list.');
          } else {
            candidate.frames.forEach((assetId: unknown, frameIndex: number) => {
              const framePath = `${path}.frames[${frameIndex}]`;
              if (!isNonEmptyString(assetId) || !assetReferences.has(assetId)) {
                add(framePath, 'unknown_animation_asset', 'Animation frame must reference a declared asset.');
              }
            });
          }
          if (hasOwn(candidate, 'layerFrames')) {
            if (!isRecord(candidate.layerFrames)) {
              add(`${path}.layerFrames`, 'invalid_animation_layer_frames', 'Layer frames must be an object keyed by declared layer name.');
            } else {
              Object.entries(candidate.layerFrames).forEach(([layer, layerFrameValues]) => {
                const layerPath = `${path}.layerFrames.${layer}`;
                if (!declaredLayers.has(layer)) {
                  add(layerPath, 'unknown_animation_layer', 'Animation layer must be declared by the manifest.');
                }
                if (!Array.isArray(layerFrameValues)) {
                  add(layerPath, 'invalid_animation_layer_frames', 'Each animation layer must provide an ordered frame list.');
                  return;
                }
                if (Array.isArray(candidate.frames) && layerFrameValues.length !== candidate.frames.length) {
                  add(layerPath, 'animation_layer_frame_count_mismatch', 'Each animation layer must provide one frame for every body/default frame.');
                }
                layerFrameValues.forEach((assetId: unknown, frameIndex: number) => {
                  const framePath = `${layerPath}[${frameIndex}]`;
                  const reference = typeof assetId === 'string' ? assetReferences.get(assetId) : undefined;
                  if (!reference) {
                    add(framePath, 'unknown_animation_layer_asset', 'Animation layer frame must reference a declared asset.');
                    return;
                  }
                  if (reference.category !== 'character') {
                    add(framePath, 'invalid_animation_layer_asset', 'Animation layer frames must reference character assets.');
                  }
                  const assetLayers = reference.value.layerOrder;
                  if (!Array.isArray(assetLayers) || !assetLayers.includes(layer)) {
                    add(framePath, 'animation_layer_asset_mismatch', 'Animation layer frame asset must declare the matching compositing layer.');
                  }
                });
              });
            }
          }
          if (typeof candidate.duration !== 'number' || !Number.isFinite(candidate.duration) || candidate.duration <= 0) {
            add(`${path}.duration`, 'invalid_animation_duration', 'Animation duration must be positive.');
          }
          if (typeof candidate.loop !== 'boolean') {
            add(`${path}.loop`, 'invalid_animation_loop', 'Animation loop must be a boolean.');
          }
        });
      }
    }

    if (hasOwn(input, 'characterCombinations')) {
      if (!Array.isArray(input.characterCombinations)) {
        add('characterCombinations', 'invalid_character_combinations', 'Character combinations must be an array.');
      } else {
        const combinationIds = new Set<string>();
        input.characterCombinations.forEach((candidate: unknown, index: number) => {
          const path = `characterCombinations[${index}]`;
          if (!isRecord(candidate)) {
            add(path, 'invalid_character_combination', 'Character combinations must be objects.');
            return;
          }
          if (!isNonEmptyString(candidate.id) || !slugPattern.test(candidate.id)) {
            add(`${path}.id`, 'invalid_character_combination_id', 'Combination id must be a lowercase slug.');
          } else if (combinationIds.has(candidate.id)) {
            add(`${path}.id`, 'duplicate_character_combination_id', 'Combination ids must be unique.');
          } else {
            combinationIds.add(candidate.id);
          }

          const bodyId = candidate.bodyAssetId;
          const body = typeof bodyId === 'string' ? assetReferences.get(bodyId) : undefined;
          if (!body) {
            add(`${path}.bodyAssetId`, 'unknown_character_body', 'Combination body must reference a declared asset.');
          } else if (body.category !== 'character') {
            add(`${path}.bodyAssetId`, 'invalid_character_body', 'Combination body must be a character asset.');
          }

          if (!Array.isArray(candidate.outfitAssetIds)) {
            add(`${path}.outfitAssetIds`, 'invalid_character_outfits', 'Outfit asset ids must be an array.');
          } else {
            candidate.outfitAssetIds.forEach((outfitId: unknown, outfitIndex: number) => {
              const outfitPath = `${path}.outfitAssetIds[${outfitIndex}]`;
              const outfit = typeof outfitId === 'string' ? assetReferences.get(outfitId) : undefined;
              if (!outfit) {
                add(outfitPath, 'unknown_character_outfit', 'Combination outfit must reference a declared asset.');
                return;
              }
              if (outfit.category !== 'character') {
                add(outfitPath, 'invalid_character_outfit', 'Combination outfit must be a character asset.');
                return;
              }
              if (!body) return;

              const bodyType = body.value.bodyType;
              const compatibleTypes = outfit.value.compatibleBodyTypes;
              if (!isNonEmptyString(bodyType)) {
                add(`assets[${body.index}].bodyType`, 'missing_body_type', 'Combination body must declare its body type.');
              } else if (!Array.isArray(compatibleTypes) || !compatibleTypes.includes(bodyType)) {
                add(outfitPath, 'incompatible_outfit_body_type', 'Outfit must explicitly support the body type.');
              }
            });
          }
        });
      }
    }

    const fallbacks = isRecord(input.fallbacks) ? input.fallbacks : undefined;
    if (!fallbacks) {
      add('fallbacks.default', 'missing_default_fallback', 'A default fallback is required.');
    } else if (!isNonEmptyString(fallbacks.default)) {
      add('fallbacks.default', 'missing_default_fallback', 'A default fallback is required.');
    }
    for (const category of assetCategories) {
      if (!fallbacks || !isNonEmptyString(fallbacks[category])) {
        add(`fallbacks.${category}`, 'missing_category_fallback', `A ${category} fallback is required.`);
      }
    }
    if (fallbacks) {
      Object.entries(fallbacks).forEach(([category, assetId]) => {
        const path = `fallbacks.${category}`;
        if (!isNonEmptyString(assetId)) {
          if (category !== 'default' && assetCategories.has(category)) return;
          add(path, 'invalid_fallback_asset', 'Fallback values must be asset ids.');
          return;
        }
        const target = assetReferences.get(assetId);
        if (!target) {
          add(path, 'unknown_fallback_asset', 'Fallback must reference a declared asset.');
        } else if (category !== 'default' && target.category !== category) {
          add(path, 'fallback_category_mismatch', 'Category fallback must reference an asset in that category.');
        }
      });
    }
  } catch {
    add('$', 'invalid_manifest', 'Manifest structure could not be inspected safely.');
  }

  return issues;
}
