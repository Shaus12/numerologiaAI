import AsyncStorage from '@react-native-async-storage/async-storage';

export const DAILY_BLUEPRINT_DATA_KEY = 'dailyBlueprintData';
export const LAST_FETCHED_DATE_KEY = 'lastFetchedDate';

export type DailyBlueprintInsight = {
    cosmicMessage: string;
    energyScore: number;
    luckyHour: string;
    luckyColor: string;
};

export type DailyBlueprintData = {
    birthdate: string;
    language: string;
    zodiacSign: string;
    personalDailyNumber: number;
    tarotCardId: string;
    tarotCardName: string;
    insight: DailyBlueprintInsight;
};

function pad2(n: number): string {
    return n < 10 ? `0${n}` : String(n);
}

export function getTodayLocalDateKey(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = pad2(d.getMonth() + 1);
    const dd = pad2(d.getDate());
    return `${yyyy}-${mm}-${dd}`;
}

export async function loadDailyBlueprint(): Promise<DailyBlueprintData | null> {
    const raw = await AsyncStorage.getItem(DAILY_BLUEPRINT_DATA_KEY);
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw) as Partial<DailyBlueprintData>;
        if (
            typeof parsed.birthdate === 'string' &&
            typeof parsed.language === 'string' &&
            typeof parsed.zodiacSign === 'string' &&
            typeof parsed.personalDailyNumber === 'number' &&
            typeof parsed.tarotCardId === 'string' &&
            typeof parsed.tarotCardName === 'string' &&
            parsed.insight &&
            typeof (parsed.insight as DailyBlueprintInsight).cosmicMessage === 'string'
        ) {
            return parsed as DailyBlueprintData;
        }
        return null;
    } catch {
        return null;
    }
}

export async function getStoredLastFetchedDate(): Promise<string | null> {
    return AsyncStorage.getItem(LAST_FETCHED_DATE_KEY);
}

export async function saveDailyBlueprint(dateKey: string, data: DailyBlueprintData): Promise<void> {
    await AsyncStorage.multiSet([
        [LAST_FETCHED_DATE_KEY, dateKey],
        [DAILY_BLUEPRINT_DATA_KEY, JSON.stringify(data)],
    ]);
}
