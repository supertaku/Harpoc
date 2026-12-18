import { markers } from './model';
import { GamePress as Pressable } from './Sakuga';
import { View, Text, StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { Image as Picture } from 'expo-image';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { Canvas, Path } from '@shopify/react-native-skia';
import { Still } from './Sakuga';
export { Still } from './Sakuga';
import { useContext } from 'react';

export const ink = '#47332B',
  cream = '#FFF9E8',
  honey = '#FFD369',
  mint = '#94E7CA';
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

export const marks = ['BDO', 'Gmail', 'GCash', 'Spotify', 'BPI', '🍓', '🐱', '💜', '🎮'];
export function Badge({ mark, marker }: { mark: string; marker?: number }) {
  const tag = marker === undefined ? undefined : markers[marker];
  return (
    <View accessibilityLabel={tag?.label} style={{ width: 42, height: 42 }}>
      <BadgeFace mark={mark} />
      {tag && (
        <View
          pointerEvents="none"
          style={[
            ui.center,
            {
              position: 'absolute',
              right: -6,
              top: -6,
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
      )}
    </View>
  );
}
function BadgeFace({ mark }: { mark: string }) {
  const still = useContext(Still);
  const letters = mark === 'BDO' || mark === 'BPI';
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
          backgroundColor: mark === 'BPI' ? '#AC192C' : mark === 'GCash' ? '#0064FF' : 'white',
        },
      ]}
    >
      {mark.startsWith('data:image/') ? (
        <Picture
          source={{ uri: mark }}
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
      ) : mark === 'GCash' ? (
        <Text style={{ fontWeight: '900', fontSize: 26, color: 'white' }}>Ⓖ</Text>
      ) : letters ? (
        <Text
          style={{
            fontSize: 15,
            fontWeight: '900',
            letterSpacing: -1,
            color: mark === 'BDO' ? '#103C89' : '#fff',
          }}
        >
          {mark === 'BDO' ? (
            <>
              BD<Text style={{ color: '#EAA500' }}>O</Text>
            </>
          ) : (
            mark
          )}
        </Text>
      ) : (
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 23, color: ink }}>
          {mark}
        </Text>
      )}
    </View>
  );
}
