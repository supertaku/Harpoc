import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { words } from '../../copy';
import { phoneTools } from '../demo/autofill';
import { Arrive } from './Arrive';
import { play, setSounds, soundsEnabled } from './audio';
import { whySilent } from './hearing';
import { FillSetup, readSetup, readyToFill } from './FillSetup';
import { useDaylight, usePreview } from './Lighting';
import { QuietSettings, useQuiet } from './QuietHours';
import { choose, chosen } from './prefs';
import { GamePress } from './Sakuga';
import { Knob } from './Knob';
import { Spot, Wide, ink, mint, ui } from './kit';

export function Switch({ label, text, icon, on, toggle }: {
  label: string; text?: string; icon: TownGlyph; on: boolean; toggle: () => void;
}) {
  return (
    <GamePress cue="switch" spark={false} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }}
      onPress={toggle} style={[ui.row, { minHeight: 52, gap: 11, paddingHorizontal: 4 }]}>
      <Spot icon={icon} size={36} />
      <View style={ui.fill}>
        <Text style={ui.name}>{label}</Text>
        {!!text && <Text style={ui.sub}>{text}</Text>}
      </View>
      <Knob on={on} />
    </GamePress>
  );
}

function Group({ title, text, icon, tint, open, toggle, children }: {
  title: string; text: string; icon: TownGlyph; tint: string; open: boolean; toggle: () => void; children: React.ReactNode;
}) {
  return (
    <View style={{ gap: 11 }}>
      <GamePress accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded: open }} onPress={toggle}
        style={[ui.row, ui.button, { paddingHorizontal: 12, paddingVertical: 9, backgroundColor: tint }]}>
        <View style={[ui.center, { width: 40, height: 40, borderRadius: 14, borderWidth: 2, borderColor: ink, backgroundColor: '#FFFDF4' }]}>
          <TownIcon name={icon} size={23} color={ink} />
        </View>
        <View style={ui.fill}>
          <Text style={ui.name}>{title}</Text>
          <Text style={[ui.sub, { color: ink }]}>{text}</Text>
        </View>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><TownIcon name="down" size={20} color={ink} /></View>
      </GamePress>
      {open && <Arrive style={{ gap: 11 }}>{children}</Arrive>}
    </View>
  );
}

// Harpoc can't send anything itself. This is all a helper needs, and it says nothing about the person's logins.
function Report() {
  const [note, say] = useState('');
  const tools = phoneTools();
  if (!tools?.aboutPhone) return null;
  return (
    <>
      <Wide icon="copy" label="Copy details for a report" onPress={() => {
        const text = tools.aboutPhone!();
        const ok = tools.copyText(text, false);
        play(ok ? 'copy' : 'oops');
        say(ok ? `Copied: ${text}` : words.copyFailed);
      }} />
      <Text style={ui.sub}>{note || 'Something wrong? This copies only Harpoc’s version and your phone’s model.'}</Text>
    </>
  );
}

export function Settings({ start, calm, setCalm, badges, toggleBadges, close, credits, tour, howto, safety, card, rename, named }: {
  start?: 'fill' | 'safety' | 'look';
  calm: boolean;
  setCalm: (calm: boolean) => void;
  badges: boolean;
  toggleBadges: () => void;
  close: () => void;
  credits: () => void;
  tour: () => void;
  howto: () => void;
  safety: React.ReactNode;
  /** Opens the Harpoc ID, and the page for the name on it. */
  card: () => void;
  rename: () => void;
  named: boolean;
}) {
  const [open, show] = useState<string | undefined>(start);
  const [audible, changeAudio] = useState(soundsEnabled);
  const [listFirst, startWithList] = useState(() => chosen('list-first'));
  const [onVibrate, buzz] = useState(() => chosen('sounds-on-vibrate'));
  const [heard, listen] = useState(() => phoneTools()?.hearing?.());
  useEffect(() => {
    // The volume buttons and the phone's own switches work while this page is open.
    if (open !== 'look') return;
    const timer = setInterval(() => listen(phoneTools()?.hearing?.()), 1200);
    return () => clearInterval(timer);
  }, [open]);
  const { active: quiet } = useQuiet();
  const { local, show: preview } = usePreview();
  const phase = useDaylight();
  const setup = readSetup();
  const ready = readyToFill(setup);
  const group = (name: string) => ({ open: open === name, toggle: () => show(open === name ? undefined : name) });
  return (
    <>
      <Wide icon="card" label="Harpoc ID" onPress={card} />
      <Wide icon="question" label="How do I…?" onPress={howto} />
      <Group {...group('fill')} title="Filling in passwords" icon="wand" tint={ready ? mint : '#FFE59B'}
        text={!ready ? 'A few switches to go' : setup?.chrome === 'unknown' ? 'Ready for your apps' : 'Ready to help'}><FillSetup /></Group>
      <Group {...group('safety')} title="Lock and backup" icon="lock" tint="#CFE6FF" text="Keep your logins safe">{safety}</Group>
      <Group {...group('look')} title="Sound and look" icon="music" tint="#E4D8FF" text="Make it cozy">
        <Switch icon="music" label="Sounds" text={!audible ? undefined : quiet ? 'Resting while the moon is on' : whySilent(heard, onVibrate) || undefined} on={audible}
          toggle={() => { setSounds(!audible); changeAudio(!audible); listen(phoneTools()?.hearing?.()); }} />
        {audible && (
          <Switch icon="phone" label="Sounds on vibrate" text="Also play when your phone is on vibrate" on={onVibrate}
            toggle={() => { if (choose('sounds-on-vibrate', !onVibrate)) buzz(!onVibrate); }} />
        )}
        <Switch icon="shuffle" label="Movement" text="Bouncing, walking and other animations" on={!calm} toggle={() => setCalm(!calm)} />
        <Switch icon="eyes" label="Icons in town" text="Show what each character looks after" on={badges} toggle={toggleBadges} />
        <Switch icon="list" label="Start with My logins" text="Open on the list instead of the town" on={listFirst}
          toggle={() => { if (choose('list-first', !listFirst)) startWithList(!listFirst); }} />
        <QuietSettings />
        <Text style={ui.name}>Sky</Text>
        <Text style={ui.sub}>It follows your clock. Tap to peek at another time of day.</Text>
        <View style={[ui.row, { gap: 5 }]}>
          {(['morning', 'afternoon', 'sunset', 'evening'] as const).map((period, i) => (
            <GamePress key={period} accessibilityRole="button" accessibilityLabel={'Peek at ' + period}
              accessibilityState={{ selected: phase === period }}
              onPress={() => { close(); preview(period === local ? undefined : period); play('whoosh'); }}
              style={[ui.button, ui.fill, { backgroundColor: ['#FFEBB5', '#AEE4F5', '#FFA97F', '#344373'][i],
                borderColor: phase === period ? ink : '#C6B596' }]}>
              <Text style={[ui.sub, { fontSize: 12, color: i === 3 ? '#FFF8D8' : ink }]}>{['Morning', 'Noon', 'Sunset', 'Night'][i]}</Text>
            </GamePress>
          ))}
        </View>
      </Group>
      <Group {...group('help')} title="More from Pip" icon="guide" tint="#D3F0C4" text="Your name, the welcome, reports and credits">
        <Wide icon="edit" label={named ? 'Change my name' : 'Add my name'} onPress={rename} />
        <Wide icon="play" label="Watch Pip’s hello again" onPress={tour} />
        <Report />
        <Wide icon="info" label="Credits" onPress={credits} />
      </Group>
    </>
  );
}
