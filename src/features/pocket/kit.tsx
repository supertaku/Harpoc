import { markers } from './model';
import { isBadgeImage } from './badgeLibrary';
import { GamePress as Pressable } from './Sakuga';
import { AppState, View, Text, StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { Image as Picture } from 'expo-image';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { Path } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { Still } from './Sakuga';
export { Still } from './Sakuga';
import { useContext, useEffect, useState } from 'react';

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
    borderWidth: 1.5,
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
        big && { width: 64, height: 64, borderRadius: 22 },
        pressed && { transform: [{ translateY: 2 }, { scale: 0.95 }] },
      ]}
      onPress={onPress}
    >
      {icon && <TownIcon name={icon} size={big ? 33 : 24} color={ink} />}
      {children}
    </Pressable>
  );
}

// A picture above its word, for a row of small choices.
export function Tile({ label, icon, tint = '#FFFDF4', onPress }: {
  label: string; icon: TownGlyph; tint?: string; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={[ui.button, { flex: 1, gap: 4, paddingVertical: 9, paddingHorizontal: 4, backgroundColor: tint }]}>
      <TownIcon name={icon} size={24} color={ink} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={[ui.sub, { textAlign: 'center' }]}>{label}</Text>
    </Pressable>
  );
}

// A full-width button whose words are its label.
export function Wide({ label, icon, tint, onPress, disabled, plain }: {
  label: string;
  icon?: TownGlyph;
  tint?: string;
  onPress: () => void;
  disabled?: boolean;
  plain?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        plain ? { minHeight: 48, justifyContent: 'center', alignItems: 'center' } : ui.button,
        { flexDirection: 'row', gap: 9, paddingHorizontal: 14, paddingVertical: 8, opacity: disabled ? 0.45 : 1 },
        !plain && { backgroundColor: tint ?? cream },
      ]}
    >
      {icon && <TownIcon name={icon} size={21} color={plain ? '#735949' : ink} />}
      <Text style={[plain ? ui.sub : ui.name, { flexShrink: 1, textAlign: 'center' }]}>{label}</Text>
    </Pressable>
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

export function Field(props: TextInputProps) {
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
      style={[ui.field, props.style]}
    />
  );
}

export function PasswordField(props: TextInputProps) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setVisible(false);
    });
    return () => subscription.remove();
  }, []);
  return (
    <View style={ui.row}>
      <Field {...props} style={[ui.fill, props.style]} secureTextEntry={!visible} spellCheck={false} textContentType="none" />
      <Button label={visible ? 'Hide password' : 'Show password'} icon={visible ? 'hidden' : 'eyes'}
        onPress={() => setVisible(!visible)} />
    </View>
  );
}

const bankIcons: Record<string, number> = {
  BDO: require('../../../assets/pocket/badges/bdo.jpg'),
  BPI: require('../../../assets/pocket/badges/bpi.png'),
  GCash: require('../../../assets/pocket/badges/gcash.png'),
  MariBank: require('../../../assets/pocket/badges/maribank.png'),
  Maya: require('../../../assets/pocket/badges/maya.png'),
  GoTyme: require('../../../assets/pocket/badges/gotyme.png'),
  UnionBank: require('../../../assets/pocket/badges/unionbank.png'),
  Tonik: require('../../../assets/pocket/badges/tonik.png'),
  CIMB: require('../../../assets/pocket/badges/cimb.png'),
};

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

function BadgeFace({ mark }: { mark: string }) {
  const still = useContext(Still);
  const icon = Object.prototype.hasOwnProperty.call(bankIcons, mark) ? bankIcons[mark] : undefined;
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
          {mark}
        </Text>
      )}
    </View>
  );
}
