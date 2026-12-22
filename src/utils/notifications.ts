import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { translations, type Language } from './translations';
import { NumerologyEngine } from './numerology';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathStore, resolvePathBranch, resolveCurrentBranch } from '../../store/pathStore';
import { getPathStep, type PathBranch } from '../data/pathSkeletons';
import { getTodayLocalDateKey } from './dailyBlueprintStorage';
import { useOnboardingStore } from '../../store/onboardingStore';

/** Optional: avoid requesting on simulators. Safe if expo-device native module is not linked. */
function isPhysicalDevice(): boolean {
    try {
        const Device = require('expo-device');
        return Device.isDevice === true;
    } catch {
        return true;
    }
}

const DAILY_REMINDER_ID = 'numerologia-daily-morning';

// Stable identifiers for the 3-day trial retention sequence
const TRIAL_RETENTION_IDS = [
    'numerologia-trial-day1-morning',   // Tomorrow 08:00 → Home
    'numerologia-trial-day1-evening',   // Tomorrow 20:00 → Vault
    'numerologia-trial-day2-morning',   // Day after tomorrow 08:00 → Oracle
] as const;

type TrialRetentionId = (typeof TRIAL_RETENTION_IDS)[number];

// Deep-link screen targets carried in notification data payloads
export type NotificationScreen = 'Home' | 'Vault' | 'Oracle' | 'Forecast' | 'PathStep';

export function getStr(language: Language, key: string, gender?: string): string {
    const lang = translations[language] ?? translations['English'];
    if (language === 'Hebrew' || language === 'Arabic') {
        const g = (gender || '').toLowerCase().trim();
        const suffix = (g === 'male' || g === 'masc') ? '_masc' : (g === 'female' || g === 'fem') ? '_fem' : '_neutral';
        if (lang[key + suffix] !== undefined) {
            return lang[key + suffix];
        }
    }
    return lang[key] ?? translations['English'][key] ?? '';
}

/**
 * Configure how notifications are presented when the app is in the foreground.
 * Call once at app startup.
 */
export function configureNotificationHandler(): void {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: true,
            shouldShowBanner: true,
            shouldShowList: true,
        }),
    });
}

/**
 * Request notification permissions.
 * Safe to call multiple times; only prompts if not yet determined.
 * Returns true if permission granted.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
    if (!isPhysicalDevice()) return false;

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('daily-reminder', {
            name: 'Daily reminder',
            importance: Notifications.AndroidImportance.HIGH,
            sound: 'default',
            vibrationPattern: [0, 250, 250, 250],
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    return finalStatus === 'granted';
}

/**
 * Check if notification permission has already been determined (granted or denied).
 * Returns true if permission was granted or denied earlier, or if stored flag is set.
 */
export async function isNotificationPermissionDetermined(): Promise<boolean> {
    try {
        const stored = await AsyncStorage.getItem('profile_notifications_enabled');
        if (stored === 'true') return true;
        const { status } = await Notifications.getPermissionsAsync();
        return status === 'granted' || status === 'denied';
    } catch {
        return false;
    }
}

async function ensureAndroidChannel(): Promise<void> {
    if (Platform.OS !== 'android') return;
    await Notifications.setNotificationChannelAsync('daily-reminder', {
        name: 'Daily reminder',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 250, 250],
    });
}

/**
 * Reschedule the daily reminder if permission is already granted.
 * Use after language changes without re-showing the system prompt.
 * NOTE: only cancels/replaces the daily reminder — trial retention is untouched.
 */
export async function scheduleDailyMorningReminderIfGranted(language: Language): Promise<void> {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    await scheduleDailyMorningReminder(language);
}

/**
 * (Re)schedule the daily repeating morning reminder at 08:00.
 * For users with an active path, the path reminder replaces this generic morning reminder.
 * Users without an active path keep the generic reminder.
 * Cancels only its own previous instance — does NOT touch trial retention notifications.
 */
export async function scheduleDailyMorningReminder(language: Language): Promise<void> {
    await ensureAndroidChannel();

    // Cancel previous instance
    try {
        await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
    } catch (_) {}

    // For users with an active path, the path reminder replaces this morning reminder
    const pathState = usePathStore.getState();
    if (pathState.isStarted && !pathState.isCompleted) {
        return;
    }

    const body =
        getStr(language, 'dailyReminderBody') || 'Your daily insight is ready.';

    const title =
        getStr(language, 'dailyReminderTitle') || 'Echoes: Numerology Map';

    await Notifications.scheduleNotificationAsync({
        identifier: DAILY_REMINDER_ID,
        content: {
            title,
            body,
            sound: true,
            data: { screen: 'Home' as NotificationScreen, openDailyInsight: true },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: 8,
            minute: 0,
            channelId: Platform.OS === 'android' ? 'daily-reminder' : undefined,
        },
    });
}

