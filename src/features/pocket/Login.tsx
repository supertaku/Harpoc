import { useContext, useEffect, useState } from 'react';
import { AppState, ScrollView, Text, View } from 'react-native';
import { Alert } from './Ask';
import Animated, {
  useAnimatedStyle, useSharedValue, withSequence, withTiming, ZoomIn,
} from 'react-native-reanimated';
import { TownIcon } from '../../ui/TownIcon';
import { words } from '../../copy';
import { phoneTools } from '../demo/autofill';
import type { DemoSession } from '../demo/session';
import { opinionOf } from '../demo/checkup';
import { hasUsername, noUsername } from '../demo/same';
import { longestMemo } from '../demo/vaultDocument';
import { Arrive } from './Arrive';
import { play } from './audio';
import { Sprite } from './Sprite';
import { FillsIn } from './FillsIn';
import { guessBadge, guessPlace, plainKey } from './guess';
import { DressUpRow, type ResidentLook } from './DressUp';
import { GamePress } from './Sakuga';
import { Badge, Button, Field, PasswordField, Still, Tile, Wide, honey, ink, mint, ui } from './kit';
import { templates, type Friend, type Space } from './model';
import { Opinion } from './Opinion';
import { PasswordMaker } from './PasswordMaker';
import { refused } from './refused';
import { Reveal } from './Sheet';
import { askAboutTwin } from './twins';

// Tells the panel that leaving now would lose something typed.
type Touched = (typed: boolean) => void;

export function Line({ label, value, children, mono }: {
  label: string;
  value: string;
  children?: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={ui.sub}>{label}</Text>
      <View style={[ui.row, { gap: 7 }]}>
        <Text selectable={false} style={[ui.field, ui.fill, { fontFamily: mono ? 'monospace' : 'Round', paddingVertical: 13 }]}>{value}</Text>
        {children}
      </View>
    </View>
  );
}

// A happy hop with a floating heart each time their login is used.
function Joy({ beat, children }: { beat: number; children: React.ReactNode }) {
  const still = useContext(Still);
  const jump = useSharedValue(0);
  const heart = useSharedValue(0);
  useEffect(() => {
    if (!beat || still) return;
    const hop = (height: number) => [withTiming(-height, { duration: 110 }), withTiming(0, { duration: 120 })];
    jump.value = withSequence(...hop(13), ...hop(7));
    heart.value = 0;
    heart.value = withTiming(1, { duration: 950 });
  }, [beat, still, jump, heart]);
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: jump.value }] }));
  const love = useAnimatedStyle(() => ({
    opacity: heart.value === 0 ? 0 : 1 - heart.value ** 3,
    transform: [{ translateY: -34 * heart.value }, { scale: 0.7 + heart.value * 0.5 }],
  }));
  return (
    <Animated.View style={body}>
      {children}
      <Animated.Text importantForAccessibility="no" style={[{ position: 'absolute', right: 2, top: 10, fontSize: 20 }, love]}>💛</Animated.Text>
    </Animated.View>
  );
}

