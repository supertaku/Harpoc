import {play} from '../pocket/audio';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { openCreditsLink } from './openCreditsLink';
import { palette, radii } from '../../ui/theme';
import { TownIcon } from '../../ui/TownIcon';

export interface CreditsModalProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly reduceMotion?: boolean;
}

export function CreditsModal({ visible, onClose, reduceMotion = false }: CreditsModalProps) {
  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <View onTouchStart={()=>play()} style={styles.backdrop} accessibilityViewIsModal>
        <Pressable
          accessible={false}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>Thank you</Text>
          <ScrollView style={styles.content}>
            <Text style={styles.creator}>Pixel art by LimeZu</Text>
            <Text style={styles.copy}>
              Modern Exteriors and Modern Interiors are used under the licenses supplied with the purchased packs.
              The licenses require LimeZu credit and prohibit redistributing or reselling the art as standalone files.
            </Text>
            <Text style={styles.copy}>Sakuga VFX · Justin Finkelman · MIT</Text>
            <Text style={styles.copy}>App and bank logos belong to their owners. Harpoc isn’t connected to any of them.</Text>
            <Text style={styles.copy}>Pixelify Sans and Nunito · SIL Open Font License</Text>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open the Modern Exteriors pack page"
              onPress={() => {
                void openCreditsLink(
                  'https://limezu.itch.io/modernexteriors',
                  'Modern Exteriors',
                  (url) => Linking.openURL(url),
                  (message) => Alert.alert('That link didn’t open', message),
                );
              }}
            >
              <Text style={styles.link}>Modern Exteriors · LimeZu</Text>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open the Modern Interiors pack page"
              onPress={() => {
                void openCreditsLink(
                  'https://limezu.itch.io/moderninteriors',
                  'Modern Interiors',
                  (url) => Linking.openURL(url),
                  (message) => Alert.alert('That link didn’t open', message),
                );
              }}
            >
              <Text style={styles.link}>Modern Interiors · LimeZu</Text>
            </Pressable>
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            style={styles.closeButton}
          >
            <TownIcon name="close"/>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(7, 12, 17, 0.82)' },
  card: { width: '100%', maxWidth: 480, maxHeight: '80%', alignSelf: 'center', padding: 22, borderRadius: radii.card, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  title: { color: palette.text, fontSize: 20, fontWeight: '700' },
  content: { marginTop: 16 },
  creator: { color: palette.mintSoft, fontSize: 14, fontWeight: '800' },
  copy: { marginTop: 10, color: palette.textSecondary, fontSize: 13, lineHeight: 20 },
  link: { marginTop: 8, color: palette.mintSoft, fontSize: 13, lineHeight: 20, textDecorationLine: 'underline' },
  closeButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 18, borderRadius: radii.control, backgroundColor: palette.surfacePressed },
  closeText: { color: palette.text, fontSize: 13, fontWeight: '700' },
});
