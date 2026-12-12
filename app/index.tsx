import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, useWindowDimensions, View, Text, TextInput, ScrollView, StyleSheet, Pressable, Modal, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import communityMapJson from '../assets/maps/community.json';
import premiumCommunityMapJson from '../assets/maps/premium-community.json';
import sharedHomeMapJson from '../assets/maps/interiors/shared-home.json';
import { AssetRegistry } from '../src/assets/registry';
import { alternateAssetProvider, limezuAssetProvider, placeholderAssetProvider } from '../src/assets/providers/builtInAssetProviders';
import type { Appearance } from '../src/contracts/appearance';
import type { AssetManifest, AssetProvider } from '../src/assets/types';
import { AppearanceEditor } from '../src/features/customization/AppearanceEditor';
import { updateAppearanceForResident } from '../src/features/customization/appearanceState';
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
import { centerOnWorldPoint, clampCamera, screenToWorld } from '../src/engine/camera/geometry';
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
const MIN_ZOOM = 2.5;
// 320×640 map pixels at 4 screen-layout-pixels/map-pixel = 1280×2560.
// That spans about 3.2× a 400px-wide by 3× an 850px-tall phone viewport.
const INITIAL_ZOOM = 4;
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
const DEMO_RESIDENTS: readonly ResidentDisplayData[] = [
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

export default function CommunityPreview() {
  const { width: windowWidth } = useWindowDimensions();
  const [packId, setPackId] = useState<AssetPackId>(limezuAssetProvider ? 'limezu' : 'placeholder');
  const [activeSceneId, setActiveSceneId] = useState<'community' | 'interior.shared-home'>('community');
  const [homeResidentId, setHomeResidentId] = useState<ResidentId | null>(null);
  const [homeReturnSpawnId, setHomeReturnSpawnId] = useState('north-home-return');
  const [initialResidentPositions, setInitialResidentPositions] = useState<ReadonlyMap<ResidentId, Vector2>>(
    () => new Map(),
  );
  const [creditsVisible, setCreditsVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [loadedPackId, setLoadedPackId] = useState<AssetPackId | null>(null);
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
  const [activeManifest, setActiveManifest] = useState<AssetManifest | null>(null);
  const [appearanceEditorVisible, setAppearanceEditorVisible] = useState(false);
  const [editingResidentId, setEditingResidentId] = useState<ResidentId | null>(null);
  const [draftAppearance, setDraftAppearance] = useState<Appearance | null>(null);
  const residentPositionsRef = useRef(new Map(
    DEMO_RESIDENTS.map((resident) => [resident.id, resident.position] as const),
  ));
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
    () => searchResidents(searchableResidents, residentSearchQuery),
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
    return definition?.id.startsWith('character.body.')
      ? residentHitBoundsForAsset(definition, 1)
      : null;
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
    positions.forEach(({ id, position }) => current.set(id, position));
    residentPositionsRef.current = current;
    residentTargetsOnUI.value = residentHitBounds
      ? positions.map(({ id, position }) => ({ id, position, hitBounds: residentHitBounds }))
      : [];
  }, [residentHitBounds, residentTargetsOnUI]);
  const sceneResidents = useMemo(
    () => activeSceneId === 'interior.shared-home'
      ? DEMO_RESIDENTS.filter((resident) => resident.id === homeResidentId)
      : DEMO_RESIDENTS,
    [activeSceneId, homeResidentId],
  );
  const renderResidents = useMemo(
    () => sceneResidents.map((resident) => {
      const appearance = appearanceEditorVisible && resident.id === editingResidentId && draftAppearance
        ? draftAppearance
        : residentAppearances.get(resident.id) ?? (packId === 'limezu' ? PREMIUM_DEFAULT_APPEARANCE : DEFAULT_APPEARANCE);
      const position = residentPositionsRef.current.get(resident.id)
        ?? initialResidentPositions.get(resident.id)
        ?? resident.position;
      return projectResidentForRenderer({ ...resident, position }, appearance, resident.id === selectedResidentId);
    }),
    [appearanceEditorVisible, draftAppearance, editingResidentId, initialResidentPositions, packId, residentAppearances, sceneResidents, selectedResidentId],
  );
  const mapWidth = activeMap.bounds.width;
  const mapHeight = activeMap.bounds.height;
  const selectedResident = DEMO_RESIDENTS.find((resident) => resident.id === selectedResidentId);
  const canSearchResidents = isResidentSearchAvailable({
    packReady: loadedPackId === packId,
    viewport,
    appearanceEditorVisible,
    residentDragActive,
    summonPending,
    commandPending: pendingResidentCommandRef.current !== null,
  });
  const canCustomizeSelectedResident = selectedResident !== undefined
    && activeManifest !== null
    && loadedPackId === packId;
  const canVisitSharedHome = packId === 'limezu' && loadedPackId === packId;
  const homeButtonDisabled = activeSceneId === 'interior.shared-home' ? !homeResidentId : !canVisitSharedHome;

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
    if (!provider) return () => { active = false; };
    void registry.selectProvider(provider).then(() => {
      if (active) {
        setActiveManifest(registry.getActiveManifest());
        setLoadedPackId(packId);
      }
    });
    return () => {
      active = false;
    };
  }, [packId, provider, registry]);

  useEffect(() => {
    if (!selectedResidentId || lastAnnouncedResidentIdRef.current === selectedResidentId) return;
    const resident = DEMO_RESIDENTS.find((candidate) => candidate.id === selectedResidentId);
    if (!resident) return;
    lastAnnouncedResidentIdRef.current = selectedResidentId;
    AccessibilityInfo.announceForAccessibility(`${resident.serviceName} selected`);
  }, [selectedResidentId]);

  useEffect(() => {
    if (viewport.width <= 0 || viewport.height <= 0) return;
    const spawn = activeSceneId === 'interior.shared-home'
      ? sceneSpawnPoint(activeMap, 'front-door')
      : activeMap.id === 'premium-community'
        ? sceneSpawnPoint(activeMap, 'plaza-center')
        : undefined;
    const centered = centerOnWorldPoint(
      spawn ?? communitySpawnPoint(activeMap),
      { zoom: INITIAL_ZOOM, translation: { x: 0, y: 0 } },
      viewport,
    );
    const bounded = clampCamera(centered, activeMap.bounds, viewport);
    camera.value = bounded;
    pinchStartCamera.value = bounded;
    focusTranslationX.value = bounded.translation.x;
    focusTranslationY.value = bounded.translation.y;
  }, [activeMap, activeSceneId, camera, focusTranslationX, focusTranslationY, pinchStartCamera, viewport]);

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

    const target = clampCamera(
      centerOnWorldPoint(
        appliedPosition
          ?? residentPositionsRef.current.get(residentId)
          ?? initialResidentPositions.get(residentId)
          ?? resident.position,
        camera.value,
        viewport,
      ),
      activeMap.bounds,
      viewport,
    );
    cancelAnimation(focusTranslationX);
    cancelAnimation(focusTranslationY);
    focusTranslationX.value = reduceMotion
      ? target.translation.x
      : withTiming(target.translation.x, { duration: FOCUS_DURATION_MS });
    focusTranslationY.value = reduceMotion
      ? target.translation.y
      : withTiming(target.translation.y, { duration: FOCUS_DURATION_MS });
    selectResident(residentId);
  }, [activeMap, activeSceneId, camera, focusTranslationX, focusTranslationY, homeResidentId, initialResidentPositions, packId, reduceMotion, selectResident, viewport]);

  const enterSharedHome = useCallback((
    residentId = selectedResidentId ?? DEMO_RESIDENTS[0]!.id,
    returnSpawnId = 'north-home-return',
  ) => {
    const resident = DEMO_RESIDENTS.find((candidate) => candidate.id === residentId);
    const spawn = sceneSpawnPoint(SHARED_HOME_MAP, 'front-door');
    if (!resident || !spawn) return;
    const positions = new Map(residentPositionsRef.current);
    positions.set(residentId, spawn);
    residentPositionsRef.current = positions;
    setInitialResidentPositions(positions);
    setHomeResidentId(residentId);
    setHomeReturnSpawnId(returnSpawnId);
    setActiveSceneId('interior.shared-home');
    setSelectedResidentId(residentId);
  }, [selectedResidentId]);

  const returnToCommunity = useCallback((spawnId = homeReturnSpawnId) => {
    const communityMap = packId === 'limezu' ? PREMIUM_COMMUNITY_MAP : COMMUNITY_MAP;
    const residentId = homeResidentId;
    const spawn = sceneSpawnPoint(communityMap, spawnId) ?? communitySpawnPoint(communityMap);
    const positions = new Map(residentPositionsRef.current);
    if (residentId) positions.set(residentId, spawn);
    residentPositionsRef.current = positions;
    setInitialResidentPositions(positions);
    setHomeResidentId(null);
    setActiveSceneId('community');
    setHomeReturnSpawnId('north-home-return');
  }, [homeResidentId, homeReturnSpawnId, packId]);

  const handleMapTap = useCallback((screenPoint: Vector2) => {
    const worldPoint = screenToWorld(screenPoint, camera.value);
    const entrance = sceneEntranceAtPoint(activeMap, worldPoint);
    const destination = entrance && sceneDestinationForEntrance(entrance);
    if (!destination) return;
    if (destination.sceneId === 'interior.shared-home') {
      const returnSpawnId = entrance?.properties.returnSpawnId;
      enterSharedHome(undefined, typeof returnSpawnId === 'string' ? returnSpawnId : 'north-home-return');
    } else if (activeSceneId === 'interior.shared-home' && destination.sceneId === 'premium-community') {
      returnToCommunity(homeReturnSpawnId || destination.spawnId);
    }
  }, [activeMap, activeSceneId, camera, enterSharedHome, returnToCommunity]);

  const cycleAssetPack = useCallback(() => {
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
    focusResident(readiness.ready.id, readiness.ready.position);
    setResidentToFocusAfterSummon(readiness.pending);
  }, [focusResident, residentToFocusAfterSummon, viewport.height, viewport.width]);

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
    setSummonMessage('Moving resident to the Central plaza…');
  }, [activeSceneId, homeResidentId, homeReturnSpawnId, nextResidentCommandId, packId, summonPending]);

  const cancelAppearanceEditor = useCallback(() => {
    setAppearanceEditorVisible(false);
    setEditingResidentId(null);
    setDraftAppearance(null);
  }, []);

  const openAppearanceEditor = useCallback(() => {
    if (!selectedResidentId || !activeManifest || loadedPackId !== packId) return;
    const appearance = residentAppearances.get(selectedResidentId)
      ?? (packId === 'limezu' ? PREMIUM_DEFAULT_APPEARANCE : DEFAULT_APPEARANCE);
    setEditingResidentId(selectedResidentId);
    setDraftAppearance(appearance);
    setAppearanceEditorVisible(true);
  }, [activeManifest, loadedPackId, packId, residentAppearances, selectedResidentId]);

  const confirmAppearance = useCallback(() => {
    if (!editingResidentId || !draftAppearance) return;
    setResidentAppearances((current) => updateAppearanceForResident(current, editingResidentId, draftAppearance));
    cancelAppearanceEditor();
  }, [cancelAppearanceEditor, draftAppearance, editingResidentId]);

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
          }, activeMap.bounds, viewport);
          camera.value = next;
          focusTranslationX.value = next.translation.x;
          focusTranslationY.value = next.translation.y;
        } else if (gestureOwner.value === 'resident-drag' && residentDragActivated.value) {
          moveResidentDragAtPoint({ x: event.x, y: event.y });
        }
      }),
    [activeMap, camera, cancelPointerSequence, cancelResidentDragForPinch, clearResidentDragPreview, dragPreviewOnUI, focusTranslationX, focusTranslationY, gestureOwner, gestureSequenceFinalized, handleMapTap, interactionState, moveResidentDragAtPoint, pointerMoved, pointerStart, residentDragActivated, residentTargetsOnUI, selectResidentFromGesture, setResidentDragActiveFromGesture, finishActivatedResidentDrag, viewport],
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
        }, activeMap.bounds, viewport);
        camera.value = next;
        focusTranslationX.value = next.translation.x;
        focusTranslationY.value = next.translation.y;
      }),
    [activeMap, camera, focusTranslationX, focusTranslationY, gestureOwner, pinchStartCamera, pinchStartWorld, viewport],
  );
  const cameraGesture = useMemo(() => Gesture.Simultaneous(pan, pinch), [pan, pinch]);
  const cameraStyle = useAnimatedStyle(() => ({
    transformOrigin: 'top left',
    transform: [
      { translateX: camera.value.translation.x },
      { translateY: camera.value.translation.y },
      { scale: camera.value.zoom },
    ],
  }));

  const onWorldLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setViewport((current) => current.width === width && current.height === height ? current : { width, height });
  }, []);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>HARPOC · COMMUNITY</Text>
          <Text style={styles.title}>Your digital neighborhood</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Switch asset pack. Current pack: ${packId}.`}
            onPress={cycleAssetPack}
            style={styles.demoPill}
          >
            <Text style={styles.demoLabel}>{packId === 'limezu' ? 'LIMEZU' : packId.toUpperCase()} · DEMO</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Credits and licenses"
            onPress={() => setCreditsVisible(true)}
            style={styles.creditsButton}
          >
            <Text style={styles.creditsButtonText}>Credits</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.residentShortcuts}>
        <View style={styles.shortcutRow}>
          {DEMO_RESIDENTS.map((resident) => {
            const selected = selectedResidentId === resident.id;
            return (
              <Pressable
                key={resident.id}
                accessibilityRole="button"
                accessibilityLabel={`Focus ${resident.serviceName} resident in the community`}
                accessibilityState={{ selected }}
                onPress={() => focusResident(resident.id)}
                style={[styles.focusPill, selected && styles.focusPillActive]}
              >
                <Text style={[styles.focusLabel, selected && styles.focusLabelActive]} numberOfLines={1}>
                  {resident.serviceName}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.selectionActions}>
          <Text style={styles.selectedResidentText}>
            {selectedResident ? `Selected · ${selectedResident.serviceName}` : 'Select a resident'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search fictional residents"
            accessibilityState={{ disabled: !canSearchResidents }}
            disabled={!canSearchResidents}
            onPress={openResidentSearch}
            style={[styles.searchButton, !canSearchResidents && styles.searchButtonDisabled]}
          >
            <Text style={styles.searchButtonText}>Search</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={selectedResident
              ? `Customize ${selectedResident.serviceName} resident appearance`
              : 'Customize resident appearance'}
            accessibilityState={{ disabled: !canCustomizeSelectedResident }}
            disabled={!canCustomizeSelectedResident}
            onPress={openAppearanceEditor}
            style={[styles.customizeButton, !canCustomizeSelectedResident && styles.customizeButtonDisabled]}
          >
            <Text style={styles.customizeButtonText}>Customize</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={activeSceneId === 'interior.shared-home'
              ? 'Return to the community'
              : canVisitSharedHome ? 'Visit the shared home' : 'Visit the shared home, premium pack required'}
            disabled={homeButtonDisabled}
            onPress={() => activeSceneId === 'interior.shared-home' ? returnToCommunity() : enterSharedHome()}
            style={[styles.sceneButton, homeButtonDisabled && styles.sceneButtonDisabled]}
          >
            <Text style={styles.sceneButtonText}>{activeSceneId === 'interior.shared-home' ? 'Outside' : 'Home'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.worldWindow, { marginHorizontal: Math.max(12, (windowWidth - 600) / 2) }]} onLayout={onWorldLayout}>
        <GestureDetector gesture={cameraGesture}>
          <View style={styles.worldTouchArea} accessibilityLabel={activeSceneId === 'interior.shared-home' ? 'Interactive shared home interior' : 'Interactive community preview'}>
            <Animated.View
              style={[
                styles.mapSurface,
                { width: mapWidth, height: mapHeight },
                cameraStyle,
              ]}
            >
              {loadedPackId === packId && viewport.width > 0 && viewport.height > 0 && (
                <CommunityMapRenderer
                  key={`${packId}:${activeMap.id}`}
                  map={activeMap}
                  registry={registry}
                  packId={packId}
                  residents={renderResidents}
                  camera={camera}
                  viewport={viewport}
                  simulationActive={simulationActive && !residentDragActive && !reduceMotion}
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
            </Animated.View>
          </View>
        </GestureDetector>
        <View pointerEvents="none" style={styles.mapHint}>
          <Text style={styles.mapHintText}>{activeSceneId === 'interior.shared-home'
            ? 'Tap the doorway or Outside to return · drag to explore · pinch to zoom'
            : canVisitSharedHome
              ? 'Tap a doorway or Home to visit · tap a name to focus · pinch to zoom'
              : packId === 'limezu'
                ? 'Loading the Premium pack to visit the furnished home · tap a name to focus · pinch to zoom'
                : limezuAssetProvider
                  ? 'Switch to the Premium pack to visit the furnished home · tap a name to focus · pinch to zoom'
                  : 'Furnished home unavailable without local Premium assets · tap a name to focus · pinch to zoom'}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.footerDot} />
        <Text style={styles.footerText}>Prototype only. Real credential storage is disabled.</Text>
      </View>

      <Modal
        visible={appearanceEditorVisible}
        transparent
        animationType={reduceMotion ? 'none' : 'slide'}
        onRequestClose={cancelAppearanceEditor}
      >
        <View style={styles.customizationModal} accessibilityViewIsModal>
          <Pressable
            accessible={false}
            onPress={cancelAppearanceEditor}
            style={styles.modalScrim}
          />
          {activeManifest && draftAppearance && (
            <AppearanceEditor
              manifest={activeManifest}
              appearance={draftAppearance}
              reduceMotion={reduceMotion}
              paused={!simulationActive}
              onDraftChange={(appearance) => setDraftAppearance(appearance)}
              onConfirm={confirmAppearance}
              onCancel={cancelAppearanceEditor}
            />
          )}
        </View>
      </Modal>

      <Modal
        visible={residentSearchVisible}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={closeResidentSearch}
      >
        <View style={styles.searchModal} accessibilityViewIsModal>
          <Pressable
            accessible={false}
            disabled={summonPending}
            onPress={closeResidentSearch}
            style={styles.modalScrim}
          />
          <View style={styles.searchCard}>
            <View style={styles.searchHeading}>
              <View style={styles.searchHeadingText}>
                <Text style={styles.searchTitle}>Find a resident</Text>
                <Text style={styles.searchDescription}>Search fictional service and account labels.</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close resident search"
                accessibilityState={{ disabled: summonPending }}
                disabled={summonPending}
                onPress={closeResidentSearch}
                style={[styles.searchCloseButton, summonPending && styles.searchButtonDisabled]}
              >
                <Text style={styles.searchCloseText}>Close</Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Search fictional residents by service or account label"
              accessibilityHint="Results are limited to fictional residents in this demo."
              autoCapitalize="none"
              autoCorrect={false}
              editable={!summonPending}
              onChangeText={(query) => {
                setResidentSearchQuery(query);
                setSummonMessage(null);
              }}
              placeholder="Service or account label"
              placeholderTextColor="#92A39F"
              returnKeyType="search"
              style={styles.searchInput}
              value={residentSearchQuery}
            />
            <Text style={styles.searchResultsTitle}>Results</Text>
            <ScrollView style={styles.searchResults} keyboardShouldPersistTaps="handled">
              {summonMessage && (
                <Text accessibilityLiveRegion="polite" style={styles.summonMessage}>
                  {summonMessage}
                </Text>
              )}
              {residentSearchQuery.trim().length === 0 ? (
                <Text style={styles.searchEmptyState}>Type a service or account label to search.</Text>
              ) : residentSearchResults.length === 0 ? (
                <Text accessibilityLiveRegion="polite" style={styles.searchEmptyState}>
                  No fictional residents match that search.
                </Text>
              ) : residentSearchResults.map((resident) => {
                const selected = selectedResidentId === resident.id;
                return (
                  <Pressable
                    key={resident.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${resident.serviceName}, ${resident.accountLabel}. Summon this resident in the Central plaza.`}
                    accessibilityState={{ selected, disabled: summonPending }}
                    disabled={summonPending}
                    onPress={() => summonResident(resident.id)}
                    style={[styles.searchResult, selected && styles.searchResultSelected, summonPending && styles.searchButtonDisabled]}
                  >
                    <Text style={styles.searchResultService}>{resident.serviceName}</Text>
                    <Text style={styles.searchResultAccount}>{resident.accountLabel}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {summonPending && (
              <Text accessibilityLiveRegion="polite" style={styles.summonPending}>
                Moving resident. Please wait.
              </Text>
            )}
          </View>
        </View>
      </Modal>
      <CreditsModal visible={creditsVisible} reduceMotion={reduceMotion} onClose={() => setCreditsVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#111923' },
  header: { paddingHorizontal: 22, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  residentShortcuts: { paddingHorizontal: 16, paddingBottom: 10, gap: 5 },
  shortcutRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  selectionActions: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  selectedResidentText: { flex: 1, color: '#AFC3BA', fontSize: 10, fontWeight: '600' },
  searchButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: '#8ECDB5', borderRadius: 16 },
  searchButtonDisabled: { opacity: 0.45 },
  searchButtonText: { color: '#D7E9E1', fontSize: 11, fontWeight: '800' },
  customizeButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#DCA95D' },
  customizeButtonDisabled: { opacity: 0.45 },
  customizeButtonText: { color: '#1D2727', fontSize: 11, fontWeight: '800' },
  focusPill: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: '#59726F', borderRadius: 16, paddingHorizontal: 8, paddingVertical: 7 },
  focusPillActive: { borderColor: '#E5B96F', backgroundColor: 'rgba(229,185,111,0.12)' },
  focusLabel: { color: '#C8D4CF', fontSize: 10, fontWeight: '700' },
  focusLabelActive: { color: '#F1C87D' },
  eyebrow: { color: '#8ECDB5', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: '#F3F0E8', fontSize: 23, fontWeight: '700', marginTop: 5 },
  demoPill: { borderWidth: 1, borderColor: '#E5B96F', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7 },
  demoLabel: { color: '#F1C87D', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  creditsButton: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: '#59726F', borderRadius: 16 },
  creditsButtonText: { color: '#D7E9E1', fontSize: 10, fontWeight: '700' },
  sceneButton: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: '#8ECDB5', borderRadius: 14 },
  sceneButtonDisabled: { opacity: 0.55 },
  sceneButtonText: { color: '#D7E9E1', fontSize: 10, fontWeight: '700' },
  worldWindow: { flex: 1, marginBottom: 12, overflow: 'hidden', borderRadius: 18, backgroundColor: '#618B63' },
  worldTouchArea: { flex: 1, overflow: 'hidden' },
  mapSurface: { position: 'absolute', top: 0, left: 0 },
  mapHint: { position: 'absolute', left: 14, right: 14, bottom: 14, alignItems: 'center' },
  mapHintText: { color: '#15201A', backgroundColor: 'rgba(242,234,212,0.92)', overflow: 'hidden', borderRadius: 16, paddingHorizontal: 13, paddingVertical: 8, fontSize: 12, fontWeight: '700' },
  footer: { minHeight: 48, paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 9 },
  footerDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5B96F' },
  footerText: { color: '#BCC7C4', fontSize: 12 },
  customizationModal: { flex: 1, justifyContent: 'flex-end' },
  searchModal: { flex: 1, justifyContent: 'center', padding: 20 },
  searchCard: { width: '100%', maxWidth: 520, maxHeight: '85%', alignSelf: 'center', padding: 20, borderRadius: 20, backgroundColor: '#18242B', borderWidth: 1, borderColor: '#59726F' },
  searchHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  searchHeadingText: { flex: 1, gap: 4 },
  searchTitle: { color: '#F3F0E8', fontSize: 20, fontWeight: '700' },
  searchDescription: { color: '#AFC3BA', fontSize: 12 },
  searchCloseButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#29383D' },
  searchCloseText: { color: '#F3F0E8', fontSize: 12, fontWeight: '700' },
  searchInput: { minHeight: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: '#59726F', borderRadius: 14, color: '#F3F0E8', backgroundColor: '#111923', fontSize: 15 },
  searchResultsTitle: { marginTop: 18, marginBottom: 8, color: '#8ECDB5', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  searchResults: { maxHeight: 280, flexGrow: 0 },
  searchEmptyState: { paddingVertical: 14, color: '#AFC3BA', fontSize: 13, lineHeight: 19 },
  searchResult: { minHeight: 52, justifyContent: 'center', marginBottom: 8, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: '#425955', borderRadius: 14, backgroundColor: '#202F34' },
  searchResultSelected: { borderColor: '#E5B96F', backgroundColor: 'rgba(229,185,111,0.12)' },
  searchResultService: { color: '#F3F0E8', fontSize: 14, fontWeight: '700' },
  searchResultAccount: { marginTop: 3, color: '#AFC3BA', fontSize: 12 },
  summonMessage: { marginBottom: 10, color: '#F1C87D', fontSize: 13, fontWeight: '700' },
  summonPending: { marginTop: 10, color: '#AFC3BA', fontSize: 12 },
  modalScrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8, 14, 18, 0.62)' },
});
