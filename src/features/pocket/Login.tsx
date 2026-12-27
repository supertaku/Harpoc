import { Children, useContext, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, Text, View } from 'react-native';
import { Alert } from './Ask';
import Animated, {
  useAnimatedStyle, useSharedValue, withSequence, withTiming,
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
import { FillsIn } from './FillsIn';
import { guessBadge, guessPlace, plainKey } from './guess';
import { DressUpRow, Keeper, type ResidentLook } from './DressUp';
import { GamePress } from './Sakuga';
import { Button, Choice, Field, Inside, Labelled, PasswordField, Soft, Still, Tile, Tucked, Wide, honey, ink, mint, ui, type Box } from './kit';
import { isArrivals, lookOf, type Friend, type Space } from './model';
import { Opinion } from './Opinion';
import { PasswordMaker } from './PasswordMaker';
import { refused } from './refused';
import { Foot, Footer, Reveal } from './Sheet';
import { askAboutTwin } from './twins';
import { WhereUsed, usePlaces } from './WhereUsed';

// Tells the panel that leaving now would lose something typed.
type Touched = (typed: boolean) => void;

export function Line({ label, value, children, mono, aside }: {
  label: string;
  value: string;
  aside?: React.ReactNode;
  // What can be done with it, inside the box.
  children?: React.ReactNode;
  mono?: boolean;
}) {
  const buttons = Children.toArray(children).length;
  return (
    <Labelled label={label} aside={aside}>
      <View>
        <Text selectable={false} style={[ui.field, { fontFamily: mono ? 'monospace' : 'Round', paddingVertical: 13, paddingRight: 14 + buttons * 44 }]}>{value}</Text>
        <View style={{ position: 'absolute', right: 3, top: 1, flexDirection: 'row' }}>{children}</View>
      </View>
    </Labelled>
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
      <Keeper friend={friend} badge={badge} body={(character) => <Joy beat={joy}>{character}</Joy>}>
        <Soft side="flex-end" icon="outfit" label="Dress up" onPress={style} />
      </Keeper>
      {!friend.note && (
        <Line label="Username, email or phone" value={friend.identity}>
          {hasUsername(friend.identity) && <Inside icon="copy" label="Copy username" onPress={() => copy(friend.identity, false, words.usernameCopied)} />}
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
        <>
          <Line label={value ? `Hides again in ${seconds} seconds` : friend.note ? 'Note' : 'Password'} mono={!friend.note} value={value || '••••••••••'}
            aside={!friend.note && !!changedAt && !value && <Text style={ui.sub}>Saved {shortDate(changedAt)}</Text>}>
            <Inside icon={value ? 'hidden' : 'eyes'} label={value ? `Hide ${secret}` : `Show ${secret}`} onPress={() => show(value ? '' : read() ?? '')} />
          </Line>
          <Wide look="main" icon="copy" label={`Copy ${secret}`} onPress={() => copy(read(), true, friend.note ? words.noteCopied : words.passwordCopied)} />
        </>
      )}
      {!friend.note && !waiting && <Extras session={session} id={friend.id} answer={accepted} lock={lock} changed={changed}
        copy={(text, done) => copy(text, true, done)} />}
      {!!message && <Text accessibilityRole="alert" style={ui.sub}>{message}</Text>}
      <FillsIn session={session} friend={friend} />
      <Wide icon="map" label="Move to another place" onPress={move} />
      <Wide icon="edit" label={friend.note ? 'Edit note' : 'Edit login'} disabled={waiting} onPress={() => {
        const text = friend.note ? read() : session.extras(friend.id, accepted)?.memo;
        if (text === undefined) return;
        hold(text);
        turn('edit');
      }} />
      <Tucked label="Secret question or delete" open={more} toggle={() => { expand(!more); if (!more) reveal(); }}>
          {!question ? <Wide icon="question" label="Ask a secret question first" onPress={() => turn('question')} />
            : !waiting && <Wide icon="question" label="Stop asking the secret question" onPress={() => {
              const result = session.removeQuestion(friend.id, accepted);
              if (result === 'removed') { accept(''); changed('No more questions.'); }
              else refused(session, lock);
            }} />}
          <Wide icon="bin" look="danger" label={friend.note ? 'Delete note' : 'Delete login'} onPress={remove} />
      </Tucked>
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
      <Inside icon={value ? 'hidden' : 'eyes'} label={value ? `Hide ${name}` : `Show ${name}`} onPress={() => show(value ? '' : get() ?? '')} />
      <Inside icon="copy" label={`Copy ${name}`} onPress={() => copy(get())} />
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
      {old > 0 && <Tucked label={`Earlier passwords (${old})`} open={open} toggle={() => expand(!open)}>
      {list.map(({ replacedAt }, i) => (
        <Hidden key={i + ':' + replacedAt} seconds={12} label={`Used until ${shortDate(replacedAt)}`} name={`earlier password ${i + 1}`}
          get={() => session.extras(id, answer)?.oldPasswords[i]?.value} copy={(text) => copy(text, words.passwordCopied)} />
      ))}
      <Wide icon="bin" look="danger" label="Forget earlier passwords" onPress={() =>
        Alert.alert(words.forgetOldTitle, words.forgetOldBody, [
          { text: 'Keep them', style: 'cancel' },
          { text: 'Forget them', style: 'destructive', onPress: () => {
            if (!session.forgetOldPasswords(id)) return refused(session, lock);
            expand(false);
            changed('Forgotten!');
          } },
        ])} />
      </Tucked>}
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
    // One username in one app or website is one account.
    if (twin.like === 'sure') return Alert.alert('Wait… twins?!', `${twin.friend.name} is already here with this username for the same app or website. Password check-up can make them one.`, [
      { text: 'Go back', style: 'cancel' },
    ], { pip: 'twins' });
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
            <Field placeholder="you@example.com" accessibilityLabel="Username, email or phone" value={identity} onChangeText={setIdentity} spellCheck={false} textContentType="none" />
          </Labelled>
          {making ? <PasswordMaker use={(made) => { setSecret(made); make(false); }} cancel={() => make(false)} /> : (
            <Labelled label="New password" aside={<Opinion session={session} password={secret} name={name} identity={identity} id={friend.id} />}>
              <PasswordField placeholder="Empty keeps the old one" accessibilityLabel="New password" maxLength={4096} value={secret} onChangeText={setSecret} />
              <Soft side="flex-start" icon="wand" label="Make a strong one" onPress={() => { make(true); reveal(); }} />
            </Labelled>
          )}
          {!!secret && <Text style={ui.sub}>Change it in the app or website too.</Text>}
          <Memo value={memo} change={setMemo} />
        </>
      )}
      {!making && <Finish label="Save changes" disabled={!ready} save={check} cancel={() => !dirty ? cancel() : Alert.alert(words.leaveTitle, words.leaveBody, [
        { text: 'Stay', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: cancel },
      ])} />}
    </>
  );
}

