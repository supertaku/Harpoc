import { useEffect, useMemo, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import type { DemoSession, Match } from '../demo/session';
import { play } from '../pocket/audio';
import { guessBadge } from '../pocket/guess';
import { Badge, Button, Wide, honey, ink, mint, ui } from '../pocket/kit';
import type { Space } from '../pocket/model';
import { PipSays, PipShow } from '../pocket/PipSays';
import { refused } from '../pocket/refused';
import { GamePress } from '../pocket/Sakuga';
import { sources, type Source } from './apps';
import { arrange, type Choice } from './arrange';
import { matchColumns, readLogins, understood, type Columns, type Found } from './logins';
import { Parade } from './Parade';
import { mostRows, readTable, type Table } from './table';

const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
type Row = { found: Found; match: Match; i: number };
type List = ReturnType<typeof readLogins> & { rows: Row[] };

/** Moves logins in from another password app. Everything read from the file lives only while this is open. */
export function BringIn({ session, rooms, lock, touched, moved, backup, close }: {
  session: DemoSession;
  rooms: Space[];
  lock: () => void;
  touched: (typed: boolean | 'file') => void;
  moved: () => void;
  backup: () => void;
  close: () => void;
}) {
  const [source, pick] = useState<Source>();
  const [busy, wait] = useState(false);
  const [problem, say] = useState('');
  const [table, hold] = useState<Table>();
  const [list, check] = useState<List>();
  const [ticked, tick] = useState<Set<number>>(new Set());
  const [build, setBuild] = useState(true);
  const [done, finish] = useState<{ sprites: number[]; people: number; places: number; codes: number }>();
  useEffect(() => touched(!!list && !done), [touched, list, done]);

  function sort(from: Table, columns: Columns) {
    hold(undefined);
    const read = readLogins(from, columns, (address) => session.siteOf(address));
    if (!read.found.length) return say('I couldn’t find any logins with a password in that file. Try making it again.');
    const matches = session.compare(read.found);
    const rows = read.found.map((found, i) => ({ found, match: matches[i]!, i }));
    tick(new Set(rows.filter(({ match }) => match.kind === 'new').map(({ i }) => i)));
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
  const chosen = useMemo<Choice[]>(() => list?.rows.filter(({ i }) => ticked.has(i))
    .map(({ found, match }) => ({ found, ...(match.kind === 'changed' ? { replaces: match.id } : {}) })) ?? [], [list, ticked]);
  const plan = useMemo(() => {
    const crowd = rooms.map((_, i) => session.friends.filter((friend) => friend.space === i && !friend.empty).length);
    return arrange(chosen, rooms, crowd, build);
  }, [chosen, rooms, build, session]);
  const offered = useMemo(() => build ? plan.build.length
    : arrange(chosen, rooms, rooms.map(() => 0), true).build.length, [build, plan, chosen, rooms]);

  function move() {
    if (!session.bring(plan.arrivals, plan.build)) {
      play('oops');
      return refused(session, lock);
    }
    play('success');
    finish({ sprites: plan.arrivals.slice(0, 7).map(({ look }) => look.sprite), people: plan.arrivals.length,
      places: plan.build.length, codes: list?.codes ?? 0 });
    check(undefined);
    moved();
  }

  if (done) return <Finished {...done} session={session} backup={backup} close={close} touched={touched} />;
  if (list) return (
    <>
      <PipSays text={`I found ${count(list.found.length, 'login')}! Everyone with a tick moves in.`} />
      <Group title="Ready to move in" rows={list.rows.filter(({ match }) => match.kind === 'new')} ticked={ticked} tick={tick} />
      <Changed session={session} rows={list.rows.filter(({ match }) => match.kind === 'changed')} ticked={ticked} tick={tick} />
      <Group title="Already here" text="I left these out, so nobody moves in twice." rows={list.rows.filter(({ match }) => match.kind === 'here' || match.kind === 'twice')}
        ticked={ticked} tick={tick} />
      {list.skipped.length > 0 && <Skipped list={list.skipped} />}
      {list.codes > 0 && <Notice text={`${count(list.codes, 'login')} also ${list.codes === 1 ? 'has' : 'have'} two-step codes. Those can’t come along yet, so keep your old app for them.`} />}
      {offered > 0 && (
        <TickRow on={build} toggle={() => setBuild(!build)} label={`Build ${count(offered, 'new place')} for them`} />
      )}
      <Wide icon="home" tint={honey} disabled={!chosen.length} onPress={move}
        label={chosen.length ? `Move ${chosen.length === 1 ? '1 login' : `${chosen.length} logins`} in` : 'Tick someone first'} />
    </>
  );
  if (table) return <PickColumns table={table} use={(columns) => sort(table, columns)} />;
  if (!source) return (
    <>
      <PipSays text="Moving from another app? I’ll bring everyone over. Where are your passwords now?" />
      {sources.map((item) => (
        <GamePress key={item.id} accessibilityRole="button" accessibilityLabel={item.name} onPress={() => pick(item)}
          style={[ui.button, ui.row, { paddingHorizontal: 12, minHeight: 58, backgroundColor: '#FFFDF4' }]}>
          <Badge mark={item.mark} />
          <Text style={[ui.name, ui.fill]}>{item.name}</Text>
          <TownIcon name="next" size={18} color={ink} />
        </GamePress>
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
            <Text style={[ui.name, ui.fill, { fontSize: 15, lineHeight: 21 }]}>{step}</Text>
          </View>
        ))}
      </View>
      <Wide icon="find" tint={honey} disabled={busy} label={busy ? 'One moment…' : 'Choose the file'} onPress={() => void choose()} />
      <Wide plain icon="previous" label="Pick another app" disabled={busy} onPress={() => { pick(undefined); say(''); }} />
    </>
  );
}

function Notice({ text }: { text: string }) {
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

// Folded to one line. Opened, it grows a few rows at a time so long lists stay quick.
function Group({ title, text, rows, ...ticks }: { title: string; text?: string; rows: Row[] } & Ticks) {
  const [shown, show] = useState(0);
  if (!rows.length) return null;
  const on = rows.filter(({ i }) => ticks.ticked.has(i)).length;
  return (
    <View style={{ gap: 6 }}>
      <View style={[ui.row, { gap: 8 }]}>
        <GamePress accessibilityRole="button" accessibilityLabel={`${title}, ${rows.length}`} accessibilityState={{ expanded: shown > 0 }}
          onPress={() => show(shown ? 0 : some)} style={[ui.row, ui.fill, { minHeight: 48 }]}>
          <TownIcon name={shown ? 'up' : 'down'} size={18} color={ink} />
          <Text style={[ui.name, ui.fill]}>{title} ({rows.length})</Text>
        </GamePress>
        <GamePress cue="switch" accessibilityRole="checkbox" accessibilityLabel={`All of ${title}`} hitSlop={9}
          accessibilityState={{ checked: on === rows.length ? true : on ? 'mixed' : false }}
          onPress={() => flip(ticks, rows.map(({ i }) => i), on < rows.length)}>
          <Box on={on === rows.length} />
        </GamePress>
      </View>
      {!!text && <Text style={ui.sub}>{text}</Text>}
      {rows.slice(0, shown).map(({ found, i }) => (
        <GamePress key={i} cue="switch" accessibilityRole="checkbox" accessibilityState={{ checked: ticks.ticked.has(i) }}
          accessibilityLabel={`${found.name}, ${found.identity}`} onPress={() => flip(ticks, [i], !ticks.ticked.has(i))} style={[ui.entry, { gap: 8 }]}>
          <Badge mark={found.note ? '✉' : guessBadge([found.name, ...found.sites].join(' '))} />
          <Names found={found} />
          <Box on={ticks.ticked.has(i)} />
        </GamePress>
      ))}
      {shown > 0 && shown < rows.length && <Wide plain label={`Show ${Math.min(some, rows.length - shown)} more`} onPress={() => show(shown + some)} />}
    </View>
  );
}

function Names({ found }: { found: Found }) {
  return (
    <View style={ui.fill}>
      <Text style={ui.name} numberOfLines={1}>{found.name}</Text>
      <Text style={ui.sub} numberOfLines={1}>{found.identity}</Text>
    </View>
  );
}

// Same login, two passwords. Nothing here is replaced unless the person says so.
function Changed({ session, rows, ...ticks }: { session: DemoSession; rows: Row[] } & Ticks) {
  const [open, show] = useState<number>();
  const [shown, more] = useState(some);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state !== 'active') show(undefined); });
    return () => subscription.remove();
  }, []);
  if (!rows.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={ui.name}>Needs a look ({rows.length})</Text>
      <Text style={ui.sub}>These are here already with another password. Which one is right?</Text>
      {rows.slice(0, shown).map(({ found, match, i }) => {
        const mine = open === i && match.kind === 'changed' ? session.reveal(match.id) : undefined;
        const pair = [['Keep the one here', mine?.status === 'visible' ? mine.value : undefined, false], ['Use the one in the file', found.password, true]] as const;
        return (
          <View key={i} style={{ gap: 7, padding: 11, borderRadius: 16, backgroundColor: '#FFF3D6' }}>
            <View style={[ui.row, { gap: 8 }]}>
              <Names found={found} />
              <Button icon={open === i ? 'hidden' : 'eyes'} label={`${open === i ? 'Hide' : 'Show'} both passwords for ${found.name}`} onPress={() => show(open === i ? undefined : i)} />
            </View>
            {pair.map(([label, value, use]) => (
              <GamePress key={label} accessibilityRole="radio" accessibilityState={{ checked: ticks.ticked.has(i) === use }} accessibilityLabel={`${label}, ${found.name}`}
                onPress={() => flip(ticks, [i], use)}
                style={[ui.button, ui.row, { paddingHorizontal: 12, paddingVertical: 7, backgroundColor: ticks.ticked.has(i) === use ? mint : '#FFFDF4' }]}>
                <View style={ui.fill}>
                  <Text style={ui.name}>{label}</Text>
                  {open === i && <Text style={[ui.sub, { fontFamily: 'monospace' }]}>{value ?? '••••••'}</Text>}
                </View>
                {ticks.ticked.has(i) === use && <TownIcon name="done" size={18} color={ink} />}
              </GamePress>
            ))}
          </View>
        );
      })}
      {shown < rows.length && <Wide plain label={`Show ${Math.min(some, rows.length - shown)} more`} onPress={() => more(shown + some)} />}
      <Text style={ui.sub}>If you use the new one, I keep the old one under Earlier passwords.</Text>
    </View>
  );
}

