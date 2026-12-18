import { GamePress as Pressable } from './Sakuga';
import { useState, useEffect } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Friend, type Space, templates, search, markers } from './model';
import { TownIcon } from '../../ui/TownIcon';
import { type DemoSession } from '../demo/session';
import { Badge, Button, Field, ui, honey, mint, ink, marks } from './kit';
import { Scene, Sprite } from './Art';

export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const safe = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[
        StyleSheet.absoluteFill,
        { justifyContent: 'flex-end', backgroundColor: '#38273550', paddingTop: safe.top + 8 },
      ]}
    >
      <View style={StyleSheet.absoluteFill} onTouchEnd={close} accessibilityLabel="Dismiss" />
      <View
        style={[
          ui.panel,
          {
            width: '100%',
            maxWidth: 560,
            maxHeight: '94%',
            alignSelf: 'center',
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
            borderBottomWidth: 0,
            paddingBottom: safe.bottom + 14,
          },
        ]}
      >
        <View style={ui.row}>
          <Text style={[ui.title, ui.fill]} accessibilityRole="header">
            {title}
          </Text>
          <Button icon="close" label="Close" onPress={close} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

export function Lookup({
  all,
  rooms,
  blocked,
  choose,
}: {
  all: Friend[];
  rooms: Space[];
  blocked: Record<number, number>;
  choose: (f: Friend) => void;
}) {
  const [q, query] = useState('');
  const list = search(all, rooms, q);
  return (
    <>
      <Field placeholder="Name, email or space" value={q} onChangeText={query} autoFocus />
      {!list.length && <Text style={ui.sub}>No matches. Try a shorter name.</Text>}
      {list.map((f) => (
        <Pressable
          accessibilityRole="button"
          disabled={!!blocked[f.id]}
          style={ui.entry}
          key={f.id}
          onPress={() => choose(f)}
        >
          <Badge mark={f.badge} marker={f.marker} />
          <View style={ui.fill}>
            <Text style={ui.name}>{f.name}</Text>
            <Text style={ui.sub}>{f.identity}</Text>
          </View>
          {blocked[f.id] ? (
            <Text style={ui.sub}>💨 {blocked[f.id]}s</Text>
          ) : (
            <TownIcon name="next" color={ink} />
          )}
        </Pressable>
      ))}
    </>
  );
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
              <Scene width={side - 4} height={side * 0.76} theme={theme} />
              <Text style={{ position: 'absolute', bottom: 3, left: 3, fontSize: 20 }}>
                {templates[theme]!.mark}
              </Text>
            </View>
            <Text
              style={[ui.name, { textAlign: 'center', fontSize: 14, padding: 5 }]}
              numberOfLines={1}
              adjustsFontSizeToFit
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
          label="Create space"
          icon="done"
          tint={mint}
          disabled={exists}
          onPress={() => save({ name: label, theme })}
        />
      </View>
      {exists && <Text style={ui.sub}>Give your space a unique name.</Text>}
      <SpaceGrid list={templates.map((t, i) => ({ name: t.name, theme: i }))} selected={theme} choose={set} />
    </>
  );
}

