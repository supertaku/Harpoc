import { useContext, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { play, setSounds, soundsEnabled } from './audio';
import { FillSetup, readSetup, readyToFill } from './FillSetup';
import { useDaylight, usePreview } from './Lighting';
import { QuietSettings, useQuiet } from './QuietHours';
import { GamePress } from './Sakuga';
import { Still, Wide, ink, mint, ui } from './kit';

export function Switch({ label, text, icon, on, toggle }: {
  label: string; text?: string; icon: TownGlyph; on: boolean; toggle: () => void;
}) {
  return (
    <GamePress cue="switch" accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }}
      onPress={toggle} style={[ui.row, ui.button, { paddingHorizontal: 13, paddingVertical: 7, backgroundColor: on ? mint : '#FFFDF4' }]}>
      <TownIcon name={icon} size={22} color={ink} />
      <View style={ui.fill}>
        <Text style={ui.name}>{label}</Text>
        {!!text && <Text style={ui.sub}>{text}</Text>}
      </View>
      <Text style={ui.name}>{on ? 'On' : 'Off'}</Text>
    </GamePress>
  );
}

function Group({ title, text, icon, tint, open, toggle, children }: {
  title: string; text: string; icon: TownGlyph; tint: string; open: boolean; toggle: () => void; children: React.ReactNode;
}) {
  const still = useContext(Still);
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
      {open && <Animated.View entering={still ? undefined : FadeInDown.duration(220)} style={{ gap: 11 }}>{children}</Animated.View>}
    </View>
  );
}

export function Settings({ start, calm, setCalm, badges, toggleBadges, close, credits, tour, safety }: {
  start?: 'fill';
  calm: boolean;
  setCalm: (calm: boolean) => void;
  badges: boolean;
  toggleBadges: () => void;
  close: () => void;
  credits: () => void;
  tour: () => void;
  safety: React.ReactNode;
}) {
  const [open, show] = useState<string | undefined>(start);
  const [audible, changeAudio] = useState(soundsEnabled);
  const { active: quiet } = useQuiet();
  const { local, show: preview } = usePreview();
  const phase = useDaylight();
  const setup = readSetup();
  const ready = readyToFill(setup);
  const group = (name: string) => ({ open: open === name, toggle: () => show(open === name ? undefined : name) });
  return (
    <>
      <Group {...group('fill')} title="Filling in passwords" icon="wand" tint={ready ? mint : '#FFE59B'}
        text={!ready ? 'A few switches to go' : setup?.chrome === 'unknown' ? 'Ready for your apps' : 'Ready to help'}><FillSetup /></Group>
      <Group {...group('safety')} title="Lock and backup" icon="lock" tint="#CFE6FF" text="Keep your logins safe">{safety}</Group>
      <Group {...group('look')} title="Sound and look" icon="music" tint="#E4D8FF" text="Make it cosy">
        <Switch icon="music" label="Sounds" text={quiet && audible ? 'Resting while the moon is on' : undefined} on={audible}
          toggle={() => { setSounds(!audible); changeAudio(!audible); }} />
        <Switch icon="shuffle" label="Movement" text="Bouncing, walking and other animations" on={!calm} toggle={() => setCalm(!calm)} />
        <Switch icon="eyes" label="Icons in town" text="Show what each character looks after" on={badges} toggle={toggleBadges} />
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
      <Group {...group('help')} title="Help" icon="guide" tint="#FFD9C9" text="Tips from Pip">
        {[
          ['Getting around', 'Drag to look about and pinch to zoom. Walk off the edge to visit the next place.'],
          ['Find someone', 'Search a name or email. They’ll run to the glowing circle.'],
          ['Move someone', 'Hold and drag them anywhere. Bring two together and they’ll chat.'],
          ['When an app says no', 'Some banking apps block filling. Open the login here and copy it instead.'],
          ['Forgot your master password?', 'Nobody can reset it, not even me. While your fingerprint works, you can still get in.'],
        ].map(([title, text]) => (
          <View key={title}><Text style={ui.name}>{title}</Text><Text style={ui.sub}>{text}</Text></View>
        ))}
        <Wide icon="play" label="Watch Pip’s hello again" onPress={tour} />
        <Wide plain icon="info" label="Credits" onPress={credits} />
      </Group>
    </>
  );
}
