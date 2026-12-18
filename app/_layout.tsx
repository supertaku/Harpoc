import {play} from '../src/features/pocket/audio';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { palette } from '../src/ui/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView onTouchStart={()=>play()} style={{ flex: 1, backgroundColor: palette.canvas }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }} />
    </GestureHandlerRootView>
  );
}
