import { useEffect, useState } from 'react';
import { Image, FilterMode, useImage } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { Text, View, BackHandler } from 'react-native';
import type { SymbolLock } from '../demo/symbolLock';
import { textureSourceFor } from '../../assets/textureSources';
import { Button, ui, ink, cream, honey } from './kit';
import { GamePress } from './Sakuga';

const charms = [
  ['ball', 'Ball'],
  ['sunflower', 'Sunflower'],
  ['shell', 'Shell'],
  ['bucket', 'Bucket'],
  ['morels', 'Red mushrooms'],
  ['apple', 'Apple tree'],
] as const;

function Charm({ id, index }: { id: string; index: number }) {
  const image = useImage(textureSourceFor('limezu', 'prop.town.' + id) ?? null);
  if (!image) return <Text style={ui.name}>{index + 1}</Text>;
  return (
    <Canvas style={{ width: 48, height: 46 }} pointerEvents="none">
      <Image
        image={image}
        x={0}
        y={0}
        width={48}
        height={46}
        fit="contain"
        sampling={{ filter: FilterMode.Nearest }}
      />
    </Canvas>
  );
}

export function SymbolPad({
  lock,
  onClose,
  onOpen,
}: {
  lock: SymbolLock;
  onClose: () => void;
  onOpen: () => void;
}) {
  const [count, setCount] = useState(0);
  const [error, fail] = useState(false);
  const [retry, setRetry] = useState(false);
  const [hold, setHold] = useState(lock.seconds(Date.now()));
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);
  useEffect(() => {
    if (!hold) return;
    const timer = setInterval(() => setHold(lock.seconds(Date.now())), 500);
    return () => clearInterval(timer);
  }, [hold]);
  function press(i: number) {
    let result;
    try {
      result = lock.press(i, Date.now());
      fail(false);
    } catch {
      lock.cancel();
      setCount(0);
      fail(true);
      return;
    }
    setCount(lock.count);
    setRetry(result === 'retry');
    setHold(lock.seconds(Date.now()));
    if (result === 'open') onOpen();
  }
  const prompt = hold
    ? 'Take a breather · ' + hold + 's'
    : retry
      ? lock.mode === 'choose'
        ? 'Different symbols! Start over.'
        : 'Try your code again.'
      : lock.mode === 'choose'
        ? 'Pick 4 symbols'
        : lock.mode === 'confirm'
          ? 'Repeat those 4 symbols'
          : 'Your secret sequence';
  return (
    <View style={[ui.panel, ui.center, { width: '86%', maxWidth: 338, padding: 14, gap: 10 }]}>
      <Text accessibilityLiveRegion="polite" style={ui.name}>
        {error ? 'Couldn’t save. Try again.' : prompt}
      </Text>
      <View style={ui.row} accessible accessibilityLabel={count + ' of 4 entered'}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: i < count ? ink : cream,
              borderWidth: 2,
              borderColor: ink,
            }}
          />
        ))}
      </View>
      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, width: '100%' }}
      >
        {charms.map(([id, label], i) => {
          return (
            <GamePress
              key={id}
              accessibilityRole="button"
              accessibilityLabel={label}
              disabled={!!hold}
              onPress={() => press(i)}
              style={[
                ui.button,
                { width: '28%', height: 56, backgroundColor: '#FFE9B5', opacity: hold ? 0.5 : 1 },
              ]}
            >
              <Charm id={id} index={i} />
            </GamePress>
          );
        })}
      </View>
      <View style={[ui.row, { gap: 18 }]}>
        <Button icon="close" label="Close" onPress={onClose} />
        <Button
          icon="previous"
          label="Undo last symbol"
          tint={honey}
          disabled={!count}
          onPress={() => {
            lock.undo();
            setCount(lock.count);
          }}
        />
      </View>
      {lock.mode !== 'enter' && (
        <Text style={[ui.sub, { textAlign: 'center' }]}>Remember this code. It stays on this phone.</Text>
      )}
    </View>
  );
}
