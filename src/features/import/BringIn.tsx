import { useContext, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import type { DemoSession } from '../demo/session';
import { words } from '../../copy';
import { Alert } from '../pocket/Ask';
import { play } from '../pocket/audio';
import { bringBackup } from '../pocket/Backup';
import { evaluation } from '../pocket/build';
import { guessBadge } from '../pocket/guess';
import { Badge, Button, Wide, honey, ink, mint, ui } from '../pocket/kit';
import type { Space } from '../pocket/model';
import { usePeek } from '../pocket/peek';
import { PipSays, PipShow } from '../pocket/PipSays';
import { refused } from '../pocket/refused';
import { GamePress } from '../pocket/Sakuga';
import { Reveal } from '../pocket/Sheet';
import { sources, type Source } from './apps';
import { arrange, type Choice } from './arrange';
import { answerFor, firstAnswer, gather, leftBehind, questionsIn, type Answer, type Question, type Row } from './choices';
import { matchColumns, readLogins, understood, type Columns, type Found } from './logins';
import { longestPaste, readNotes } from './notes';
import { Parade } from './Parade';
import { PasteNotes } from './PasteNotes';
import { mostRows, readTable, type Table } from './table';

const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
type Result = { sprites: number[]; people: number; updated: number; richer: number; places: number; codes: number; notes: boolean;
  // Names of the ones that didn't come along.
  behind: string[];
  // The copied text is off the clipboard.
  cleared: boolean };
type List = ReturnType<typeof readLogins> & { rows: Row[] };

/** Moves logins in from another password app, or from someone's notes. Everything read from the file lives only while this is open. */
export function BringIn({ session, rooms, lock, touched, moved, backup, close, restored, notes }: {
  session: DemoSession;
  rooms: Space[];
  lock: () => void;
  touched: (typed: boolean | 'file') => void;
  moved: () => void;
  backup: () => void;
  close: () => void;
  // A Harpoc backup was chosen, and everyone in it is home.
  restored: () => void;
  // Starts on the page for pasting.
  notes?: boolean;
}) {
  const [source, pick] = useState<Source | 'notes' | undefined>(notes ? 'notes' : undefined);
  // Kept while the list is checked, so a line can still be fixed.
  const [pasted, paste] = useState('');
  const [busy, wait] = useState(false);
  const [problem, say] = useState('');
  const [table, hold] = useState<Table>();
  const [list, check] = useState<List>();
  const [ticked, tick] = useState<Set<number>>(new Set());
  const [answers, answer] = useState<Map<number, Answer>>(new Map());
  const [build, setBuild] = useState(true);
  const [done, finish] = useState<Result>();
  const fromNotes = source === 'notes';
  const reveal = useContext(Reveal);
  // Every step starts with Pip's first words, wherever the last one was scrolled to.
  useEffect(() => reveal('top'), [reveal, list, table, done, source]);
  useEffect(() => touched((!!list || !!pasted.trim()) && !done), [touched, list, pasted, done]);

  function sort(from: Table, columns: Columns) {
    hold(undefined);
    const read = readLogins(from, columns, (address) => session.siteOf(address));
    if (!read.found.length) return say('I couldn’t find any logins with a password in that file. Try making it again.');
    compare(read);
  }
  function readPasted() {
    const read = readNotes(pasted, (address) => session.siteOf(address));
    if (!read.found.length) {
      play('oops');
      return say(read.skipped.length ? 'I need three lines for each login: what it’s for, the username, then the password. Have a look at the example.' : 'There’s nothing here yet. Copy your notes first, then paste them.');
    }
    if (pasted.length >= longestPaste || read.found.length > mostRows) return say('That’s too much at once. Paste it in smaller parts, so nothing gets cut off.');
    compare(read);
  }
  function compare(read: ReturnType<typeof readLogins>) {
    const matches = session.compare(read.found);
    const rows = gather(read.found, matches);
    const questions = questionsIn(rows);
    const asked = new Set(questions.map(({ rows }) => rows[0]!.i));
    tick(new Set(rows.filter(({ match, i }) => (match.kind === 'new' && !asked.has(i)) || knowsMore(match)).map(({ i }) => i)));
    answer(new Map(questions.map((question) => [question.rows[0]!.i, firstAnswer(question)])));
    check({ ...read, rows });
    say('');
  }
  async function choose() {
    if (busy) return;
    wait(true);
    say('');
    const file = await session.openPasswords();
    wait(false);
    if (!session.active) return lock();
    if (file.result !== 'ready') {
      if (file.result === 'cancelled') return;
      play('oops');
      if (file.result === 'backup') return Alert.alert('That’s a Harpoc backup!', 'Shall I open it and bring everyone home?', [
        { text: 'Open the backup', onPress: () => void openBackup() }, { text: 'Not now', style: 'cancel' },
      ]);
      return say({
        wrongKind: 'That isn’t a password file I can read. It may be a locked one. Make it again and choose CSV.',
        tooBig: 'That file is too big to be a password file. Try another one.',
        failed: 'I couldn’t open that file. Try saving it in Downloads first.',
      }[file.result]);
    }
    const read = readTable(file.text);
    if (!read?.rows.length) {
      play('oops');
      return say('That file is empty or cut short. Try making it again.');
    }
    if (read.rows.length > mostRows) return say(`That file has more than ${mostRows.toLocaleString()} logins. I can’t bring in that many at once.`);
    const columns = matchColumns(read.header);
    if (understood(columns)) sort(read, columns);
    else hold(read);
  }
  async function openBackup() {
    wait(true);
    const message = await bringBackup(session, restored, true);
    wait(false);
    if (!session.active) return lock();
    say(message);
  }
  const questions = useMemo(() => questionsIn(list?.rows ?? []), [list]);
  const chosen = useMemo<Choice[]>(() => [
    ...(list?.rows.filter(({ i }) => ticked.has(i)).map(({ found, match }) =>
      ({ found, ...(match.kind === 'here' ? { replaces: match.id, details: true } : {}) })) ?? []),
    ...questions.flatMap((question) => answerFor(question, answers.get(question.rows[0]!.i) ?? firstAnswer(question))),
  ], [list, ticked, questions, answers]);
  const plan = useMemo(() => {
    const crowd = rooms.map((_, i) => session.friends.filter((friend) => friend.space === i && !friend.empty).length);
    return arrange(chosen, rooms, crowd, build);
  }, [chosen, rooms, build, session]);
  const offered = useMemo(() => build ? plan.build.length
    : arrange(chosen, rooms, rooms.map(() => 0), true).build.length, [build, plan, chosen, rooms]);

  function move() {
    if (!list) return;
    const cramped = chosen.filter(({ found, replaces, cut }) => cut || (replaces !== undefined && !session.hasRoom(replaces, found.memo)));
    const behind = [...leftBehind({ ...list, ticked, questions, answers }), ...cramped.map(({ found }) => `${found.name} (its details were too long)`)];
    if (!session.bring(plan.arrivals, plan.build)) {
      play('oops');
      return refused(session, lock);
    }
    play('success');
    const joined = chosen.filter(({ replaces }) => replaces !== undefined);
    const updated = new Set(joined.filter(({ details }) => !details).map(({ replaces }) => replaces));
    const richer = new Set(joined.map(({ replaces }) => replaces).filter((id) => !updated.has(id)));
    finish({ sprites: plan.arrivals.slice(0, 7).map(({ look, replaces }) => session.friends.find(({ id }) => id === replaces)?.sprite ?? look.sprite),
      people: chosen.length - joined.length, updated: updated.size, richer: richer.size, places: plan.build.length, codes: list.codes, notes: fromNotes,
      behind, cleared: fromNotes && session.forgetPasted() });
    paste('');
    check(undefined);
    moved();
  }

  if (done) return <Finished {...done} session={session} backup={backup} close={close} touched={touched} />;
  if (list) {
    const ready = list.rows.filter(({ match, i }) => match.kind === 'new' && !questions.some(({ rows }) => rows[0]!.i === i));
    const more = list.rows.filter(({ match }) => knowsMore(match));
    const here = list.rows.filter(({ match }) => (match.kind === 'here' && !match.extra) || match.kind === 'twice');
    return (
      <>
        <PipSays text={`I found ${count(list.found.length, 'login')}! ${ready.length ? 'Everyone with a tick moves in.' : questions.length ? 'Some need your help.' : more.length ? 'They live here already, but I learned something new.' : 'They all live here already.'}`} />
        <Group title="Ready to move in" rows={ready} open={fromNotes} ticked={ticked} tick={tick} />
        <Changed session={session} questions={questions} answers={answers} answer={answer} from={fromNotes ? 'your notes' : 'the file'} />
        <Group title="Something new" text="Already here with the same password. I’ll add the website or details these bring." rows={more} open ticked={ticked} tick={tick} />
        <Group title="Already here" text="I left these out, so nobody moves in twice." rows={here} />
        {list.skipped.length > 0 && <Skipped list={list.skipped} />}
        {list.codes > 0 && <Notice text={`${count(list.codes, 'login')} also ${list.codes === 1 ? 'has' : 'have'} two-step codes. Those can’t come along yet, so keep your old app for them.`} />}
        {offered > 0 && (
          <TickRow on={build} toggle={() => setBuild(!build)} label={`Build ${count(offered, 'new place')} for them`} />
        )}
        <Wide icon="home" tint={honey} disabled={!chosen.length} onPress={move}
          label={chosen.length ? moveLabel(chosen) : ready.length ? 'Tick someone first' : 'Nobody new to move in'} />
        {fromNotes && <Wide plain icon="edit" label="Change what I pasted" onPress={() => check(undefined)} />}
      </>
    );
  }
  if (table) return <PickColumns table={table} use={(columns) => sort(table, columns)} />;
  if (source === 'notes') return (
    <PasteNotes text={pasted} change={(text) => { paste(text); say(''); }} problem={problem} check={readPasted}
      paste={() => session.pasted()} back={notes ? undefined : () => { pick(undefined); paste(''); say(''); }} />
  );
  if (!source) return (
    <>
      <PipSays text="I’ll bring everyone over. Where are your passwords now?" />
      {evaluation && <Notice text={words.testOnly} />}
      <SourceRow name="My notes" text="Copy and paste them" mark="📝" press={() => pick('notes')} />
      {sources.map((item) => (
        <SourceRow key={item.id} name={item.name} mark={item.mark} press={() => pick(item)} />
      ))}
      <Text style={ui.sub}>Your passwords stay on this phone. Harpoc has no internet access.</Text>
    </>
  );
  return (
    <>
      <PipSays text={problem || (source.phone ? 'First, that app makes a file for us. Follow these, then come back.' : 'This one needs a computer first. Follow these, then come back.')} />
      <View style={{ gap: 9 }}>
        {source.steps.map((step, i) => (
          <View key={step} style={[ui.row, { gap: 10, alignItems: 'flex-start' }]} accessible accessibilityLabel={`Step ${i + 1}. ${step}`}>
            <View style={[ui.center, { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: ink, backgroundColor: honey }]}>
              <Text style={ui.sub}>{i + 1}</Text>
            </View>
            <Text textBreakStrategy="balanced" style={[ui.name, ui.fill, { fontSize: 15, lineHeight: 21 }]}>{step}</Text>
          </View>
        ))}
      </View>
      <Wide icon="find" tint={honey} disabled={busy} label={busy ? 'One moment…' : 'Choose the file'} onPress={() => void choose()} />
      <Wide plain icon="previous" label="Pick another app" disabled={busy} onPress={() => { pick(undefined); say(''); }} />
    </>
  );
}

// Says exactly what one press does: who is new, and whose password changes.
const knowsMore = (match: Row['match']) => match.kind === 'here' && !!match.extra;
function moveLabel(chosen: Choice[]) {
  const known = chosen.filter(({ replaces }) => replaces !== undefined);
  const updates = new Set(known.map(({ replaces }) => replaces)).size, fresh = chosen.length - known.length;
  if (!updates) return `Move ${count(fresh, 'login')} in`;
  return fresh ? `Move ${fresh} in and update ${updates}` : `Update ${count(updates, 'login')}`;
}

function movedLine({ people, updated, richer, places }: Result) {
  const fresh = people ? `${count(people, 'login')} moved in${places ? `, with ${count(places, 'new place')}` : ''}` : '';
  const changed = updated ? `${count(updated, 'login')} got ${updated === 1 ? 'a new password' : 'new passwords'}` : '';
  const learned = richer ? `I added new details to ${count(richer, 'login')}` : '';
  const all = [fresh, changed, learned].filter(Boolean);
  return `${all.length > 1 ? `${all.slice(0, -1).join(', ')}, and ${all.at(-1)}` : all[0] ?? 'All done'}! Ready to use right away.`;
}

function SourceRow({ name, text, mark, press }: { name: string; text?: string; mark: string; press: () => void }) {
  return (
    <GamePress accessibilityRole="button" accessibilityLabel={name} onPress={press}
      style={[ui.button, ui.row, { paddingHorizontal: 12, minHeight: 58, backgroundColor: '#FFFDF4' }]}>
      <Badge mark={mark} />
      <View style={ui.fill}>
        <Text style={ui.name}>{name}</Text>
        {!!text && <Text style={ui.sub}>{text}</Text>}
      </View>
      <TownIcon name="next" size={18} color={ink} />
    </GamePress>
  );
}

export function Notice({ text }: { text: string }) {
  return (
    <View style={[ui.row, { gap: 9, padding: 11, borderRadius: 14, backgroundColor: '#FFE59B' }]}>
      <TownIcon name="info" size={20} color={ink} />
      <Text style={[ui.sub, ui.fill, { color: ink }]}>{text}</Text>
    </View>
  );
}

function Box({ on }: { on: boolean }) {
  return (
    <View style={[ui.center, { width: 30, height: 30, borderRadius: 10, borderColor: ink, borderWidth: 2, backgroundColor: on ? mint : 'white' }]}>
      {on && <TownIcon name="done" color={ink} size={19} />}
    </View>
  );
}
function TickRow({ on, toggle, label }: { on: boolean; toggle: () => void; label: string }) {
  return (
    <GamePress cue="switch" accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label}
      onPress={toggle} style={[ui.row, { minHeight: 48 }]}>
      <TownIcon name="map" size={22} color={ink} />
      <Text style={[ui.name, ui.fill]}>{label}</Text>
      <Box on={on} />
    </GamePress>
  );
}