export function Details({ session, friend, move, style, run, badge, remove, lock, changed, copied, touched }: {
  session: DemoSession;
  friend: Friend;
  move: () => void;
  style: () => void;
  run: () => void;
  badge: () => void;
  remove: () => void;
  lock: () => void;
  changed: (message: string) => void;
  copied: (message: string) => void;
  touched: Touched;
}) {
  const still = useContext(Still);
  const reveal = useContext(Reveal);
  const [answer, type] = useState('');
  const [accepted, accept] = useState('');
  const [message, say] = useState('');
  const [value, show] = useState('');
  const [mode, turn] = useState<'view' | 'edit' | 'question'>('view');
  const [body, hold] = useState('');
  const [more, expand] = useState(false);
  const [joy, cheer] = useState(0);
  const question = session.question(friend.id);
  const { changedAt } = session.about(friend.id);
  const seconds = friend.note ? 30 : 12;
  const secret = friend.note ? 'note' : 'password';
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') return;
      show('');
      type('');
      accept('');
      say('');
      // Something behind a secret question asks again. Any other half-made change waits behind the cover.
      if (!question) return;
      hold('');
      turn('view');
    });
    return () => subscription.remove();
  }, [question]);
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => show(''), seconds * 1000);
    return () => clearTimeout(timer);
  }, [value, seconds]);
  // A question is asked once per visit to this card.
  function read(): string | undefined {
    const given = answer.trim() || accepted;
    const result = session.reveal(friend.id, given);
    type('');
    if (result.status === 'visible') {
      say('');
      if (question) accept(given);
      return result.value;
    }
    play('oops');
    if (result.status === 'wrong') say(result.left === 1 ? 'Not quite. One try left!' : 'Not quite. Two tries left.');
    if (result.status === 'running' || result.status === 'unavailable') run();
    if (result.status === 'error') {
      if (!session.active) lock();
      Alert.alert('Let’s try that again', words.locked);
    }
  }
  function copy(text: string | undefined, hidden: boolean, done: string) {
    if (!text) return;
    if (phoneTools()?.copyText(text, hidden)) {
      play('copy');
      cheer((n) => n + 1);
      copied(done);
    } else {
      play('oops');
      copied(words.copyFailed);
    }
  }
  const waiting = !!question && !accepted;
  if (mode === 'edit')
    return <EditLogin session={session} friend={friend} lock={lock} body={body} touched={touched}
      cancel={() => { hold(''); turn('view'); }} saved={() => { hold(''); turn('view'); show(''); changed(words.updated); }} />;
  if (mode === 'question')
    return <AskQuestion save={(q, a) => {
      if (!session.addQuestion(friend.id, q, a)) return Alert.alert('Not saved', words.notSaved);
      turn('view');
      changed('Secret question added.');
    }} cancel={() => turn('view')} fills={!friend.note} />;
  return (
    <>
      <View style={[ui.row, { backgroundColor: '#F9E9BE', paddingHorizontal: 12, borderRadius: 19, borderColor: '#DAB983', borderBottomWidth: 4 }]}>
        <Animated.View entering={still ? undefined : ZoomIn.springify().damping(11).stiffness(190)} style={{ marginTop: -12, paddingBottom: 9 }}>
          <Joy beat={joy}><Sprite size={96} friend={friend} /></Joy>
        </Animated.View>
        <Text style={[ui.name, ui.fill]}>{friend.note ? 'I’m keeping your note safe.' : 'I’m looking after this login.'}</Text>
        <GamePress accessibilityRole="button" accessibilityLabel="Change icon" onPress={badge}>
          <Badge mark={friend.badge} marker={friend.marker} />
        </GamePress>
      </View>
      {!friend.note && (
        <Line label="Username, email or phone" value={friend.identity}>
          {hasUsername(friend.identity) && <Button icon="copy" label="Copy username" onPress={() => copy(friend.identity, false, words.usernameCopied)} />}
        </Line>
      )}
      {waiting ? (
        <Arrive style={{ gap: 8 }}>
          <Text style={ui.name}>{question}</Text>
          <View style={ui.row}>
            <Field style={ui.fill} placeholder="Your secret answer" secureTextEntry spellCheck={false} textContentType="none"
              value={answer} onChangeText={type} onSubmitEditing={() => { const text = read(); if (text) show(text); }} />
            <Button icon="eyes" label={`Show ${secret}`} tint={honey} disabled={!answer.trim()}
              onPress={() => { const text = read(); if (text) show(text); }} />
          </View>
        </Arrive>
      ) : (
        <Line label={value ? `Hides again in ${seconds} seconds` : friend.note ? 'Note' : 'Password'} mono={!friend.note} value={value || '••••••••••'}>
          <Button icon={value ? 'hidden' : 'eyes'} label={value ? `Hide ${secret}` : `Show ${secret}`} tint={honey}
            onPress={() => show(value ? '' : read() ?? '')} />
          <Button icon="copy" label={`Copy ${secret}`} onPress={() => copy(read(), true, friend.note ? words.noteCopied : words.passwordCopied)} />
        </Line>
      )}
      {!friend.note && !!changedAt && <Text style={ui.sub}>Password saved on {shortDate(changedAt)}</Text>}
      {!friend.note && !waiting && <Extras session={session} id={friend.id} answer={accepted} lock={lock} changed={changed}
        copy={(text, done) => copy(text, true, done)} />}
      {!!message && <Text accessibilityRole="alert" style={ui.sub}>{message}</Text>}
      <FillsIn session={session} friend={friend} />
      <Wide icon="edit" label={friend.note ? 'Edit note' : 'Edit login'} disabled={waiting} onPress={() => {
        const text = friend.note ? read() : session.extras(friend.id, accepted)?.memo;
        if (text === undefined) return;
        hold(text);
        turn('edit');
      }} />
      <Wide plain icon={more ? 'up' : 'down'} label={more ? 'Show less' : 'Dress up, move and more'}
        onPress={() => { expand(!more); if (!more) reveal(); }} />
      {more && (
        <Arrive style={{ gap: 9 }}>
          <View style={[ui.row, { gap: 8 }]}>
            <Tile icon="outfit" label="Clothes" onPress={style} />
            <Tile icon="photo" label="Icon" onPress={badge} />
            <Tile icon="map" label="Move" onPress={move} />
          </View>
          {!question ? <Wide icon="question" label="Ask a secret question first" onPress={() => turn('question')} />
            : !waiting && <Wide icon="question" label="Stop asking the secret question" onPress={() => {
              const result = session.removeQuestion(friend.id, accepted);
              if (result === 'removed') { accept(''); changed('No more questions.'); }
              else refused(session, lock);
            }} />}
          <Wide icon="bin" tint="#FFE3DD" label={friend.note ? 'Delete note' : 'Delete login'} onPress={remove} />
        </Arrive>
      )}
    </>
  );
}

