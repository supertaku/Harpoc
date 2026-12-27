import { markers } from './model';
import { isBadgeImage } from './badgeLibrary';
import { isLogo, logoImage } from './logos';
import { GamePress as Pressable } from './Sakuga';
import { AppState, View, Text, StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { Image as Picture } from 'expo-image';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { Path } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { Still } from './Sakuga';
export { Still } from './Sakuga';
import { Children, useContext, useEffect, useState } from 'react';
import { Arrive } from './Arrive';

export const ink = '#47332B',
  cream = '#FFF9E8',
  honey = '#FFD369',
  mint = '#94E7CA',
  rose = '#FFB7AD';
export const ui = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  center: { alignItems: 'center', justifyContent: 'center' },
  button: {
    backgroundColor: cream,
    borderColor: ink,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 48,
    minHeight: 49,
  },
  title: { fontFamily: 'Pixel', fontSize: 27, color: ink },
  name: { fontFamily: 'Round', fontSize: 17, color: ink },
  sub: { fontFamily: 'Round', fontSize: 14, color: '#735949' },
  field: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#CBBA9F',
    color: ink,
    fontSize: 16,
    borderRadius: 15,
    minHeight: 50,
    paddingHorizontal: 14,
    fontFamily: 'Round',
  },
  panel: {
    backgroundColor: cream,
    padding: 18,
    gap: 12,
    borderRadius: 25,
    borderColor: ink,
    borderWidth: 2.5,
    borderBottomWidth: 6,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 61,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: '#EADCC4',
  },
});

export function Button({
  icon,
  label,
  onPress,
  tint,
  disabled,
  big,
  children,
}: {
  icon?: TownGlyph;
  label: string;
  onPress: () => void;
  tint?: string;
  disabled?: boolean;
  big?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      style={({ pressed }) => [
        ui.button,
        { backgroundColor: tint ?? cream, opacity: disabled ? 0.45 : 1 },
        big && { width: 82, height: 76, borderRadius: 22 },
        pressed && { transform: [{ translateY: 2 }, { scale: 0.95 }] },
      ]}
      onPress={onPress}
    >
      {icon && <TownIcon name={icon} size={big ? 33 : 24} color={ink} />}
      {children}
    </Pressable>
  );
}

/** The outline of everything that isn't the main thing to do. */
export const calm = { borderWidth: 2, borderBottomWidth: 3, borderColor: '#D9C3A0', backgroundColor: '#FFFDF6' };
const red = '#8E2C1C';

// Each icon keeps one colour all over the app, so people learn to find things by it.
const hues: Partial<Record<TownGlyph, string>> = {
  lock: '#CFE6FF', phone: '#CFE6FF', globe: '#CFE6FF', inside: '#CFE6FF', outside: '#CFE6FF', next: '#CFE6FF',
  add: '#C9F2E2', done: '#C9F2E2', home: '#C9F2E2', map: '#C9F2E2', reset: '#C9F2E2', play: '#C9F2E2',
  outfit: '#E4D8FF', skin: '#E4D8FF', wand: '#E4D8FF', shuffle: '#E4D8FF', photo: '#E4D8FF', layers: '#E4D8FF',
  bin: '#FFD5CC', question: '#FFDCC6',
};

export function Spot({ icon, size = 32, danger }: { icon: TownGlyph; size?: number; danger?: boolean }) {
  return (
    <View style={[ui.center, { width: size, height: size, borderRadius: size * 0.36, backgroundColor: hues[icon] ?? '#FFE9AE' }]}>
      <TownIcon name={icon} size={size * 0.6} color={danger ? red : ink} />
    </View>
  );
}