const some = 25;
type Ticks = { ticked: Set<number>; tick: (next: Set<number>) => void };
function flip({ ticked, tick }: Ticks, ids: number[], on: boolean) {
  const next = new Set(ticked);
  ids.forEach((i) => (on ? next.add(i) : next.delete(i)));
  tick(next);
}

// Folded to one line. Opened, it grows a few rows at a time so long lists stay quick. Without ticks it only tells.
function Group({ title, text, rows, open, ticked, tick }: { title: string; text?: string; rows: Row[]; open?: boolean } & Partial<Ticks>) {
  const [shown, show] = useState(open ? some : 0);
  const [seen, peek] = usePeek<number>();
  if (!rows.length) return null;
  const ticks = ticked && tick && { ticked, tick };
  const on = rows.filter(({ i }) => ticked?.has(i)).length;
  return (
    <View style={{ gap: 6 }}>
      <View style={[ui.row, { gap: 8 }]}>
        <GamePress accessibilityRole="button" accessibilityLabel={`${title}, ${rows.length}`} accessibilityState={{ expanded: shown > 0 }}
          onPress={() => { show(shown ? 0 : some); peek(undefined); }} style={[ui.row, ui.fill, { minHeight: 48 }]}>
          <TownIcon name={shown ? 'up' : 'down'} size={18} color={ink} />
          <Text style={[ui.name, ui.fill]}>{title} ({rows.length})</Text>
        </GamePress>
        {ticks && (
          <GamePress cue="switch" accessibilityRole="checkbox" accessibilityLabel={`All of ${title}`} hitSlop={9}
            accessibilityState={{ checked: on === rows.length ? true : on ? 'mixed' : false }}
            onPress={() => flip(ticks, rows.map(({ i }) => i), on < rows.length)}>
            <Box on={on === rows.length} />
          </GamePress>
        )}
      </View>
      {!!text && <Text style={ui.sub}>{text}</Text>}
      {rows.slice(0, shown).map(({ found, match, i }) => {
        const look = <><Badge mark={found.note ? '✉' : guessBadge([found.name, ...found.sites].join(' '))} /><Names found={found} more={[remark(match), trimmed(found)].filter(Boolean).join(' ')} /></>;
        if (!ticks) return <View key={i} accessible style={[ui.entry, { gap: 8 }]}>{look}</View>;
        const press = () => flip(ticks, [i], !ticks.ticked.has(i));
        const showing = seen === i;
        return (
          <View key={i} style={[ui.entry, { flexDirection: 'column', alignItems: 'stretch' }]}>
            <View style={[ui.row, { gap: 6 }]}>
              <GamePress cue="switch" accessibilityRole="checkbox" accessibilityState={{ checked: ticks.ticked.has(i) }}
                accessibilityLabel={`${found.name}, ${found.identity}`} onPress={press} style={[ui.row, ui.fill, { gap: 8 }]}>
                {look}
              </GamePress>
              {!found.note && (
                <GamePress accessibilityRole="button" accessibilityLabel={`${showing ? 'Hide' : 'Show'} the password for ${found.name}`}
                  onPress={() => peek(showing ? undefined : i)} style={[ui.center, { width: 44, height: 44 }]}>
                  <TownIcon name={showing ? 'hidden' : 'eyes'} size={22} color={ink} />
                </GamePress>
              )}
              {/* The same tick again, for fingers. Screen readers have the row. */}
              <GamePress cue="switch" accessible={false} importantForAccessibility="no-hide-descendants" hitSlop={8} onPress={press}>
                <Box on={ticks.ticked.has(i)} />
              </GamePress>
            </View>
            {showing && (
              <Text accessibilityLiveRegion="polite" style={{ fontFamily: 'monospace', fontSize: 16, lineHeight: 22, color: ink, marginTop: 6, padding: 9, borderRadius: 12, backgroundColor: '#FFF3D6' }}>
                {found.password}
              </Text>
            )}
          </View>
        );
      })}
      {shown > 0 && shown < rows.length && <Wide plain label={`Show ${Math.min(some, rows.length - shown)} more`} onPress={() => show(shown + some)} />}
    </View>
  );
}
const trimmed = ({ label }: Found) => (label ? `I left out “${label}” before the password.` : '');
const remark = (match: Row['match']) => match.kind === 'twice' ? 'On the list twice, so I made them one'
  : match.kind === 'here' && match.asks ? 'Has a secret question. Open it to check its password.' : match.kind === 'new' && match.left ? 'One like this is in Recently deleted' : '';

