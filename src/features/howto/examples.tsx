import type { ReactNode } from 'react';
import { Image, Text, View } from 'react-native';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { Badge, Wide, cream, honey, ink, mint, ui } from '../pocket/kit';
import { PipSays } from '../pocket/PipSays';
import { GamePress } from '../pocket/Sakuga';
import { me } from './pretend';
import type { Card, World } from './world';

// Simple drawings of screens that aren't Harpoc's: other apps, websites and the phone itself.
const slate = '#3C4654', line = '#C9D0DA';
// The lesson moves these along itself.
const none = () => undefined;

function Screen({ title, icon, note, children }: { title: string; icon: TownGlyph; note: string; children: ReactNode }) {
  return (
    <View style={[ui.fill, { backgroundColor: '#F3F5F8' }]}>
      <View style={[ui.row, { backgroundColor: 'white', padding: 13, borderBottomWidth: 1, borderColor: line }]}>
        <TownIcon name={icon} size={21} color={slate} />
        <Text style={[ui.name, ui.fill, { color: slate }]}>{title}</Text>
        <Text style={{ fontFamily: 'Round', fontSize: 12, color: '#5B6675', backgroundColor: '#E7ECF3', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 }}>{note}</Text>
      </View>
      <View style={{ padding: 16, gap: 12 }}>{children}</View>
    </View>
  );
}

function Row({ label, text, icon, on }: { label: string; text?: string; icon?: TownGlyph; on?: boolean }) {
  return (
    <GamePress accessibilityRole="button" accessibilityLabel={label} onPress={none}
      style={[ui.row, { minHeight: 54, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 13, backgroundColor: on ? '#DDF3EA' : 'white', borderWidth: 1, borderColor: line }]}>
      {icon && <TownIcon name={icon} size={20} color={slate} />}
      <View style={ui.fill}>
        <Text style={[ui.name, { color: slate, fontSize: 16 }]}>{label}</Text>
        {!!text && <Text style={[ui.sub, { color: '#5B6675' }]}>{text}</Text>}
      </View>
      {on !== undefined && (
        <View style={[ui.center, { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: slate }]}>
          {on && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: slate }} />}
        </View>
      )}
    </GamePress>
  );
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={[ui.sub, { color: slate }]}>{label}</Text>
      <GamePress accessibilityRole="button" accessibilityLabel={`${label} box`} onPress={none}
        style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 11, borderWidth: 1.5, borderColor: value ? '#4FAE8B' : line, backgroundColor: 'white' }}>
        <Text style={[ui.name, { color: slate }]}>{value}</Text>
      </GamePress>
    </View>
  );
}

export function SignIn({ world, site }: { world: World; site?: boolean }) {
  if (world.signedIn)
    return (
      <Screen title="Photo album" icon={site ? 'globe' : 'phone'} note="Just an example">
        <Text style={[ui.title, { color: slate, textAlign: 'center' }]}>Welcome, Ana!</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {['🏞️', '🌻', '🐶', '🏖️', '🎂', '🚲'].map((picture) => (
            <View key={picture} style={[ui.center, { width: 88, height: 74, borderRadius: 12, backgroundColor: '#DCE8F5' }]}><Text style={{ fontSize: 34 }}>{picture}</Text></View>
          ))}
        </View>
      </Screen>
    );
  return (
    <Screen title={site ? 'photos.example.com' : 'Photo album'} icon={site ? 'globe' : 'phone'} note="Just an example">
      <Text style={[ui.title, { color: slate, textAlign: 'center' }]}>Sign in</Text>
      <Box label="Username" value={world.typed ? me : ''} />
      <Box label="Password" value={world.typed ? '••••••••••' : ''} />
      <GamePress accessibilityRole="button" accessibilityLabel="Sign in" onPress={none}
        style={[ui.center, { minHeight: 48, borderRadius: 24, backgroundColor: '#54749B' }]}>
        <Text style={[ui.name, { color: 'white' }]}>Sign in</Text>
      </GamePress>
    </Screen>
  );
}

