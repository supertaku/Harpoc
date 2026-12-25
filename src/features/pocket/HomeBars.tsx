import { Image, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { Arrive } from './Arrive';
import { Button, Tile, cream, honey, ink, mint, ui } from './kit';
import { MoonButton, quietPip, useQuiet } from './QuietHours';
import { GamePress as Pressable } from './Sakuga';
import { Pip, Speech } from './Speech';

export function TopBar({ place, tint, shush, settings, places, lock }: {
  place: string;
  tint: string;
  shush: boolean;
  settings: () => void;
  places: () => void;
  lock: () => void;
}) {
  const safe = useSafeAreaInsets();
  const { active: quiet } = useQuiet();
  return (
    <View
      pointerEvents="box-none"
      style={[ui.row, { position: 'absolute', top: safe.top + 10, left: 16, right: 16, justifyContent: 'space-between' }]}
    >
      <View>
        <Button label="Settings" onPress={settings}>
          {quiet ? <Image source={quietPip} style={{ width: 42, height: 42 }} /> : <Pip size={42} />}
        </Button>
        {shush && (
          <View pointerEvents="none" style={{ position: 'absolute', left: -8, top: 49 }}>
            <Speech text="Shhh…" width={68} />
          </View>
        )}
      </View>
      <Pressable
        accessibilityLabel={'Places. You’re in ' + place}
        accessibilityRole="button"
        onPress={places}
        style={[ui.button, ui.row, { paddingHorizontal: 12, flexShrink: 1, backgroundColor: tint }]}
      >
        <Text
          style={[ui.title, { fontSize: 21, flexShrink: 1, textAlign: 'center' }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.62}
        >
          {place}
        </Text>
        <TownIcon name="down" size={17} color={ink} />
      </Pressable>
      <View style={[ui.row, { gap: 6 }]}>
        <MoonButton />
        <Button label="Lock Harpoc" icon="lock" onPress={lock} />
      </View>
    </View>
  );
}

// Dots while they fit, then arrows and a number.
export function Pager({ page, pages, go }: { page: number; pages: number; go: (page: number) => void }) {
  if (pages < 2) return null;
  if (pages > 8)
    return (
      <View style={[ui.row, { backgroundColor: '#FFF9E8', borderRadius: 17, padding: 4 }]}>
        <Button label="Previous page" icon="previous" disabled={page === 0} onPress={() => go(page - 1)} />
        <Text style={ui.name}>{page + 1} / {pages}</Text>
        <Button label="Next page" icon="next" disabled={page === pages - 1} onPress={() => go(page + 1)} />
      </View>
    );
  return (
    <View style={ui.row}>
      {Array.from({ length: pages }, (_, i) => (
        <Pressable
          key={i}
          accessibilityRole="button"
          accessibilityLabel={'Page ' + (i + 1)}
          onPress={() => go(i)}
          hitSlop={10}
          style={{
            height: 12,
            width: i === page ? 30 : 12,
            borderRadius: 7,
            borderWidth: 1.5,
            borderColor: ink,
            backgroundColor: i === page ? honey : 'white',
          }}
        />
      ))}
    </View>
  );
}

export function BottomBar({ find, town, logins, add }: { find: () => void; town: () => void; logins: () => void; add: () => void }) {
  return (
    <View style={{ width: '100%', maxWidth: 430, gap: 8, padding: 8, borderRadius: 26, borderWidth: 2.5, borderBottomWidth: 6, borderColor: ink, backgroundColor: cream }}>
      <Pressable accessibilityRole="search" accessibilityLabel="Find a login" onPress={find}
        style={[ui.field, ui.row, { minHeight: 48, borderRadius: 17 }]}>
        <TownIcon name="find" size={20} color="#735949" />
        <Text style={[ui.name, { color: '#735949' }]}>Find a login</Text>
      </Pressable>
      <View style={[ui.row, { gap: 6 }]}>
        <Tab icon="home" label="Town" on onPress={town} />
        <Tab icon="list" label="My logins" onPress={logins} />
        <Tab icon="add" label="Add" tint={honey} onPress={add} />
      </View>
    </View>
  );
}

function Tab({ icon, label, on, tint, onPress }: { icon: TownGlyph; label: string; on?: boolean; tint?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: !!on }} onPress={onPress}
      style={[ui.center, ui.fill, { minHeight: 56, gap: 1, borderRadius: 17, borderWidth: tint ? 2 : 0, borderColor: ink,
        backgroundColor: tint ?? (on ? '#D9F5E8' : 'transparent') }]}>
      <TownIcon name={icon} size={23} color={ink} />
      <Text style={[ui.sub, { color: ink }]} maxFontSizeMultiplier={1.3}>{label}</Text>
    </Pressable>
  );
}

// For people who arrive with many logins, above the form for one.
export function ManyAtOnce({ app, notes }: { app: () => void; notes: () => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.sub}>Got a lot of them? Bring them all in at once.</Text>
      <View style={[ui.row, { gap: 8 }]}>
        <Tile icon="copy" label="Paste my notes" onPress={notes} />
        <Tile icon="inside" label="From another app" onPress={app} />
      </View>
    </View>
  );
}

const kinds = [['add', 'lock', 'Login'], ['memory', 'edit', 'Note'], ['populate', 'skin', 'Characters'], ['create', 'map', 'Place']] as const;
export type AddKind = (typeof kinds)[number][0];

export function isAddKind(panel?: string): panel is AddKind {
  return kinds.some(([kind]) => kind === panel);
}

export function AddTabs({ on, go, only }: { on: AddKind; go: (kind: AddKind) => void; only: boolean }) {
  return (
    <Arrive duration={200} style={[ui.row, { gap: 6 }]}>
      {kinds.slice(0, only ? 2 : 4).map(([kind, icon, label]) => (
        <Pressable key={kind} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on === kind }}
          onPress={() => { if (on !== kind) go(kind); }}
          style={[ui.center, ui.fill, { minHeight: 58, borderRadius: 15, borderWidth: on === kind ? 2 : 1,
            borderColor: on === kind ? ink : '#DCC8A7', backgroundColor: on === kind ? mint : '#FFFDF4' }]}>
          <TownIcon name={icon} size={20} color={ink} />
          <Text style={[ui.sub, { fontSize: 12, color: ink, textAlign: 'center' }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
        </Pressable>
      ))}
    </Arrive>
  );
}