// ---------------------------------------------------------------------------
// Trial retention sequence
// ---------------------------------------------------------------------------

/**
 * Returns a Date set to `daysFromNow` days from now at the given local hour/minute.
 */
function triggerDate(daysFromNow: number, hour: number, minute: number): Date {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    d.setHours(hour, minute, 0, 0);
    return d;
}

/**
 * Cancel any previously scheduled trial retention notifications.
 * Safe to call even if none were ever scheduled.
 */
export async function cancelTrialRetentionNotifications(): Promise<void> {
    await Promise.all(
        TRIAL_RETENTION_IDS.map((id: TrialRetentionId) =>
            Notifications.cancelScheduledNotificationAsync(id).catch(() => {}),
        ),
    );
}

/**
 * Schedule the 3-push trial retention sequence immediately after the user
 * starts a free trial.  Requires notification permission to already be granted.
 *
 * Push 1 — Tomorrow 08:00  →  Home
 * Push 2 — Tomorrow 20:00  →  Vault
 * Push 3 — Day after tomorrow 08:00  →  Oracle
 */
export async function scheduleTrialRetentionNotifications(
    language: Language,
): Promise<void> {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;

    await ensureAndroidChannel();

    // Clear any previous run of this sequence (idempotent re-trigger safety)
    await cancelTrialRetentionNotifications();

    const channelId =
        Platform.OS === 'android' ? 'daily-reminder' : undefined;

    const pushes: Array<{
        id: TrialRetentionId;
        titleKey: string;
        bodyKey: string;
        screen: NotificationScreen;
        daysFromNow: number;
        hour: number;
    }> = [
        {
            id: 'numerologia-trial-day1-morning',
            titleKey: 'retentionPush1Title',
            bodyKey: 'retentionPush1Body',
            screen: 'Home',
            daysFromNow: 1,
            hour: 8,
        },
        {
            id: 'numerologia-trial-day1-evening',
            titleKey: 'retentionPush2Title',
            bodyKey: 'retentionPush2Body',
            screen: 'Vault',
            daysFromNow: 1,
            hour: 20,
        },
        {
            id: 'numerologia-trial-day2-morning',
            titleKey: 'retentionPush3Title',
            bodyKey: 'retentionPush3Body',
            screen: 'Oracle',
            daysFromNow: 2,
            hour: 8,
        },
    ];

    for (const { id, titleKey, bodyKey, screen, daysFromNow, hour } of pushes) {
        await Notifications.scheduleNotificationAsync({
            identifier: id,
            content: {
                title: getStr(language, titleKey),
                body: getStr(language, bodyKey),
                sound: true,
                data: { screen } satisfies { screen: NotificationScreen },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: triggerDate(daysFromNow, hour, 0),
                channelId,
            },
        });
        await delay(1000);
    }
}

// ---------------------------------------------------------------------------
// 30-day paying subscriber journey (08:30; copy in `translations`: subJourney_day1…30, branchLabel_*)
// ---------------------------------------------------------------------------

const SUBSCRIBER_JOURNEY_PREFIX = 'sub-journey-';
const SUBSCRIBER_JOURNEY_DAYS = 30;
const SUBSCRIBER_JOURNEY_HOUR = 8;
const SUBSCRIBER_JOURNEY_MINUTE = 0;
const SUBSCRIBER_NOTIFICATION_TITLE_FALLBACK = 'Echoes: 30-Day Path';
export const PATH_ROLLING_NOTIFICATION_PREFIX = 'path-rolling-reminder-';
export const PATH_DAILY_NOTIFICATION_ID = 'path-rolling-reminder-1';
export const STEP_1_SKIPPED_EVENING_NOTIFICATION_ID = 'path-step1-skipped-evening';
const ROLLING_WINDOW_DAYS = 3;
const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

async function resolveCurrentLanguage(): Promise<Language> {
    try {
        const saved = await AsyncStorage.getItem('user_language');
        if (saved && translations[saved as Language]) {
            return saved as Language;
        }
        const profileRaw = await AsyncStorage.getItem('userProfile');
        if (profileRaw) {
            const p = JSON.parse(profileRaw);
            if (p.language && translations[p.language as Language]) {
                return p.language as Language;
            }
        }
    } catch {}
    return 'English';
}