export const PhonePasswords = ({ world }: { world: World }) => (
  <Screen title="Passwords" icon="phone" note="Example: your phone">
    <Text style={[ui.sub, { color: slate }]}>Who should fill in your passwords?</Text>
    <Row label="Google" on={!world.chosen} />
    <Row label="Harpoc" on={!!world.chosen} />
    <Row label="None" on={false} />
  </Screen>
);

export const ChromeSettings = ({ world }: { world: World }) => (
  <Screen title="Filling in" icon="globe" note="Example: Chrome">
    <Row label="Autofill using Google" on={!world.chosen} />
    <Row label="Autofill using another service" on={!!world.chosen} />
  </Screen>
);

export const GoogleSteps = () => (
  <Screen title="Password Manager" icon="globe" note="Example: Google">
    <Row label="Passwords" text="148 saved" icon="lock" />
    <Row label="Settings" icon="extras" />
    <Row label="Export passwords" text="Saves them in your Downloads" icon="outside" />
  </Screen>
);

export const NewPhone = () => (
  <Screen title="My new phone" icon="phone" note="Just an example">
    <Row label="Harpoc" text="Tap to open" icon="home" />
  </Screen>
);

const sheet = { borderRadius: 20, borderWidth: 1, borderColor: line, backgroundColor: 'white', padding: 16, gap: 11 } as const;

function Ask({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <View style={[ui.panel, { padding: 15 }]}>
      <Text style={[ui.name, { fontSize: 20, textAlign: 'center' }]}>{title}</Text>
      {!!text && <Text style={[ui.sub, { textAlign: 'center' }]}>{text}</Text>}
      {children}
    </View>
  );
}
const Secret = () => <View style={[ui.field, { justifyContent: 'center' }]}><Text style={ui.name}>••••••••••••••</Text></View>;

function Pip({ text, children }: { text: string; children: ReactNode }) {
  return (
    <View style={{ gap: 9, padding: 11, borderRadius: 22, backgroundColor: '#FFEDAC', borderWidth: 2, borderColor: ink }}>
      <PipSays text={text} size={58} />
      {children}
    </View>
  );
}
const Album = () => (
  <GamePress accessibilityRole="button" accessibilityLabel="Photo album" onPress={none}
    style={[ui.row, { padding: 9, borderRadius: 15, backgroundColor: cream, borderWidth: 1.5, borderColor: '#CBBA9F' }]}>
    <Badge mark="📷" />
    <View style={ui.fill}><Text style={ui.name}>Photo album</Text><Text style={ui.sub}>{me}</Text></View>
  </GamePress>
);