// A picture above its word, for a row of small choices.
export function Tile({ label, icon, danger, onPress }: { label: string; icon: TownGlyph; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={[ui.button, calm, { flex: 1, gap: 5, paddingVertical: 9, paddingHorizontal: 4 }]}>
      <Spot icon={icon} size={34} danger={danger} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={[ui.sub, { textAlign: 'center', color: danger ? red : ink }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * A full-width button whose words are its label.
 * `main` is the one thing to do next: yellow, and only one on a page. `danger` can't be taken back easily.
 * `quiet` is for Cancel and Later, the only buttons that are just words. Everything else is outlined, with a coloured icon.
 */
export function Wide({ label, icon, look, onPress, disabled }: {
  label: string;
  icon?: TownGlyph;
  look?: 'main' | 'danger' | 'quiet';
  onPress: () => void;
  disabled?: boolean;
}) {
  const quiet = look === 'quiet', main = look === 'main', danger = look === 'danger';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        quiet ? { minHeight: 48, justifyContent: 'center', alignItems: 'center' } : ui.button,
        { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingVertical: main ? 11 : 7, opacity: disabled ? 0.45 : 1 },
        main ? { backgroundColor: honey } : danger ? { backgroundColor: '#FFE3DD', borderColor: '#C2604C' } : !quiet && calm,
      ]}
    >
      {icon && (main || danger ? <TownIcon name={icon} size={21} color={danger ? red : ink} /> : <Spot icon={icon} />)}
      <Text style={[ui.name, { flexShrink: 1, textAlign: 'center' }, main && { fontSize: 18 }, danger && { color: red },
        quiet && { fontSize: 16, color: '#735949' }]}>{label}</Text>
    </Pressable>
  );
}

/** Two buttons side by side. */
export const Pair = ({ children }: { children: React.ReactNode }) => (
  <View style={[ui.row, { gap: 8 }]}>{Children.toArray(children).map((child, i) => <View key={i} style={ui.fill}>{child}</View>)}</View>
);

// A small helper next to what it helps with.
export function Soft({ label, icon, side = 'center', onPress, disabled }: {
  label: string; icon?: TownGlyph; side?: 'flex-start' | 'center' | 'flex-end'; onPress: () => void; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={[ui.row, { alignSelf: side, gap: 7, minHeight: 44, paddingHorizontal: 14, borderRadius: 15,
        backgroundColor: (icon && hues[icon]) ?? '#F9E9BE', opacity: disabled ? 0.45 : 1 }]}>
      {icon && <TownIcon name={icon} size={18} color={ink} />}
      <Text style={[ui.name, { fontSize: 15, flexShrink: 1 }]}>{label}</Text>
    </Pressable>
  );
}

/** Things few people need, behind a line that says what is inside. */
export function Tucked({ label, open, toggle, children }: { label: string; open: boolean; toggle: () => void; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10, borderTopWidth: 1.5, borderColor: '#EADCC4', paddingTop: 2 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} onPress={toggle}
        style={[ui.row, { minHeight: 48 }]}>
        <Text style={[ui.name, ui.fill, { fontSize: 16 }]}>{label}</Text>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><TownIcon name="down" size={20} color="#735949" /></View>
      </Pressable>
      {open && <Arrive from={0} style={{ gap: 11 }}>{children}</Arrive>}
    </View>
  );
}

