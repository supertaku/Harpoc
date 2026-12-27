import { useState } from 'react';
import { Text, View } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import { play } from '../pocket/audio';
import { Field, Soft, Wide, ink, ui } from '../pocket/kit';
import { Footer } from '../pocket/Sheet';
import { PipSays } from '../pocket/PipSays';
import { example, longestPaste } from './notes';

const parts = [['App or website', '#FFE59B'], ['Username, email or phone', '#CFE6FF'], ['Password', '#D3F0C4']] as const;

// What three good lines look like, on a page from someone's notes.
function Example() {
  return (
    <View accessible accessibilityLabel={`Example. Line one, ${example[0][0]}, is the app or website. Line two, ${example[0][1]}, is the username, email or phone. Line three, ${example[0][2]}, is the password. Then an empty line, and the next login.`}
      style={{ borderRadius: 16, borderWidth: 2, borderColor: ink, backgroundColor: '#FFFDF4', overflow: 'hidden' }}>
      <View style={[ui.row, { gap: 7, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: '#FFD9C9', borderBottomWidth: 2, borderColor: ink }]}>
        <TownIcon name="edit" size={16} color={ink} />
        <Text style={[ui.sub, { color: ink }]}>Example note</Text>
      </View>
      <View style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
        {example.map((login, n) => (
          <View key={login[0]} style={n ? { marginTop: 14 } : undefined}>
            {login.map((line, i) => (
              <View key={line} style={[ui.row, { gap: 8, minHeight: 31, borderBottomWidth: 1, borderColor: '#EADCC4' }]}>
                <Text style={[ui.name, { flex: 1, fontSize: 16 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{line}</Text>
                {!n && (
                  <Text style={[ui.sub, { maxWidth: '58%', fontSize: 13, color: ink, backgroundColor: parts[i]![1], borderRadius: 9, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 2 }]}
                    numberOfLines={1} adjustsFontSizeToFit>{parts[i]![0]}</Text>
                )}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

/** For passwords kept in a notes app: copy them there, paste them here, check the list. */
export function PasteNotes({ text, change, paste, check, problem, back }: {
  text: string;
  change: (text: string) => void;
  // Reads what was copied last, only when the button is pressed.
  paste: () => string;
  check: () => void;
  problem: string;
  back?: () => void;
}) {
  const [help, show] = useState(true);
  const [empty, warn] = useState(false);
  const pasteIn = () => {
    const copied = paste();
    warn(!copied.trim());
    if (!copied.trim()) return play('oops');
    // Added below what is there already, so nothing typed disappears.
    change([text.trimEnd(), copied].filter(Boolean).join('\n\n').slice(0, longestPaste));
    show(false);
  };
  return (
    <>
      <PipSays text={problem || (empty ? 'I can’t find anything copied. Open your notes, copy your logins, then come back.'
        : text ? 'Good! Three lines each? Then let me have a look.' : 'Passwords in your notes? Copy them, then paste them here. Three lines for each login, like this:')} />
      {help || !!problem ? <Example /> : <Soft icon="question" label="Show the example" onPress={() => show(true)} />}
      {!text && <Text style={ui.sub}>Leave an empty line between logins. No username? Put a dash (-) on that line.</Text>}
      {!text && <Wide icon="copy" look="main" label="Paste what I copied" onPress={pasteIn} />}
      <Field placeholder="…or type them here" accessibilityLabel="Your logins, three lines each" value={text} onChangeText={(next) => { warn(false); change(next); }}
        multiline maxLength={longestPaste} spellCheck={false} autoCorrect={false}
        style={{ minHeight: text ? 190 : 84, maxHeight: 300, textAlignVertical: 'top', paddingTop: 12, lineHeight: 22 }} />
      {!!text && <Soft icon="copy" label="Paste more" onPress={pasteIn} />}
      {!!text && <Footer><Wide icon="find" look="main" label="Check my logins" disabled={!text.trim()} onPress={check} /></Footer>}
      <Text style={ui.sub}>Your passwords stay on this phone. Harpoc has no internet access.</Text>
      {back && <Wide icon="previous" label="They’re somewhere else" onPress={back} />}
    </>
  );
}