export function Details({
  session,
  friend,
  move,
  style,
  run,
  badge,
}: {
  session: DemoSession;
  friend: Friend;
  move: () => void;
  style: () => void;
  run: () => void;
  badge: () => void;
}) {
  const [answer, type] = useState('');
  const [message, say] = useState('');
  const [value, show] = useState('');
  const question = session.question(friend.id);
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => show(''), 12000);
    return () => clearTimeout(timer);
  }, [value]);
  function reveal() {
    if (value) {
      show('');
      return;
    }
    const result = session.reveal(friend.id, answer);
    type('');
    if (result.status === 'wrong')
      say(result.left === 1 ? 'One try left. Then I run for a minute!' : 'Two tries left.');
    if (result.status === 'running' || result.status === 'unavailable') run();
    if (result.status === 'visible') {
      say('');
      show(result.value);
    }
  }
  return (
    <>
      <View
        style={[
          ui.row,
          {
            backgroundColor: '#F9E9BE',
            paddingHorizontal: 12,
            borderRadius: 19,
            borderColor: '#DAB983',
            borderBottomWidth: 4,
          },
        ]}
      >
        <View style={{ marginTop: -12, paddingBottom: 9 }}>
          <Sprite size={96} friend={friend} />
        </View>
        <Text style={[ui.name, ui.fill]}>{friend.identity}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Change badge" onPress={badge}>
          <Badge mark={friend.badge} marker={friend.marker} />
        </Pressable>
      </View>
      {!!question && !value && (
        <>
          <Text style={ui.name}>{question}</Text>
          <Field
            placeholder="Your answer"
            secureTextEntry
            value={answer}
            onChangeText={type}
            onSubmitEditing={reveal}
          />
        </>
      )}
      {!!message && (
        <Text accessibilityRole="alert" style={ui.sub}>
          {message}
        </Text>
      )}
      <View style={ui.row}>
        <Text
          style={[
            ui.field,
            ui.fill,
            { fontFamily: friend.note ? 'Round' : 'monospace', paddingVertical: 13 },
          ]}
        >
          {value || '••••••••••'}
        </Text>
        <Button
          label={value ? (friend.note ? 'Hide note' : 'Hide password') : 'Reveal for 12 seconds'}
          icon={value ? 'hidden' : 'eyes'}
          disabled={!!question && !value && !answer.trim()}
          tint={honey}
          onPress={reveal}
        />
      </View>
      <View style={ui.row}>
        <Text style={[ui.sub, ui.fill]}>{value ? 'Hides in 12s' : ''}</Text>
        <Button label="Choose badge" icon="photo" onPress={badge} />
        <Button label="Change appearance" icon="outfit" onPress={style} />
        <Button label="Move to space" icon="layers" onPress={move} />
      </View>
    </>
  );
}

function MarkerPicker({ marker, choose }: { marker?: number; choose: (marker?: number) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.sub}>Account marker · optional</Text>
      <View style={[ui.row, { gap: 5, flexWrap: 'wrap' }]}>
        {[undefined, ...markers].map((item, index) => {
          const id = item ? index - 1 : undefined;
          const selected = id === marker;
          return (
            <Pressable
              key={index}
              accessibilityRole="radio"
              accessibilityLabel={item?.label ?? 'No marker'}
              accessibilityState={{ checked: selected }}
              onPress={() => choose(id)}
              style={[
                ui.center,
                {
                  width: 44,
                  height: 44,
                  borderRadius: 16,
                  borderWidth: selected ? 3 : 1,
                  borderColor: selected ? ink : '#CBBEA7',
                  backgroundColor: item?.tint ?? 'white',
                },
              ]}
            >
              <Text style={{ color: ink, fontSize: 21 }}>{item?.symbol ?? '×'}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
function SessionNotice() {
  return <Text style={ui.sub}>Practice only. Locking or leaving clears this entry.</Text>;
}

export function BadgePicker({
  badge,
  marker,
  choose,
  set,
  pick,
}: {
  badge: string;
  marker?: number;
  choose: (marker?: number) => void;
  set: (s: string) => void;
  pick: () => void;
}) {
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {marks.map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityLabel={m}
            onPress={() => set(m)}
            style={{ padding: 4, borderRadius: 17, backgroundColor: badge === m ? honey : undefined }}
          >
            <Badge mark={m} />
          </Pressable>
        ))}
      </View>
      <View style={ui.row}>
        <Badge mark={badge || '?'} marker={marker} />
        <Field
          style={ui.fill}
          placeholder="Emoji or initials"
          maxLength={12}
          value={marks.includes(badge) || badge.startsWith('data:') ? '' : badge}
          onChangeText={set}
        />
        <Button label="Pick photo or GIF" icon="photo" onPress={pick} />
      </View>
      <MarkerPicker marker={marker} choose={choose} />
    </>
  );
}

export function AddLogin({
  session,
  rooms,
  initial,
  id,
  save,
  photo,
  pick,
}: {
  session: DemoSession;
  rooms: Space[];
  initial: number;
  id: number;
  save: (f: Friend) => void;
  photo?: string;
  pick: () => void;
}) {
  const [name, setName] = useState('');
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [guard, toggle] = useState(false);
  const [marker, chooseMarker] = useState<number>();
  const [badge, set] = useState(photo ?? '🍓');
  const [space, place] = useState(initial);
  const [sprite, change] = useState(id % 6);
  const valid = !!(
    name.trim() &&
    identity.trim() &&
    password.trim() &&
    badge.trim() &&
    (!guard || (question.trim() && answer.trim()))
  );
  const friend = { id, name: name.trim(), identity: identity.trim(), space, sprite, badge, marker };
  function submit() {
    if (valid && session.add(id, guard ? { password, question, answer } : { password })) save(friend);
  }
  return (
    <>
      <Text style={ui.sub}>Fictional details only. Locking clears this demo.</Text>
      <View style={[ui.row, { justifyContent: 'center' }]}>
        <Sprite friend={friend} size={76} />
        <Button label="Shuffle resident" icon="shuffle" onPress={() => change((sprite + 1) % 6)} />
        <Pressable
          style={[ui.button, ui.fill]}
          accessibilityRole="button"
          accessibilityLabel="Next space"
          onPress={() => place((space + 1) % rooms.length)}
        >
          <Text style={ui.name}>
            {templates[rooms[space]!.theme]!.mark} {rooms[space]!.name} ›
          </Text>
        </Pressable>
      </View>
      <BadgePicker marker={marker} choose={chooseMarker} badge={badge} set={set} pick={pick} />
      <Field
        placeholder="Service name"
        value={name}
        onChangeText={(s) => {
          setName(s);
          const match = marks.slice(0, 5).find((m) => s.toLowerCase().includes(m.toLowerCase()));
          if (match && badge === '🍓') set(match);
        }}
      />
      <Field placeholder="Email or username" value={identity} onChangeText={setIdentity} />
      <Field placeholder="Fictional password" secureTextEntry value={password} onChangeText={setPassword} />
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: guard }}
        style={ui.row}
        onPress={() => toggle(!guard)}
      >
        <TownIcon name="question" color={ink} />
        <Text style={[ui.name, ui.fill]}>Ask before revealing</Text>
        <View style={[ui.button, { backgroundColor: guard ? mint : '#FFF' }]}>
          <TownIcon name={guard ? 'done' : 'add'} color={ink} />
        </View>
      </Pressable>
      {guard && (
        <>
          <Field placeholder="Your question" value={question} onChangeText={setQuestion} />
          <Field placeholder="Fictional answer" secureTextEntry value={answer} onChangeText={setAnswer} />
          <Text style={ui.sub}>Answers are case-sensitive. Three misses send me running for 60 seconds.</Text>
        </>
      )}
      <SessionNotice />
      <Button label="Save login" icon="done" tint={mint} disabled={!valid} onPress={submit} />
    </>
  );
}