/** One of a few, where the chosen one turns green. */
export function Choice({ label, on, name = label, role = 'radio', onPress, fill, off }: {
  label: string; on: boolean; name?: string; role?: 'radio' | 'button'; onPress: () => void; fill?: boolean; off?: boolean;
}) {
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={name} accessibilityState={{ ...(role === 'radio' ? { checked: on } : { selected: on }), disabled: !!off }} disabled={off} onPress={onPress}
      style={[ui.center, fill && ui.fill, off && { opacity: 0.5 }, { minHeight: 46, paddingHorizontal: 13, borderRadius: 16, borderWidth: 2, borderColor: on ? ink : '#D9C3A0',
        backgroundColor: on ? mint : '#FFFDF6' }]}>
      <Text style={[ui.name, { fontSize: 15, textAlign: 'center' }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

// A control inside a box, like the eye in a password.
export function Inside({ icon, label, onPress }: { icon: TownGlyph; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[ui.center, { width: 46, height: 48 }]}>
      <TownIcon name={icon} size={22} color="#735949" />
    </Pressable>
  );
}

/** The name of a box, always above it. `done` puts a tick next to it. */
export function Labelled({ label, aside, done, children }: { label: string; aside?: React.ReactNode; done?: boolean; children: React.ReactNode }) {
  return (
    <View style={{ gap: 5 }}>
      <View style={[ui.row, { justifyContent: 'space-between', gap: 12, minHeight: 24 }]}>
        <Text style={[ui.name, { fontSize: 15, flexShrink: 1 }]}>{label}</Text>
        {aside ?? (done && (
          <Arrive from={0} zoom={0.3} fade={false} style={[ui.center, { width: 22, height: 22, borderRadius: 11, backgroundColor: mint }]}>
            <TownIcon name="done" size={14} color={ink} />
          </Arrive>
        ))}
      </View>
      {children}
    </View>
  );
}

// How much of a four-part code is in, without showing any of it.
export function Dots({ count, empty = '#FFF' }: { count: number; empty?: string }) {
  return (
    <View accessible accessibilityLabel={count + ' of 4 entered'} style={[ui.row, { justifyContent: 'center', gap: 14, paddingBottom: 4 }]}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ height: 17, width: 17, borderColor: ink, borderWidth: 2, borderRadius: 9, backgroundColor: i < count ? ink : empty }} />
      ))}
    </View>
  );
}

export type Box = React.ComponentRef<typeof TextInput>;
type BoxProps = TextInputProps & { ref?: React.Ref<Box> };

// The box being typed in lights up, so it is clear where the letters go.
export function Field(props: BoxProps) {
  const [here, focus] = useState(false);
  return (
    <TextInput
      accessibilityLabel={props.placeholder}
      autoCorrect={false}
      autoComplete="off"
      importantForAutofill="noExcludeDescendants"
      autoCapitalize="none"
      maxLength={120}
      placeholderTextColor="#826E5A"
      {...props}
      onFocus={(e) => { focus(true); props.onFocus?.(e); }}
      onBlur={(e) => { focus(false); props.onBlur?.(e); }}
      style={[ui.field, here && { borderColor: '#DE9E1F', backgroundColor: '#FFFDF1' }, props.style]}
    />
  );
}

export function PasswordField(props: BoxProps) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setVisible(false);
    });
    return () => subscription.remove();
  }, []);
  return (
    <View>
      <Field {...props} style={[{ paddingRight: 52 }, props.style]} secureTextEntry={!visible} spellCheck={false} textContentType="none" />
      <View style={{ position: 'absolute', right: 3, top: 1 }}>
        <Inside label={visible ? 'Hide password' : 'Show password'} icon={visible ? 'hidden' : 'eyes'} onPress={() => setVisible(!visible)} />
      </View>
    </View>
  );
}

export function BadgeMarker({ marker }: { marker?: number }) {
  const tag = marker === undefined ? undefined : markers[marker];
  if (!tag) return null;
  return (
    <View
      accessibilityLabel={tag.label}
      pointerEvents="none"
      style={[
        ui.center,
        {
          backgroundColor: tag.tint,
          width: 21,
          height: 21,
          borderRadius: 11,
          borderWidth: 1.5,
          borderColor: ink,
        },
      ]}
    >
      <Text
        allowFontScaling={false}
        style={{ color: ink, fontSize: 14, lineHeight: 17, includeFontPadding: false }}
      >
        {tag.symbol}
      </Text>
    </View>
  );
}

export function Badge({ mark, marker }: { mark: string; marker?: number }) {
  return (
    <View style={{ width: 42, height: 42 }}>
      <BadgeFace mark={mark} />
      {marker !== undefined && (
        <View style={{ position: 'absolute', right: -6, top: -6 }}>
          <BadgeMarker marker={marker} />
        </View>
      )}
    </View>
  );
}

