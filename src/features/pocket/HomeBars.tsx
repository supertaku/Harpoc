import { Image, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TownIcon } from '../../ui/TownIcon';
import { Arrive } from './Arrive';
import { Button, honey, ink, mint, ui } from './kit';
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

const kinds = [['add', 'lock', 'Login'], ['memory', 'edit', 'Note'], ['bring', 'inside', 'Many at once']] as const;
export type AddKind = (typeof kinds)[number][0];

export function isAddKind(panel?: string): panel is AddKind {
  return panel !== 'bring' && kinds.some(([kind]) => kind === panel);
}

// One control in three parts. What is chosen looks lifted out of it.
export function AddTabs({ on, go, only }: { on: AddKind; go: (kind: AddKind) => void; only: boolean }) {
  return (
    <Arrive duration={200} style={[ui.row, { gap: 4, padding: 4, borderRadius: 17, backgroundColor: '#F3E3C1' }]}>
      {kinds.slice(0, only ? 2 : 3).map(([kind, icon, label]) => (
        <Pressable key={kind} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on === kind }}
          onPress={() => { if (on !== kind) go(kind); }}
          style={[ui.row, ui.center, { flexGrow: 1, gap: 6, minHeight: 46, paddingHorizontal: 9, borderRadius: 13, borderWidth: 2,
            borderColor: on === kind ? ink : 'transparent', backgroundColor: on === kind ? mint : 'transparent' }]}>
          <TownIcon name={icon} size={17} color={ink} />
          <Text style={[ui.name, { fontSize: 15 }]} numberOfLines={1}>{label}</Text>
        </Pressable>
      ))}
    </Arrive>
  );
}