function Names({ found, more }: { found: Pick<Found, 'name' | 'identity' | 'sites'>; more?: string }) {
  return (
    <View style={ui.fill}>
      <Text style={ui.name} numberOfLines={1}>{found.name}</Text>
      <Text style={ui.sub} numberOfLines={1}>{found.identity}</Text>
      {found.sites.length > 0 && <Text style={[ui.sub, { fontSize: 13 }]} numberOfLines={1}>{found.sites.join(', ')}</Text>}
      {!!more && <Text style={[ui.sub, { fontSize: 13, color: '#8A4B1F' }]}>{more}</Text>}
    </View>
  );
}

// One login, several passwords. Nothing here is replaced unless the person says so.
function Changed({ session, questions, answers, answer, from }: {
  session: DemoSession; questions: Question[]; answers: Map<number, Answer>; answer: (next: Map<number, Answer>) => void; from: string;
}) {
  const [open, show] = usePeek<number>();
  const [shown, more] = useState(some);
  if (!questions.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={ui.name}>Which one is right? ({questions.length})</Text>
      <Text style={ui.sub}>Same login, different passwords. If you use a new one, I keep the other under Earlier passwords.</Text>
      {questions.slice(0, shown).map((question) => {
        const { rows, id, unsure, crowded } = question;
        const lead = rows[0]!, key = lead.i, now = answers.get(key) ?? firstAnswer(question);
        const mine = open === key && id !== undefined ? session.reveal(id) : undefined;
        const old = id === undefined ? undefined : session.friends.find((friend) => friend.id === id);
        const several = rows.length > 1;
        const options: { pick: Answer; label: string; value?: string; hint?: string }[] = [
          ...(old ? [{ pick: 'here' as const, label: 'Keep the one here', value: mine?.status === 'visible' ? mine.value : undefined,
            hint: unsure ? `${old.name}, ${session.placesOf(old.id)[0] ?? 'no website yet'}` : undefined }] : []),
          ...(crowded ? [] : rows).map(({ found, i }, n) => ({ pick: i, label: several ? `Use password ${n + 1} from ${from}` : `Use the one from ${from}`, value: found.password,
            hint: unsure ? found.sites[0] ?? undefined : undefined })),
          ...(unsure || crowded ? [{ pick: 'all' as const, label: rows.length + (old ? 1 : 0) > 2 ? 'They’re all different. Keep them all' : 'They’re different. Keep both' }] : []),
        ];
        return (
          <View key={key} style={{ gap: 7, padding: 11, borderRadius: 16, backgroundColor: '#FFF3D6' }}>
            <View style={[ui.row, { gap: 8 }]}>
              <Names found={lead.found} more={rows.map(({ found }) => trimmed(found)).find(Boolean)} />
              <Button icon={open === key ? 'hidden' : 'eyes'} label={`${open === key ? 'Hide' : 'Show'} the passwords for ${lead.found.name}`} onPress={() => show(open === key ? undefined : key)} />
            </View>
            {options.map(({ pick, label, value, hint }) => (
              <GamePress key={label} accessibilityRole="radio" accessibilityState={{ checked: now === pick }} accessibilityLabel={`${label}, ${lead.found.name}`}
                onPress={() => answer(new Map(answers).set(key, pick))}
                style={[ui.button, ui.row, { paddingHorizontal: 12, paddingVertical: 7, backgroundColor: now === pick ? mint : '#FFFDF4' }]}>
                <View style={ui.fill}>
                  <Text style={ui.name}>{label}</Text>
                  {!!hint && <Text style={ui.sub} numberOfLines={1}>{hint}</Text>}
                  {open === key && pick !== 'all' && <Text style={[ui.sub, { fontFamily: 'monospace' }]}>{value ?? '••••••'}</Text>}
                </View>
                {now === pick && <TownIcon name="done" size={18} color={ink} />}
              </GamePress>
            ))}
          </View>
        );
      })}
      {shown < questions.length && <Wide plain label={`Show ${Math.min(some, questions.length - shown)} more`} onPress={() => more(shown + some)} />}
    </View>
  );
}

