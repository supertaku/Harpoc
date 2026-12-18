import { useEffect, useRef, useState } from 'react';
import { BackHandler, View, Text, useWindowDimensions } from 'react-native';
import { GamePress } from './Sakuga';
import { Button, ui, ink, honey, mint } from './kit';
import { evaluationPasscode } from './passcode';
import { play } from './audio';
export function EntryPad({ cancel, accept }: { cancel: () => void; accept: () => void }) {
  const digits = useRef('');
  const [length, show] = useState(0);
  const [miss, wrong] = useState(false);
  const { height } = useWindowDimensions();
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel();
      return true;
    });
    return () => {
      sub.remove();
      digits.current = '';
    };
  }, [cancel]);
  function press(digit: number) {
    wrong(false);
    digits.current += digit;
    if (digits.current.length < 4) {
      show(digits.current.length);
      return;
    }
    const ok = evaluationPasscode(digits.current);
    digits.current = '';
    show(0);
    if (ok) accept();
    else {
      wrong(true);
      play('back');
    }
  }
  return (
    <View style={[ui.panel, { width: '83%', maxWidth: 328, gap: height < 600 ? 7 : 12 }]}>
      <Text accessibilityLiveRegion="polite" style={[ui.title, { textAlign: 'center', fontSize: 25 }]}>
        {miss ? 'Try again' : 'Enter passcode'}
      </Text>
      <View
        accessible
        accessibilityLabel={length + ' of 4 entered'}
        style={[ui.row, { justifyContent: 'center', gap: 14, paddingBottom: 4 }]}
      >
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              height: 17,
              width: 17,
              borderColor: ink,
              borderWidth: 2,
              borderRadius: 9,
              backgroundColor: i < length ? ink : miss ? '#FEA297' : '#FFF',
            }}
          />
        ))}
      </View>
      {[
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
        [-1, 0, -2],
      ].map((row, k) => (
        <View style={ui.row} key={k}>
          {row.map((n) =>
            n < 0 ? (
              <View key={n} style={ui.fill}>
                <Button
                  icon={n === -1 ? 'close' : 'previous'}
                  label={n === -1 ? 'Close' : 'Undo last digit'}
                  disabled={n === -2 && !length}
                  onPress={
                    n === -1
                      ? cancel
                      : () => {
                          digits.current = digits.current.slice(0, -1);
                          show(digits.current.length);
                        }
                  }
                  tint={n === -1 ? honey : mint}
                />
              </View>
            ) : (
              <GamePress
                key={n}
                accessibilityRole="button"
                accessibilityLabel={String(n)}
                style={[
                  ui.button,
                  ui.fill,
                  { height: Math.min(60, height * 0.088), backgroundColor: '#FFE7AF' },
                ]}
                onPress={() => press(n)}
              >
                <Text style={ui.title}>{n}</Text>
              </GamePress>
            ),
          )}
        </View>
      ))}
    </View>
  );
}
