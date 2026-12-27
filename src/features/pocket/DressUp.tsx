import { useContext, useState } from 'react';
import { Modal, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import type { Appearance } from '../../contracts/appearance';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import { BadgePicker } from './BadgePicker';
import { Badge, Soft, Still, Wide, ui } from './kit';
import { GamePress } from './Sakuga';
import { newLook, type Friend } from './model';
import { Footer, Sheet } from './Sheet';
import { Sprite } from './Sprite';
import { appearance, pack } from './wardrobe';

export type ResidentLook = Pick<Friend, 'sprite' | 'look' | 'badge' | 'marker' | 'head'>;

/** Whoever looks after a login, standing on a bit of grass with its icon above, just like in town. Small buttons go next to them. */
export function Keeper({ friend, badge, children, body }: {
  friend: Friend; children?: React.ReactNode;
  // Makes the icon a button.
  badge?: () => void;
  body?: (character: React.ReactNode) => React.ReactNode;
}) {
  const still = useContext(Still);
  const character = <Sprite friend={friend} size={88} />;
  const icon = <Badge mark={friend.badge || '?'} marker={friend.marker} />;
  return (
    <View style={[ui.row, { gap: 4, height: 112, paddingLeft: 12, paddingRight: 12, borderRadius: 20, overflow: 'hidden', backgroundColor: '#D3EFF6' }]}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 34, backgroundColor: '#BDE39C', borderTopWidth: 3, borderColor: '#A6D283' }} />
      <View accessibilityLabel={`Character preview${friend.name ? ` for ${friend.name}` : ''}`} style={{ width: 92, height: 112, justifyContent: 'flex-end', paddingBottom: 8 }}>
        {body ? body(character) : character}
      </View>
      <Animated.View key={friend.badge} entering={still ? undefined : ZoomIn.springify().damping(11).stiffness(190)} style={{ alignSelf: 'flex-start', marginTop: 14 }}>
        {badge ? <GamePress accessibilityRole="button" accessibilityLabel="Change icon" hitSlop={8} onPress={badge}>{icon}</GamePress> : icon}
      </Animated.View>
      <View style={[ui.fill, { alignItems: 'flex-end', gap: 6 }]}>{children}</View>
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
        <Keeper friend={friend}>
          <Soft side="flex-end" label="Surprise me" icon="shuffle" onPress={() => change({ ...current, sprite: newLook(), look: undefined })} />
          {pack && <Soft side="flex-end" label="Clothes and hair" icon="outfit" onPress={() => dress(friend.look ?? appearance(friend.sprite))} />}
        </Keeper>
      }>
        <BadgePicker
          badge={friend.badge}
          marker={friend.marker}
          head={friend.head}
          choose={(marker) => change({ ...current, marker })}
          set={(badge) => change({ ...current, badge })}
          setHead={(head) => change({ ...current, head })}
        />
        <Footer><Wide look="main" icon="done" label="Looks good!" disabled={!friend.badge.trim()} onPress={done} /></Footer>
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
export function DressUpRow({ friend, change, children }: { friend: Friend; change: (look: ResidentLook) => void; children?: React.ReactNode }) {
  const [open, show] = useState(false);
  return (
    <>
      {open && <ResidentCustomization friend={friend} change={change} done={() => show(false)} />}
      <Keeper friend={friend}>
        {children}
        <Soft side="flex-end" label="Dress up" icon="outfit" onPress={() => show(true)} />
      </Keeper>
    </>
  );
}