const shortDate = (time: number) => new Date(time).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });

// Something private that hides again by itself.
function Hidden({ label, name, get, copy, seconds = 30 }: {
  label: string; name: string; get: () => string | undefined; copy: (text: string | undefined) => void; seconds?: number;
}) {
  const [value, show] = useState('');
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => show(''), seconds * 1000);
    const subscription = AppState.addEventListener('change', (state) => { if (state !== 'active') show(''); });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [value, seconds]);
  return (
    <Line label={value ? `Hides again in ${seconds} seconds` : label} value={value || '••••••••••'}>
      <Button icon={value ? 'hidden' : 'eyes'} label={value ? `Hide ${name}` : `Show ${name}`} tint={honey} onPress={() => show(value ? '' : get() ?? '')} />
      <Button icon="copy" label={`Copy ${name}`} onPress={() => copy(get())} />
    </Line>
  );
}

// Extra details, and the passwords before this one in case a website never saved the new one.
function Extras({ session, id, answer, copy, changed, lock }: {
  session: DemoSession; id: number; answer: string; copy: (text: string | undefined, done: string) => void;
  changed: (message: string) => void; lock: () => void;
}) {
  const [open, expand] = useState(false);
  const { memo, old } = session.about(id);
  const list = open ? session.extras(id, answer)?.oldPasswords ?? [] : [];
  return (
    <>
      {memo && <Hidden label="Extra details" name="extra details" get={() => session.extras(id, answer)?.memo}
        copy={(text) => copy(text, words.detailsCopied)} />}
      {old > 0 && <Wide plain icon={open ? 'up' : 'down'} label={open ? 'Hide earlier passwords' : `Earlier passwords (${old})`} onPress={() => expand(!open)} />}
      {list.map(({ replacedAt }, i) => (
        <Hidden key={i + ':' + replacedAt} seconds={12} label={`Used until ${shortDate(replacedAt)}`} name={`earlier password ${i + 1}`}
          get={() => session.extras(id, answer)?.oldPasswords[i]?.value} copy={(text) => copy(text, words.passwordCopied)} />
      ))}
      {list.length > 0 && <Wide icon="bin" tint="#FFE3DD" label="Forget earlier passwords" onPress={() =>
        Alert.alert(words.forgetOldTitle, words.forgetOldBody, [
          { text: 'Keep them', style: 'cancel' },
          { text: 'Forget them', style: 'destructive', onPress: () => {
            if (!session.forgetOldPasswords(id)) return refused(session, lock);
            expand(false);
            changed('Forgotten!');
          } },
        ])} />}
    </>
  );
}