/** On everyone who came in from another app, until someone opens them. */
export const NewTag = () => (
  <View style={{ paddingHorizontal: 6, borderRadius: 9, borderWidth: 2, borderColor: ink, backgroundColor: honey }}>
    <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: 'Round', fontSize: 11, lineHeight: 14, color: ink }}>NEW</Text>
  </View>
);

/** A picture or a logo people know. Everything else is a plain icon that many logins could share. */
export const hasLogo = (mark: string) => isBadgeImage(mark) || isLogo(mark);

/** The short name under somebody whose icon doesn't say it already. */
export const NamePlate = ({ name, size }: { name: string; size: number }) => (
  <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: 'Round', color: ink, backgroundColor: '#FFF9E8', borderWidth: 1.2, borderColor: ink, borderRadius: 7,
    paddingHorizontal: 5, overflow: 'hidden', includeFontPadding: false, lineHeight: 13, fontSize: Math.max(9.5, size * 0.175), maxWidth: size * 1.1 }}>{name}</Text>
);

function BadgeFace({ mark }: { mark: string }) {
  const still = useContext(Still);
  const icon = logoImage(mark);
  return (
    <View
      style={[
        ui.center,
        {
          width: 42,
          height: 42,
          borderWidth: 2,
          borderColor: ink,
          borderRadius: 15,
          overflow: 'hidden',
          backgroundColor: 'white',
        },
      ]}
    >
      {isBadgeImage(mark) || icon ? (
        <Picture
          source={icon ?? { uri: mark }}
          cachePolicy="none"
          autoplay={!still}
          style={{ width: 40, height: 40 }}
        />
      ) : mark === 'Gmail' ? (
        <Canvas style={{ width: 28, height: 24 }}>
          <Path path="M1 21V5L6 9V21Z" color="#4285F4" />
          <Path path="M22 9L27 5V21H22Z" color="#34A853" />
          <Path path="M1 5Q1 1 5 3L14 10L23 3L27 5L14 16Z" color="#EA4335" />
          <Path path="M22 4L24 3Q27 2 27 5V7L22 11Z" color="#FBBC04" />
        </Canvas>
      ) : mark === 'WorkSched' ? (
        // A plain calendar with a clock.
        <Canvas style={{ width: 30, height: 30 }}>
          <Path path="M3 7Q3 4 6 4H24Q27 4 27 7V24Q27 27 24 27H6Q3 27 3 24Z" color="#E8F1FF" />
          <Path path="M3 11V7Q3 4 6 4H24Q27 4 27 7V11Z" color="#3D7BE0" />
          <Path path="M9 2V7 M21 2V7" style="stroke" strokeWidth={2.6} strokeCap="round" color="#25508F" />
          <Path path="M15 13a6 6 0 1 0 0.01 0Z" color="#FFFFFF" />
          <Path path="M15 13a6 6 0 1 0 0.01 0Z M15 16V19L17.4 20.6" style="stroke" strokeWidth={2} strokeCap="round" strokeJoin="round" color="#25508F" />
        </Canvas>
      ) : mark === 'Spotify' ? (
        <View style={[ui.center, { width: 31, height: 31, borderRadius: 16, backgroundColor: '#1ED760' }]}>
          <Canvas style={{ width: 26, height: 24 }}>
            <Path
              path="M3 7Q14 4 23 9 M4 12Q14 9 22 14 M5 17Q14 15 20 19"
              style="stroke"
              strokeCap="round"
              strokeWidth={2.6}
              color="#10291B"
            />
          </Canvas>
        </View>
      ) : (
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 23, color: ink }}>
          {/* Without the extra sign, Android draws a tiny black envelope. */}
          {mark === '✉' ? '✉\uFE0F' : mark}
        </Text>
      )}
    </View>
  );
}
