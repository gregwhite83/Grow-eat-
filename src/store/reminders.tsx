import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { todayISO } from '@/lib/dates';
import { anyOn, DEFAULT_REMINDERS, planReminders, Reminder, ReminderSettings } from '@/lib/reminders';
import { Sentry } from '@/lib/sentry';
import { useGarden } from '@/store/garden';
import { useHiddenCrops } from '@/store/hidden';
import { usePlace } from '@/store/place';
import { usePlanner } from '@/store/planner';
import { frostShift } from '@/lib/planner';

// Loaded lazily: if the module is ever missing from Expo Go, the app keeps working without reminders.
type NotificationsModule = typeof import('expo-notifications');
let N: NotificationsModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  N = require('expo-notifications') as NotificationsModule;
} catch {
  N = null;
}

const SETTINGS_KEY = 'grow-eat/reminders/v1';
const CHANNEL = 'reminders';
const WATER_CATEGORY = 'water';
const ACTION_WATERED = 'watered';
const ACTION_SNOOZE = 'snooze';
const SNOOZE_MS = 60 * 60 * 1000;

export type Permission = 'granted' | 'denied' | 'undetermined' | 'unavailable';

type RemindersContextValue = {
  ready: boolean;
  settings: ReminderSettings;
  permission: Permission;
  /** Change settings. Turning a reminder on asks for permission first; false if it was refused. */
  update: (change: Partial<ReminderSettings>) => Promise<boolean>;
  /** Phone settings, for when notifications were refused. */
  openPhoneSettings: () => void;
};

const RemindersContext = createContext<RemindersContextValue | null>(null);

