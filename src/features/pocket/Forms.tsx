import { GamePress as Pressable } from './Sakuga';
import { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  StyleSheet,
  Modal,
  AppState,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Friend, type Space, templates, search, markers } from './model';
import { TownIcon } from '../../ui/TownIcon';
import { type DemoSession } from '../demo/session';
import { Badge, Button, Field, ui, honey, mint, ink, Still } from './kit';
import { appearance, pack, Scene, Sprite } from './Art';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import type { Appearance } from '../../contracts/appearance';
import {
  badgeCategories,
  badgeCategory,
  categoryMarks,
  importBadgeImage,
  isBadgeImage,
  marks,
  savedImages,
  moveSavedImage,
  removeSavedImage,
  type BadgeCategory,
} from './badgeLibrary';
import { AutofillControls } from '../demo/AutofillControls';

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
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        show('');
        type('');
        say('');
      }
    });
    return () => subscription.remove();
  }, []);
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
      <AutofillControls session={session} friend={friend} />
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
      <Text style={ui.sub}>A little extra marker (optional)</Text>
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
export function BadgePicker({
  badge,
  marker,
  head,
  choose,
  set,
  setHead,
}: {
  badge: string;
  marker?: number;
  head?: string;
  choose: (marker?: number) => void;
  set: (s: string) => void;
  setHead: (head?: string) => void;
}) {
  const [category, categorize] = useState<BadgeCategory>(() => badgeCategory(badge));
  const [images, refresh] = useState(() => savedImages(category));
  const [busy, working] = useState(false);
  const [feedback, message] = useState('');
  const [organizing, organize] = useState(false);
  useEffect(() => {
    refresh(savedImages(category));
    message('');
    organize(false);
  }, [category]);
  async function pick(animated: boolean) {
    if (busy) return;
    working(true);
    message('');
    try {
      const photo = await importBadgeImage(category, animated);
      if (photo) {
        refresh(savedImages(category));
        set(photo);
        message('Saved to your image collection!');
      }
    } catch {
      message('Try a smaller JPG, PNG or GIF under 3 MB.');
    } finally {
      working(false);
    }
  }
  function moveImage(target: BadgeCategory) {
    try {
      moveSavedImage(badge, target);
      organize(false);
      categorize(target);
    } catch {
      message('Couldn’t move that photo. Try again.');
    }
  }
  function removeImage() {
    Alert.alert('Remove this photo?', 'Residents using the photo can keep it for this visit.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          try {
            removeSavedImage(badge);
            refresh(savedImages(category));
            organize(false);
            message('Removed from your collection.');
          } catch {
            message('Couldn’t remove that photo. Try again.');
          }
        },
      },
    ]);
  }
  return (
    <>
      <Text style={ui.name}>Pick a little something that feels right.</Text>
      <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
        {badgeCategories.map(({ id, label }) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: id === category }}
            disabled={busy}
            onPress={() => categorize(id)}
            style={[
              ui.button,
              { paddingHorizontal: 10, minHeight: 36, backgroundColor: category === id ? honey : '#FFFDF4' },
            ]}
          >
            <Text style={ui.sub}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {[...categoryMarks[category], ...images].map((mark, index) => (
          <Pressable
            key={mark}
            accessibilityRole="button"
            accessibilityLabel={isBadgeImage(mark) ? 'Saved image ' + (index + 1) : mark}
            accessibilityState={{ selected: badge === mark }}
            onPress={() => set(mark)}
            style={{
              width: 70,
              minHeight: 67,
              alignItems: 'center',
              padding: 5,
              borderRadius: 16,
              borderColor: badge === mark ? ink : '#E9D8BA',
              borderWidth: badge === mark ? 2 : 1,
              backgroundColor: badge === mark ? honey : '#FFFDF4',
            }}
          >
            <Badge mark={mark} />
            <Text style={[ui.sub, { fontSize: 11 }]} numberOfLines={1}>
              {isBadgeImage(mark) ? 'Photo' : mark}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={ui.row}>
        <Badge mark={badge || '?'} marker={marker} />
        <Field
          style={ui.fill}
          placeholder="Emoji or initials"
          maxLength={12}
          value={marks.includes(badge) || isBadgeImage(badge) ? '' : badge}
          onChangeText={set}
        />
      </View>
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        <Button label="Crop and add a photo" icon="photo" disabled={busy} onPress={() => void pick(false)}>
          <Text style={[ui.sub, { paddingHorizontal: 10, paddingBottom: 3 }]}>Crop a photo</Text>
        </Button>
        <Button label="Add an animated GIF" disabled={busy} onPress={() => void pick(true)}>
          <Text style={[ui.sub, { paddingHorizontal: 10 }]}>Add GIF</Text>
        </Button>
      </View>
      <Text style={ui.sub}>Photos you add stay in this collection on your device.</Text>
      {images.includes(badge) && (
        <>
          <View style={[ui.row, { gap: 6 }]}>
            <Button label="Move saved photo" icon="layers" onPress={() => organize(!organizing)}>
              <Text style={[ui.sub, { paddingHorizontal: 8 }]}>Move photo</Text>
            </Button>
            <Button label="Remove saved photo" icon="close" onPress={removeImage}>
              <Text style={[ui.sub, { paddingHorizontal: 8 }]}>Remove</Text>
            </Button>
          </View>
          {organizing && (
            <View style={[ui.row, { flexWrap: 'wrap' }]}>
              {badgeCategories
                .filter(({ id }) => id !== category)
                .map(({ id, label }) => (
                  <Button key={id} label={'Move photo to ' + label} onPress={() => moveImage(id)}>
                    <Text style={[ui.sub, { paddingHorizontal: 8 }]}>{label}</Text>
                  </Button>
                ))}
            </View>
          )}
        </>
      )}
      {!!feedback && (
        <Text accessibilityLiveRegion="polite" style={ui.sub}>
          {feedback}
        </Text>
      )}
      {(head || isBadgeImage(badge)) && (
        <View style={ui.row}>
          {head && <Badge mark={head} />}
          <View style={ui.fill}>
            <Text style={ui.name}>Photo face</Text>
            <Text style={ui.sub}>Let your photo be this resident’s face.</Text>
          </View>
          {head && (
            <Button label="Restore character face" icon="close" onPress={() => setHead(undefined)}>
              <Text style={[ui.sub, { paddingHorizontal: 6, fontSize: 12 }]}>Reset face</Text>
            </Button>
          )}
          {isBadgeImage(badge) && head !== badge && (
            <Button label="Use photo as face" icon="done" tint={mint} onPress={() => setHead(badge)}>
              <Text style={[ui.sub, { paddingHorizontal: 6, fontSize: 12 }]}>Use face</Text>
            </Button>
          )}
        </View>
      )}
      <MarkerPicker marker={marker} choose={choose} />
    </>
  );
}

type ResidentLook = Pick<Friend, 'sprite' | 'look' | 'badge' | 'marker' | 'head'>;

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
      <Sheet title="Customize" close={done}>
        <View style={[ui.row, { justifyContent: 'center' }]}>
          <Sprite friend={friend} size={100} />
          <Button
            label="Shuffle resident"
            icon="shuffle"
            onPress={() =>
              change({
                ...current,
                sprite: (friend.sprite + 1) % 6,
                look: undefined,
              })
            }
          />
          {pack && (
            <Button
              label="Clothes and hair"
              icon="outfit"
              onPress={() => dress(friend.look ?? appearance(friend.sprite))}
            />
          )}
        </View>
        <BadgePicker
          badge={friend.badge}
          marker={friend.marker}
          head={friend.head}
          choose={(marker) => change({ ...current, marker })}
          set={(badge) => change({ ...current, badge })}
          setHead={(head) => change({ ...current, head })}
        />
        <Button
          label="Done customizing"
          icon="done"
          tint={mint}
          disabled={!friend.badge.trim()}
          onPress={done}
        >
          <Text style={[ui.name, { paddingBottom: 4 }]}>Looks good!</Text>
        </Button>
        {pack && outfit && (
          <Modal visible animationType="slide" onRequestClose={() => dress(undefined)}>
            <AppearanceEditor
              appearance={outfit}
              manifest={pack}
              resetAppearance={appearance(friend.sprite)!}
              residentLabel={friend.name || 'New resident'}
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

function saveWithGuard(enabled: boolean, question: string, answer: string, save: (guarded: boolean) => void) {
  const hasQuestion = !!question.trim();
  const hasAnswer = !!answer.trim();
  if (!enabled || (!hasQuestion && !hasAnswer)) {
    save(false);
  } else if (hasQuestion && hasAnswer) {
    save(true);
  } else {
    Alert.alert('Save without a question?', 'Add both a question and an answer to use this extra check.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Save without question', onPress: () => save(false) },
    ]);
  }
}

function GuardToggle({ guard, toggle }: { guard: boolean; toggle: (enabled: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: guard }}
      style={[ui.row, { paddingVertical: 3 }]}
      onPress={() => toggle(!guard)}
    >
      <TownIcon name="question" color={ink} />
      <Text style={[ui.name, ui.fill]}>Ask before revealing (optional)</Text>
      <View
        style={[
          ui.center,
          {
            width: 34,
            height: 34,
            borderRadius: 10,
            borderColor: ink,
            borderWidth: 2,
            backgroundColor: guard ? mint : 'white',
          },
        ]}
      >
        {guard && <TownIcon name="done" color={ink} size={23} />}
      </View>
    </Pressable>
  );
}

function CustomizeButton({ customize }: { customize: () => void }) {
  return (
    <Button label="Customize resident" icon="outfit" tint={honey} onPress={customize}>
      <Text style={[ui.sub, { paddingHorizontal: 12, paddingBottom: 4 }]}>Customize</Text>
    </Button>
  );
}

export function AddLogin({
  session,
  rooms,
  initial,
  id,
  save,
  initialSprite,
  onNote,
}: {
  session: DemoSession;
  rooms: Space[];
  initial: number;
  id: number;
  save: (f: Friend) => void;
  initialSprite?: number;
  onNote?: () => void;
}) {
  const [name, setName] = useState('');
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [guard, toggle] = useState(false);
  const [look, style] = useState<ResidentLook>({ sprite: initialSprite ?? id % 6, badge: '🍓' });
  const [customizing, customize] = useState(false);
  const [space, place] = useState(initial);
  const valid = !!(name.trim() && identity.trim() && password.trim() && look.badge.trim());
  const friend: Friend = {
    id,
    name: name.trim(),
    identity: identity.trim(),
    space,
    ...look,
    originRoom: initialSprite === undefined ? undefined : initial,
    originSprite: initialSprite,
  };
  function submit() {
    if (valid)
      saveWithGuard(guard, question, answer, (guarded) => {
        if (session.add(id, guarded ? { password, question, answer } : { password })) save(friend);
      });
  }
  return (
    <>
      {customizing && <ResidentCustomization friend={friend} change={style} done={() => customize(false)} />}
      <View style={[ui.row, { justifyContent: 'center' }]}>
        <Sprite friend={friend} size={76} />
        <CustomizeButton customize={() => customize(true)} />
        <Pressable
          style={[ui.button, ui.fill, { paddingHorizontal: 5 }]}
          accessibilityRole="button"
          accessibilityLabel="Next space"
          onPress={() => place((space + 1) % rooms.length)}
        >
          <Text style={ui.name}>
            {templates[rooms[space]!.theme]!.mark} {rooms[space]!.name} ›
          </Text>
        </Pressable>
      </View>
      <Field
        placeholder="Service name"
        value={name}
        onChangeText={(s) => {
          setName(s);
          const match = marks.find((mark) => s.toLowerCase().includes(mark.toLowerCase()));
          if (match && look.badge === '🍓') style({ ...look, badge: match });
        }}
      />
      <Field placeholder="Email or username" value={identity} onChangeText={setIdentity} />
      <Field placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
      <GuardToggle guard={guard} toggle={toggle} />
      {guard && (
        <>
          <Field placeholder="Your question" value={question} onChangeText={setQuestion} />
          <Field placeholder="Your answer" secureTextEntry value={answer} onChangeText={setAnswer} />
          <Text style={ui.sub}>Answers are case-sensitive. Three misses send me running for a minute.</Text>
        </>
      )}
      <Button label="Save login" icon="done" tint={mint} disabled={!valid} onPress={submit}>
        <Text style={[ui.name, { paddingBottom: 4 }]}>Save login</Text>
      </Button>
      {onNote && (
        <Button label="Write a note instead" icon="edit" onPress={onNote}>
          <Text style={[ui.sub, { paddingBottom: 4 }]}>Write a note instead</Text>
        </Button>
      )}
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
  const [look, style] = useState<ResidentLook>({ sprite, badge: '✉' });
  const [customizing, customize] = useState(false);
  const valid = !!body.trim() && !!look.badge.trim();
  const owner: Friend = {
    id,
    space: room,
    name: label.trim() || 'Memory ' + ordinal,
    identity: 'Private note',
    note: true,
    originRoom: room,
    originSprite: sprite,
    ...look,
  };
  return (
    <>
      {customizing && <ResidentCustomization friend={owner} change={style} done={() => customize(false)} />}
      <View style={ui.row}>
        <Sprite friend={owner} size={80} />
        <View style={ui.fill}>
          <Text style={ui.name}>A little memory</Text>
          <Text style={ui.sub}>Find it later by its nickname.</Text>
        </View>
        <CustomizeButton customize={() => customize(true)} />
      </View>
      <Field placeholder="Nickname (optional)" value={label} maxLength={32} onChangeText={name} />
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
      <GuardToggle guard={guard} toggle={toggle} />
      {guard && (
        <>
          <Field placeholder="Your question" value={question} onChangeText={ask} />
          <Field placeholder="Your answer" secureTextEntry value={answer} onChangeText={respond} />
        </>
      )}
      <Button
        label="Save note"
        tint={mint}
        icon="done"
        disabled={!valid}
        onPress={() => {
          if (valid)
            saveWithGuard(guard, question, answer, (guarded) => {
              if (session.addNote(id, body, guarded ? question : undefined, guarded ? answer : undefined))
                save(owner);
            });
        }}
      >
        <Text style={[ui.name, { paddingBottom: 4 }]}>Save note</Text>
      </Button>
    </>
  );
}
