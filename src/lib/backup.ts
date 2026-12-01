import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Back up and restore, for moving to a new phone. Everything is kept on the phone,
 * so a backup is one small file the person saves or sends wherever they like
 * (Drive, iCloud, email). Nothing goes to a server.
 */

const APP = 'grow-eat';
const FORMAT = 1;

/** What goes in the file, and where each part is saved on the phone. */
const parts = (owner: string) => ({
  garden: `grow-eat/garden/v2/${owner}`,
  planner: `grow-eat/planner/v1/${owner}`,
  hiddenCrops: `grow-eat/hidden-crops/v1/${owner}`,
  place: 'grow-eat/place/v1',
  reminders: 'grow-eat/reminders/v1',
});
type Part = keyof ReturnType<typeof parts>;

type BackupFile = { app: typeof APP; format: number; createdOn: string; data: Partial<Record<Part, unknown>> };

// Native modules load lazily, so the app still opens if one is ever missing from Expo Go.
/* eslint-disable @typescript-eslint/no-require-imports */
const fileSystem = () => require('expo-file-system/legacy') as typeof import('expo-file-system/legacy');
const sharing = () => require('expo-sharing') as typeof import('expo-sharing');
const documentPicker = () => require('expo-document-picker') as typeof import('expo-document-picker');
/* eslint-enable @typescript-eslint/no-require-imports */

export class BackupError extends Error {}

/** Writes the backup file and opens the share sheet to save or send it. */
export async function shareBackup(owner: string): Promise<void> {
  const keys = parts(owner);
  const data: BackupFile['data'] = {};
  for (const part of Object.keys(keys) as Part[]) {
    const raw = await AsyncStorage.getItem(keys[part]);
    if (raw) data[part] = JSON.parse(raw);
  }
  const today = new Date().toISOString().slice(0, 10);
  const file: BackupFile = { app: APP, format: FORMAT, createdOn: today, data };

  const fs = fileSystem();
  const Sharing = sharing();
  if (!fs.cacheDirectory || !(await Sharing.isAvailableAsync())) throw new BackupError("Sharing isn't available on this phone.");
  const uri = `${fs.cacheDirectory}grow-eat-backup-${today}.json`;
  await fs.writeAsStringAsync(uri, JSON.stringify(file));
  await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Save your Grow eat backup', UTI: 'public.json' });
}

export type PickedBackup = { file: BackupFile; plants: number; plans: number };

/** Lets the person pick a backup file and checks it. Null if they cancelled. */
export async function pickBackup(): Promise<PickedBackup | null> {
  const result = await documentPicker().getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (result.canceled || !result.assets?.[0]) return null;
  let file: BackupFile;
  try {
    file = JSON.parse(await fileSystem().readAsStringAsync(result.assets[0].uri)) as BackupFile;
  } catch {
    throw new BackupError("That file isn't a Grow eat backup.");
  }
  if (!file || file.app !== APP || typeof file.data !== 'object' || !file.data) throw new BackupError("That file isn't a Grow eat backup.");
  if (file.format > FORMAT) throw new BackupError('That backup is from a newer version of Grow eat. Update the app, then try again.');
  const plants = Array.isArray(file.data.garden) ? file.data.garden.length : 0;
  const planner = file.data.planner as { plans?: unknown[] } | undefined;
  const plans = Array.isArray(planner?.plans) ? planner.plans.length : 0;
  return { file, plants, plans };
}

/** Replaces what's on this phone with the backup. The caller then reloads the app. */
export async function restoreBackup(owner: string, file: BackupFile): Promise<void> {
  const keys = parts(owner);
  const pairs: [string, string][] = [];
  const missing: string[] = [];
  for (const part of Object.keys(keys) as Part[]) {
    const value = file.data[part];
    if (value === undefined || value === null) missing.push(keys[part]);
    else pairs.push([keys[part], JSON.stringify(value)]);
  }
  await AsyncStorage.multiSet(pairs);
  if (missing.length) await AsyncStorage.multiRemove(missing);
}
