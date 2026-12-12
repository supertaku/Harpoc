import { useEffect, useMemo } from 'react';
import { Atlas, Canvas, FilterMode, Skia, useImage } from '@shopify/react-native-skia';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Appearance } from '../../contracts/appearance';
import type { AssetDefinition, AssetManifest } from '../../assets/types';
import {
  characterCoreLayers,
  getAppearanceLayerOptions,
  getCharacterBodyOptions,
  getDefaultCharacterPartAssetId,
  getHairOptions,
  randomizeCharacterAppearance,
} from '../../assets/customization/characterCatalog';
import { textureSourceFor } from '../../assets/textureSources';
import { MAX_TEXTURE_DECODED_RGBA_BYTES } from '../../assets/validation/manifest';
import { appearancePreviewCache } from './appearancePreviewCache';
import { assetLabel } from './appearanceLabels';
import { resetAppearanceDraft } from './appearanceState';
import { CharacterPreview } from './CharacterPreview';
import { palette, radii } from '../../ui/theme';

const PIXEL_SAMPLING = { filter: FilterMode.Nearest };

export interface AppearanceEditorProps {
  readonly manifest: AssetManifest;
  readonly appearance: Appearance;
  readonly resetAppearance: Appearance;
  readonly onDraftChange: (appearance: Appearance) => void;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
  readonly reduceMotion?: boolean;
  readonly paused?: boolean;
}

interface Choice {
  readonly id: string;
  readonly label: string;
  readonly asset?: AssetDefinition;
}

interface ChoiceGroupProps {
  readonly title: string;
  readonly options: readonly Choice[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly noneLabel?: string;
  readonly providerId: string;
}

function optionChoices(assets: readonly AssetDefinition[]): readonly Choice[] {
  return assets.map((asset) => ({ id: asset.id, label: assetLabel(asset.id), asset }));
}

function updatePalette(appearance: Appearance, assetId: string, palette: string | null): Appearance {
  const selections = { ...appearance.paletteSelections };
  if (palette === null) delete selections[assetId];
  else selections[assetId] = palette;
  return { ...appearance, paletteSelections: selections };
}

function ChoiceTile({
  choice,
  selected,
  providerId,
  title,
  onPress,
}: {
  readonly choice: Choice;
  readonly selected: boolean;
  readonly providerId: string;
  readonly title: string;
  readonly onPress: () => void;
}) {
  const asset = choice.asset;
  const cacheKey = asset ? `${providerId}:${asset.texturePath}` : '';
  const cachedImage = asset ? appearancePreviewCache.get(cacheKey) : undefined;
  const estimatedDecodedBytes = asset ? asset.dimensions.width * asset.dimensions.height * 4 : Number.POSITIVE_INFINITY;
  const withinDecodeLimit = estimatedDecodedBytes <= MAX_TEXTURE_DECODED_RGBA_BYTES;
  const source = asset && withinDecodeLimit && !cachedImage ? textureSourceFor(providerId, choice.id) ?? null : null;
  const loadedImage = useImage(source);
  const image = cachedImage ?? loadedImage;
  useEffect(() => {
    if (!cachedImage && loadedImage && withinDecodeLimit) appearancePreviewCache.set(cacheKey, loadedImage);
  }, [cacheKey, cachedImage, loadedImage, withinDecodeLimit]);
  const sourceFrame = asset?.animationFrames?.idle?.south?.[0] ?? asset?.frame ?? (asset
    ? { x: 0, y: 0, width: asset.dimensions.width, height: asset.dimensions.height }
    : undefined);
  // Each premium part lives inside a whole character frame. Crop transparent padding
  // so the differences between eye colors and outfits remain visible on a phone.
  const part = providerId === 'limezu' ? asset?.id.split('.')[1] : null;
  const frame = sourceFrame && sourceFrame.height === 32 && part === 'eyes'
    ? { x: sourceFrame.x + 4, y: sourceFrame.y + 17, width: 8, height: 8 }
    : sourceFrame && sourceFrame.height === 32 && (part === 'hair' || part === 'outfit')
      ? { ...sourceFrame, y: sourceFrame.y + (part === 'hair' ? 8 : 16), height: 16 }
      : sourceFrame;
  const scale = frame ? Math.min(40 / frame.width, 44 / frame.height) : 1;
  const left = frame ? (44 - frame.width * scale) / 2 : 0;
  const top = frame ? (46 - frame.height * scale) / 2 : 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${choice.label}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <View style={styles.thumbnail}>
        {image && frame ? (
          <Canvas style={styles.thumbnailCanvas}>
            <Atlas
              image={image}
              sprites={[Skia.XYWHRect(frame.x, frame.y, frame.width, frame.height)]}
              transforms={[Skia.RSXform(scale, 0, left, top)]}
              sampling={PIXEL_SAMPLING}
            />
          </Canvas>
        ) : (
          <Text style={styles.thumbnailPlaceholder}>{choice.id ? '•' : '—'}</Text>
        )}
      </View>
      {(!choice.asset || providerId !== 'limezu') && <Text numberOfLines={2} style={[styles.choiceText, selected && styles.choiceTextSelected]}>{choice.label}</Text>}
    </Pressable>
  );
}

