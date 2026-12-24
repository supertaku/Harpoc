import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Alert } from './Ask';
import { BadgeCropDialog } from './BadgeCropDialog';
import {
  badgeCategories,
  badgeCategory,
  categoryMarks,
  chooseBadgeImage,
  discardBadgeImage,
  isBadgeImage,
  marks,
  moveSavedImage,
  removeSavedImage,
  saveBadgeImage,
  savedImages,
  type BadgeCategory,
  type BadgeImageDraft,
} from './badgeLibrary';
import { Badge, Button, Field, honey, ink, mint, ui } from './kit';
import { markers } from './model';
import { GamePress as Pressable } from './Sakuga';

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
