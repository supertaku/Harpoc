import { GamePress as Pressable } from '../pocket/Sakuga';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Atlas, FilterMode, Path, Skia, useImage } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { Animated, Easing, FlatList, Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { characterThumbnailTextureFor } from '../../assets/characterTextures';
import { textureSourceFor } from '../../assets/textureSources';
import { MAX_TEXTURE_DECODED_RGBA_BYTES } from '../../assets/validation/manifest';
import { appearancePreviewCache } from './appearancePreviewCache';
import { assetLabel } from './appearanceLabels';
import { CharacterPreview } from './CharacterPreview';
import { palette, radii } from '../../ui/theme';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';

const PIXEL_SAMPLING = { filter: FilterMode.Nearest };
const HD_SAMPLING = { filter: FilterMode.Linear };

export interface AppearanceEditorProps {
  readonly residentLabel: string;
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

interface Part {
  readonly icon: TownGlyph;
  readonly paletteAsset?: AssetDefinition;
  readonly title: string;
  readonly options: readonly Choice[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly optional?: boolean;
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

function Artwork({ id, size }: { id: string; size: number }) {
  const source = textureSourceFor('limezu', id);
  return source ? <Image accessible={false} source={source} resizeMode="contain" fadeDuration={0}
    style={{ width: size, height: size }} /> : null;
}

function Sky({ still }: { still: boolean }) {
  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const move = (toValue: number) => Animated.timing(drift, {
      toValue, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false,
    });
    const breeze = Animated.loop(Animated.sequence([move(12), move(0)]));
    breeze.start();
    return () => breeze.stop();
  }, [drift, still]);
  return <Animated.View pointerEvents="none" style={[styles.sky, { transform: [{ translateX: drift }] }]}>
    <Canvas style={{ width: 90, height: 44 }}>
      <Path color="#EAF7EB" path="M0 38V30H9V22H21V11H30V5H50V11H57V20H73V29H85V38Z" />
    </Canvas>
    <Canvas style={{ width: 75, height: 38 }}>
      <Path color="#EAF7EB" path="M0 25V19H12V12H27V5H45V12H51V18H62V25Z" />
    </Canvas>
  </Animated.View>;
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
  const texture = asset ? characterThumbnailTextureFor(providerId, asset) : undefined;
  const resolution = texture?.resolution ?? 1;
  const cacheKey = asset ? `${providerId}:${asset.texturePath}:${resolution}${resolution > 1 ? ':thumbnail' : ''}` : '';
  const [cachedImage] = useState(() => asset ? appearancePreviewCache.get(cacheKey) : undefined);
  const estimatedDecodedBytes = texture ? texture.width * texture.height * 4 : Number.POSITIVE_INFINITY;
  const withinDecodeLimit = estimatedDecodedBytes <= MAX_TEXTURE_DECODED_RGBA_BYTES;
  const source = withinDecodeLimit && !cachedImage ? texture?.source ?? null : null;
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
  let frame = sourceFrame;
  if (sourceFrame?.height === 32 && part) {
    const crop = (x: number, y: number, width: number, height: number) =>
      ({ x: sourceFrame.x + x, y: sourceFrame.y + y, width, height });
    if (part === 'eyes') frame = crop(4, 17, 8, 8);
    if (part === 'hair') frame = crop(0, 7, 16, 17);
    if (part === 'outfit') frame = crop(1, 21, 14, 11);
    if (part === 'body') frame = crop(0, 9, 16, 23);
    if (part === 'accessory') {
      if (/\.(chef-hat|party-cone)$/.test(choice.id)) frame = crop(1, 0, 14, 17);
      else if (/\.(beanie|detective-hat|snapback)$/.test(choice.id)) frame = crop(0, 6, 16, 15);
      else if (choice.id.endsWith('.monocle')) frame = crop(6, 18, 8, 9);
      else frame = crop(2, 17, 12, 11);
    }
  }
  const scale = frame ? Math.min(40 / frame.width, 44 / frame.height) : 1;
  const left = frame ? (44 - frame.width * scale) / 2 : 0;
  const top = frame ? (46 - frame.height * scale) / 2 : 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${choice.label}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, styles.tile, selected && styles.choiceSelected]}
    >
      <View style={styles.thumbnail}>
        {image && frame && texture ? (
          <Canvas style={styles.thumbnailCanvas}>
            <Atlas
              image={image}
              sprites={[Skia.XYWHRect((frame.x - texture.originX) * resolution,
                (frame.y - texture.originY) * resolution, frame.width * resolution, frame.height * resolution)]}
              transforms={[Skia.RSXform(scale / resolution, 0, left, top)]}
              sampling={resolution > 1 ? HD_SAMPLING : PIXEL_SAMPLING}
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

export function AppearanceEditor({ residentLabel, manifest, appearance, resetAppearance, onDraftChange, onConfirm, onCancel, reduceMotion = false, paused = false }: AppearanceEditorProps) {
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

  const parts: Part[] = [
    { title: premium ? 'Skin' : 'Body', icon: 'skin', options: optionChoices(bodies), selectedId: appearance.bodyAssetId,
      paletteAsset: selectedBody, onSelect: id => { if (id) onDraftChange({ ...appearance, bodyAssetId: id }); } },
    { title: 'Hair', icon: 'hair', options: optionChoices(hair), selectedId: selectedHair, optional: true,
      paletteAsset: selectedHairAsset, onSelect: id => onDraftChange({ ...appearance, hairAssetIds: id ? [id] : [] }) },
  ];
  if (premium) {
    parts.push(
      { title: 'Eyes', icon: 'eyes', options: optionChoices(eyes), selectedId: selectedEye,
        onSelect: id => { if (id) onDraftChange({ ...appearance, eyeAssetId: id }); } },
      { title: 'Outfit', icon: 'outfit', options: optionChoices(fullOutfits), selectedId: selectedOutfit,
        onSelect: id => { if (id) onDraftChange({ ...appearance, outfitAssetId: id }); } },
      { title: 'Extras', icon: 'extras', options: optionChoices(accessories), selectedId: selectedAccessory, optional: true,
        onSelect: id => updateAccessories('accessory', id) },
    );
  } else {
    parts.push(
      { title: 'Glasses', icon: 'glasses', options: optionChoices(glasses), selectedId: selectedGlasses, optional: true,
        onSelect: id => updateAccessories('glasses', id) },
      { title: 'Earrings', icon: 'earrings', options: optionChoices(earrings), selectedId: selectedEarrings, optional: true,
        onSelect: id => updateAccessories('earrings', id) },
      { title: 'Top', icon: 'outfit', options: optionChoices(tops), selectedId: appearance.topAssetId, paletteAsset: selectedTop,
        onSelect: id => { if (id) onDraftChange({ ...appearance, topAssetId: id }); } },
      { title: 'Pants', icon: 'pants', options: optionChoices(pants), selectedId: appearance.pantsAssetId, paletteAsset: selectedPants,
        onSelect: id => { if (id) onDraftChange({ ...appearance, pantsAssetId: id }); } },
      { title: 'Shoes', icon: 'footwear', options: optionChoices(footwear), selectedId: appearance.footwearAssetId, paletteAsset: selectedFootwear,
        onSelect: id => { if (id) onDraftChange({ ...appearance, footwearAssetId: id }); } },
    );
  }

  const [category, setCategory] = useState<TownGlyph>('outfit');
  const part = parts.find(p => p.icon === category) ?? parts[0]!;
  const choices = part.optional ? [{ id: '', label: 'None' }, ...part.options] : part.options;
  const selectedIndex = choices.findIndex(item => item.id === (part.selectedId ?? ''));
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const available = height - insets.top - insets.bottom;
  const compact = available < 745 || width < 360;
  const rows = available >= 950 ? 3 : available >= 665 ? 2 : 1;
  const columns = Math.min(7, Math.max(3, Math.floor((width - 24) / 72)));
  const grid = useRef<FlatList<Choice>>(null);
  const [revision, setRevision] = useState(0);
  const selectedRow = Math.max(0, Math.floor(selectedIndex / columns));
  // Align initial, shuffled and reset selections. A direct tile tap keeps
  // the grid still so nearby choices remain under the user's finger.
  const tapped = useRef(false);
  useEffect(() => {
    if (tapped.current) {
      tapped.current = false;
      return;
    }
    if (!choices.length) return;
    const frame = requestAnimationFrame(() => grid.current?.scrollToIndex({
      index: selectedRow, viewPosition: 0, animated: false,
    }));
    return () => cancelAnimationFrame(frame);
  }, [columns, part.icon, revision, choices.length, selectedIndex, selectedRow]);
  function replaceDraft(next: Appearance) {
    onDraftChange(next);
    setRevision(v => v + 1);
  }
  const split = Math.ceil(parts.length / 2);
  const partButton = (item: Part) => {
    const active = item.icon === part.icon;
    return (
      <Pressable key={item.icon} accessibilityRole="button" accessibilityState={{ selected: active }}
        accessibilityLabel={item.title} onPress={() => setCategory(item.icon)}
        style={[styles.part, compact && styles.compactPart, active && styles.activePart]}>
        <TownIcon name={item.icon} color={palette.canvas} size={compact ? 21 : 25} />
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.partLabel, active && styles.activeLabel]}>{item.title}</Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header,{paddingTop:insets.top+6}]}>
        <View style={styles.headerCopy}>
          <View style={styles.titlePlate}>
            <TownIcon name="outfit" size={25} color="#523B2F"/>
            <Text accessibilityRole="header" style={styles.title}>Style</Text>
          </View>
          <View style={styles.namePlate}>
            <View style={styles.pin}/>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.resident}>{residentLabel}</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to the start"
          onPress={() => replaceDraft({ ...resetAppearance, id: appearance.id })} style={styles.reset}>
          <TownIcon name="reset"/>
        </Pressable>
      </View>
      <View style={styles.studio}>
        {!compact && <Sky still={reduceMotion || paused} />}
        <View pointerEvents="none" style={styles.grass} />
        {premium && !compact && (
          <View pointerEvents="none" style={styles.garden}>
            <Artwork id="prop.town.bluebells" size={48} />
            <Artwork id="prop.town.morels" size={42} />
          </View>
        )}
        <View style={styles.rail}>{parts.slice(0, split).map(partButton)}</View>
        <CharacterPreview appearance={appearance} manifest={manifest} reduceMotion={reduceMotion} paused={paused} />
        <View style={styles.rail}>
          {parts.slice(split).map(partButton)}
          <Pressable accessibilityRole="button" accessibilityLabel="Surprise me"
            onPress={() => replaceDraft(randomizeCharacterAppearance(manifest, appearance))}
            style={[styles.part, compact && styles.compactPart, styles.shuffle]}>
            <TownIcon name="shuffle" size={compact ? 21 : 25} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.partLabel, styles.activeLabel]}>Shuffle</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.tray, { height: 52 + rows * 80 }]}>
        <View style={styles.trayHeading}>
          <Text accessibilityRole="header" style={styles.trayTitle}>{part.title}</Text>
          <Text numberOfLines={1} style={styles.current}>{choices[selectedIndex]?.label}</Text>
        </View>
        <FlatList
          key={part.icon + columns}
          style={styles.list}
          numColumns={columns}
          data={choices}
          keyExtractor={item => item.id || 'none'}
          ref={grid}
          getItemLayout={(_, index) => ({ length: 80, offset: 80 * index, index })}
          initialNumToRender={4}
          windowSize={3}
          columnWrapperStyle={styles.row}
          renderItem={({ item }) => <ChoiceTile choice={item} title={part.title} providerId={manifest.pack.id}
            selected={item.id === (part.selectedId ?? '')} onPress={() => {
              tapped.current = item.id !== (part.selectedId ?? '');
              part.onSelect(item.id || null);
            }} />}
          ListEmptyComponent={<Text style={styles.emptyText}>Nothing here yet.</Text>}
          ListFooterComponent={part.paletteAsset && (
            <PaletteGroup title={part.title + ' color'} asset={part.paletteAsset}
              selectedPalette={appearance.paletteSelections?.[part.paletteAsset.id]}
              onSelect={color => onDraftChange(updatePalette(appearance, part.paletteAsset!.id, color))} />
          )}
        />
      </View>
      <View style={[styles.actions,{paddingBottom:Math.max(12,insets.bottom+6)}]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={onCancel} style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Looks good!"
          accessibilityState={{ disabled: !requiredSlotsAvailable }}
          disabled={!requiredSlotsAvailable}
          onPress={onConfirm}
          style={[styles.confirmButton, !requiredSlotsAvailable && styles.disabledButton]}
        >
          <TownIcon name="done" size={21} color="#47332B"/>
          <Text style={styles.confirmText}>Looks good!</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#C6E9DF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, gap: 12 },
  headerCopy: { flex: 1, alignItems:'flex-start' },
  titlePlate:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:14,paddingVertical:2,borderRadius:13,backgroundColor:'#FFDA78',borderWidth:2.5,borderBottomWidth:5,borderColor:'#51392D',transform:[{rotate:'-2deg'}],zIndex:1},
  title: { color:'#47332B', fontSize:30,fontFamily:'Pixel',textShadowColor:'#FFF8C7',textShadowRadius:1,textShadowOffset:{width:0,height:2}},
  namePlate:{marginLeft:14,marginTop:-4,flexDirection:'row',gap:8,alignItems:'center',paddingHorizontal:13,paddingTop:6,paddingBottom:4,backgroundColor:'#FFF9E8',borderRadius:10,borderWidth:2,borderBottomWidth:4,borderColor:'#51392D',maxWidth:'94%'},
  pin:{height:8,width:8,borderRadius:4,backgroundColor:'#35A688'},
  resident: {color:'#3F5143',fontSize:15,fontFamily:'Round',flexShrink:1},
  reset: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 18, backgroundColor: '#E7F6E9' },
  studio: { flex: 1, flexDirection: 'row', paddingHorizontal: 10, gap: 4 },
  sky: { position: 'absolute', top: '6%', left: 19, right: 19, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  grass: { position: 'absolute', left: 0, right: 0, bottom: -30, height: '42%', backgroundColor: '#B2DDA9', borderTopWidth: 6, borderColor: '#A3D09B' },
  garden: { position: 'absolute', bottom: 14, left: 25, right: 25, flexDirection: 'row', justifyContent: 'space-between' },
  rail: { justifyContent: 'center', gap: 8, paddingBottom: 24 },
  part: { width: 68, height: 70, gap: 4, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface,
    borderWidth: 2, borderBottomWidth: 4, borderColor: '#102429' },
  compactPart: { width: 56, height: 52, gap: 1, borderRadius: 15 },
  activePart: { backgroundColor: palette.accentText },
  shuffle: { backgroundColor: palette.badge },
  partLabel: { textAlign: 'center', color: palette.text, fontWeight: '700', fontSize: 12 },
  activeLabel: { color: palette.canvas },
  tray: { paddingHorizontal: 12, backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  trayHeading: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, minHeight: 52, gap: 10 },
  trayTitle: { color: palette.text, fontSize: 20, fontWeight: '800' },
  current: { flex: 1, color: palette.textSecondary, fontSize: 14, textAlign: 'right', fontWeight: '700' },
  list: { flex: 1 },
  row: { gap: 6, justifyContent: 'center', height: 80 },
  tile: { height: 74 },
  group: { gap: 7 },
  groupTitle: { color: palette.mintSoft, fontSize: 12, fontWeight: '800' },
  paletteChoiceList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { width: 66, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.borderInteractive, borderRadius: radii.pill, paddingHorizontal: 3, paddingVertical: 2, backgroundColor: palette.surface },
  choiceSelected: { borderColor: palette.selected, borderWidth: 2, backgroundColor: palette.selectedSurfaceStrong },
  thumbnail: { width: 44, height: 46, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbnailCanvas: { width: 44, height: 46 },
  thumbnailPlaceholder: { color: '#8DA39C', fontSize: 23, fontWeight: '700' },
  choiceText: { color: palette.textSecondary, fontSize: 11, lineHeight: 12, fontWeight: '600', textAlign: 'center' },
  choiceTextSelected: { color: palette.canvas },
  emptyText: { color: '#A9B6B2', fontSize: 12, fontStyle: 'italic' },
  actions: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: palette.surface },
  cancelButton: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10 },
  cancelText: { color: '#735949', fontSize: 16, fontFamily: 'Round' },
  confirmButton: { flex: 1, flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 52, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, borderColor: '#47332B', backgroundColor: '#FFD369' },
  disabledButton: { opacity: 0.45 },
  confirmText: { color: '#47332B', fontSize: 18, fontFamily: 'Round' },
});