const Finish = ({ label, disabled, save, cancel }: { label: string; disabled: boolean; save: () => void; cancel: () => void }) => (
  <Footer>
    <View style={ui.row}>
      <Wide look="quiet" label="Cancel" onPress={cancel} />
      <View style={ui.fill}><Wide look="main" icon="done" label={label} disabled={disabled} onPress={save} /></View>
    </View>
  </Footer>
);
const optional = <Text style={ui.sub}>Optional</Text>;

function Memo({ value, change }: { value: string; change: (text: string) => void }) {
  return (
    <Labelled label="Extra details" aside={optional}>
      <Field placeholder="PIN: 1234" accessibilityLabel="Extra details" value={value} onChangeText={change} multiline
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
      <Labelled label="Your question" done={!!question.trim()}>
        <Field placeholder="Who was my first pet?" accessibilityLabel="Your question" value={question} onChangeText={ask} spellCheck={false} />
      </Labelled>
      <Labelled label="Your secret answer" done={!!answer.trim()}>
        <Field accessibilityLabel="Your secret answer" secureTextEntry value={answer} onChangeText={reply} spellCheck={false} textContentType="none" />
      </Labelled>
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
      <Finish label="Save question" disabled={!secret.question.trim() || !secret.answer.trim()} save={() => save(secret.question, secret.answer)} cancel={cancel} />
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

export function AddLogin({ session, rooms, free, initial, id, save, opened, initialFriend, touched, sprite }: {
  session: DemoSession;
  rooms: Space[];
  /** How many characters are free in each place. A place without any is full. */
  free?: readonly number[];
  initial: number;
  id: number;
  save: (friend: Friend) => void;
  // It turned out to be here already.
  opened: (id: number, learned: boolean) => void;
  initialFriend?: Friend;
  touched: Touched;
  sprite: number;
}) {
  const reveal = useContext(Reveal);
  const [name, setName] = useState('');
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [memo, setMemo] = useState('');
  const secret = useQuestion();
  const used = usePlaces(session);
  const [making, make] = useState(false);
  const [more, expand] = useState(false);
  const [look, style] = useState<ResidentLook>({ sprite: initialFriend?.sprite ?? sprite, look: initialFriend?.look, badge: plainKey });
  const [ownIcon, pickedIcon] = useState(false);
  const [placed, place] = useState<number>();
  const [choosing, pick] = useState(false);
  // The first box is ready to type in, and Next leads through the others.
  const first = useRef<Box>(null), second = useRef<Box>(null), third = useRef<Box>(null);
  // A lesson shows this page too. There the keyboard would cover it.
  const real = !!useContext(Foot);
  // An app is connected, so the username is next. With the keyboard open that box would be out of sight.
  const onward = () => { if (real && !identity.trim()) setTimeout(() => second.current?.focus(), 260); };
  useEffect(() => {
    if (!real) return;
    const timer = setTimeout(() => first.current?.focus(), 420);
    return () => clearTimeout(timer);
  }, [real]);
  const fitting = initialFriend ? undefined : guessPlace(name, rooms);
  const space = placed ?? (fitting !== undefined && (!free || free[fitting]) ? fitting : initial);
  const valid = !!(name.trim() && password.trim() && look.badge.trim());
  useEffect(() => touched(!!(name || identity || password || memo)), [touched, name, identity, password, memo]);
  const friend: Friend = {
    id, name: name.trim(), identity: identity.trim() || noUsername, space, ...look,
    originRoom: initialFriend?.originRoom, originSprite: initialFriend?.originSprite,
  };
  function submit() {
    if (!valid) return;
    const { question, answer } = secret;
    // A website that can't be used says so by itself.
    const chosen = used.finish();
    if (!chosen && !secret.on) return play('oops');
    withQuestion(secret, (guarded) => {
      const places = guarded ? undefined : chosen;
      const settled = () => {
        touched(false);
        setPassword('');
        setMemo('');
        secret.reply('');
      };
      const add = (different: boolean) => {
        if (!session.add(id, { password, memo, different, places, ...(guarded ? { question, answer } : {}) }, friend)) return notSaved(session);
        settled();
        save(friend);
      };
      const { name, identity } = friend;
      const twin = session.twin({ name, identity, sites: places?.sites ?? [], packages: places?.apps.map(({ packageName }) => packageName) ?? [] }, { password });
      if (!twin) return add(false);
      askAboutTwin(session, twin, { name, identity, password, memo, places }, {
        guarded, keepBoth: () => add(true), failed: () => notSaved(session), open: (id, learned) => { settled(); opened(id, learned); },
      });
    });
  }
  return (
    <>
      <DressUpRow friend={friend} change={(next) => {
        if (next.badge !== look.badge) pickedIcon(true);
        style(next);
      }}>
        <Soft side="flex-end" icon="map" label={rooms[space]!.name} onPress={() => pick(!choosing)} />
      </DressUpRow>
      {choosing && (
        <Labelled label="Where should they live?">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 7 }}>
            {rooms.map((room, i) => {
              if (isArrivals(room.name)) return null;
              const full = !!free && !free[i] && i !== space;
              return <Choice key={i} label={`${lookOf(room.theme).mark} ${room.name}${full ? ' (full)' : ''}`} on={i === space} off={full} onPress={() => { place(i); pick(false); }} />;
            })}
          </ScrollView>
        </Labelled>
      )}
      <Labelled label="What is it for?" done={!!name.trim()}>
        <Field ref={first} placeholder="Facebook" accessibilityLabel="Name" value={name} onChangeText={(s) => {
          setName(s);
          if (!ownIcon) style({ ...look, badge: guessBadge(s) });
        }} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => second.current?.focus()} />
      </Labelled>
      {session.fillAvailable && !secret.on && <WhereUsed session={session} name={name} places={used} next={onward} />}
      <Labelled label="Username, email or phone" done={!!identity.trim()}>
        <Field ref={second} placeholder="you@example.com" accessibilityLabel="Username, email or phone" value={identity} onChangeText={setIdentity}
          keyboardType="email-address" spellCheck={false} textContentType="none" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => third.current?.focus()} />
      </Labelled>
      {making ? <PasswordMaker use={(made) => { setPassword(made); make(false); }} cancel={() => make(false)} /> : (
        <Labelled label="Password" aside={<Opinion session={session} password={password} name={name} identity={identity} />}>
          <PasswordField ref={third} accessibilityLabel="Password" value={password} onChangeText={setPassword} maxLength={4096} returnKeyType="done" />
          {opinionOf(session, { password, name, identity }) !== 'strong' && <Soft side="flex-start" icon="wand" label="Make a strong one" onPress={() => { make(true); reveal(); }} />}
        </Labelled>
      )}
      <Tucked label="Extra details and secret question" open={more} toggle={() => { expand(!more); if (!more) reveal(); }}>
        <Memo value={memo} change={setMemo} />
        <Guard secret={secret} />
      </Tucked>
      {!making && <Footer><Wide look="main" icon="done" label="Save login" disabled={!valid} onPress={submit} /></Footer>}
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
      <DressUpRow friend={owner} change={style} />
      <Labelled label="Name" aside={optional}><Field placeholder="Wi-Fi at home" accessibilityLabel="Name" value={label} maxLength={32} onChangeText={name} /></Labelled>
      {!body && (
        <View style={[ui.row, { gap: 6 }]}>
          {starters.map(([icon, title, lines]) => (
            <Tile key={title} icon={icon} label={title} onPress={() => { write(lines.map((line) => line + ': ').join('\n')); if (!label) name(title); }} />
          ))}
        </View>
      )}
      <Labelled label="Note">
        <Field accessibilityLabel="Note" value={body} onChangeText={write} multiline maxLength={1500}
          spellCheck={false} autoCorrect={false} style={{ height: 128, textAlignVertical: 'top', paddingTop: 12 }} />
      </Labelled>
      <Guard secret={secret} note />
      <Footer><Wide look="main" icon="done" label="Save note" disabled={!valid} onPress={() => {
        if (!valid) return;
        const { question, answer } = secret;
        withQuestion(secret, (guarded) => {
          if (!session.addNote(id, body, guarded ? question : undefined, guarded ? answer : undefined, owner)) return notSaved(session);
          touched(false);
          write('');
          secret.reply('');
          save(owner);
        });
      }} /></Footer>
    </>
  );
}
