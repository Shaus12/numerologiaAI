import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations, type Language } from './translations';

export type DailyOracleInsight = {
    cosmicMessage: string;
    energyScore: number;
    luckyHour: string;
    luckyColor: string;
};

export type StoredDailyOracleInsight = DailyOracleInsight & {
    dateKey: string;
    source: 'ai' | 'life-path-fallback';
};

const DAILY_ORACLE_STORAGE_PREFIX = 'daily_oracle_v1';

function pad2(n: number): string {
    return n < 10 ? `0${n}` : String(n);
}

export function getTodayDateKey(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = pad2(d.getMonth() + 1);
    const dd = pad2(d.getDate());
    return `${yyyy}-${mm}-${dd}`;
}

function normalizeLifePath(n: number | string): number {
    const value = typeof n === 'string' ? parseInt(n, 10) : n;
    if (Number.isFinite(value) && value >= 1 && value <= 9) return Math.floor(value);
    return 9;
}

function normalizeFocusArea(focusArea?: string): string {
    return (focusArea ?? '').trim().toLowerCase();
}

function storageKey(args: {
    dateKey: string;
    lifePath: number | string;
    language: string;
    focusArea?: string;
}): string {
    const lp = normalizeLifePath(args.lifePath);
    const lang = (args.language || 'English').trim();
    const focus = normalizeFocusArea(args.focusArea);
    return `${DAILY_ORACLE_STORAGE_PREFIX}:${args.dateKey}:${lang}:${lp}:${focus}`;
}

function normalizeInsight(input: Partial<DailyOracleInsight>): DailyOracleInsight {
    return {
        cosmicMessage: (input.cosmicMessage ?? '').trim(),
        energyScore:
            typeof input.energyScore === 'number' && input.energyScore >= 1 && input.energyScore <= 100
                ? Math.round(input.energyScore)
                : 50,
        luckyHour: (input.luckyHour ?? '').trim() || '—',
        luckyColor: (input.luckyColor ?? '').trim() || '—',
    };
}

export async function loadTodayOracleInsight(args: {
    lifePath: number | string;
    language: string;
    focusArea?: string;
}): Promise<StoredDailyOracleInsight | null> {
    const dateKey = getTodayDateKey();
    const key = storageKey({ ...args, dateKey });
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;

    try {
        const parsed = JSON.parse(raw) as Partial<StoredDailyOracleInsight>;
        const insight = normalizeInsight(parsed);
        if (!insight.cosmicMessage) return null;
        return {
            ...insight,
            dateKey,
            source: parsed.source === 'ai' ? 'ai' : 'life-path-fallback',
        };
    } catch {
        return null;
    }
}

export async function saveTodayOracleInsight(
    args: {
        lifePath: number | string;
        language: string;
        focusArea?: string;
    },
    insight: DailyOracleInsight,
    source: 'ai' | 'life-path-fallback',
): Promise<void> {
    const dateKey = getTodayDateKey();
    const key = storageKey({ ...args, dateKey });
    const payload: StoredDailyOracleInsight = {
        ...normalizeInsight(insight),
        dateKey,
        source,
    };
    await AsyncStorage.setItem(key, JSON.stringify(payload));
}

function resolveLanguage(language?: string): Language {
    return language && translations[language as Language] ? (language as Language) : 'English';
}

export function buildLifePathFallbackInsight(lifePath: number | string, focusArea?: string, language?: string): DailyOracleInsight {
    const lp = normalizeLifePath(lifePath);
    const dict = translations[resolveLanguage(language)] || translations.English;
    const base = dict[`dailyFallbackLifePath${lp}`] || dict.dailyFallbackLifePath9 || translations.English.dailyFallbackLifePath9;
    const focus = normalizeFocusArea(focusArea);
    const focusLine = focus ? ` ${dict.dailyFallbackFocusPrefix || translations.English.dailyFallbackFocusPrefix}: ${focus}.` : '';
    return {
        cosmicMessage: `${base}${focusLine}`,
        energyScore: 72,
        luckyHour: '11:11',
        luckyColor: dict.dailyFallbackLuckyColor || translations.English.dailyFallbackLuckyColor,
    };
}
