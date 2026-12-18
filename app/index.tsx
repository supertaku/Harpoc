import { play as playTap } from '../src/features/pocket/audio';
import {Lighting} from '../src/features/pocket/Lighting';
import { GamePress as Pressable } from '../src/features/pocket/Sakuga';
import { Gate } from '../src/features/pocket/Gate';
import { Button } from '../src/features/pocket/kit';
import { DistrictLabel, DistrictMap, Portrait } from '../src/ui/TownControls';
import { outerDistrict, visibleDistrict } from '../src/engine/world/townDistricts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, KeyboardAvoidingView, View, Text, TextInput, FlatList, StyleSheet, Modal, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { TownIcon } from '../src/ui/TownIcon';
import { destinationAt } from '../src/engine/simulation/townLife';
import Constants from 'expo-constants';
import communityMapJson from '../assets/maps/community.json';
import premiumCommunityMapJson from '../assets/maps/premium-community.json';
import sharedHomeMapJson from '../assets/maps/interiors/shared-home.json';
import { AssetRegistry } from '../src/assets/registry';
import { alternateAssetProvider, limezuAssetProvider, placeholderAssetProvider } from '../src/assets/providers/builtInAssetProviders';
import type { Appearance } from '../src/contracts/appearance';
import type { AssetManifest, AssetProvider } from '../src/assets/types';
import { AppearanceEditor } from '../src/features/customization/AppearanceEditor';
import {
  selectResidentAppearance,
  styleTarget,
  updateAppearanceForResident,
} from '../src/features/customization/appearanceState';
import { randomizeCharacterAppearance } from '../src/assets/customization/characterCatalog';
import {
  createEvaluationRandom,
  createEvaluationResidents,
  isEvaluationFixtureId,
} from '../src/features/evaluation/evaluationFixtures';
import { loadTiledMap } from '../src/engine/world/tiledMapLoader';
import { CreditsModal } from '../src/features/credits/CreditsModal';
import { sceneDestinationForEntrance, sceneEntranceAtPoint, sceneSpawnPoint } from '../src/engine/world/sceneNavigation';
import {
  CommunityMapRenderer,
  type AssetPackId,
  type ResidentPositionCommand,
  type ResidentPositionUpdate,
  type ResidentSummonRequest,
  type ResidentSummonResult,
} from '../src/engine/renderer/CommunityMapRenderer';
import { projectResidentForRenderer } from '../src/engine/renderer/residentProjection';
import { centerOnWorldPoint, clampCamera, districtZoom, screenToWorld } from '../src/engine/camera/geometry';
import type { CameraState, CameraViewport, WorldBounds } from '../src/contracts/world-map';
import type { ResidentDisplayData, ResidentId, Vector2 } from '../src/contracts/world';
import { communitySpawnPoint } from '../src/engine/simulation/communityResidents';
import { searchResidents } from '../src/features/resident-search/searchResidents';
import {
  acknowledgeResidentCommand,
  isResidentSearchAvailable,
  matchesResidentCommand,
  selectResidentFocusReadiness,
  startResidentCommand,
  type ResidentCommandLifecycleState,
  type ResidentFocusRequest,
} from '../src/features/resident-search/residentCommandLifecycle';
import { createNavigationGrid, type NavigationGrid } from '../src/engine/pathfinding/navigationGrid';
import {
  beginResidentDrag,
  cancelResidentDrag,
  createResidentInteractionState,
  finishResidentDrag,
  moveResidentDrag,
  residentHitBoundsForAsset,
  type ResidentHitBounds,
  type ResidentInteractionTarget,
} from '../src/engine/interaction/residentInteraction';
import {
  endGestureOwner,
  startGestureOwner,
  updateGestureOwner,
  type CommunityGestureOwner,
} from '../src/engine/interaction/communityGestureOwnership';
import type { AssetDefinition } from '../src/assets/types';
import { palette, radii, spacing } from '../src/ui/theme';

const COMMUNITY_MAP = loadTiledMap(communityMapJson);
const PREMIUM_COMMUNITY_MAP = loadTiledMap(premiumCommunityMapJson);
const SHARED_HOME_MAP = loadTiledMap(sharedHomeMapJson);
const PROVIDERS: Readonly<Partial<Record<AssetPackId, AssetProvider>>> = {
  placeholder: placeholderAssetProvider,
  alternate: alternateAssetProvider,
  ...(limezuAssetProvider ? { limezu: limezuAssetProvider } : {}),
};
const AVAILABLE_PACKS: readonly AssetPackId[] = limezuAssetProvider
  ? ['placeholder', 'alternate', 'limezu']
  : ['placeholder', 'alternate'];
const MIN_ZOOM = 0.4;
const INITIAL_ZOOM = 1.55;
const MAX_ZOOM = 5.25;
const FOCUS_DURATION_MS = 350;
const DEFAULT_APPEARANCE: Appearance = {
  id: 'default',
  bodyAssetId: 'character.body.standard',
  hairAssetIds: ['character.hair.short'],
  topAssetId: 'character.top.casual',
  pantsAssetId: 'character.pants.jeans',
  footwearAssetId: 'character.footwear.sneakers',
};
const PREMIUM_DEFAULT_APPEARANCE: Appearance = {
  id: 'default',
  bodyAssetId: 'character.body.adult-tone-01',
  eyeAssetId: 'character.eyes.adult-variant-01',
  outfitAssetId: 'character.outfit.full.style-01',
  hairAssetIds: ['character.hair.style-01.variant-01'],
  topAssetId: 'character.top.casual',
  pantsAssetId: 'character.pants.jeans',
  footwearAssetId: 'character.footwear.sneakers',
};

const RESIDENT_SPAWN = communitySpawnPoint(COMMUNITY_MAP);
const BASELINE_DEMO_RESIDENTS: readonly ResidentDisplayData[] = [
  {
    id: 'demo-resident-mail',
    accountId: 'demo-account-mail',
    serviceName: 'Example Mail',
    accountLabel: 'Personal email',
    appearanceId: 'default',
    position: RESIDENT_SPAWN,
    direction: 'south',
    familyId: 'demo-family',
  },
  {
    id: 'demo-resident-library',
    accountId: 'demo-account-library',
    serviceName: 'Example Library',
    accountLabel: 'Reading account',
    appearanceId: 'default',
    position: RESIDENT_SPAWN,
    direction: 'south',
    familyId: 'demo-family',
  },
  {
    id: 'demo-resident-game',
    accountId: 'demo-account-game',
    serviceName: 'Example Games',
    accountLabel: 'Games account',
    appearanceId: 'default',
    position: RESIDENT_SPAWN,
    direction: 'south',
  },
];
const evaluationFixtureValue = Constants.expoConfig?.extra?.harpocEvaluation?.fixture;
const evaluationFixture = isEvaluationFixtureId(evaluationFixtureValue) ? evaluationFixtureValue : undefined;
const DEMO_RESIDENTS: readonly ResidentDisplayData[] = evaluationFixture
  ? createEvaluationResidents(evaluationFixture, RESIDENT_SPAWN)
  : BASELINE_DEMO_RESIDENTS;

// Only ephemeral group numbers cross into the simulation.
const groups = new Map<ResidentId, number>();
const families = new Map<string, ResidentId[]>();
for (const { id, familyId } of DEMO_RESIDENTS) {
  if (familyId) families.set(familyId, [...(families.get(familyId) ?? []), id]);
}
for (const [index, members] of [...families.values()].entries()) {
  if (members.length > 1) members.forEach(id => groups.set(id, index));
}

