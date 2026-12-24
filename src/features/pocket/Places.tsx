import { useContext, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Button, Field, Still, Wide, honey, ink, mint, ui } from './kit';
import { isIndoor } from './indoor';
import { templates, type Space } from './model';
import { GamePress as Pressable } from './Sakuga';
import { Scene } from './Scene';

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
