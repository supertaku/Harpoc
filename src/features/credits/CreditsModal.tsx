import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export interface CreditsModalProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly reduceMotion?: boolean;
}

export function CreditsModal({ visible, onClose, reduceMotion = false }: CreditsModalProps) {
  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <View style={styles.backdrop} accessibilityViewIsModal>
        <Pressable
          accessible={false}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>Credits and licenses</Text>
          <ScrollView style={styles.content}>
            <Text style={styles.creator}>Pixel art by LimeZu</Text>
            <Text style={styles.copy}>
              Modern Exteriors and Modern Interiors are used under the licenses supplied with the purchased packs.
              The licenses require LimeZu credit and prohibit redistributing or reselling the art as standalone files.
            </Text>
            <Text style={styles.copy}>Official pack pages:</Text>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open the Modern Exteriors pack page"
              onPress={() => { void Linking.openURL('https://limezu.itch.io/modernexteriors'); }}
            >
              <Text style={styles.link}>Modern Exteriors · LimeZu</Text>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open the Modern Interiors pack page"
              onPress={() => { void Linking.openURL('https://limezu.itch.io/moderninteriors'); }}
            >
              <Text style={styles.link}>Modern Interiors · LimeZu</Text>
            </Pressable>
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close credits and licenses"
            onPress={onClose}
            style={styles.closeButton}
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(7, 12, 17, 0.82)' },
  card: { width: '100%', maxWidth: 480, maxHeight: '80%', alignSelf: 'center', padding: 22, borderRadius: 20, borderWidth: 1, borderColor: '#59726F', backgroundColor: '#18242B' },
  title: { color: '#F3F0E8', fontSize: 20, fontWeight: '700' },
  content: { marginTop: 16 },
  creator: { color: '#8ECDB5', fontSize: 14, fontWeight: '800' },
  copy: { marginTop: 10, color: '#C8D4CF', fontSize: 13, lineHeight: 20 },
  link: { marginTop: 8, color: '#8ECDB5', fontSize: 13, lineHeight: 20, textDecorationLine: 'underline' },
  closeButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 18, borderRadius: 14, backgroundColor: '#29383D' },
  closeText: { color: '#F3F0E8', fontSize: 13, fontWeight: '700' },
});
