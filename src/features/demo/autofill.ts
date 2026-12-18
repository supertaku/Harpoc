import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

export type AutofillApp = { packageName: string; label: string; signers: string };

export type AutofillBridge = {
  beginAutofillSession(): string | null;
  endAutofillSession(token: string): void;
  setAutofillBackground(token: string, background: boolean): void;
  listAutofillApps(): AutofillApp[];
  bindAutofillLogin(
    token: string,
    id: number,
    packageName: string,
    signers: string,
    resident: string,
    identity: string,
    password: string,
    portrait: string,
  ): boolean;
  unbindAutofillLogin(token: string, id: number): void;
  openAutofillSettings(): boolean;
};

export function nativeAutofill(): AutofillBridge | undefined {
  if (Platform.OS !== 'android') return;
  const module = requireOptionalNativeModule<AutofillBridge>('HarpocFeedback');
  if (typeof module?.beginAutofillSession === 'function') return module;
}
