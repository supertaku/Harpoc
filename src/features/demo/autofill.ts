import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

export type AutofillApp = { packageName: string; label: string; signers: string };

export type SaveResult = 'saved' | 'stale' | 'failed';

// "weak": the master password is an older short one. "partial": some pictures were too big to include.
export type BackupResult = 'saved' | 'partial' | 'weak' | 'wrong' | 'cancelled' | 'failed';
export type FoundBackup =
  | { result: 'ready'; made: number; logins: number; notes: number }
  | { result: 'wrong' | 'notBackup' | 'cancelled' | 'failed' };

export type VaultBridge = {
  saveVault(token: string, payload: string): SaveResult;
  // True when a sign-in screen saved something after this session last read or wrote.
  vaultChanged(token: string): boolean;
  reloadVault(token: string): string | null;
  closeVault(token: string): void;
  vaultActive(token: string): boolean;
  listAutofillApps(): AutofillApp[];
  // The owner part of a typed address, or null when it can't be used.
  readSite(address: string): string | null;
  saveBackup?(token: string): Promise<BackupResult>;
  openBackup?(token: string): Promise<FoundBackup>;
  useBackup?(token: string): boolean;
  backupInfo?(): { time: number; revision: number } | null;
  changeMaster?(): Promise<boolean>;
};

export function nativeVault(): VaultBridge | undefined {
  if (Platform.OS !== 'android') return;
  const module = requireOptionalNativeModule<VaultBridge>('HarpocFeedback');
  if (typeof module?.saveVault === 'function' && typeof module.reloadVault === 'function') return module;
}

export type SetupStep = 'phoneLock' | 'chosen' | 'chrome';
export type SetupState = {
  phoneLock: boolean;
  chosen: boolean;
  chrome: 'missing' | 'unknown' | 'off' | 'on';
  tested: boolean;
};
export type FillReason =
  | 'OFFERED' | 'PHONE_LOCKED' | 'UNREADABLE_SCREEN' | 'NOTHING_SAVED' | 'NO_SIGN_IN_FORM' | 'NOT_SAFE' | 'FAILED';

export type PhoneTools = {
  // Secrets are hidden from Android's clipboard preview. Everything copied clears after a minute.
  copyText(value: string, secret: boolean): boolean;
  makePassword(length: number, symbols: boolean): string;
  fillSetup(): SetupState;
  phoneLockChanged?(): boolean;
  openSetup(step: SetupStep): boolean;
  lastFillCheck(): { reason: FillReason; time: number } | null;
};

export function phoneTools(): PhoneTools | undefined {
  if (Platform.OS !== 'android') return;
  const module = requireOptionalNativeModule<PhoneTools>('HarpocFeedback');
  if (typeof module?.fillSetup === 'function') return module;
}