function clampAxisOnUI(
  translation: number,
  boundsOrigin: number,
  boundsExtent: number,
  viewportExtent: number,
  zoom: number,
): number {
  'worklet';
  const scaledExtent = boundsExtent * zoom;
  if (scaledExtent <= viewportExtent) {
    return viewportExtent / 2 - (boundsOrigin + boundsExtent / 2) * zoom;
  }
  const minTranslation = viewportExtent - (boundsOrigin + boundsExtent) * zoom;
  const maxTranslation = -boundsOrigin * zoom;
  return Math.min(maxTranslation, Math.max(minTranslation, translation));
}

function clampCameraOnUI(camera: CameraState, bounds: WorldBounds, viewport: CameraViewport): CameraState {
  'worklet';
  return {
    zoom: camera.zoom,
    translation: {
      x: clampAxisOnUI(camera.translation.x, bounds.x, bounds.width, viewport.width, camera.zoom),
      y: clampAxisOnUI(camera.translation.y, bounds.y, bounds.height, viewport.height, camera.zoom),
    },
  };
}

export default function Index() {
  return <Gate Town={CommunityPreview}/>;
}

function CommunityPreview({leave}:{leave:()=>void}) {
  const insets = useSafeAreaInsets();
  const [packId, setPackId] = useState<AssetPackId>(limezuAssetProvider ? 'limezu' : 'placeholder');
  const [activeSceneId, setActiveSceneId] = useState<'community' | 'interior.shared-home'>('community');
  const [homeResidentId, setHomeResidentId] = useState<ResidentId | null>(null);
  const [homeReturnSpawnId, setHomeReturnSpawnId] = useState('north-home-return');
  const [homeTrip, setHomeTrip] = useState<{ id: ResidentId; spawn: string; mode: 'enter' | 'exit' }>();
  const [initialResidentPositions, setInitialResidentPositions] = useState<ReadonlyMap<ResidentId, Vector2>>(
    () => new Map(),
  );
  const [visitRequest, setVisitRequest] = useState<{ id: ResidentId; destination: number }>();
  const [district, setDistrict] = useState(4);
  const jump = useRef<(Vector2 & { span?: number }) | null>(null);
  const [overview, setOverview] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [creditsVisible, setCreditsVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [loadedPackId, setLoadedPackId] = useState<AssetPackId | null>(null);
  const [assetPackLoadError, setAssetPackLoadError] = useState<string | null>(null);
  const [viewport, setViewport] = useState<CameraViewport>({ width: 0, height: 0 });
  const [simulationActive, setSimulationActive] = useState(
    () => AppState.currentState === null || AppState.currentState === 'active',
  );
  const [residentDragActive, setResidentDragActive] = useState(false);
  const [residentDragPreview, setResidentDragPreview] = useState<ResidentPositionUpdate | null>(null);
  const [residentCommandLifecycle, setResidentCommandLifecycle] = useState<ResidentCommandLifecycleState>(() => ({
    pending: null,
    positionCommand: null,
    summonRequest: null,
  }));
  const residentPositionCommand = residentCommandLifecycle.positionCommand;
  const residentSummonRequest = residentCommandLifecycle.summonRequest;
  const [selectedResidentId, setSelectedResidentId] = useState<ResidentId | null>(null);
  const [residentSearchVisible, setResidentSearchVisible] = useState(false);
  const [residentSearchQuery, setResidentSearchQuery] = useState('');
  const [summonPending, setSummonPending] = useState(false);
  const [summonMessage, setSummonMessage] = useState<string | null>(null);
  const [residentToFocusAfterSummon, setResidentToFocusAfterSummon] = useState<ResidentFocusRequest | null>(null);
  const [residentAppearances, setResidentAppearances] = useState<ReadonlyMap<ResidentId, Appearance>>(() => new Map());
  const [fixtureAppearanceDefaults, setFixtureAppearanceDefaults] = useState<ReadonlyMap<ResidentId, Appearance>>(() => new Map());
  const [activeManifest, setActiveManifest] = useState<AssetManifest | null>(null);
  const [appearanceEditorVisible, setAppearanceEditorVisible] = useState(false);
  const [editingResidentId, setEditingResidentId] = useState<ResidentId | null>(null);
  const [draftAppearance, setDraftAppearance] = useState<Appearance | null>(null);
  const initialResidentPositionMap = useMemo(
    () => new Map(DEMO_RESIDENTS.map((resident) => [resident.id, resident.position] as const)),
    [],
  );
  const residentPositionsRef = useRef(initialResidentPositionMap);
  const pendingResidentCommandRef = useRef(residentCommandLifecycle.pending);
  const residentCommandSequenceRef = useRef(0);
  const lastAnnouncedResidentIdRef = useRef<ResidentId | null>(null);
  const activeMap = useMemo(
    () => activeSceneId === 'interior.shared-home'
      ? SHARED_HOME_MAP
      : packId === 'limezu' ? PREMIUM_COMMUNITY_MAP : COMMUNITY_MAP,
    [activeSceneId, packId],
  );
  const navigationGrid = useMemo(() => createNavigationGrid(activeMap), [activeMap]);
  const navigationGridOnUI = useSharedValue<NavigationGrid>(navigationGrid);
  const residentTargetsOnUI = useSharedValue<readonly ResidentInteractionTarget[]>([]);
  const interactionState = useSharedValue(createResidentInteractionState());
  const gestureOwner = useSharedValue<CommunityGestureOwner>('idle');
  const residentDragActivated = useSharedValue(false);
  const gestureSequenceFinalized = useSharedValue(false);
  const dragPreviewOnUI = useSharedValue<ResidentPositionUpdate | null>(null);
  const lastPreviewPublishedAt = useSharedValue(0);
  const searchableResidents = useMemo(
    () => DEMO_RESIDENTS.map(({ id, serviceName, accountLabel }) => ({ id, serviceName, accountLabel })),
    [],
  );
  const residentSearchResults = useMemo(
    () => residentSearchQuery.trim() ? searchResidents(searchableResidents, residentSearchQuery) : searchableResidents,
    [residentSearchQuery, searchableResidents],
  );
  const registry = useMemo(() => new AssetRegistry(), []);
  const provider = PROVIDERS[packId];
  const camera = useSharedValue<CameraState>({
    zoom: INITIAL_ZOOM,
    translation: { x: 0, y: 0 },
  });
  const focusTranslationX = useSharedValue(0);
  const focusTranslationY = useSharedValue(0);
  const pinchStartCamera = useSharedValue<CameraState>(camera.value);
  const pinchStartWorld = useSharedValue<Vector2>({ x: 0, y: 0 });
  const pointerStart = useSharedValue<Vector2 | null>(null);
  const pointerMoved = useSharedValue(false);
  const residentHitBounds = useMemo<ResidentHitBounds | null>(() => {
    if (loadedPackId !== packId) return null;
    const bodyAssetId = activeManifest?.assets.find((asset) =>
      asset.id.startsWith('character.body.') && asset.category === 'character' && asset.layerOrder?.includes('body'),
    )?.id ?? 'character.body.standard';
    const definition: AssetDefinition | undefined = registry.resolve(bodyAssetId).definition;
    if (!definition?.id.startsWith('character.body.')) return null;
    const hit = residentHitBoundsForAsset(definition, 1);
    return { x: hit.x - 4, y: hit.y - 3, width: hit.width + 8, height: hit.height + 6 };
  }, [activeManifest, loadedPackId, packId, registry]);
  const selectResident = useCallback((residentId: ResidentId) => {
    interactionState.value = { ...interactionState.value, selectedResidentId: residentId };
    setSelectedResidentId(residentId);
  }, [interactionState]);
  const selectResidentFromGesture = useCallback((residentId: ResidentId) => {
    setSelectedResidentId(residentId);
  }, []);
  const nextResidentCommandId = useCallback(() => {
    residentCommandSequenceRef.current += 1;
    return residentCommandSequenceRef.current;
  }, []);
  const publishResidentPositionCommand = useCallback((update: ResidentPositionUpdate) => {
    const command: ResidentPositionCommand = {
      requestId: nextResidentCommandId(),
      id: update.id,
      position: { x: update.position.x, y: update.position.y },
    };
    const start = { kind: 'position' as const, command };
    const current = {
      pending: pendingResidentCommandRef.current,
      positionCommand: null,
      summonRequest: null,
    };
    const next = startResidentCommand(current, start);
    if (next === current) {
      dragPreviewOnUI.value = null;
      setResidentDragPreview(null);
      setResidentDragActive(false);
      return;
    }

    pendingResidentCommandRef.current = next.pending;
    setResidentCommandLifecycle((lifecycle) => startResidentCommand(lifecycle, start));
  }, [dragPreviewOnUI, nextResidentCommandId]);
  const onResidentPositionCommandApplied = useCallback((command: ResidentPositionCommand) => {
    const acknowledgement = {
      kind: 'position',
      requestId: command.requestId,
      id: command.id,
    } as const;
    if (!matchesResidentCommand(pendingResidentCommandRef.current, acknowledgement)) return;

    pendingResidentCommandRef.current = null;
    setResidentCommandLifecycle((current) => acknowledgeResidentCommand(current, acknowledgement));
    dragPreviewOnUI.value = null;
    setResidentDragPreview(null);
    setResidentDragActive(false);
  }, [dragPreviewOnUI]);
  const onResidentSummonRequestApplied = useCallback((result: ResidentSummonResult) => {
    const acknowledgement = {
      kind: 'summon',
      requestId: result.requestId,
      id: result.id,
    } as const;
    if (!matchesResidentCommand(pendingResidentCommandRef.current, acknowledgement)) return;

    pendingResidentCommandRef.current = null;
    setResidentCommandLifecycle((current) => acknowledgeResidentCommand(current, acknowledgement));
    setSummonPending(false);

    if (!result.position) {
      const message = 'No available space in the Central plaza.';
      setSummonMessage(message);
      AccessibilityInfo.announceForAccessibility(message);
      return;
    }

    setResidentSearchVisible(false);
    setResidentSearchQuery('');
    setSummonMessage(null);
    setResidentToFocusAfterSummon({ id: result.id, position: result.position });
  }, []);
  const publishResidentDragPreview = useCallback((preview: ResidentPositionUpdate | null) => {
    setResidentDragPreview(preview);
  }, []);
  const setResidentDragActiveFromGesture = useCallback((active: boolean) => {
    setResidentDragActive(active);
  }, []);
  const clearResidentDragPreview = useCallback(() => {
    setResidentDragPreview(null);
  }, []);
  const onResidentPositionsChange = useCallback((positions: readonly ResidentPositionUpdate[]) => {
    const current = new Map(residentPositionsRef.current);
    const previous = selectedResidentId && current.get(selectedResidentId);
    positions.forEach(({ id, position }) => current.set(id, position));
    residentPositionsRef.current = current;
    residentTargetsOnUI.value = residentHitBounds
      ? positions.filter(p => !p.unavailable).map(({ id, position }) => ({ id, position, hitBounds: residentHitBounds }))
      : [];
    if (!previous || !selectedResidentId || activeMap !== PREMIUM_COMMUNITY_MAP || reduceMotion || homeTrip) return;
    const next = current.get(selectedResidentId);
    if (!next || outerDistrict(previous) === outerDistrict(next)
      || Math.hypot(previous.x - next.x, previous.y - next.y) > 6 || gestureOwner.value !== 'idle') return;
    const view = camera.value;
    const px = previous.x * view.zoom + view.translation.x;
    const py = previous.y * view.zoom + view.translation.y;
    if (px < 0 || px > viewport.width || py < 0 || py > viewport.height) return;
    const target = clampCamera(centerOnWorldPoint({
      x: next.x + Math.sign(next.x - previous.x) * 72,
      y: next.y + Math.sign(next.y - previous.y) * 96,
    }, view, viewport), activeMap.bounds, viewport);
    focusTranslationX.value = withTiming(target.translation.x, { duration: 720 });
    focusTranslationY.value = withTiming(target.translation.y, { duration: 720 });
  }, [activeMap, camera, focusTranslationX, focusTranslationY, gestureOwner, homeTrip, reduceMotion,
    residentHitBounds, residentTargetsOnUI, selectedResidentId, viewport]);
  const sceneResidents = useMemo(
    () => activeSceneId === 'interior.shared-home'
      ? DEMO_RESIDENTS.filter((resident) => resident.id === homeResidentId)
      : DEMO_RESIDENTS,
    [activeSceneId, homeResidentId],
  );
  const renderResidents = useMemo(
    () => sceneResidents.map((resident) => {
      const appearance = selectResidentAppearance(
        residentAppearances,
        fixtureAppearanceDefaults,
        resident.id,
        packId === 'limezu' ? PREMIUM_DEFAULT_APPEARANCE : DEFAULT_APPEARANCE,
      );
      const position = residentPositionsRef.current.get(resident.id)
        ?? initialResidentPositions.get(resident.id)
        ?? resident.position;
      return projectResidentForRenderer({ ...resident, position }, appearance, resident.id === selectedResidentId);
    }),
    [fixtureAppearanceDefaults, initialResidentPositions, packId, residentAppearances, sceneResidents, selectedResidentId],
  );
  const mapBounds = activeMap.bounds;
  const isTown = activeMap.id === 'premium-community';
  useAnimatedReaction(
    () => visibleDistrict(camera.value, viewport),
    (index, previous) => {
      if (index !== previous) runOnJS(setDistrict)(index);
    },
    [camera, viewport],
  );
  const portrait = (id: ResidentId) => packId === 'limezu' && activeManifest
    ? <Portrait manifest={activeManifest} appearance={selectResidentAppearance(residentAppearances, fixtureAppearanceDefaults, id, PREMIUM_DEFAULT_APPEARANCE)} />
    : null;
  const editingResident = sceneResidents.find((resident) => resident.id === editingResidentId);
  const appearanceResetBaseline = editingResidentId
    ? fixtureAppearanceDefaults.get(editingResidentId)
      ?? (packId === 'limezu' ? PREMIUM_DEFAULT_APPEARANCE : DEFAULT_APPEARANCE)
    : packId === 'limezu' ? PREMIUM_DEFAULT_APPEARANCE : DEFAULT_APPEARANCE;
  const canSearchResidents = DEMO_RESIDENTS.length > 0 && isResidentSearchAvailable({
    packReady: loadedPackId === packId,
    viewport,
    appearanceEditorVisible,
    residentDragActive,
    summonPending,
    commandPending: pendingResidentCommandRef.current !== null,
  });
  const canVisitSharedHome = packId === 'limezu' && loadedPackId === packId;
  const homeButtonDisabled = activeSceneId === 'interior.shared-home'
    ? !homeResidentId
    : !canVisitSharedHome || DEMO_RESIDENTS.length === 0;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setSimulationActive(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    navigationGridOnUI.value = navigationGrid;
  }, [navigationGrid, navigationGridOnUI]);

  useEffect(() => {
    let active = true;
    setLoadedPackId(null);
    setActiveManifest(null);
    setAssetPackLoadError(null);
    if (!provider) return () => { active = false; };
    void registry.selectProvider(provider).then(() => {
      if (active) {
        setActiveManifest(registry.getActiveManifest());
        setLoadedPackId(packId);
      }
    }).catch(() => {
      if (active) {
        const packName = packId === 'limezu' ? 'Premium' : packId === 'alternate' ? 'Alternate' : 'Basic';
        setAssetPackLoadError(`${packName} artwork could not be loaded. Use Switch asset pack to try another pack.`);
      }
    });
    return () => {
      active = false;
    };
  }, [packId, provider, registry]);

  useEffect(() => {
    if (!evaluationFixture || !activeManifest) {
      setFixtureAppearanceDefaults(new Map());
      return;
    }
    const baseAppearance = packId === 'limezu' ? PREMIUM_DEFAULT_APPEARANCE : DEFAULT_APPEARANCE;
    const appearances = new Map<ResidentId, Appearance>();
    DEMO_RESIDENTS.forEach((resident, index) => {
      // Preserve the original first sixteen defaults, then vary later outfits.
      const seed = index < 16 ? resident.appearanceId : resident.id;
      const appearance = randomizeCharacterAppearance(
        activeManifest,
        { ...baseAppearance, id: resident.appearanceId },
        createEvaluationRandom(seed),
      );
      appearances.set(resident.id, index % 4 ? { ...appearance, accessoryAssetIds: [] } : appearance);
    });
    setFixtureAppearanceDefaults(appearances);
  }, [activeManifest, packId]);

  useEffect(() => {
    if (!selectedResidentId || lastAnnouncedResidentIdRef.current === selectedResidentId) return;
    const resident = DEMO_RESIDENTS.find((candidate) => candidate.id === selectedResidentId);
    if (!resident) return;
    lastAnnouncedResidentIdRef.current = selectedResidentId;
    AccessibilityInfo.announceForAccessibility(`${resident.serviceName}, ${resident.accountLabel}, selected`);
  }, [selectedResidentId]);

  useEffect(() => {
    if (viewport.width <= 0 || viewport.height <= 0) return;
    const spawn = activeSceneId === 'interior.shared-home'
      ? sceneSpawnPoint(activeMap, 'front-door')
      : activeMap.id === 'premium-community'
        ? sceneSpawnPoint(activeMap, 'plaza-center')
        : undefined;
    const fitWidth = viewport.width / activeMap.bounds.width;
    const overviewZoom = Math.min(fitWidth, viewport.height / activeMap.bounds.height);
    const zoom = activeSceneId === 'interior.shared-home'
      ? Math.min(3, fitWidth)
      : overview ? overviewZoom
      : isTown && !jump.current ? districtZoom(viewport, 17)
      : jump.current?.span ? districtZoom(viewport, jump.current.span) : INITIAL_ZOOM;
    const centered = centerOnWorldPoint(
      jump.current ?? spawn ?? communitySpawnPoint(activeMap),
      { zoom, translation: { x: 0, y: 0 } },
      viewport,
    );
    jump.current = null;
    const bounded = clampCamera(centered, activeMap.bounds, viewport);
    camera.value = bounded;
    pinchStartCamera.value = bounded;
    focusTranslationX.value = bounded.translation.x;
    focusTranslationY.value = bounded.translation.y;
  }, [activeMap, activeSceneId, camera, focusTranslationX, focusTranslationY, isTown, overview, pinchStartCamera, viewport]);

  useAnimatedReaction(
    () => ({ x: focusTranslationX.value, y: focusTranslationY.value }),
    (translation, previous) => {
      if (previous?.x === translation.x && previous.y === translation.y) return;
      camera.value = { zoom: camera.value.zoom, translation };
    },
    [camera, focusTranslationX, focusTranslationY],
  );

  useAnimatedReaction(
    () => dragPreviewOnUI.value,
    (preview) => {
      if (!preview) {
        lastPreviewPublishedAt.value = 0;
        runOnJS(publishResidentDragPreview)(null);
        return;
      }

      const now = Date.now();
      if (now - lastPreviewPublishedAt.value < 1000 / 30) return;
      lastPreviewPublishedAt.value = now;
      runOnJS(publishResidentDragPreview)(preview);
    },
    [dragPreviewOnUI, lastPreviewPublishedAt, publishResidentDragPreview],
  );

  const focusResident = useCallback((residentId: ResidentId, appliedPosition?: Vector2) => {
    const resident = DEMO_RESIDENTS.find((candidate) => candidate.id === residentId);
    if (!resident || viewport.width <= 0 || viewport.height <= 0) return;

    if (activeSceneId === 'interior.shared-home' && homeResidentId !== residentId) {
      const communityMap = packId === 'limezu' ? PREMIUM_COMMUNITY_MAP : COMMUNITY_MAP;
      const position = residentPositionsRef.current.get(residentId) ?? communitySpawnPoint(communityMap);
      const positions = new Map(residentPositionsRef.current);
      positions.set(residentId, position);
      const homeReturn = sceneSpawnPoint(communityMap, homeReturnSpawnId) ?? communitySpawnPoint(communityMap);
      if (homeResidentId) positions.set(homeResidentId, homeReturn);
      residentPositionsRef.current = positions;
      setInitialResidentPositions(positions);
      setHomeResidentId(null);
      setActiveSceneId('community');
      setResidentToFocusAfterSummon({ id: residentId, position });
      return;
    }

    // The UI thread may still hold the overview transform on the frame
    // where a summon restores the plaza. Compute both axes at the new scale.
    const current = camera.value;
    const focusCamera = appliedPosition ? { ...current, zoom: INITIAL_ZOOM } : current;
    const target = clampCamera(
      centerOnWorldPoint(
        appliedPosition
          ?? residentPositionsRef.current.get(residentId)
          ?? initialResidentPositions.get(residentId)
          ?? resident.position,
        focusCamera,
        viewport,
      ),
      activeMap.bounds,
      viewport,
    );
    cancelAnimation(focusTranslationX);
    cancelAnimation(focusTranslationY);
    const snap = reduceMotion || current.zoom !== target.zoom;
    if (snap) camera.value = target;
    focusTranslationX.value = snap
      ? target.translation.x
      : withTiming(target.translation.x, { duration: FOCUS_DURATION_MS });
    focusTranslationY.value = snap
      ? target.translation.y
      : withTiming(target.translation.y, { duration: FOCUS_DURATION_MS });
    selectResident(residentId);
  }, [activeMap, activeSceneId, camera, focusTranslationX, focusTranslationY, homeResidentId, initialResidentPositions, packId, reduceMotion, selectResident, viewport]);

  const showSharedHome = useCallback((
    requestedResidentId?: ResidentId,
    returnSpawnId = 'north-home-return',
  ) => {
    const residentId = requestedResidentId ?? selectedResidentId ?? DEMO_RESIDENTS[0]?.id;
    if (!residentId) return;
    const resident = DEMO_RESIDENTS.find((candidate) => candidate.id === residentId);
    const spawn = sceneSpawnPoint(SHARED_HOME_MAP, 'front-door');
    if (!resident || !spawn) return;
    const positions = new Map(residentPositionsRef.current);
    positions.set(residentId, spawn);
    residentPositionsRef.current = positions;
    setInitialResidentPositions(positions);
    setHomeResidentId(residentId);
    setHomeReturnSpawnId(returnSpawnId);
    setOverview(false);
    setActiveSceneId('interior.shared-home');
    setSelectedResidentId(residentId);
  }, [selectedResidentId]);

  const completeHomeTrip = useCallback(() => {
    if (homeTrip?.mode === 'enter') showSharedHome(homeTrip.id, homeTrip.spawn);
    setHomeTrip(undefined);
  }, [homeTrip, showSharedHome]);

  const enterSharedHome = useCallback((requested?: ResidentId, spawn = 'north-home-return') => {
    const id = requested ?? selectedResidentId ?? DEMO_RESIDENTS[0]?.id;
    const apron = sceneSpawnPoint(activeMap, spawn);
    if (!id || homeTrip) return;
    if (!apron || reduceMotion) return showSharedHome(id, spawn);
    if (overview) jump.current = apron;
    const view = clampCamera(centerOnWorldPoint(apron, { ...camera.value, zoom: INITIAL_ZOOM },
      viewport), activeMap.bounds, viewport);
    focusTranslationX.value = view.translation.x;
    focusTranslationY.value = view.translation.y;
    camera.value = view;
    setOverview(false);
    setSelectedResidentId(id);
    setHomeTrip({ id, spawn, mode: 'enter' });
  }, [activeMap, camera, focusTranslationX, focusTranslationY, homeTrip, overview, reduceMotion,
    selectedResidentId, showSharedHome, viewport]);

  const returnToCommunity = useCallback((spawnId = homeReturnSpawnId) => {
    const communityMap = packId === 'limezu' ? PREMIUM_COMMUNITY_MAP : COMMUNITY_MAP;
    const residentId = homeResidentId;
    const spawn = sceneSpawnPoint(communityMap, spawnId) ?? communitySpawnPoint(communityMap);
    const positions = new Map(residentPositionsRef.current);
    if (residentId) positions.set(residentId, spawn);
    jump.current = spawn;
    if (residentId && !reduceMotion && communityMap === PREMIUM_COMMUNITY_MAP) {
      setHomeTrip({ id: residentId, spawn: spawnId, mode: 'exit' });
    }
    residentPositionsRef.current = positions;
    setInitialResidentPositions(positions);
    setHomeResidentId(null);
    setActiveSceneId('community');
    setHomeReturnSpawnId('north-home-return');
  }, [homeResidentId, homeReturnSpawnId, packId, reduceMotion]);

  useEffect(() => setVisitRequest(undefined), [activeMap, reduceMotion]);
  const handleMapTap = useCallback((screenPoint: Vector2) => {
    const worldPoint = screenToWorld(screenPoint, camera.value);
    const entrance = sceneEntranceAtPoint(activeMap, worldPoint);
    const destination = entrance && sceneDestinationForEntrance(entrance);
    if (!destination) {
      const place = destinationAt(activeMap, worldPoint);
      if (selectedResidentId && !reduceMotion && place !== undefined) {
        for (const layer of activeMap.layers) {
          if (layer.kind !== 'object') continue;
          const home = layer.objects.find(o => o.id === place)?.properties.returnSpawn;
          if (typeof home === 'string') {
            enterSharedHome(selectedResidentId, home);
            return;
          }
        }
        setVisitRequest({ id: selectedResidentId, destination: place });
        return;
      }
      setSelectedResidentId(null);
      interactionState.value = { ...interactionState.value, selectedResidentId: null };
      return;
    }
    if (destination.sceneId === 'interior.shared-home') {
      const returnSpawnId = entrance?.properties.returnSpawnId;
      enterSharedHome(undefined, typeof returnSpawnId === 'string' ? returnSpawnId : 'north-home-return');
    } else if (activeSceneId === 'interior.shared-home' && destination.sceneId === 'premium-community') {
      returnToCommunity(homeReturnSpawnId || destination.spawnId);
    }
  }, [activeMap, activeSceneId, camera, enterSharedHome, interactionState, reduceMotion, selectedResidentId, returnToCommunity]);

  const cycleAssetPack = useCallback(() => {
    setOverview(false);
    const currentIndex = AVAILABLE_PACKS.indexOf(packId);
    const nextPack = AVAILABLE_PACKS[(currentIndex + 1) % AVAILABLE_PACKS.length]!;
    const nextCommunityMap = nextPack === 'limezu' ? PREMIUM_COMMUNITY_MAP : COMMUNITY_MAP;
    const positions = new Map(residentPositionsRef.current);
    if (activeSceneId === 'interior.shared-home' && homeResidentId) {
      const returnPosition = sceneSpawnPoint(nextCommunityMap, homeReturnSpawnId) ?? communitySpawnPoint(nextCommunityMap);
      positions.set(homeResidentId, returnPosition);
    }
    residentPositionsRef.current = positions;
    setPackId(nextPack);
    setHomeResidentId(null);
    setActiveSceneId('community');
    setHomeReturnSpawnId('north-home-return');
    setInitialResidentPositions(positions);
  }, [activeSceneId, homeResidentId, homeReturnSpawnId, packId]);

  useEffect(() => {
    const readiness = selectResidentFocusReadiness(residentToFocusAfterSummon, viewport);
    if (!readiness.ready) return;
    if (overview) {
      setOverview(false);
      return;
    }
    focusResident(readiness.ready.id, readiness.ready.position);
    setResidentToFocusAfterSummon(readiness.pending);
  }, [focusResident, overview, residentToFocusAfterSummon, viewport.height, viewport.width]);

  const openResidentSearch = useCallback(() => {
    if (!canSearchResidents) return;
    setResidentSearchQuery('');
    setSummonMessage(null);
    setResidentSearchVisible(true);
  }, [canSearchResidents]);

  const closeResidentSearch = useCallback(() => {
    if (summonPending) return;
    setResidentSearchVisible(false);
    setResidentSearchQuery('');
    setSummonMessage(null);
  }, [summonPending]);

  const summonResident = useCallback((residentId: ResidentId) => {
    if (summonPending) return;
    const resident = DEMO_RESIDENTS.find((candidate) => candidate.id === residentId);
    if (!resident) return;

    if (activeSceneId === 'interior.shared-home') {
      const communityMap = packId === 'limezu' ? PREMIUM_COMMUNITY_MAP : COMMUNITY_MAP;
      const start = communitySpawnPoint(communityMap);
      const positions = new Map(residentPositionsRef.current);
      if (homeResidentId && homeResidentId !== residentId) {
        positions.set(
          homeResidentId,
          sceneSpawnPoint(communityMap, homeReturnSpawnId) ?? communitySpawnPoint(communityMap),
        );
      }
      positions.set(residentId, start);
      residentPositionsRef.current = positions;
      setInitialResidentPositions(positions);
      setHomeResidentId(null);
      setActiveSceneId('community');
      setHomeReturnSpawnId('north-home-return');
    }

    const request: ResidentSummonRequest = { id: resident.id, requestId: nextResidentCommandId() };
    const start = { kind: 'summon' as const, request };
    const current = {
      pending: pendingResidentCommandRef.current,
      positionCommand: null,
      summonRequest: null,
    };
    const next = startResidentCommand(current, start);
    if (next === current) return;

    pendingResidentCommandRef.current = next.pending;
    setResidentCommandLifecycle((lifecycle) => startResidentCommand(lifecycle, start));
    setSummonPending(true);
    setSummonMessage(null);
  }, [activeSceneId, homeResidentId, homeReturnSpawnId, nextResidentCommandId, packId, summonPending]);

  const cancelAppearanceEditor = useCallback(() => {
    setAppearanceEditorVisible(false);
    setEditingResidentId(null);
    setDraftAppearance(null);
  }, []);

  const openAppearanceEditor = useCallback(() => {
    if (!activeManifest || loadedPackId !== packId) return;
    // Resolve once when opening. A paused editor never follows a moving target.
    const center = screenToWorld({ x: viewport.width / 2, y: viewport.height / 2 }, camera.value);
    const id = styleTarget(selectedResidentId, sceneResidents, residentTargetsOnUI.value, center);
    if (!id) return;
    setEditingResidentId(id);
    setDraftAppearance(selectResidentAppearance(
      residentAppearances, fixtureAppearanceDefaults, id,
      packId === 'limezu' ? PREMIUM_DEFAULT_APPEARANCE : DEFAULT_APPEARANCE,
    ));
    setAppearanceEditorVisible(true);
  }, [activeManifest, camera, fixtureAppearanceDefaults, loadedPackId, packId, residentAppearances,
    residentTargetsOnUI, sceneResidents, selectedResidentId, viewport]);

  const confirmAppearance = useCallback(() => {
    if (!editingResidentId || !draftAppearance) return;
    setResidentAppearances((current) => updateAppearanceForResident(current, editingResidentId, draftAppearance));
    selectResident(editingResidentId);
    cancelAppearanceEditor();
  }, [cancelAppearanceEditor, draftAppearance, editingResidentId, selectResident]);

  const moveResidentDragAtPoint = useCallback((screenPoint: Vector2, activate = false) => {
    'worklet';
    if (gestureOwner.value !== 'resident-drag' || !interactionState.value.drag) return;
    if (activate && !residentDragActivated.value) {
      residentDragActivated.value = true;
      runOnJS(setResidentDragActiveFromGesture)(true);
    }
    if (!residentDragActivated.value) return;

    interactionState.value = moveResidentDrag(interactionState.value, screenPoint, camera.value);
    const drag = interactionState.value.drag;
    dragPreviewOnUI.value = drag ? { id: drag.residentId, position: drag.position } : null;
  }, [camera, dragPreviewOnUI, gestureOwner, interactionState, residentDragActivated, setResidentDragActiveFromGesture]);

  const cancelResidentDragForPinch = useCallback(() => {
    'worklet';
    const drag = interactionState.value.drag;
    const activated = residentDragActivated.value;
    interactionState.value = cancelResidentDrag(interactionState.value);
    residentDragActivated.value = false;
    dragPreviewOnUI.value = null;
    runOnJS(clearResidentDragPreview)();
    if (drag && activated) {
      runOnJS(publishResidentPositionCommand)({ id: drag.residentId, position: drag.startPosition });
    } else {
      runOnJS(setResidentDragActiveFromGesture)(false);
    }
  }, [clearResidentDragPreview, dragPreviewOnUI, interactionState, publishResidentPositionCommand, residentDragActivated, setResidentDragActiveFromGesture]);

  const finishActivatedResidentDrag = useCallback((screenPoint: Vector2) => {
    'worklet';
    if (gestureSequenceFinalized.value) return;
    const result = finishResidentDrag(
      interactionState.value,
      screenPoint,
      camera.value,
      navigationGridOnUI.value,
    );
    interactionState.value = result.state;
    residentDragActivated.value = false;
    gestureSequenceFinalized.value = true;
    if (result.positionUpdate) {
      runOnJS(publishResidentPositionCommand)({
        id: result.positionUpdate.residentId,
        position: result.positionUpdate.position,
      });
    }
  }, [camera, gestureSequenceFinalized, interactionState, navigationGridOnUI, publishResidentPositionCommand, residentDragActivated]);

  const cancelPointerSequence = useCallback(() => {
    'worklet';
    if (gestureSequenceFinalized.value) return;
    const drag = interactionState.value.drag;
    const activated = residentDragActivated.value;
    interactionState.value = cancelResidentDrag(interactionState.value);
    residentDragActivated.value = false;
    dragPreviewOnUI.value = null;
    gestureSequenceFinalized.value = true;
    gestureOwner.value = endGestureOwner();
    runOnJS(clearResidentDragPreview)();
    if (drag && activated) {
      runOnJS(publishResidentPositionCommand)({ id: drag.residentId, position: drag.startPosition });
    } else if (drag) {
      runOnJS(setResidentDragActiveFromGesture)(false);
    }
  }, [clearResidentDragPreview, dragPreviewOnUI, gestureOwner, gestureSequenceFinalized, interactionState, publishResidentPositionCommand, residentDragActivated, setResidentDragActiveFromGesture]);

  const pan = useMemo(
    () => Gesture.Pan()
      .onTouchesDown((event) => {
        const pointerCount = event.numberOfTouches;
        if (pointerCount <= 0) return;

        if (gestureOwner.value === 'idle') {
          const touch = event.allTouches[0];
          if (!touch) return;
          pointerStart.value = { x: touch.x, y: touch.y };
          pointerMoved.value = false;
          gestureSequenceFinalized.value = false;
          residentDragActivated.value = false;
          cancelAnimation(focusTranslationX);
          cancelAnimation(focusTranslationY);
          focusTranslationX.value = camera.value.translation.x;
          focusTranslationY.value = camera.value.translation.y;
          const point = { x: touch.x, y: touch.y };
          const nextInteractionState = pointerCount === 1
            ? beginResidentDrag(
              interactionState.value,
              point,
              camera.value,
              residentTargetsOnUI.value,
            )
            : interactionState.value;
          const hit = nextInteractionState.drag !== null;
          gestureOwner.value = startGestureOwner(pointerCount, hit);
          if (hit) {
            interactionState.value = nextInteractionState;
            const selectedId = interactionState.value.selectedResidentId;
            if (selectedId !== null) runOnJS(selectResidentFromGesture)(selectedId);
          }
          return;
        }

        const previousOwner = gestureOwner.value;
        gestureOwner.value = updateGestureOwner(previousOwner, pointerCount);
        if (pointerCount > 1) pointerMoved.value = true;
        if (gestureOwner.value === 'pinch' && previousOwner === 'resident-drag') {
          cancelResidentDragForPinch();
        }
      })
      .onTouchesUp((event) => {
        const pointerCount = event.numberOfTouches;
        if (pointerCount > 0) {
          gestureOwner.value = updateGestureOwner(gestureOwner.value, pointerCount);
          return;
        }

        if (!gestureSequenceFinalized.value && gestureOwner.value === 'resident-drag') {
          const touch = event.changedTouches[0];
          if (residentDragActivated.value && touch) {
            finishActivatedResidentDrag({ x: touch.x, y: touch.y });
          } else {
            interactionState.value = cancelResidentDrag(interactionState.value);
            dragPreviewOnUI.value = null;
            gestureSequenceFinalized.value = true;
            runOnJS(clearResidentDragPreview)();
            runOnJS(setResidentDragActiveFromGesture)(false);
          }
        } else if (!gestureSequenceFinalized.value && gestureOwner.value === 'camera-pan') {
          const touch = event.changedTouches[0];
          if (touch && !pointerMoved.value) runOnJS(handleMapTap)({ x: touch.x, y: touch.y });
          gestureSequenceFinalized.value = true;
        } else {
          gestureSequenceFinalized.value = true;
        }
        pointerStart.value = null;
        gestureOwner.value = endGestureOwner();
        residentDragActivated.value = false;
      })
      .onTouchesCancelled(() => cancelPointerSequence())
      .onStart((event) => {
        if (gestureOwner.value === 'resident-drag') {
          moveResidentDragAtPoint({ x: event.x, y: event.y }, true);
        }
      })
      .onChange((event) => {
        if (gestureOwner.value === 'camera-pan' && event.numberOfPointers === 1) {
          const start = pointerStart.value;
          if (start && Math.hypot(event.x - start.x, event.y - start.y) > 8) pointerMoved.value = true;
          cancelAnimation(focusTranslationX);
          cancelAnimation(focusTranslationY);
          const current = camera.value;
          const next = clampCameraOnUI({
            zoom: current.zoom,
            translation: {
              x: current.translation.x + event.changeX,
              y: current.translation.y + event.changeY,
            },
          }, mapBounds, viewport);
          camera.value = next;
          focusTranslationX.value = next.translation.x;
          focusTranslationY.value = next.translation.y;
        } else if (gestureOwner.value === 'resident-drag' && residentDragActivated.value) {
          moveResidentDragAtPoint({ x: event.x, y: event.y });
        }
      }),
    [mapBounds, camera, cancelPointerSequence, cancelResidentDragForPinch, clearResidentDragPreview, dragPreviewOnUI, focusTranslationX, focusTranslationY, gestureOwner, gestureSequenceFinalized, handleMapTap, interactionState, moveResidentDragAtPoint, pointerMoved, pointerStart, residentDragActivated, residentTargetsOnUI, selectResidentFromGesture, setResidentDragActiveFromGesture, finishActivatedResidentDrag, viewport],
  );
  const pinch = useMemo(
    () => Gesture.Pinch()
      .onStart((event) => {
        if (gestureOwner.value !== 'pinch') return;
        cancelAnimation(focusTranslationX);
        cancelAnimation(focusTranslationY);
        const current = camera.value;
        focusTranslationX.value = current.translation.x;
        focusTranslationY.value = current.translation.y;
        pinchStartCamera.value = current;
        pinchStartWorld.value = {
          x: (event.focalX - current.translation.x) / current.zoom,
          y: (event.focalY - current.translation.y) / current.zoom,
        };
      })
      .onUpdate((event) => {
        if (gestureOwner.value !== 'pinch') return;
        const start = pinchStartCamera.value;
        const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, start.zoom * event.scale));
        const next = clampCameraOnUI({
          zoom,
          translation: {
            x: event.focalX - pinchStartWorld.value.x * zoom,
            y: event.focalY - pinchStartWorld.value.y * zoom,
          },
        }, mapBounds, viewport);
        camera.value = next;
        focusTranslationX.value = next.translation.x;
        focusTranslationY.value = next.translation.y;
      }),
    [mapBounds, camera, focusTranslationX, focusTranslationY, gestureOwner, pinchStartCamera, pinchStartWorld, viewport],
  );
  const cameraGesture = useMemo(() => Gesture.Simultaneous(pan, pinch), [pan, pinch]);
  const onWorldLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setViewport((current) => current.width === width && current.height === height ? current : { width, height });
  }, []);

  const findButton = DEMO_RESIDENTS.length > 0 && (
    <Pressable accessibilityRole="button" accessibilityLabel="Find resident" onPress={openResidentSearch}
      disabled={!canSearchResidents} accessibilityState={{ disabled: !canSearchResidents }}
      style={({ pressed }) => [styles.tool, styles.find, !canSearchResidents && styles.searchButtonDisabled, pressed && styles.pressed]}>
      <TownIcon name="find" />
    </Pressable>
  );
  const indoors = activeSceneId === 'interior.shared-home';

  return (
    <View style={styles.screen} pointerEvents={homeTrip ? 'none' : 'auto'}>
      <View style={styles.worldWindow} onLayout={onWorldLayout}>
        <GestureDetector gesture={cameraGesture}>
          <View style={styles.worldTouchArea} accessibilityLabel={activeSceneId === 'interior.shared-home' ? 'Interactive shared home interior' : 'Interactive community preview'}>
            {loadedPackId === packId && viewport.width > 0 && viewport.height > 0 && (
              <CommunityMapRenderer
                key={`${packId}:${activeMap.id}`}
                map={activeMap}
                registry={registry}
                packId={packId}
                groups={activeSceneId === 'community' ? groups : undefined}
                visitRequest={visitRequest}
                homeTrip={homeTrip}
                onHomeTripComplete={completeHomeTrip}
                residents={renderResidents}
                camera={camera}
                viewport={viewport}
                simulationActive={simulationActive && !overview && !residentDragActive && !reduceMotion && !residentSearchVisible && !creditsVisible && !appearanceEditorVisible}
                reduceMotion={reduceMotion}
                initialResidentPositions={initialResidentPositions}
                residentDragPreview={residentDragPreview}
                residentPositionCommand={residentPositionCommand}
                residentSummonRequest={residentSummonRequest}
                onResidentPositionCommandApplied={onResidentPositionCommandApplied}
                onResidentSummonRequestApplied={onResidentSummonRequestApplied}
                onResidentPositionsChange={onResidentPositionsChange}
              />
            )}
          </View>
        </GestureDetector>
        {!indoors && <Lighting width={viewport.width} height={viewport.height}/>}
      </View>
      {isTown && overview && <DistrictMap viewport={viewport} width={mapBounds.width} height={mapBounds.height}
        onJump={(point, span) => { jump.current = { ...point, span }; setOverview(false); }} />}
      {evaluationFixture === 'empty' && (
        <View pointerEvents="none" style={styles.emptyCommunityNotice}>
          <Text accessibilityRole="header" style={styles.emptyCommunityTitle}>A quiet neighborhood</Text>
          <Text style={styles.emptyCommunityText}>No residents in this scene.</Text>
        </View>
      )}
      <SafeAreaView pointerEvents="box-none" style={styles.overlay}>
        <View pointerEvents="box-none" style={styles.topOverlay}>
          <View pointerEvents="box-none" style={styles.header}>
            {!menuOpen && <Button label="Back to spaces" icon="previous" onPress={leave}/>}
            {!menuOpen && (activeSceneId === 'community' ? (
              <Pressable accessibilityRole="button" accessibilityLabel={overview ? 'Zoom to plaza' : 'Show town overview'}
                onPress={() => setOverview(value => !value)}>
                {isTown ? <DistrictLabel index={district} overview={overview} /> :
                  <Text style={styles.title}>{overview ? 'Plaza +' : 'Map'}</Text>}
              </Pressable>
            ) : <Text style={styles.title}>Shared home</Text>)}
            {overview && !menuOpen && findButton}
            <View style={styles.headerActions}>
              {menuOpen && <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Switch asset pack. Current pack: ${packId}.`}
                onPress={() => { setMenuOpen(false); cycleAssetPack(); }}
                style={styles.demoPill}
              >
                <Text style={styles.demoLabel}>{packId === 'limezu' ? 'LimeZu' : packId === 'alternate' ? 'Alternate' : 'Basic'}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Credits and licenses"
                onPress={() => setCreditsVisible(true)}
                style={styles.creditsButton}
              >
                <TownIcon name="info" color={palette.text}/>
              </Pressable>
              </>}
              <Pressable accessibilityRole="button" accessibilityLabel="Artwork and credits" accessibilityState={{ expanded: menuOpen }}
                onPress={() => setMenuOpen(!menuOpen)} style={styles.demoPill}>
                {menuOpen ? <TownIcon name="close" color={palette.text}/> : <Text style={styles.menuText}>•••</Text>}
              </Pressable>
            </View>
          </View>
          {assetPackLoadError && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.assetPackLoadError}>
              {assetPackLoadError}
            </Text>
          )}
        </View>
        {!overview && !residentDragActive && sceneResidents.length > 0 && (
          <View pointerEvents="box-none" style={styles.rail}>
            {findButton}
            <Pressable accessibilityRole="button" accessibilityLabel="Style resident" onPress={openAppearanceEditor}
              disabled={!canSearchResidents} accessibilityState={{ disabled: !canSearchResidents }}
              style={({ pressed }) => [styles.tool, styles.styleTool, !canSearchResidents && styles.searchButtonDisabled, pressed && styles.pressed]}>
              <TownIcon name="outfit" />
            </Pressable>
            {(indoors || canVisitSharedHome) && (
              <Pressable accessibilityRole="button" accessibilityLabel={indoors ? 'Return to the community' : 'Visit shared home'}
                disabled={homeButtonDisabled} accessibilityState={{ disabled: homeButtonDisabled }}
                onPress={() => indoors ? returnToCommunity() : enterSharedHome()}
                style={({ pressed }) => [styles.tool, homeButtonDisabled && styles.searchButtonDisabled, pressed && styles.pressed]}>
                <TownIcon name={indoors ? 'outside' : 'home'} />
              </Pressable>
            )}
          </View>
        )}
      </SafeAreaView>

      <Modal
        visible={appearanceEditorVisible}
        presentationStyle="fullScreen"
        statusBarTranslucent
        navigationBarTranslucent
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={cancelAppearanceEditor}
      >
        <View onTouchStart={() => playTap()} style={[styles.stylePage, { paddingTop: insets.top }]} accessibilityViewIsModal>
          {activeManifest && draftAppearance && editingResident && (
            <AppearanceEditor
              residentLabel={editingResident.serviceName + ' · ' + editingResident.accountLabel}
              manifest={activeManifest}
              appearance={draftAppearance}
              resetAppearance={appearanceResetBaseline}
              reduceMotion={reduceMotion}
              paused={!simulationActive}
              onDraftChange={(appearance) => setDraftAppearance(appearance)}
              onConfirm={confirmAppearance}
              onCancel={cancelAppearanceEditor}
            />
          )}
          <View style={{ height: insets.bottom, backgroundColor: palette.canvas }} />
        </View>
      </Modal>

      <Modal
        visible={residentSearchVisible}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={closeResidentSearch}
      >
        <KeyboardAvoidingView style={styles.searchKeyboardAvoider} behavior="padding">
        <View onTouchStart={() => playTap()} style={styles.searchModal} accessibilityViewIsModal>
          <Pressable
            accessible={false}
            disabled={summonPending}
            onPress={closeResidentSearch}
            style={styles.modalScrim}
          />
          <View style={styles.searchCard}>
            <View style={styles.searchHeading}>
              <View style={styles.searchHeadingText}>
                <Text style={styles.searchTitle}>Accounts</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close resident search"
                accessibilityState={{ disabled: summonPending }}
                disabled={summonPending}
                onPress={closeResidentSearch}
                style={[styles.searchCloseButton, summonPending && styles.searchButtonDisabled]}
              >
                <Text style={styles.searchCloseText}>×</Text>
              </Pressable>
            </View>
            <View style={styles.searchInputRow}>
              <TextInput
                accessibilityLabel="Search by service or account label"
                accessibilityHint="Type part of a name."
                autoFocus
                autoCapitalize="none"
                autoCorrect={false}
                editable={!summonPending}
                onChangeText={(query) => {
                  setResidentSearchQuery(query);
                  setSummonMessage(null);
                }}
                placeholder="Search accounts"
                placeholderTextColor={palette.textPlaceholder}
                returnKeyType="search"
                style={styles.searchInput}
                value={residentSearchQuery}
              />
              {residentSearchQuery.length > 0 && <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear resident search"
                accessibilityState={{ disabled: residentSearchQuery.length === 0 || summonPending }}
                disabled={residentSearchQuery.length === 0 || summonPending}
                onPress={() => {
                  setResidentSearchQuery('');
                  setSummonMessage(null);
                }}
                style={[styles.clearSearchButton, (residentSearchQuery.length === 0 || summonPending) && styles.searchButtonDisabled]}
              >
                <TownIcon name="close" color={palette.textSecondary}/>
              </Pressable>}
            </View>
            <FlatList style={styles.searchResults} keyboardShouldPersistTaps="handled" initialNumToRender={7}
              windowSize={3} data={residentSearchResults} keyExtractor={item => item.id}
              ListHeaderComponent={summonMessage ? <Text accessibilityLiveRegion="polite" style={styles.summonMessage}>{summonMessage}</Text> : undefined}
              ListEmptyComponent={<Text accessibilityLiveRegion="polite" style={styles.searchEmptyState}>No matches</Text>}
              renderItem={({ item: resident }) => {
                const selected = selectedResidentId === resident.id;
                return (
                  <View key={resident.id} style={styles.resultRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${resident.serviceName}, ${resident.accountLabel}. Summon this resident in the Central plaza.`}
                    accessibilityState={{ selected, disabled: summonPending }}
                    disabled={summonPending}
                    onPress={() => summonResident(resident.id)}
                    style={[styles.searchResult, selected && styles.searchResultSelected, summonPending && styles.searchButtonDisabled]}
                  >
                    {portrait(resident.id)}
                    <View style={styles.selectionCopy}>
                      <Text style={styles.searchResultService}>{resident.serviceName}</Text>
                      <Text style={styles.searchResultAccount}>{resident.accountLabel}</Text>
                    </View>
                  </Pressable>
                  </View>
                );
              }} />
            {summonPending && (
              <Text accessibilityLiveRegion="polite" style={styles.summonPending}>
                Summoning…
              </Text>
            )}
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
      <CreditsModal visible={creditsVisible} reduceMotion={reduceMotion} onClose={() => setCreditsVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.canvas },
  overlay: { ...StyleSheet.absoluteFill, flex: 1 },
  topOverlay: { paddingTop: 4, paddingHorizontal: spacing.md },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  assetPackLoadError: { marginTop: spacing.xs, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radii.control, color: palette.text, backgroundColor: palette.surface, fontSize: 13, lineHeight: 19 },
  rail: { alignSelf: 'flex-end', marginRight: 12, marginTop: 'auto', marginBottom: '18%', gap: 8 },
  tool: { width: 52, height: 54, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderBottomWidth: 5, borderColor: palette.canvas, borderRadius: 18, backgroundColor: palette.badge },
  pressed: { transform: [{ translateY: 2 }, { scale: 0.96 }] },
  find: { backgroundColor: palette.mint },
  styleTool: { backgroundColor: palette.accentText },
  selectionCopy: { flex: 1 },
  searchButtonDisabled: { opacity: 0.45 },
  title: { color: palette.canvas, fontSize: 20, fontWeight: '900', letterSpacing: -0.6, paddingHorizontal: 16, paddingVertical: 9, overflow: 'hidden', borderRadius: 16, backgroundColor: palette.badge },
  menuText: { color: palette.text, fontWeight: '900', fontSize: 16, letterSpacing: 1 },
  demoPill: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: 'rgba(89,114,111,0.8)', borderRadius: radii.pill, backgroundColor: palette.surface },
  demoLabel: { color: palette.textSecondary, fontSize: 14, fontWeight: '700' },
  creditsButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: 'rgba(89,114,111,0.8)', borderRadius: radii.pill, backgroundColor: palette.surface },
  creditsButtonText: { color: palette.text, fontSize: 14, fontWeight: '700' },
  worldWindow: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: palette.canvas },
  worldTouchArea: { flex: 1, overflow: 'hidden' },
  emptyCommunityNotice: { position: 'absolute', top: '46%', left: 24, right: 24, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderRadius: radii.control, backgroundColor: palette.surface },
  emptyCommunityTitle: { color: palette.text, fontSize: 15, fontWeight: '700' },
  emptyCommunityText: { marginTop: 4, color: palette.textSubtle, fontSize: 12, textAlign: 'center' },
  stylePage: { flex: 1, backgroundColor: '#C6E9DF' },
  searchKeyboardAvoider: { flex: 1 },
  searchModal: { flex: 1, justifyContent: 'center', padding: 10 },
  searchCard: { width: '100%', maxWidth: 520, maxHeight: '92%', alignSelf: 'center', padding: 16, borderRadius: radii.card, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  searchHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  searchHeadingText: { flex: 1, gap: 4 },
  searchTitle: { color: palette.text, fontSize: 23, fontWeight: '700' },
  searchCloseButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, borderRadius: radii.control, backgroundColor: palette.surfacePressed },
  searchCloseText: { color: palette.text, fontSize: 23, fontWeight: '700' },
  searchInput: { flex: 1, minHeight: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: palette.border, borderRadius: radii.control, color: palette.text, backgroundColor: '#FFF', fontSize: 15 },
  searchInputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  clearSearchButton: { minWidth: 56, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.border, borderRadius: radii.control },
  clearSearchText: { color: palette.textSecondary, fontSize: 12, fontWeight: '700' },
  searchResults: { marginTop: 12, maxHeight: 410, flexShrink: 1 },
  searchEmptyState: { paddingVertical: 14, color: palette.textMuted, fontSize: 13, lineHeight: 19 },
  resultRow: { borderBottomWidth: 1, borderColor: palette.surfacePressed, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 3 },
  searchResult: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingHorizontal: 6, paddingVertical: 6, borderLeftWidth: 2, borderColor: 'transparent' },
  searchResultSelected: { borderColor: palette.selected, backgroundColor: palette.selectedSurface },
  searchResultService: { color: palette.text, fontSize: 14, fontWeight: '700' },
  searchResultAccount: { marginTop: 3, color: palette.textMuted, fontSize: 12 },
  summonMessage: { marginBottom: 10, color: palette.warning, fontSize: 13, fontWeight: '700' },
  summonPending: { marginTop: 10, color: palette.textMuted, fontSize: 12 },
  modalScrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8, 14, 18, 0.62)' },
});