export function WriteNote({
  ordinal,
  session,
  id,
  sprite,
  room,
  save,
}: {
  session: DemoSession;
  id: number;
  ordinal: number;
  sprite: number;
  room: number;
  save: (friend: Friend) => void;
}) {
  const [body, write] = useState('');
  const [label, name] = useState('');
  const [guard, toggle] = useState(false);
  const [question, ask] = useState('');
  const [answer, respond] = useState('');
  const valid = !!body.trim() && (!guard || !!(question.trim() && answer.trim()));
  const owner: Friend = {
    id,
    space: room,
    sprite,
    name: label.trim() || 'Memory ' + ordinal,
    identity: 'Private note',
    badge: '✉',
    note: true,
    originRoom: room,
  };
  return (
    <>
      <View style={ui.row}>
        <Sprite friend={owner} size={80} />
        <View style={ui.fill}>
          <Text style={ui.name}>A memory for this visit</Text>
          <Text style={ui.sub}>Use fictional text. Only the nickname is searchable.</Text>
        </View>
      </View>
      <Field placeholder="Visible nickname (optional)" value={label} maxLength={32} onChangeText={name} />
      <Field
        placeholder="Write a note"
        value={body}
        onChangeText={write}
        multiline
        maxLength={1500}
        spellCheck={false}
        autoCorrect={false}
        style={{ height: 128, textAlignVertical: 'top', paddingTop: 12 }}
      />
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: guard }}
        style={ui.row}
        onPress={() => toggle(!guard)}
      >
        <TownIcon name="question" color={ink} />
        <Text style={[ui.name, ui.fill]}>Ask before revealing</Text>
        <View style={[ui.button, { backgroundColor: guard ? mint : '#fff' }]}>
          <TownIcon name={guard ? 'done' : 'add'} color={ink} />
        </View>
      </Pressable>
      {guard && (
        <>
          <Field placeholder="Your question" value={question} onChangeText={ask} />
          <Field placeholder="Your answer" secureTextEntry value={answer} onChangeText={respond} />
        </>
      )}
      <SessionNotice />
      <Button
        label="Save note"
        tint={mint}
        icon="done"
        disabled={!valid}
        onPress={() => {
          if (valid && session.addNote(id, body, guard ? question : undefined, guard ? answer : undefined))
            save(owner);
        }}
      />
    </>
  );
}