// Questions that come up over a screen.
const cards: Record<Card, () => ReactNode> = {
  master: () => (
    <Ask title="Is it really you?" text="Type your master password.">
      <Secret />
      <Wide label="Continue" tint={honey} onPress={none} />
    </Ask>
  ),
  practice: () => (
    <Ask title="Still remember it?" text="Type your master password. Nothing changes.">
      <Secret />
      <Wide label="Check" tint={honey} onPress={none} />
    </Ask>
  ),
  restore: () => (
    <Ask title="Open this backup" text="Type the master password you used when you made it.">
      <Secret />
      <Wide label="Open" tint={honey} onPress={none} />
    </Ask>
  ),
  finger: () => (
    <View style={[sheet, { alignItems: 'center' }]}>
      <Text style={[ui.name, { color: slate }]}>Open Harpoc</Text>
      <GamePress accessibilityRole="button" accessibilityLabel="Fingerprint" onPress={none}
        style={[ui.center, { width: 82, height: 82, borderRadius: 41, backgroundColor: '#DDF3EA' }]}>
        <TownIcon name="fingerprint" size={50} color="#2D7F61" />
      </GamePress>
      <Text style={[ui.sub, { color: slate }]}>Touch the fingerprint spot</Text>
    </View>
  ),
  folder: () => (
    <View style={sheet}>
      <Text style={[ui.name, { color: slate }]}>Where should it go?</Text>
      <Row label="Memory card" icon="layers" on />
      <Row label="Downloads" icon="layers" on={false} />
      <Wide label="Save here" tint={mint} onPress={none} />
    </View>
  ),
  pick: () => (
    <View style={sheet}>
      <Text style={[ui.name, { color: slate }]}>Choose a file</Text>
      <Row label="Passwords from Google" text="Downloads" icon="layers" />
      <Row label="Holiday photos" text="Downloads" icon="photo" />
    </View>
  ),
  backups: () => (
    <View style={sheet}>
      <Text style={[ui.name, { color: slate }]}>Choose a file</Text>
      <Row label="Harpoc backup" text="Memory card" icon="lock" />
      <Row label="Holiday photos" text="Downloads" icon="photo" />
    </View>
  ),
  nudge: () => (
    <Ask title="Bring this backup in?" text="It’s from today, with 5 logins and 2 notes. It replaces everything in Harpoc now.">
      <Wide label="Bring it in" tint={honey} onPress={none} />
      <Wide plain label="Keep what I have" onPress={none} />
    </Ask>
  ),
  out: () => (
    <Ask title="Take your logins out?" text="This makes a file other password apps can read. Anyone who opens it sees every password, so delete it once you’re done.">
      <Wide label="Make the file" tint="#FFD5CC" onPress={none} />
      <Wide plain label="Not now" onPress={none} />
    </Ask>
  ),
  delete: () => (
    <Ask title="Delete Corner shop?" text="It waits in Recently deleted for 30 days, so you can change your mind.">
      <Wide label="Keep" tint={mint} onPress={none} />
      <Wide label="Delete" icon="bin" tint="#FFB7AD" onPress={none} />
    </Ask>
  ),
  photos: () => (
    <View style={sheet}>
      <Text style={[ui.name, { color: slate }]}>Your photos</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[['Beach', '🏖️'], ['Dog', '🐶'], ['Cake', '🎂'], ['Bike', '🚲'], ['Garden', '🌻'], ['Hills', '🏞️']].map(([name, picture]) => (
          <GamePress key={name} accessibilityRole="button" accessibilityLabel={`${name} photo`} onPress={none}
            style={[ui.center, { width: 84, height: 72, borderRadius: 12, backgroundColor: '#DCE8F5' }]}><Text style={{ fontSize: 33 }}>{picture}</Text></GamePress>
        ))}
      </View>
    </View>
  ),
  crop: () => (
    <Ask title="Fit your picture">
      <View style={[ui.center, { alignSelf: 'center', width: 132, height: 132, borderRadius: 40, borderWidth: 3, borderColor: ink, backgroundColor: '#DCE8F5' }]}>
        <Text style={{ fontSize: 74 }}>🐶</Text>
      </View>
      <Wide label="Use this picture" icon="done" tint={mint} onPress={none} />
    </Ask>
  ),
  suggest: () => (
    <GamePress accessibilityRole="button" accessibilityLabel="Fill with Harpoc" onPress={none} style={[sheet, ui.row, { padding: 10 }]}>
      <Image source={require('../../../assets/pocket/pip-icon.png')} style={{ width: 40, height: 40, borderRadius: 11 }} />
      <Text style={[ui.name, { color: slate }]}>Fill with Harpoc</Text>
    </GamePress>
  ),
  match: () => (
    <Pip text="Found it! Shall I fill this in?">
      <Album />
      <Wide label="Fill it in" icon="done" tint={mint} onPress={none} />
    </Pip>
  ),
  choose: () => (
    <Pip text="First time here. Which login is for this website?">
      <Album />
      <Wide label="Yes, remember" icon="done" tint={mint} onPress={none} />
      <Wide plain label="Just this once" onPress={none} />
    </Pip>
  ),
  keep: () => (
    <View style={sheet}>
      <Text style={[ui.name, { color: slate }]}>Save to Harpoc?</Text>
      <Text style={[ui.sub, { color: slate }]}>{me}</Text>
      <Wide label="Save" tint={mint} onPress={none} />
      <Wide plain label="No thanks" onPress={none} />
    </View>
  ),
  right: () => (
    <Pip text="Almost done. Is this right?">
      <Album />
      <Wide label="Save login" icon="done" tint={mint} onPress={none} />
    </Pip>
  ),
};

export function CardOver({ card }: { card: Card }) {
  const low = card === 'suggest';
  return (
    <View style={{ position: 'absolute', inset: 0, padding: 16, justifyContent: low ? 'flex-end' : 'center', backgroundColor: low ? undefined : '#38273599' }}>
      {cards[card]()}
    </View>
  );
}
