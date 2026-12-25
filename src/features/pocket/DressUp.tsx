import { useContext, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import type { Appearance } from '../../contracts/appearance';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import { BadgePicker } from './BadgePicker';
import { Badge, Button, Still, honey, ink, mint, ui } from './kit';
import { TownIcon } from '../../ui/TownIcon';
import { newLook, type Friend } from './model';
import { Sheet } from './Sheet';
import { Sprite } from './Sprite';
import { appearance, pack } from './wardrobe';

export type ResidentLook = Pick<Friend, 'sprite' | 'look' | 'badge' | 'marker' | 'head'>;

function ResidentPreview({ friend, size = 90 }: { friend: Friend; size?: number }) {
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

function ResidentCustomization({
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

// Who will look after this, and a way to change how they look.
export function DressUpRow({ friend, change, size }: { friend: Friend; change: (look: ResidentLook) => void; size?: number }) {
  const [open, show] = useState(false);
  return (
    <>
      {open && <ResidentCustomization friend={friend} change={change} done={() => show(false)} />}
      <View style={ui.row}>
        <ResidentPreview friend={friend} size={size} />
        <Button label="Dress up" tint={honey} onPress={() => show(true)}>
          <View style={{ alignItems: 'center', gap: 2, paddingHorizontal: 14, paddingTop: 7, paddingBottom: 6 }}>
            <TownIcon name="outfit" size={24} color={ink} />
            <Text style={[ui.sub, { color: ink }]}>Dress up</Text>
          </View>
        </Button>
      </View>
    </>
  );
}