function EditLogin({ session, friend, body, cancel, saved, lock, touched }: {
  session: DemoSession;
  friend: Friend;
  // The note itself, or a login's extra details.
  body: string;
  cancel: () => void;
  saved: () => void;
  lock: () => void;
  touched: Touched;
}) {
  const [name, setName] = useState(friend.name);
  const [identity, setIdentity] = useState(hasUsername(friend.identity) ? friend.identity : '');
  const [secret, setSecret] = useState(friend.note ? body : '');
  const [memo, setMemo] = useState(friend.note ? '' : body);
  const reveal = useContext(Reveal);
  const [making, make] = useState(false);
  const ready = !!name.trim() && (!friend.note || !!secret.trim());
  const who = friend.note ? friend.identity : identity.trim() || noUsername;
  const dirty = name !== friend.name || who !== friend.identity || secret !== (friend.note ? body : '') || memo !== (friend.note ? '' : body);
  useEffect(() => { touched(dirty); }, [touched, dirty]);
  useEffect(() => () => touched(false), [touched]);
  function check() {
    // Renaming can turn it into a login that is already here.
    const twin = name.trim() !== friend.name || who !== friend.identity ? session.twinOf(friend.id, { name, identity: who }) : undefined;
    if (!twin || twin.friend.deletedAt) return save(false);
    Alert.alert('Wait… twins?!', `${twin.friend.name} already has this username. Are they two different logins?`, [
      { text: 'Yes, keep both', onPress: () => save(true) }, { text: 'Go back', style: 'cancel' },
    ], { pip: 'twins' });
  }
  // `different`: someone said it isn't the login it looks like now.
  function save(different: boolean) {
    const ok = session.edit(friend.id, friend.note
      ? { name, password: secret }
      : { name, identity: who, different, ...(memo.trim() !== body ? { memo } : {}), ...(secret.trim() ? { password: secret } : {}) });
    if (ok) saved();
    else refused(session, lock);
  }
  return (
    <>
      <Labelled label="Name"><Field placeholder="Name" value={name} onChangeText={setName} /></Labelled>
      {friend.note ? (
        <Labelled label="Note">
          <Field placeholder="Your note" value={secret} onChangeText={setSecret} multiline maxLength={1500} spellCheck={false}
            style={{ height: 128, textAlignVertical: 'top', paddingTop: 12 }} />
        </Labelled>
      ) : (
        <>
          <Labelled label="Username, email or phone">
            <Field placeholder="Leave empty if there isn’t one" accessibilityLabel="Username, email or phone" value={identity} onChangeText={setIdentity} spellCheck={false} textContentType="none" />
          </Labelled>
          {making ? <PasswordMaker use={(made) => { setSecret(made); make(false); }} cancel={() => make(false)} /> : (
            <Labelled label="New password" aside={<Opinion session={session} password={secret} name={name} identity={identity} id={friend.id} />}>
              <PasswordField placeholder="Keeps the old one if empty" maxLength={4096} value={secret} onChangeText={setSecret} />
              <Wide plain icon="wand" label="Make a strong one for me" onPress={() => { make(true); reveal(); }} />
            </Labelled>
          )}
          <Memo value={memo} change={setMemo} />
          <Text style={ui.sub}>Changing it here doesn’t change it in the app or website. Do that there too.</Text>
        </>
      )}
      <Wide icon="done" tint={mint} label="Save changes" disabled={!ready || making} onPress={check} />
      <Wide plain label="Cancel" onPress={() => !dirty ? cancel() : Alert.alert(words.leaveTitle, words.leaveBody, [
        { text: 'Stay', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: cancel },
      ])} />
    </>
  );
}