function ChoiceGroup({ title, options, selectedId, onSelect, noneLabel, providerId }: ChoiceGroupProps) {
  if (options.length === 0) {
    return (
      <View style={styles.group}>
        <Text accessibilityRole="header" style={styles.groupTitle}>{title}</Text>
        <Text style={styles.emptyText}>No {title.toLowerCase()} options are available in this pack.</Text>
      </View>
    );
  }

  const choices = [
    ...(noneLabel ? [{ id: '', label: noneLabel } as Choice] : []),
    ...options,
  ];

  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.groupTitle}>{title}</Text>
      <FlatList
        horizontal
        data={choices}
        keyExtractor={(choice) => choice.id || 'none'}
        renderItem={({ item }) => (
          <ChoiceTile
            choice={item}
            selected={(item.id || null) === selectedId}
            providerId={providerId}
            title={title}
            onPress={() => onSelect(item.id || null)}
          />
        )}
        contentContainerStyle={styles.choiceList}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={3}
        removeClippedSubviews
        nestedScrollEnabled
      />
    </View>
  );
}

function PaletteGroup({
  title,
  asset,
  selectedPalette,
  onSelect,
}: {
  readonly title: string;
  readonly asset: AssetDefinition | undefined;
  readonly selectedPalette: string | undefined;
  readonly onSelect: (palette: string | null) => void;
}) {
  const palettes = Object.keys(asset?.paletteVariants ?? {});
  if (palettes.length === 0) return null;

  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.groupTitle}>{title}</Text>
      <View style={styles.paletteChoiceList}>
        {['default', ...palettes].map((palette) => {
          const selected = palette === 'default' ? selectedPalette === undefined : selectedPalette === palette;
          const label = palette === 'default' ? 'Default' : assetLabel(palette);
          return (
            <Pressable
              key={palette}
              accessibilityRole="button"
              accessibilityLabel={`${title}: ${label}`}
              accessibilityState={{ selected }}
              onPress={() => onSelect(palette === 'default' ? null : palette)}
              style={[styles.choice, selected && styles.choiceSelected]}
            >
              <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function AppearanceEditor({ manifest, appearance, resetAppearance, onDraftChange, onConfirm, onCancel, reduceMotion = false, paused = false }: AppearanceEditorProps) {
  const bodies = useMemo(() => getCharacterBodyOptions(manifest), [manifest]);
  const selectedBody = bodies.find((asset) => asset.id === appearance.bodyAssetId) ?? bodies[0];
  const bodyType = selectedBody?.bodyType;
  const premium = selectedBody !== undefined && characterCoreLayers(selectedBody).includes('outfit');
  const hair = useMemo(() => getHairOptions(manifest, bodyType), [bodyType, manifest]);
  const eyes = useMemo(() => getAppearanceLayerOptions(manifest, 'eyes', bodyType, true), [bodyType, manifest]);
  const fullOutfits = useMemo(() => getAppearanceLayerOptions(manifest, 'outfit', bodyType, true), [bodyType, manifest]);
  const accessories = useMemo(() => getAppearanceLayerOptions(manifest, 'accessory', bodyType, false), [bodyType, manifest]);
  const tops = useMemo(() => getAppearanceLayerOptions(manifest, 'top', bodyType, true), [bodyType, manifest]);
  const pants = useMemo(() => getAppearanceLayerOptions(manifest, 'pants', bodyType, true), [bodyType, manifest]);
  const footwear = useMemo(() => getAppearanceLayerOptions(manifest, 'footwear', bodyType, true), [bodyType, manifest]);
  const glasses = useMemo(() => getAppearanceLayerOptions(manifest, 'glasses', bodyType, false), [bodyType, manifest]);
  const earrings = useMemo(() => getAppearanceLayerOptions(manifest, 'earrings', bodyType, false), [bodyType, manifest]);
  const selectedHair = appearance.hairAssetIds?.[0] ?? null;
  const selectedGlasses = appearance.accessoryAssetIds?.find((id) => glasses.some((asset) => asset.id === id)) ?? null;
  const selectedEarrings = appearance.accessoryAssetIds?.find((id) => earrings.some((asset) => asset.id === id)) ?? null;
  const selectedAccessory = appearance.accessoryAssetIds?.find((id) => accessories.some((asset) => asset.id === id)) ?? null;
  const selectedEye = appearance.eyeAssetId ?? (selectedBody ? getDefaultCharacterPartAssetId(manifest, selectedBody, 'eyes') : undefined) ?? null;
  const selectedOutfit = appearance.outfitAssetId ?? (selectedBody ? getDefaultCharacterPartAssetId(manifest, selectedBody, 'outfit') : undefined) ?? null;
  const selectedTop = tops.find((asset) => asset.id === appearance.topAssetId);
  const selectedPants = pants.find((asset) => asset.id === appearance.pantsAssetId);
  const selectedFootwear = footwear.find((asset) => asset.id === appearance.footwearAssetId);
  const selectedHairAsset = hair.find((asset) => asset.id === selectedHair);
  const requiredSlotsAvailable = premium
    ? bodies.length > 0 && eyes.length > 0 && fullOutfits.length > 0
    : bodies.length > 0 && tops.length > 0 && pants.length > 0 && footwear.length > 0;

  const updateAccessories = (layer: string, selectedId: string | null) => {
    const current = appearance.accessoryAssetIds ?? [];
    const retained = current.filter((id) => {
      const asset = manifest.assets.find((candidate) => candidate.id === id);
      return asset?.layerOrder?.[0] !== layer;
    });
    onDraftChange({ ...appearance, accessoryAssetIds: selectedId ? [...retained, selectedId] : retained });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text accessibilityRole="header" style={styles.title}>Wardrobe</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Reset appearance" onPress={() => onDraftChange(resetAppearanceDraft(appearance, resetAppearance))} style={styles.closeButton}>
            <Text style={styles.closeText}>Reset</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Randomize appearance" onPress={() => onDraftChange(randomizeCharacterAppearance(manifest, appearance))} style={styles.closeButton}>
            <Text style={styles.closeText}>Shuffle</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <CharacterPreview appearance={appearance} manifest={manifest} reduceMotion={reduceMotion} paused={paused} />
        <ChoiceGroup
          providerId={manifest.pack.id}
          title={premium ? 'Skin tone' : 'Body'}
          options={optionChoices(bodies)}
          selectedId={appearance.bodyAssetId}
          onSelect={(id) => { if (id) onDraftChange({ ...appearance, bodyAssetId: id }); }}
        />
        <PaletteGroup
          title="Skin color"
          asset={selectedBody}
          selectedPalette={appearance.paletteSelections?.[selectedBody?.id ?? '']}
          onSelect={(palette) => { if (selectedBody) onDraftChange(updatePalette(appearance, selectedBody.id, palette)); }}
        />

        {premium ? (
          <>
            <ChoiceGroup
              providerId={manifest.pack.id}
              title="Eyes"
              options={optionChoices(eyes)}
              selectedId={selectedEye}
              onSelect={(id) => { if (id) onDraftChange({ ...appearance, eyeAssetId: id }); }}
            />
            <ChoiceGroup
              providerId={manifest.pack.id}
              title="Full outfit"
              options={optionChoices(fullOutfits)}
              selectedId={selectedOutfit}
              onSelect={(id) => { if (id) onDraftChange({ ...appearance, outfitAssetId: id }); }}
            />
          </>
        ) : null}

        <ChoiceGroup
          providerId={manifest.pack.id}
          title="Hair style"
          options={optionChoices(hair)}
          selectedId={selectedHair}
          noneLabel="None"
          onSelect={(id) => onDraftChange({ ...appearance, hairAssetIds: id ? [id] : [] })}
        />
        <PaletteGroup
          title="Hair color"
          asset={selectedHairAsset}
          selectedPalette={selectedHair ? appearance.paletteSelections?.[selectedHair] : undefined}
          onSelect={(palette) => { if (selectedHairAsset) onDraftChange(updatePalette(appearance, selectedHairAsset.id, palette)); }}
        />

        {premium ? (
          <ChoiceGroup
            providerId={manifest.pack.id}
            title="Accessory"
            options={optionChoices(accessories)}
            selectedId={selectedAccessory}
            noneLabel="None"
            onSelect={(id) => updateAccessories('accessory', id)}
          />
        ) : (
          <>
            <ChoiceGroup
              providerId={manifest.pack.id}
              title="Top"
              options={optionChoices(tops)}
              selectedId={appearance.topAssetId}
              onSelect={(id) => { if (id) onDraftChange({ ...appearance, topAssetId: id }); }}
            />
            <PaletteGroup
              title="Top color"
              asset={selectedTop}
              selectedPalette={appearance.paletteSelections?.[selectedTop?.id ?? '']}
              onSelect={(palette) => { if (selectedTop) onDraftChange(updatePalette(appearance, selectedTop.id, palette)); }}
            />
            <ChoiceGroup
              providerId={manifest.pack.id}
              title="Pants"
              options={optionChoices(pants)}
              selectedId={appearance.pantsAssetId}
              onSelect={(id) => { if (id) onDraftChange({ ...appearance, pantsAssetId: id }); }}
            />
            <PaletteGroup
              title="Pants color"
              asset={selectedPants}
              selectedPalette={appearance.paletteSelections?.[selectedPants?.id ?? '']}
              onSelect={(palette) => { if (selectedPants) onDraftChange(updatePalette(appearance, selectedPants.id, palette)); }}
            />
            <ChoiceGroup
              providerId={manifest.pack.id}
              title="Footwear"
              options={optionChoices(footwear)}
              selectedId={appearance.footwearAssetId}
              onSelect={(id) => { if (id) onDraftChange({ ...appearance, footwearAssetId: id }); }}
            />
            <PaletteGroup
              title="Footwear color"
              asset={selectedFootwear}
              selectedPalette={appearance.paletteSelections?.[selectedFootwear?.id ?? '']}
              onSelect={(palette) => { if (selectedFootwear) onDraftChange(updatePalette(appearance, selectedFootwear.id, palette)); }}
            />
            <ChoiceGroup
              providerId={manifest.pack.id}
              title="Glasses"
              options={optionChoices(glasses)}
              selectedId={selectedGlasses}
              noneLabel="None"
              onSelect={(id) => updateAccessories('glasses', id)}
            />
            <ChoiceGroup
              providerId={manifest.pack.id}
              title="Earrings"
              options={optionChoices(earrings)}
              selectedId={selectedEarrings}
              noneLabel="None"
              onSelect={(id) => updateAccessories('earrings', id)}
            />
          </>
        )}
      </ScrollView>

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel customization" onPress={onCancel} style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Apply appearance"
          accessibilityState={{ disabled: !requiredSlotsAvailable }}
          disabled={!requiredSlotsAvailable}
          onPress={onConfirm}
          style={[styles.confirmButton, !requiredSlotsAvailable && styles.disabledButton]}
        >
          <Text style={styles.confirmText}>Apply</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { maxHeight: '90%', backgroundColor: palette.surfaceRaised, borderTopLeftRadius: radii.card, borderTopRightRadius: radii.card, paddingTop: 18, paddingHorizontal: 18, paddingBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 14, paddingBottom: 12 },
  headerCopy: { flex: 1, gap: 4 },
  title: { color: palette.text, fontSize: 22, fontWeight: '800' },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6, maxWidth: 190 },
  closeButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 9, paddingVertical: 7, borderRadius: radii.control, borderWidth: 1, borderColor: palette.border },
  closeText: { color: palette.textSecondary, fontSize: 13, fontWeight: '700' },
  scroll: { flexShrink: 1 },
  content: { paddingBottom: 8, gap: 14 },
  group: { gap: 7 },
  groupTitle: { color: palette.mintSoft, fontSize: 12, fontWeight: '800' },
  choiceList: { flexDirection: 'row', gap: 8 },
  paletteChoiceList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { width: 68, minHeight: 66, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.borderInteractive, borderRadius: radii.pill, paddingHorizontal: 5, paddingVertical: 6, backgroundColor: palette.surfaceInteractiveDeep },
  choiceSelected: { borderColor: palette.selected, backgroundColor: palette.selectedSurfaceStrong },
  thumbnail: { width: 44, height: 46, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbnailCanvas: { width: 44, height: 46 },
  thumbnailPlaceholder: { color: '#8DA39C', fontSize: 23, fontWeight: '700' },
  choiceText: { color: palette.textSecondary, fontSize: 12, lineHeight: 15, fontWeight: '600', textAlign: 'center' },
  choiceTextSelected: { color: palette.accentText },
  emptyText: { color: '#A9B6B2', fontSize: 12, fontStyle: 'italic' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, paddingTop: 12 },
  cancelButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: radii.pill, borderWidth: 1, borderColor: palette.border },
  cancelText: { color: palette.textSecondary, fontSize: 13, fontWeight: '700' },
  confirmButton: { flex: 1, alignItems: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 10, borderRadius: radii.pill, backgroundColor: palette.mint },
  disabledButton: { opacity: 0.45 },
  confirmText: { color: palette.canvas, fontSize: 13, fontWeight: '800' },
});