const reasons: Record<List['skipped'][number]['why'], string> = {
  noPassword: 'has no password in the file.', tooLong: 'is too long to keep.', threeLines: 'needs three lines: what it’s for, username, password.',
  unclear: 'has more than three lines. Put an empty line between logins.',
};
function Skipped({ list }: { list: List['skipped'] }) {
  // Someone can still fix a line or two, so a short list shows right away.
  const [open, show] = useState(list.length <= 5);
  return (
    <View style={{ gap: 6 }}>
      <GamePress accessibilityRole="button" accessibilityLabel={`Can’t come along, ${list.length}`} accessibilityState={{ expanded: open }}
        onPress={() => show(!open)} style={[ui.row, { minHeight: 48 }]}>
        <TownIcon name={open ? 'up' : 'down'} size={18} color={ink} />
        <Text style={[ui.name, ui.fill]}>Can’t come along ({list.length})</Text>
      </GamePress>
      {open && list.slice(0, 100).map(({ name, why }, i) => (
        <Text key={i} style={ui.sub}>“{name}” {reasons[why]}</Text>
      ))}
    </View>
  );
}

// For files from apps nobody told us about. The person points at the columns.
function PickColumns({ table, use }: { table: Table; use: (columns: Columns) => void }) {
  const [chosen, choose] = useState<{ password?: number; identity?: number; address?: number; name?: number }>({});
  const questions = [['password', 'Which one is the password?'], ['identity', 'Which one is the username or email?'],
    ['name', 'Which one is the name?'], ['address', 'Which one is the website?']] as const;
  const at = questions.findIndex(([key]) => !(key in chosen));
  const [key, question] = questions[at] ?? questions[0]!;
  const taken = Object.values(chosen);
  const answer = (value?: number) => {
    const next = { ...chosen, [key]: value };
    choose(next);
    if (at === questions.length - 1) use({ password: next.password, name: next.name, address: next.address, identity: next.identity === undefined ? [] : [next.identity], memo: [] });
  };
  return (
    <>
      <PipSays text={`I haven’t seen this kind of file before. Help me out! ${question}`} />
      {table.header.map((title, i) => {
        const example = table.rows.find((row) => row[i]?.trim())?.[i]?.trim();
        if (taken.includes(i) || !example) return null;
        return (
          <GamePress key={i} accessibilityRole="button" accessibilityLabel={title || `Column ${i + 1}`} onPress={() => answer(i)}
            style={[ui.button, { paddingHorizontal: 13, paddingVertical: 8, backgroundColor: '#FFFDF4' }]}>
            <Text style={ui.name} numberOfLines={1}>{title || `Column ${i + 1}`}</Text>
            <Text style={ui.sub} numberOfLines={1}>Like: {example.length > 4 ? example.slice(0, 3) + '•••' : '•••'}</Text>
          </GamePress>
        );
      })}
      {key !== 'password' && <Wide plain label="None of these" onPress={() => answer(undefined)} />}
      {at > 0 && <Wide plain icon="reset" label="Start again" onPress={() => choose({})} />}
    </>
  );
}

