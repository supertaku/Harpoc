import { GamePress as Pressable } from './Sakuga';
import { useState, useEffect, useContext, useRef } from 'react';
import { View, Text, Modal } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Alert } from './Ask';
import { type Friend, type Space, templates, markers, newLook } from './model';
import { Sheet } from './Sheet';
import { Badge, Button, Field, ui, honey, mint, ink, Still, Wide } from './kit';
import { appearance, pack, Scene, Sprite } from './Art';
import { isIndoor } from './indoor';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import type { Appearance } from '../../contracts/appearance';
import {
  badgeCategories,
  badgeCategory,
  categoryMarks,
  chooseBadgeImage,
  saveBadgeImage,
  discardBadgeImage,
  isBadgeImage,
  marks,
  savedImages,
  moveSavedImage,
  removeSavedImage,
  type BadgeCategory,
  type BadgeImageDraft,
} from './badgeLibrary';
import { BadgeCropDialog } from './BadgeCropDialog';

// Little previews arrive one by one after the panel has opened. Drawing them all at once
// made the whole town behind blink.
function InTurn({ turn, children }: { turn: number; children: React.ReactNode }) {
  const still = useContext(Still);
  const [here, arrive] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => arrive(true), 380 + turn * 55);
    return () => clearTimeout(timer);
  }, [turn]);
  return here ? <Animated.View style={{ flex: 1 }} entering={still ? undefined : FadeIn.duration(180)}>{children}</Animated.View> : null;
}

export function SpaceGrid({
  list,
  selected,
  choose,
}: {
  list: Space[];
  selected: number;
  choose: (index: number) => void;
}) {
  const [width, resize] = useState(0);
  const side = Math.max(1, (width - 18) / 3);
  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
      onLayout={(e) => resize(Math.floor(e.nativeEvent.layout.width))}
    >
      {width > 0 &&
        list.map(({ name, theme }, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: i === selected }}
            onPress={() => choose(i)}
            style={{
              width: side,
              borderRadius: 14,
              borderColor: i === selected ? ink : '#DCC8A7',
              borderWidth: 2,
              backgroundColor: i === selected ? honey : '#FFFDF4',
              overflow: 'hidden',
            }}
          >
            <View pointerEvents="none" style={{ height: side * 0.76, overflow: 'hidden' }}>
              {/* Rooms are shown wall to wall, without the dark edge around them. */}
              <View style={isIndoor(theme) ? { height: side * 1.1, marginTop: side * -0.225 } : { height: side * 0.76 }}>
                <InTurn turn={i}>
                  <Scene width={side - 4} height={side * (isIndoor(theme) ? 1.1 : 0.76)} theme={theme} />
                </InTurn>
              </View>
              <Text style={{ position: 'absolute', bottom: 3, left: 3, fontSize: 20 }}>
                {templates[theme]!.mark}
              </Text>
            </View>
            <Text
              style={[ui.name, { textAlign: 'center', fontSize: name.length > 11 ? 12 : 14, padding: 5 }]}
              numberOfLines={2}
            >
              {name}
            </Text>
          </Pressable>
        ))}
    </View>
  );
}

export function MakeSpace({ rooms, save }: { rooms: Space[]; save: (room: Space) => void }) {
  const [theme, set] = useState(0);
  const [name, type] = useState('');
  const label = name.trim() || templates[theme]!.name;
  const exists = rooms.some((r) => r.name.toLowerCase() === label.toLowerCase());
  return (
    <>
      <View style={ui.row}>
        <Field
          style={ui.fill}
          maxLength={24}
          placeholder={templates[theme]!.name}
          value={name}
          onChangeText={type}
        />
        <Button
          label="Create place"
          icon="done"
          tint={mint}
          disabled={exists}
          onPress={() => save({ name: label, theme })}
        />
      </View>
      {exists && <Text style={ui.sub}>You already have a place with that name.</Text>}
      <SpaceGrid list={templates.map((t, i) => ({ name: t.name, theme: i }))} selected={theme} choose={set} />
      <Wide icon="done" tint={mint} label={`Build ${label}`} disabled={exists} onPress={() => save({ name: label, theme })} />
    </>
  );
}

