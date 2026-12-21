import { useState } from 'react';
import { Alert, AppState, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import type { Friend } from '../pocket/model';
import { residentPortrait } from '../pocket/Art';
import { Button, Field, cream, ink, mint, ui } from '../pocket/kit';
import { nativeAutofill, type AutofillApp } from './autofill';
import type { DemoSession } from './session';

export function AutofillSettings() {
  if (Platform.OS !== 'android') return null;
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.name}>Android autofill</Text>
      <Text style={ui.sub}>
        Choose Harpoc, then tap a resident to link an app.
      </Text>
      <Button
        label="Android autofill settings"
        onPress={() => {
          if (!nativeAutofill()?.openAutofillSettings())
            Alert.alert(
              'Autofill unavailable',
              'Autofill requires the native Harpoc build and Android 12 or newer.',
            );
        }}
      >
        <Text style={ui.sub}>Open Android autofill settings</Text>
      </Button>
    </View>
  );
}

export function AutofillControls({ session, friend }: { session: DemoSession; friend: Friend }) {
  const [apps, showApps] = useState<AutofillApp[] | undefined>();
  const [query, search] = useState('');
  const [, refresh] = useState(0);
  const filter = query.trim().toLowerCase();
  const matches = apps?.filter((app) => (app.label + ' ' + app.packageName).toLowerCase().includes(filter));
  const binding = session.autofillBinding(friend.id);
  if (!session.autofillAvailable || friend.note) return null;
  if (session.question(friend.id)) {
    return <Text style={ui.sub}>Autofill is unavailable for logins with a reveal question.</Text>;
  }
  function select(app: AutofillApp) {
    showApps(undefined);
    Alert.alert(
      'Link this app?',
      session.persistent
        ? `Confirm this is the official app you intend to sign in to. Harpoc will save the link to ${app.label} (${app.packageName}) for future autofill.`
        : `${friend.name} will offer login details to ${app.label} (${app.packageName}) until Harpoc locks.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Link app',
          onPress: async () => {
            const portrait = await residentPortrait(friend).catch(() => '');
            if (AppState.currentState !== 'active' || !session.autofillAvailable) return;
            if (session.bindAutofill(friend.id, friend.name, friend.identity, app, portrait))
              refresh((n) => n + 1);
            else
              Alert.alert(
                'Unable to link app',
                'Check that the selected app is still installed and this session is unlocked.',
              );
          },
        },
      ],
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.name}>Android autofill</Text>
      <Text style={ui.sub}>
        {binding
          ? `${binding.label} (${binding.packageName})`
          : 'Which app should I help you sign in to?'}
      </Text>
      <View style={[ui.row, { gap: 6 }]}>
        <Button
          label={binding ? 'Change linked app' : 'Link app for autofill'}
          tint={mint}
          onPress={() => {
            search('');
            showApps(session.autofillApps());
          }}
        >
          <Text style={[ui.sub, { paddingHorizontal: 16 }]}>{binding ? 'Change app' : 'Link app'}</Text>
        </Button>
        {!!binding && (
          <Button
            label="Unlink autofill app"
            onPress={() => {
              if (session.unbindAutofill(friend.id)) refresh((n) => n + 1);
              else Alert.alert('Couldn’t unlink this app', 'Please try again while Harpoc is unlocked.');
            }}
          >
            <Text style={[ui.sub, { paddingHorizontal: 16 }]}>Unlink</Text>
          </Button>
        )}
      </View>
      <Modal transparent animationType="fade" visible={!!apps} onRequestClose={() => showApps(undefined)}>
        <View style={[ui.center, { flex: 1, backgroundColor: '#25162770', padding: 20 }]}>
          <View
            accessibilityViewIsModal
            style={{
              backgroundColor: cream,
              borderColor: ink,
              borderWidth: 2,
              borderRadius: 16,
              maxHeight: '80%',
              width: '100%',
              padding: 14,
              gap: 10,
            }}
          >
            <Text style={ui.title}>Choose an app</Text>
            <Text style={ui.sub}>Check the package name and confirm that this is the real app for your account.</Text>
            <Field placeholder="Search installed apps" value={query} onChangeText={search} spellCheck={false} />
            <ScrollView keyboardShouldPersistTaps="handled">
              {matches?.map((app) => (
                <Pressable
                  key={app.packageName}
                  accessibilityRole="button"
                  onPress={() => select(app)}
                  style={[ui.button, { marginBottom: 7, padding: 10, alignItems: 'flex-start' }]}
                >
                  <Text style={ui.name}>{app.label}</Text>
                  <Text style={ui.sub}>{app.packageName}</Text>
                </Pressable>
              ))}
              {!apps?.length && <Text style={ui.sub}>No supported installed apps found.</Text>}
              {!!apps?.length && !matches?.length && <Text style={ui.sub}>No matching apps.</Text>}
            </ScrollView>
            <Button label="Cancel linking app" onPress={() => showApps(undefined)}>
              <Text style={ui.sub}>Cancel</Text>
            </Button>
          </View>
        </View>
      </Modal>
    </View>
  );
}
