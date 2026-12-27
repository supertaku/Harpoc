import { useContext, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Field, Labelled, Still, Wide, ink, mint, ui } from './kit';
import { board } from './maps/board';
import { freshName, isArrivals, lookOf, templates, type Friend, type Space } from './model';
import { GamePress as Pressable } from './Sakuga';
import { Scene } from './Scene';
import { Footer } from './Sheet';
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

const tall = (side: number) => ((side - 4) * board.height) / board.width;
function living(people: Friend[], place: number) {
  const logins = people.filter((friend) => friend.space === place && !friend.empty && !friend.note).length;
  return logins === 1 ? '1 login' : logins ? `${logins} logins` : 'No logins yet';
}

export function SpaceGrid({
  list,
  selected,
  choose,
  people = [],
  notes = [],
}: {
  list: Space[];
  // What a place is good for, under its name.
  notes?: readonly string[];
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
            accessibilityLabel={[name, notes?.[i], people.length ? living(people, i) : ''].filter(Boolean).join(', ')}
            accessibilityState={{ selected: i === selected }}
            onPress={() => choose(i)}
            style={{
              width: side,
              borderRadius: 14,
              borderColor: i === selected ? ink : '#DCC8A7',
              borderWidth: 2,
              backgroundColor: i === selected ? mint : '#FFFDF4',
              overflow: 'hidden',
            }}
          >
            <View pointerEvents="none" style={{ height: side * 0.76, overflow: 'hidden' }}>
              {/* A place is as tall as a phone. The card looks in on the upper half of it. */}
              <View style={{ height: tall(side), marginTop: tall(side) * -0.13 }}>
                <InTurn turn={i}>
                  <Scene width={side - 4} height={tall(side)} theme={theme} />
                </InTurn>
              </View>
              <Text style={{ position: 'absolute', bottom: 3, left: 3, fontSize: 20 }}>
                {lookOf(theme).mark}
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
            {!!notes[i] && <Text style={[ui.sub, { textAlign: 'center', fontSize: 11, paddingBottom: 5, marginTop: -4 }]}>{notes[i]}</Text>}
            {people.length > 0 && <Text style={[ui.sub, { textAlign: 'center', fontSize: 11, paddingBottom: 5 }]}>{living(people, i)}</Text>}
          </Pressable>
        ))}
    </View>
  );
}

// What most people keep logins for comes first, then everywhere else.
const useful = [['Office', 'Work'], ['Downtown', 'Banks'], ['Café', 'Social media'], ['Cozy home', 'Everything else']] as const;
export const placeOrder = [...useful.map(([title]) => templates.findIndex(({ name }) => name === title)),
  ...templates.map((_, i) => i).filter((i) => !useful.some(([title]) => title === templates[i]!.name))];
const purposes = useful.map(([, purpose]) => purpose);

export function MakeSpace({ rooms, save }: { rooms: Space[]; save: (room: Space) => void }) {
  // New arrivals is the lab, so no other place can have that name.
  const taken = (name: string) => isArrivals(name) || rooms.some((r) => r.name.toLowerCase() === name.toLowerCase());
  // Start on a place that isn't in town yet.
  const [theme, set] = useState(() => placeOrder.find((i) => !taken(templates[i]!.name)) ?? placeOrder[0]!);
  const [name, type] = useState('');
  const suggestion = freshName(templates[theme]!.name, taken);
  const label = name.trim() || suggestion;
  const exists = taken(label);
  return (
    <>
      <Labelled label="Name" aside={<Text style={ui.sub}>Optional</Text>}><Field maxLength={24} placeholder={suggestion} accessibilityLabel="Name" value={name} onChangeText={type} /></Labelled>
      {exists && <Text style={ui.sub}>You already have a place with that name.</Text>}
      <SpaceGrid list={placeOrder.map((i) => ({ name: templates[i]!.name, theme: i }))} notes={purposes} selected={placeOrder.indexOf(theme)} choose={(i) => set(placeOrder[i]!)} />
      <Footer><Wide icon="map" look="main" label={`Build ${label}`} disabled={exists} onPress={() => save({ name: label, theme })} /></Footer>
    </>
  );
}
