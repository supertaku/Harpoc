import { useContext, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Button, Field, Still, Wide, honey, ink, mint, ui } from './kit';
import { isIndoor } from './indoor';
import { freshName, templates, type Friend, type Space } from './model';
import { GamePress as Pressable } from './Sakuga';
import { Scene } from './Scene';
import { Sprite } from './Sprite';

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

function living(people: Friend[], place: number) {
  const logins = people.filter((friend) => friend.space === place && !friend.empty && !friend.note).length;
  return logins === 1 ? '1 login' : logins ? `${logins} logins` : 'No logins yet';
}

export function SpaceGrid({
  list,
  selected,
  choose,
  people = [],
}: {
  list: Space[];
  // Whoever lives there peeks out of the picture.
  people?: Friend[];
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
            accessibilityLabel={people.length ? `${name}, ${living(people, i)}` : name}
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
              <View style={{ position: 'absolute', right: 2, bottom: -7, flexDirection: 'row' }}>
                {people.filter((friend) => friend.space === i).sort((a, b) => Number(!!a.empty) - Number(!!b.empty)).slice(0, 3).map((friend) => (
                  <View key={friend.id} style={{ marginLeft: -13 }}><Sprite friend={friend} size={30} /></View>
                ))}
              </View>
            </View>
            <Text
              style={[ui.name, { textAlign: 'center', fontSize: name.length > 11 ? 12 : 14, padding: 5 }]}
              numberOfLines={2}
            >
              {name}
            </Text>
            {people.length > 0 && <Text style={[ui.sub, { textAlign: 'center', fontSize: 11, paddingBottom: 5 }]}>{living(people, i)}</Text>}
          </Pressable>
        ))}
    </View>
  );
}

export function MakeSpace({ rooms, save }: { rooms: Space[]; save: (room: Space) => void }) {
  const taken = (name: string) => rooms.some((r) => r.name.toLowerCase() === name.toLowerCase());
  // Start on a place that isn't in town yet.
  const [theme, set] = useState(() => Math.max(0, templates.findIndex((t) => !taken(t.name))));
  const [name, type] = useState('');
  const suggestion = freshName(templates[theme]!.name, taken);
  const label = name.trim() || suggestion;
  const exists = taken(label);
  return (
    <>
      <View style={ui.row}>
        <Field
          style={ui.fill}
          maxLength={24}
          placeholder={suggestion}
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