async function resolveCurrentGender(): Promise<string> {
    try {
        const obGender = useOnboardingStore.getState().gender;
        if (obGender) return obGender;
        const raw = await AsyncStorage.getItem('userProfile');
        if (raw) {
            const p = JSON.parse(raw);
            if (p.identity || p.gender) return p.identity || p.gender;
        }
    } catch {}
    return 'neutral';
}

function clampLifePathForNotifications(n: number): number {
    if (Number.isFinite(n) && n >= 1 && n <= 9) return Math.floor(n);
    return 9;
}

/** Replace `{{lifePath}}` and `{{branch}}` in subscriber journey templates from `translations`. */
export function interpolateSubJourneyTemplate(
    template: string,
    lifePath: number,
    branch: string,
): string {
    return template
        .replace(/\{\{lifePath\}\}/g, String(lifePath))
        .replace(/\{\{branch\}\}/g, branch);
}

function subscriberBranchLabel(branchId: string, language: Language): string {
    const key = `branchLabel_${branchId}`;
    let label = getStr(language, key);
    if (!label) label = getStr(language, 'branchLabel_default');
    return label || getStr('English', 'branchLabel_default') || 'your focus';
}

/**
 * Cancel generic 08:00 daily reminder, the rolling path daily reminders, and any legacy notifications.
 */
export async function clearAllPathNotifications(): Promise<void> {
    try {
        await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
    } catch {
        /* noop */
    }

    try {
        await Notifications.cancelScheduledNotificationAsync('path-daily-step-reminder');
    } catch {
        /* noop */
    }

    for (let i = 1; i <= ROLLING_WINDOW_DAYS; i++) {
        try {
            await Notifications.cancelScheduledNotificationAsync(`${PATH_ROLLING_NOTIFICATION_PREFIX}${i}`);
        } catch {
            /* noop */
        }
    }

    for (let d = 1; d <= SUBSCRIBER_JOURNEY_DAYS; d++) {
        try {
            await Notifications.cancelScheduledNotificationAsync(`${SUBSCRIBER_JOURNEY_PREFIX}${d}`);
        } catch {
            /* noop */
        }
    }

    try {
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();
        await Promise.all(
            scheduled
                .filter(
                    (n) =>
                        n.identifier.startsWith(PATH_ROLLING_NOTIFICATION_PREFIX) ||
                        n.identifier === 'path-daily-step-reminder' ||
                        n.identifier.startsWith(SUBSCRIBER_JOURNEY_PREFIX) ||
                        n.identifier === STEP_1_SKIPPED_EVENING_NOTIFICATION_ID,
                )
                .map((n) =>
                    Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => undefined),
                ),
        );
    } catch {
        /* noop */
    }
}

/** Legacy alias for clearing subscriber journey notifications. */
export async function clearSubscriberJourneyNotifications(): Promise<void> {
    await clearAllPathNotifications();
}

/**
 * Cancel today's path notification window. Only called when the step is completed (completeDay).
 */
export async function cancelPathNotificationOnStepComplete(): Promise<void> {
    for (let i = 1; i <= ROLLING_WINDOW_DAYS; i++) {
        try {
            await Notifications.cancelScheduledNotificationAsync(`${PATH_ROLLING_NOTIFICATION_PREFIX}${i}`);
        } catch {
            /* noop */
        }
    }
    try {
        await Notifications.cancelScheduledNotificationAsync('path-daily-step-reminder');
    } catch {
        /* noop */
    }
    await cancelStep1SkippedEveningNotification();
}

/** Backward-compatible alias for cancelPathNotificationOnStepComplete. */
export async function cancelPathNotificationForDay(day?: number): Promise<void> {
    await cancelPathNotificationOnStepComplete();
    if (day !== undefined) {
        try {
            await Notifications.cancelScheduledNotificationAsync(`${SUBSCRIBER_JOURNEY_PREFIX}${day}`);
        } catch {}
    }
}

/**
 * Schedules a rolling 3-day window of 8:00 AM reminders for the user's current waiting path step.
 * - While today's step is not completed, schedules 8:00 AM reminders for the next 3 days, all using the current step.
 * - If today's step is already completed, the 3-day window begins tomorrow for the next step.
 * - Body copy varies across the 3 days so it does not repeat word for word.
 * - Cancels the generic daily morning reminder (DAILY_REMINDER_ID) so active path users never get both at 8am.
 * - On step completion or app launch, existing notifications are cancelled and rescheduled.
 */