if (N) {
  // Show reminders as a banner even while the app is open.
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function setUpChannelAndButtons(n: NotificationsModule) {
  await n.setNotificationChannelAsync(CHANNEL, {
    name: 'Reminders',
    description: 'Watering, frost and sowing reminders',
    importance: n.AndroidImportance.DEFAULT,
  });
  await n.setNotificationCategoryAsync(WATER_CATEGORY, [
    { identifier: ACTION_WATERED, buttonTitle: 'Mark watered', options: { opensAppToForeground: true } },
    { identifier: ACTION_SNOOZE, buttonTitle: 'Snooze 1 hour', options: { opensAppToForeground: true } },
  ]);
}

async function schedule(n: NotificationsModule, r: Reminder) {
  await n.scheduleNotificationAsync({
    content: {
      title: r.title,
      body: r.body,
      data: { kind: r.kind, plantingIds: r.plantingIds ?? [] },
      categoryIdentifier: r.kind === 'water' ? WATER_CATEGORY : undefined,
    },
    trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
  });
}

export function RemindersProvider({ children }: { children: ReactNode }) {
  const { plantings, ready: gardenReady, markWatered } = useGarden();
  const { hiddenIds, ready: hiddenReady } = useHiddenCrops();
  const { forecast, place } = usePlace();
  const { plans, ready: plannerReady } = usePlanner();
  const shift = frostShift(place?.latitude);
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDERS);
  const [loaded, setLoaded] = useState(false);
  const [permission, setPermission] = useState<Permission>(N ? 'undetermined' : 'unavailable');

  // Saved settings and whether notifications are allowed.
  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((raw) => {
        if (raw) setSettings({ ...DEFAULT_REMINDERS, ...(JSON.parse(raw) as Partial<ReminderSettings>) });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const checkPermission = useCallback(async () => {
    if (!N) return;
    try {
      const p = await N.getPermissionsAsync();
      setPermission(p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied');
    } catch {
      setPermission('unavailable');
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(checkPermission, 0);
    // Someone may allow notifications in the phone's settings and come back.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') checkPermission();
    });
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, [checkPermission]);

  const save = useCallback((next: ReminderSettings) => {
    setSettings(next);
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const update = useCallback<RemindersContextValue['update']>(
    async (change) => {
      const next = { ...settings, ...change };
      const turningOn = (change.water || change.frost || change.sow) === true;
      if (turningOn && N && permission !== 'granted') {
        try {
          const p = await N.requestPermissionsAsync();
          const granted = p.granted;
          setPermission(granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied');
          if (!granted) {
            save({ ...settings, asked: true });
            return false;
          }
        } catch {
          setPermission('unavailable');
          return false;
        }
      }
      save(next);
      return true;
    },
    [settings, permission, save],
  );

  // Re-plan the week whenever the garden, the weather or the settings change.
  const plan = useMemo(
    () =>
      loaded && gardenReady && hiddenReady && plannerReady
        ? planReminders(settings, plantings, forecast, undefined, hiddenIds, plans, shift)
        : null,
    [loaded, gardenReady, hiddenReady, plannerReady, settings, plantings, forecast, hiddenIds, plans, shift],
  );
  const scheduling = useRef(Promise.resolve());
  useEffect(() => {
    const n = N;
    if (!n || !plan || permission !== 'granted') return;
    const timer = setTimeout(() => {
      scheduling.current = scheduling.current.then(async () => {
        try {
          // Replace the planned reminders but keep a snoozed one (unless watering reminders are now off).
          const booked = await n.getAllScheduledNotificationsAsync();
          for (const b of booked) {
            if (settings.water && (b.content.data as { snoozed?: boolean } | undefined)?.snoozed) continue;
            await n.cancelScheduledNotificationAsync(b.identifier);
          }
          if (!anyOn(settings)) return;
          await setUpChannelAndButtons(n);
          for (const r of plan) await schedule(n, r);
        } catch (e) {
          Sentry.captureException(e);
        }
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [plan, permission, settings]);

  // Buttons on the watering reminder.
  const handled = useRef(new Set<string>());
  useEffect(() => {
    const n = N;
    if (!n) return;
    const onResponse = async (res: import('expo-notifications').NotificationResponse) => {
      const req = res.notification.request;
      const key = `${req.identifier}:${res.actionIdentifier}`;
      if (handled.current.has(key)) return;
      handled.current.add(key);
      const data = req.content.data as { plantingIds?: string[] } | undefined;
      try {
        if (res.actionIdentifier === ACTION_WATERED) {
          const today = todayISO();
          for (const id of data?.plantingIds ?? []) markWatered(id, today);
          await n.dismissNotificationAsync(req.identifier);
        } else if (res.actionIdentifier === ACTION_SNOOZE) {
          await n.dismissNotificationAsync(req.identifier);
          await n.scheduleNotificationAsync({
            content: {
              title: req.content.title ?? 'Watering',
              body: req.content.body ?? '',
              data: { ...req.content.data, snoozed: true },
              categoryIdentifier: WATER_CATEGORY,
            },
            trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + SNOOZE_MS), channelId: CHANNEL },
          });
        }
      } catch (e) {
        Sentry.captureException(e);
      }
    };
    if (!gardenReady) return;
    // A button pressed while the app was closed.
    n.getLastNotificationResponseAsync()
      .then((res) => {
        if (res) {
          onResponse(res);
          n.clearLastNotificationResponseAsync().catch(() => {});
        }
      })
      .catch(() => {});
    const sub = n.addNotificationResponseReceivedListener(onResponse);
    return () => sub.remove();
  }, [gardenReady, markWatered]);

  const openPhoneSettings = useCallback(() => {
    Linking.openSettings().catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ ready: loaded, settings, permission, update, openPhoneSettings }),
    [loaded, settings, permission, update, openPhoneSettings],
  );
  return <RemindersContext.Provider value={value}>{children}</RemindersContext.Provider>;
}

export function useReminders(): RemindersContextValue {
  const ctx = useContext(RemindersContext);
  if (!ctx) throw new Error('useReminders must be used inside RemindersProvider');
  return ctx;
}