// The first few by name. A long list would only be skipped.
function stayed(names: string[]) {
  const shown = names.slice(0, 4), rest = names.length - shown.length;
  const list = [...shown, ...(rest ? [`${rest} more`] : [])];
  return `${names.length} stayed behind: ${list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0]}.`;
}

function Finished({ session, backup, close, touched, ...result }: Result & {
  session: DemoSession; backup: () => void; close: () => void; touched: (typed: 'file' | false) => void;
}) {
  const { sprites, codes, notes, behind, cleared } = result;
  const [file, clean] = useState<'here' | 'gone' | 'stuck' | 'none'>(notes ? 'none' : 'here');
  const leaving = (go: () => void) => () => (file !== 'here' ? go() : Alert.alert(words.fileTitle, words.fileBody, [
    { text: 'Go back', style: 'cancel' }, { text: 'Leave it there', style: 'destructive', onPress: () => { touched(false); go(); } },
  ]));
  const remove = () => {
    const gone = session.deletePasswords();
    play(gone ? 'success' : 'oops');
    clean(gone ? 'gone' : 'stuck');
  };
  // Leaving asks about the file first, until it is dealt with.
  useEffect(() => touched(file === 'here' ? 'file' : false), [touched, file]);
  return (
    <>
      <Parade sprites={sprites} />
      <PipShow act="cheer" then="hello" text={movedLine(result)} />
      {behind.length > 0 && <Notice text={`${stayed(behind)} Look at ${behind.length === 1 ? 'that one' : 'those'} first. ${notes ? 'Your notes' : 'That file'} may be the only place that has ${behind.length === 1 ? 'it' : 'them'}.`} />}
      {file === 'none' ? (
        <Notice text={`One important thing. Your notes still show these passwords to anyone who opens them, so delete them there, and in the bin too.${cleared ? ' I’ve already cleared what you copied.' : ''}`} />
      ) : file === 'here' ? (
        <>
          <Notice text={`One important thing. The file you chose shows every password to anyone who opens it. ${behind.length ? 'Delete it when you’re done with it.' : 'Let’s delete it.'}`} />
          <Wide icon="bin" tint={behind.length ? undefined : honey} label="Delete the file" onPress={remove} />
        </>
      ) : (
        <Notice text={file === 'gone'
          ? 'The file is deleted. If your phone has a bin for files, empty it too. Did you save a copy online or on a computer? Delete that as well.'
          : 'Your phone won’t let me delete it. Open your Files app, look in Downloads and delete it there. Then empty the bin.'} />
      )}
      {codes > 0 && <Notice text="Keep your old app for now. Two-step codes, passkeys and cards are still only in there." />}
      <Wide icon="layers" tint={file === 'here' && !behind.length ? undefined : honey} label="Make a backup now" onPress={leaving(backup)} />
      <Wide plain label="Meet everyone" onPress={leaving(close)} />
    </>
  );
}