export async function scheduleNextPathNotification(
    preferredLanguage?: Language,
    preferredGender?: string,
): Promise<void> {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;

    await ensureAndroidChannel();

    const pathState = usePathStore.getState();
    if (!pathState.isStarted || pathState.isCompleted) {
        await clearAllPathNotifications();
        return;
    }

    // Cancel generic 8am reminder so active path users never get both at 8am
    try {
        await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
    } catch (_) {}

    if (
        pathState.completedDays.includes(1) ||
        (typeof pathState.hasCompletedDay === 'function' && pathState.hasCompletedDay(1))
    ) {
        await cancelStep1SkippedEveningNotification();
    }

    const language = preferredLanguage || (await resolveCurrentLanguage());
    const gender = preferredGender || (await resolveCurrentGender());
    const branch = pathState.branch || (await resolveCurrentBranch());

    const todayKey = getTodayLocalDateKey();
    const isTodayCompleted = pathState.lastCompletedDateKey === todayKey;
    const now = new Date();

    let baseOffset = 0;
    const waitingDay = pathState.currentDay;

    if (isTodayCompleted) {
        // Today's step is already done. The 3-day rolling window begins tomorrow at 8:00 AM.
        baseOffset = 1;
    } else {
        // Today's step is NOT completed yet.
        const todayEightAm = triggerDate(0, SUBSCRIBER_JOURNEY_HOUR, SUBSCRIBER_JOURNEY_MINUTE);
        if (now < todayEightAm) {
            // Before 8:00 AM today: window begins today at 8:00 AM
            baseOffset = 0;
        } else {
            // After 8:00 AM today: today's 8:00 AM already passed; window begins tomorrow at 8:00 AM
            baseOffset = 1;
        }
    }

    if (waitingDay > 30) {
        await clearAllPathNotifications();
        return;
    }

    // Cancel existing window before rescheduling
    await clearAllPathNotifications();

    const dayPrefix = (getStr(language, 'pathNotificationDayPrefix', gender) || 'Step {{day}} of 30').replace('{{day}}', String(waitingDay));
    const appTitle = getStr(language, 'pathNotificationTitle', gender) || SUBSCRIBER_NOTIFICATION_TITLE_FALLBACK;
    const title = dayPrefix ? `${appTitle} • ${dayPrefix}` : appTitle;

    const step = getPathStep(branch, waitingDay);
    const rawStepTitle = step ? (getStr(language, step.titleKey, gender) || step.title) : appTitle;

    const channelId = Platform.OS === 'android' ? 'daily-reminder' : undefined;

    for (let i = 0; i < ROLLING_WINDOW_DAYS; i++) {
        const daysFromNow = baseOffset + i;
        const targetDate = triggerDate(daysFromNow, SUBSCRIBER_JOURNEY_HOUR, SUBSCRIBER_JOURNEY_MINUTE);

        if (targetDate <= now) {
            continue;
        }

        let body = '';
        if (waitingDay === 3) {
            if (i === 0) {
                body = getStr(language, 'pathNotificationDay3Body', gender) || "Complete today's step to unlock your first insight";
            } else if (i === 1) {
                body = getStr(language, 'pathNotificationDay3Body_w2', gender) || "Your first insight is waiting at Step 3. Complete today's step to reveal it.";
            } else {
                body = getStr(language, 'pathNotificationDay3Body_w3', gender) || "Take a few minutes today to unlock your first insight at Step 3.";
            }
        } else {
            if (i === 0) {
                body = rawStepTitle;
            } else if (i === 1) {
                const template = getStr(language, 'pathNotificationWindow2', gender) || "Your step is waiting: {{title}}";
                body = template.replace('{{title}}', rawStepTitle);
            } else {
                const template = getStr(language, 'pathNotificationWindow3', gender) || "Take a few minutes today for: {{title}}";
                body = template.replace('{{title}}', rawStepTitle);
            }
        }

        await Notifications.scheduleNotificationAsync({
            identifier: `${PATH_ROLLING_NOTIFICATION_PREFIX}${i + 1}`,
            content: {
                title,
                body,
                sound: true,
                data: {
                    screen: 'PathStep' as NotificationScreen,
                    day: waitingDay,
                    openDailyInsight: true,
                },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: targetDate,
                channelId,
            },
        });
        await delay(200);
    }
}

/**
 * Cancels the evening reminder for Step 1 if scheduled.
 */
export async function cancelStep1SkippedEveningNotification(): Promise<void> {
    try {
        await Notifications.cancelScheduledNotificationAsync(STEP_1_SKIPPED_EVENING_NOTIFICATION_ID);
    } catch {
        /* noop */
    }
}