function MarkerPicker({ marker, choose }: { marker?: number; choose: (marker?: number) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.sub}>Add a tiny sticker (optional)</Text>
      <View style={[ui.row, { gap: 5, flexWrap: 'wrap' }]}>
        {[undefined, ...markers].map((item, index) => {
          const id = item ? index - 1 : undefined;
          const selected = id === marker;
          return (
            <Pressable
              key={index}
              accessibilityRole="radio"
              accessibilityLabel={item?.label ?? 'No sticker'}
              accessibilityState={{ checked: selected }}
              onPress={() => choose(id)}
              style={[
                ui.center,
                {
                  width: 44,
                  height: 44,
                  borderRadius: 16,
                  borderWidth: selected ? 3 : 1,
                  borderColor: selected ? ink : '#CBBEA7',
                  backgroundColor: item?.tint ?? 'white',
                },
              ]}
            >
              <Text style={{ color: ink, fontSize: 21 }}>{item?.symbol ?? '×'}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
export function BadgePicker({
  badge,
  marker,
  head,
  choose,
  set,
  setHead,
}: {
  badge: string;
  marker?: number;
  head?: string;
  choose: (marker?: number) => void;
  set: (s: string) => void;
  setHead: (head?: string) => void;
}) {
  const [category, categorize] = useState<BadgeCategory>(() => badgeCategory(badge));
  const [images, refresh] = useState(() => savedImages(category));
  const [busy, working] = useState(false);
  const [feedback, message] = useState('');
  const [organizing, organize] = useState(false);
  const [crop, setCrop] = useState<BadgeImageDraft>();
  const pending = useRef<BadgeImageDraft | undefined>(undefined);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (pending.current) discardBadgeImage(pending.current);
    };
  }, []);
  useEffect(() => {
    refresh(savedImages(category));
    message('');
    organize(false);
  }, [category]);
  async function finishImage(photo: BadgeImageDraft, bytes?: Uint8Array) {
    pending.current = undefined;
    try {
      const uri = await saveBadgeImage(category, photo, bytes);
      if (mounted.current) {
        refresh(savedImages(category));
        set(uri);
        message('Picture added!');
      }
    } catch {
      if (mounted.current) message('I couldn’t save that picture. Please try again.');
    } finally {
      if (mounted.current) {
        setCrop(undefined);
        working(false);
      }
    }
  }
  async function pick() {
    if (busy) return;
    working(true);
    message('');
    try {
      const photo = await chooseBadgeImage();
      if (!mounted.current) {
        if (photo) discardBadgeImage(photo);
        return;
      }
      if (!photo) working(false);
      else if (photo.extension === 'gif') await finishImage(photo);
      else {
        pending.current = photo;
        setCrop(photo);
      }
    } catch {
      if (mounted.current) {
        message('That picture is too big. Please pick a smaller one.');
        working(false);
      }
    }
  }
  function moveImage(target: BadgeCategory) {
    try {
      moveSavedImage(badge, target);
      organize(false);
      categorize(target);
    } catch {
      message('I couldn’t move that picture. Please try again.');
    }
  }
  function removeImage() {
    Alert.alert('Remove this picture?', 'Characters already using it will keep it.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          try {
            removeSavedImage(badge);
            refresh(savedImages(category));
            organize(false);
            message('Picture removed.');
          } catch {
            message('I couldn’t remove that picture. Please try again.');
          }
        },
      },
    ]);
  }
  return (
    <>
      <Text style={ui.name}>Pick an icon</Text>
      <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
        {badgeCategories.map(({ id, label }) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: id === category }}
            disabled={busy}
            onPress={() => categorize(id)}
            style={[
              ui.button,
              { paddingHorizontal: 10, minHeight: 36, backgroundColor: category === id ? honey : '#FFFDF4' },
            ]}
          >
            <Text style={ui.sub}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {[...categoryMarks[category], ...images].map((mark, index) => (
          <Pressable
            key={mark}
            accessibilityRole="button"
            accessibilityLabel={isBadgeImage(mark) ? 'Your picture ' + (index + 1) : mark}
            accessibilityState={{ selected: badge === mark }}
            onPress={() => set(mark)}
            style={{
              width: 70,
              minHeight: 67,
              alignItems: 'center',
              padding: 5,
              borderRadius: 16,
              borderColor: badge === mark ? ink : '#E9D8BA',
              borderWidth: badge === mark ? 2 : 1,
              backgroundColor: badge === mark ? honey : '#FFFDF4',
            }}
          >
            <Badge mark={mark} />
            <Text style={[ui.sub, { fontSize: 11 }]} numberOfLines={1}>
              {isBadgeImage(mark) ? (mark.endsWith('.gif') ? 'GIF' : 'Photo') : mark}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={ui.row}>
        <Badge mark={badge || '?'} marker={marker} />
        <Field
          style={ui.fill}
          placeholder="Emoji or initials"
          maxLength={12}
          value={marks.includes(badge) || isBadgeImage(badge) ? '' : badge}
          onChangeText={set}
        />
      </View>
      <Button label="Use my own picture" icon="photo" disabled={busy} onPress={() => void pick()}>
        <Text style={[ui.name, { paddingHorizontal: 10, paddingBottom: 4 }]}>Use my own picture</Text>
      </Button>
      <Text style={ui.sub}>Photos and moving GIFs work. They stay on this phone.</Text>
      {crop && (
        <BadgeCropDialog uri={crop.uri} onComplete={(bytes) => finishImage(crop, bytes)} onCancel={() => {
          discardBadgeImage(crop);
          pending.current = undefined;
          setCrop(undefined);
          working(false);
        }} />
      )}
      {images.includes(badge) && (
        <>
          <View style={[ui.row, { gap: 6 }]}>
            <Button label="Move picture" icon="layers" onPress={() => organize(!organizing)}>
              <Text style={[ui.sub, { paddingHorizontal: 8 }]}>Move picture</Text>
            </Button>
            <Button label="Remove picture" icon="close" onPress={removeImage}>
              <Text style={[ui.sub, { paddingHorizontal: 8 }]}>Remove</Text>
            </Button>
          </View>
          {organizing && (
            <View style={[ui.row, { flexWrap: 'wrap' }]}>
              {badgeCategories
                .filter(({ id }) => id !== category)
                .map(({ id, label }) => (
                  <Button key={id} label={'Move picture to ' + label} onPress={() => moveImage(id)}>
                    <Text style={[ui.sub, { paddingHorizontal: 8 }]}>{label}</Text>
                  </Button>
                ))}
            </View>
          )}
        </>
      )}
      {!!feedback && (
        <Text accessibilityLiveRegion="polite" style={ui.sub}>
          {feedback}
        </Text>
      )}
      {(head || isBadgeImage(badge)) && (
        <View style={ui.row}>
          {head && <Badge mark={head} />}
          <View style={ui.fill}>
            <Text style={ui.name}>Use it as a face</Text>
            <Text style={ui.sub}>Your picture becomes this character’s face.</Text>
          </View>
          {head && (
            <Button label="Back to the drawn face" icon="close" onPress={() => setHead(undefined)}>
              <Text style={[ui.sub, { paddingHorizontal: 6, fontSize: 12 }]}>Reset face</Text>
            </Button>
          )}
          {isBadgeImage(badge) && head !== badge && (
            <Button label="Use picture as face" icon="done" tint={mint} onPress={() => setHead(badge)}>
              <Text style={[ui.sub, { paddingHorizontal: 6, fontSize: 12 }]}>Use face</Text>
            </Button>
          )}
        </View>
      )}
      <MarkerPicker marker={marker} choose={choose} />
    </>
  );
}

export type ResidentLook = Pick<Friend, 'sprite' | 'look' | 'badge' | 'marker' | 'head'>;

export function ResidentPreview({ friend, size = 90 }: { friend: Friend; size?: number }) {
  return (
    <View style={[ui.row, { flex: 1, gap: 8 }]}
      accessibilityLabel={`Character preview${friend.name ? ` for ${friend.name}` : ''}`}>
      <View style={{ width: size, height: size, borderRadius: 18, backgroundColor: '#F9E9BE', overflow: 'hidden' }}>
        <Sprite friend={friend} size={size} />
      </View>
      <View style={[ui.fill, { alignItems: 'flex-start', gap: 7 }]}>
        <Text style={ui.sub}>Your character</Text>
        <Badge mark={friend.badge || '?'} marker={friend.marker} />
        {!!friend.name && <Text style={ui.name} numberOfLines={1}>{friend.name}</Text>}
      </View>
    </View>
  );
}

export function ResidentCustomization({
  friend,
  change,
  done,
}: {
  friend: Friend;
  change: (look: ResidentLook) => void;
  done: () => void;
}) {
  const [outfit, dress] = useState<Appearance>();
  const still = useContext(Still);
  const current: ResidentLook = {
    sprite: friend.sprite,
    badge: friend.badge,
    marker: friend.marker,
    head: friend.head,
    look: friend.look,
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={done}>
      <Sheet title="Dress up" close={done} preview={
        <View style={[ui.row, { justifyContent: 'center' }]}>
          <ResidentPreview friend={friend} size={96} />
          <Button
            label="Surprise me"
            icon="shuffle"
            onPress={() =>
              change({
                ...current,
                sprite: newLook(),
                look: undefined,
              })
            }
          />
          {pack && (
            <Button
              label="Clothes and hair"
              icon="outfit"
              onPress={() => dress(friend.look ?? appearance(friend.sprite))}
            />
          )}
        </View>
      }>
        <BadgePicker
          badge={friend.badge}
          marker={friend.marker}
          head={friend.head}
          choose={(marker) => change({ ...current, marker })}
          set={(badge) => change({ ...current, badge })}
          setHead={(head) => change({ ...current, head })}
        />
        <Button
          label="Done dressing up"
          icon="done"
          tint={mint}
          disabled={!friend.badge.trim()}
          onPress={done}
        >
          <Text style={[ui.name, { paddingBottom: 4 }]}>Looks good!</Text>
        </Button>
        {pack && outfit && (
          <Modal visible animationType="slide" onRequestClose={() => dress(undefined)}>
            <AppearanceEditor
              appearance={outfit}
              manifest={pack}
              resetAppearance={appearance(friend.sprite)!}
              residentLabel={friend.name || 'New character'}
              onDraftChange={dress}
              reduceMotion={still}
              onCancel={() => dress(undefined)}
              onConfirm={() => {
                change({ ...current, look: outfit });
                dress(undefined);
              }}
            />
          </Modal>
        )}
      </Sheet>
    </Modal>
  );
}