function Skipped({ list }: { list: List['skipped'] }) {
  const [open, show] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <GamePress accessibilityRole="button" accessibilityLabel={`Can’t come along, ${list.length}`} accessibilityState={{ expanded: open }}
        onPress={() => show(!open)} style={[ui.row, { minHeight: 48 }]}>
        <TownIcon name={open ? 'up' : 'down'} size={18} color={ink} />
        <Text style={[ui.name, ui.fill]}>Can’t come along ({list.length})</Text>
      </GamePress>
      {open && list.slice(0, 100).map(({ name, why }, i) => (
        <Text key={i} style={ui.sub}>{name}: {why === 'noPassword' ? 'no password in the file' : 'the note is too long'}</Text>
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

function Finished({ sprites, people, places, codes, session, backup, close, touched }: {
  sprites: number[]; people: number; places: number; codes: number; session: DemoSession; backup: () => void; close: () => void;
  touched: (typed: 'file' | false) => void;
}) {
  const [file, clean] = useState<'here' | 'gone' | 'stuck'>('here');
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
      <PipShow act="cheer" then="hello" text={`${count(people, 'login')} moved in${places ? `, with ${count(places, 'new place')}` : ''}! They all work right away.`} />
      {file === 'here' ? (
        <>
          <Notice text="One important thing. The file you chose shows every password to anyone who opens it. Let’s delete it." />
          <Wide icon="bin" tint={honey} label="Delete the file" onPress={remove} />
        </>
      ) : (
        <Notice text={file === 'gone'
          ? 'The file is deleted. If your phone has a bin for files, empty it too. Did you save a copy online or on a computer? Delete that as well.'
          : 'Your phone won’t let me delete it. Open your Files app, look in Downloads and delete it there. Then empty the bin.'} />
      )}
      {codes > 0 && <Notice text="Keep your old app for now. Two-step codes, passkeys and cards are still only in there." />}
      <Wide icon="layers" tint={file === 'here' ? undefined : honey} label="Make a backup now" onPress={backup} />
      <Wide plain label="Meet everyone" onPress={close} />
    </>
  );
}
