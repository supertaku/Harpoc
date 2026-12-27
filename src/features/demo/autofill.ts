import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

export type AutofillApp = { packageName: string; label: string; signers: string };

export type SaveResult = 'saved' | 'stale' | 'failed';

// "weak": the master password is an older short one. "partial": some pictures were too big to include.
export type BackupResult = 'saved' | 'partial' | 'weak' | 'wrong' | 'cancelled' | 'failed';
export type FoundBackup =
  | { result: 'ready'; made: number; logins: number; notes: number }
  | { result: 'wrong' | 'notBackup' | 'cancelled' | 'failed' };
// A new Harpoc filled from a backup before anything else exists.
// `saved`: everyone is in, but the phone locked before Harpoc could open.
export type Restored = { token: string; payload: string } | { problem: 'wrong' | 'notBackup' | 'cancelled' | 'failed' | 'saved' };

// A password file from another app. "wrongKind" isn't a plain table of text. "backup" is one of Harpoc's own.
export type PasswordFile = { result: 'ready'; text: string } | { result: 'wrongKind' | 'backup' | 'tooBig' | 'cancelled' | 'failed' };
// "leftover": the file is incomplete and the phone wouldn't delete it.
export type TakeOutResult = 'saved' | 'leftover' | 'wrong' | 'cancelled' | 'failed';
export type PractiseResult = 'right' | 'wrong' | 'cancelled' | 'failed';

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
  // `chosen` opens the file picked last in Many at once, instead of asking for one.
  openBackup?(token: string, chosen: boolean): Promise<FoundBackup>;
  useBackup?(token: string): boolean;
  // `older`: it still opens with the master password from before the last change.
  backupInfo?(): { time: number; revision: number; older?: boolean } | null;
  changeMaster?(): Promise<boolean>;
  openPasswordFile?(token: string): Promise<PasswordFile>;
  // Deletes the file opened last, if the phone lets apps do that.
  deletePasswordFile?(token: string): boolean;
  takeOut?(token: string): Promise<TakeOutResult>;
  practise?(token: string): Promise<PractiseResult>;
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
  // What was copied last, for pasting many logins at once.
  pasteText?(): string | null;
  forgetCopied?(): boolean;
  // A copied password left the clipboard by itself, while Harpoc was open to see it.
  addListener?(event: 'dropped', heard: () => void): { remove(): void };
  // Why a sound might not be heard. `volume` goes from 0 to 1.
  hearing?(): { ringer: 'normal' | 'vibrate' | 'silent'; volume: number; resting: boolean };
  makePassword(length: number, symbols: boolean): string;
  fillSetup(): SetupState;
  phoneLockChanged?(): boolean;
  // How long Harpoc stays open after leaving it, in milliseconds.
  awayLimit?(): number;
  // Choosing a picture leaves Harpoc for a moment. It shouldn't lock for that.
  errand?(on: boolean): void;
  // A page with empty lines to fill in by hand.
  printSheet?(): Promise<boolean>;
  aboutPhone?(): string;
  // When Harpoc was first installed on this phone.
  installedAt?(): number;
  openSetup(step: SetupStep): boolean;
  lastFillCheck(): { reason: FillReason; time: number } | null;
};

export function phoneTools(): PhoneTools | undefined {
  if (Platform.OS !== 'android') return;
  const module = requireOptionalNativeModule<PhoneTools>('HarpocFeedback');
  if (typeof module?.fillSetup === 'function') return module;
}