function Labelled({ label, aside, children }: { label: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={{ gap: 4 }}>
      <View style={[ui.row, { justifyContent: 'space-between', gap: 12 }, !!aside && { minHeight: 27 }]}>
        <Text style={ui.sub}>{label}</Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

function Memo({ value, change }: { value: string; change: (text: string) => void }) {
  return (
    <Labelled label="Extra details (optional)">
      <Field placeholder="PIN, account number, backup codes…" accessibilityLabel="Extra details" value={value} onChangeText={change} multiline
        maxLength={longestMemo} spellCheck={false} autoCorrect={false} style={{ height: 96, textAlignVertical: 'top', paddingTop: 12 }} />
    </Labelled>
  );
}

// A question only they can answer, while it is being typed.
function useQuestion() {
  const [question, ask] = useState('');
  const [answer, reply] = useState('');
  const [on, toggle] = useState(false);
  return { question, ask, answer, reply, on, toggle };
}
type Question = ReturnType<typeof useQuestion>;

function QuestionFields({ question, ask, answer, reply }: Pick<Question, 'question' | 'ask' | 'answer' | 'reply'>) {
  return (
    <>
      <Field placeholder="Your question" value={question} onChangeText={ask} spellCheck={false} />
      <Field placeholder="Your secret answer" secureTextEntry value={answer} onChangeText={reply} spellCheck={false} textContentType="none" />
    </>
  );
}

function AskQuestion({ save, cancel, fills }: { save: (question: string, answer: string) => void; cancel: () => void; fills: boolean }) {
  const secret = useQuestion();
  return (
    <>
      <Text style={ui.name}>Pick a question only you can answer.</Text>
      <Text style={ui.sub}>{fills ? words.questionStopsFill : 'I’ll ask before showing this note.'} Three wrong answers means a one minute break.</Text>
      <QuestionFields {...secret} />
      <Wide icon="done" tint={mint} label="Save question" disabled={!secret.question.trim() || !secret.answer.trim()}
        onPress={() => save(secret.question, secret.answer)} />
      <Wide plain label="Cancel" onPress={cancel} />
    </>
  );
}

function Tick({ on, label, toggle }: { on: boolean; label: string; toggle: (on: boolean) => void }) {
  return (
    <GamePress cue="switch" accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label}
      style={[ui.row, { minHeight: 48 }]} onPress={() => toggle(!on)}>
      <TownIcon name="question" color={ink} size={22} />
      <Text style={[ui.name, ui.fill]}>{label}</Text>
      <View style={[ui.center, { width: 32, height: 32, borderRadius: 10, borderColor: ink, borderWidth: 2, backgroundColor: on ? mint : 'white' }]}>
        {on && <TownIcon name="done" color={ink} size={21} />}
      </View>
    </GamePress>
  );
}

function Guard({ secret, note }: { secret: Question; note?: boolean }) {
  return (
    <>
      <Tick on={secret.on} toggle={secret.toggle} label="Ask a secret question first" />
      {secret.on && (
        <>
          <QuestionFields {...secret} />
          {!note && <Text style={ui.sub}>{words.questionStopsFill}</Text>}
        </>
      )}
    </>
  );
}

// Half a question protects nothing, so ask before dropping it.
function withQuestion({ on, question, answer }: Question, save: (guarded: boolean) => void) {
  if (!on || (!question.trim() && !answer.trim())) return save(false);
  if (question.trim() && answer.trim()) return save(true);
  Alert.alert('Finish your secret question?', 'It needs both a question and an answer.', [
    { text: 'Finish it', style: 'cancel' },
    { text: 'Save without it', onPress: () => save(false) },
  ]);
}

function notSaved(session: DemoSession) {
  play('oops');
  Alert.alert('Not saved', session.active ? words.notSaved : words.locked);
}

export function AddLogin({ session, rooms, initial, id, save, opened, initialFriend, touched, sprite, all }: {
  session: DemoSession;
  rooms: Space[];
  initial: number;
  id: number;
  save: (friend: Friend) => void;
  // It turned out to be here already.
  opened: (id: number, learned: boolean) => void;
  initialFriend?: Friend;
  touched: Touched;
  sprite: number;
  all: Friend[];
}) {
  const reveal = useContext(Reveal);
  const [name, setName] = useState('');
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [memo, setMemo] = useState('');
  const secret = useQuestion();
  const [making, make] = useState(false);
  const [more, expand] = useState(false);
  const [look, style] = useState<ResidentLook>({ sprite: initialFriend?.sprite ?? sprite, look: initialFriend?.look, badge: plainKey });
  const [ownIcon, pickedIcon] = useState(false);
  const [placed, place] = useState<number>();
  const space = placed ?? (initialFriend ? initial : guessPlace(name, rooms) ?? initial);
  const valid = !!(name.trim() && password.trim() && look.badge.trim());
  useEffect(() => touched(!!(name || identity || password || memo)), [touched, name, identity, password, memo]);
  const friend: Friend = {
    id, name: name.trim(), identity: identity.trim() || noUsername, space, ...look,
    originRoom: initialFriend?.originRoom, originSprite: initialFriend?.originSprite,
  };
  // The usernames people already use most, one tap away.
  const known = Object.entries(all.filter((item) => !item.empty && !item.note && hasUsername(item.identity)).reduce<Record<string, number>>(
    (count, item) => ({ ...count, [item.identity]: (count[item.identity] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([value]) => value);
  function submit() {
    if (!valid) return;
    const { question, answer } = secret;
    withQuestion(secret, (guarded) => {
      const settled = () => {
        touched(false);
        setPassword('');
        setMemo('');
        secret.reply('');
      };
      const add = (different: boolean) => {
        if (!session.add(id, { password, memo, different, ...(guarded ? { question, answer } : {}) }, friend)) return notSaved(session);
        settled();
        save(friend);
      };
      const { name, identity } = friend;
      const twin = session.twin({ name, identity, sites: [], packages: [] }, { password });
      if (!twin) return add(false);
      askAboutTwin(session, twin, { name, identity, password, memo }, {
        guarded, keepBoth: () => add(true), failed: () => notSaved(session), open: (id, learned) => { settled(); opened(id, learned); },
      });
    });
  }
  return (
    <>
      <DressUpRow friend={friend} change={(next) => {
        if (next.badge !== look.badge) pickedIcon(true);
        style(next);
      }} />
      <Labelled label="What is it for?">
        <Field placeholder="Facebook, my bank, email…" accessibilityLabel="Name" value={name} onChangeText={(s) => {
          setName(s);
          if (!ownIcon) style({ ...look, badge: guessBadge(s) });
        }} />
      </Labelled>
      <Labelled label="Username, email or phone">
        <Field placeholder="you@example.com, or leave empty" accessibilityLabel="Username, email or phone" value={identity} onChangeText={setIdentity}
          keyboardType="email-address" spellCheck={false} textContentType="none" />
        {!identity && known.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 6 }}>
            {known.map((value) => (
              <GamePress key={value} accessibilityRole="button" accessibilityLabel={`Use ${value}`} onPress={() => setIdentity(value)}
                style={[ui.center, { minHeight: 44, paddingHorizontal: 13, borderRadius: 22, backgroundColor: '#F9E9BE' }]}>
                <Text style={ui.sub} numberOfLines={1}>{value}</Text>
              </GamePress>
            ))}
          </ScrollView>
        )}
      </Labelled>
      {making ? <PasswordMaker use={(made) => { setPassword(made); make(false); }} cancel={() => make(false)} /> : (
        <Labelled label="Password" aside={<Opinion session={session} password={password} name={name} identity={identity} />}>
          <PasswordField placeholder="Password" value={password} onChangeText={setPassword} maxLength={4096} />
          {opinionOf(session, { password, name, identity }) !== 'strong' && <Wide plain icon="wand" label="Make a strong one for me" onPress={() => { make(true); reveal(); }} />}
        </Labelled>
      )}
      <Wide icon="done" tint={mint} label="Save login" disabled={!valid || making} onPress={submit} />
      <Wide plain icon={more ? 'up' : 'down'} label={more ? 'Show less' : 'More choices'}
        onPress={() => { expand(!more); if (!more) reveal(); }} />
      {more && (
        <Arrive from={0} style={{ gap: 9 }}>
          <Memo value={memo} change={setMemo} />
          <Text style={ui.sub}>Where should they live?</Text>
          <View style={[ui.row, { flexWrap: 'wrap', gap: 7 }]}>
            {rooms.map((room, i) => (
              <GamePress key={i} accessibilityRole="radio" accessibilityState={{ checked: i === space }} onPress={() => place(i)}
                style={[ui.button, { paddingHorizontal: 12, backgroundColor: i === space ? honey : '#FFFDF4' }]}>
                <Text style={ui.sub}>{templates[room.theme]!.mark} {room.name}</Text>
              </GamePress>
            ))}
          </View>
          <Guard secret={secret} />
        </Arrive>
      )}
    </>
  );
}

// Ready-made lines for things people often keep.
const starters = [
  ['layers', 'Bank card', ['Name on the card', 'Card number', 'Good until', 'Bank phone number']],
  ['skin', 'ID', ['Kind of ID', 'Full name', 'ID number', 'Good until']],
  ['globe', 'Wi-Fi', ['Network name', 'Password', 'Where it works']],
] as const;

export function WriteNote({ ordinal, session, id, sprite, room, save, initialFriend, touched }: {
  session: DemoSession;
  id: number;
  ordinal: number;
  sprite: number;
  room: number;
  save: (friend: Friend) => void;
  initialFriend?: Friend;
  touched: Touched;
}) {
  const [body, write] = useState('');
  const [label, name] = useState('');
  const secret = useQuestion();
  const [look, style] = useState<ResidentLook>({ sprite: initialFriend?.sprite ?? sprite, look: initialFriend?.look, badge: '✉' });
  const valid = !!body.trim() && !!look.badge.trim();
  useEffect(() => touched(!!(body || label)), [touched, body, label]);
  const owner: Friend = {
    id, space: room, name: label.trim() || 'Note ' + ordinal, identity: 'Private note', note: true,
    originRoom: initialFriend?.originRoom, originSprite: initialFriend?.originSprite, ...look,
  };
  return (
    <>
      <DressUpRow friend={owner} change={style} size={80} />
      <Labelled label="Name (optional)"><Field placeholder="Wi-Fi at home, locker code…" accessibilityLabel="Name" value={label} maxLength={32} onChangeText={name} /></Labelled>
      {!body && (
        <View style={[ui.row, { gap: 6 }]}>
          {starters.map(([icon, title, lines]) => (
            <Tile key={title} icon={icon} label={title} onPress={() => { write(lines.map((line) => line + ': ').join('\n')); if (!label) name(title); }} />
          ))}
        </View>
      )}
      <Labelled label="Note">
        <Field placeholder="Write anything you want kept safe" accessibilityLabel="Note" value={body} onChangeText={write} multiline maxLength={1500}
          spellCheck={false} autoCorrect={false} style={{ height: 128, textAlignVertical: 'top', paddingTop: 12 }} />
      </Labelled>
      <Guard secret={secret} note />
      <Wide tint={mint} icon="done" label="Save note" disabled={!valid} onPress={() => {
        if (!valid) return;
        const { question, answer } = secret;
        withQuestion(secret, (guarded) => {
          if (!session.addNote(id, body, guarded ? question : undefined, guarded ? answer : undefined, owner)) return notSaved(session);
          touched(false);
          write('');
          secret.reply('');
          save(owner);
        });
      }} />
    </>
  );
}