/**
 * If the user skipped Step 1 and hasn't completed it by 20:00 local time on the same day,
 * send one local notification: "Your first step is waiting. It takes 2 minutes."
 * Cancelled if Step 1 gets completed earlier.
 */
export async function scheduleStep1SkippedEveningNotification(
    preferredLanguage?: Language,
    preferredGender?: string,
): Promise<void> {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;

    await ensureAndroidChannel();

    const pathState = usePathStore.getState();
    const isStep1Done =
        pathState.completedDays.includes(1) ||
        (typeof pathState.hasCompletedDay === 'function' && pathState.hasCompletedDay(1));
    if (isStep1Done) {
        await cancelStep1SkippedEveningNotification();
        return;
    }

    const now = new Date();
    const targetDate = new Date();
    targetDate.setHours(20, 0, 0, 0);

    // Only schedule if 20:00 local time on the same day has not passed yet
    if (now >= targetDate) {
        return;
    }

    await cancelStep1SkippedEveningNotification();

    const language = preferredLanguage || (await resolveCurrentLanguage());
    const gender = preferredGender || (await resolveCurrentGender());

    const title = getStr(language, 'step1SkippedEveningTitle', gender) || 'Your first step is waiting';
    const body = getStr(language, 'step1SkippedEveningBody', gender) || 'Your first step is waiting. It takes 2 minutes.';

    const channelId = Platform.OS === 'android' ? 'daily-reminder' : undefined;

    await Notifications.scheduleNotificationAsync({
        identifier: STEP_1_SKIPPED_EVENING_NOTIFICATION_ID,
        content: {
            title,
            body,
            sound: true,
            data: {
                screen: 'PathStep' as NotificationScreen,
                day: 1,
            },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: targetDate,
            channelId,
        },
    });
}

/**
 * 30-day subscriber notification entrypoint. Schedules the rolling 3-day window of 8:00 AM reminders.
 */
export async function scheduleSubscriberJourney(
    _lifePathNumber?: number,
    _branchId?: string,
    language?: Language,
    userGender?: string,
): Promise<void> {
    await scheduleNextPathNotification(language, userGender);
}

// ---------------------------------------------------------------------------
// Monthly Forecast Journey
// ---------------------------------------------------------------------------

export async function scheduleMonthlyForecastNotifications(
    lifePath: number,
    birthDate: Date | string,
    branchId: string,
    language: Language,
): Promise<void> {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;

    await ensureAndroidChannel();

    const channelId = Platform.OS === 'android' ? 'daily-reminder' : undefined;

    // Clear previous forecast notifications
    for (let d = 1; d <= 12; d++) {
        try {
            await Notifications.cancelScheduledNotificationAsync(`monthly-forecast-month-${d}`);
        } catch {
            /* noop */
        }
    }

    const d = new Date();
    const currentYear = d.getFullYear();
    const currentMonth = d.getMonth();

    const pushes: Date[] = [];
    let scheduledCount = 0;
    let monthOffset = 0;

    // Determine the next 12 dates (1st of each month at 09:00 AM)
    while (scheduledCount < 12) {
        const targetDate = new Date(currentYear, currentMonth + monthOffset, 1, 9, 0, 0, 0);
        if (targetDate > new Date()) {
            pushes.push(targetDate);
            scheduledCount++;
        }
        monthOffset++;
    }

    const branchLabel = subscriberBranchLabel(branchId, language);
    const baseTemplate = getStr(language, 'monthlyForecastPushBody') || 
        "A new month has begun! Your Personal Month {{personalMonth}} energy is shifting. The Oracle has a specific insight for your {{branch}}. See it now.";

    for (let i = 0; i < pushes.length; i++) {
        const date = pushes[i];
        const triggerYear = date.getFullYear();
        const triggerMonth = date.getMonth() + 1; // 1-12

        const py = NumerologyEngine.calculatePersonalYear(birthDate, triggerYear);
        const pm = NumerologyEngine.calculatePersonalMonth(py, triggerMonth);

        const body = baseTemplate
            .replace(/\{\{personalMonth\}\}/g, String(pm))
            .replace(/\{\{branch\}\}/g, branchLabel);

        await Notifications.scheduleNotificationAsync({
            identifier: `monthly-forecast-month-${i + 1}`,
            content: {
                title: getStr(language, 'monthlyForecastPushTitle') || "Echoes: Monthly Forecast",
                body,
                sound: true,
                data: { screen: 'Forecast' as NotificationScreen },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date,
                channelId,
            },
        });
        await delay(1000);
    }
}