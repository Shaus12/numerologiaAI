import { TarotCard, drawDailyCard } from './tarotDeck';
import { calculatePersonalDailyNumber, getWesternSunSign } from './numerology';
import {
    getTodayLocalDateKey,
    getStoredLastFetchedDate,
    loadDailyBlueprint,
} from './dailyBlueprintStorage';

export { getTodayLocalDateKey } from './dailyBlueprintStorage';

/**
 * Formats a tarot card name naturally with a definite article if needed,
 * avoiding duplicate articles like "the The Empress".
 *
 * e.g.
 * - "The Empress" -> "The Empress"
 * - "Wheel of Fortune" -> "the Wheel of Fortune"
 * - "a mystic card" -> "a mystic card"
 */
export function formatCardWithNaturalArticle(cardName: string, capitalize = false): string {
    if (!cardName) return '';
    const trimmed = cardName.trim();
    if (/^(the|a|an)\s+/i.test(trimmed)) {
        if (capitalize) {
            return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
        }
        return trimmed;
    }
    const article = capitalize ? 'The ' : 'the ';
    return `${article}${trimmed}`;
}

/**
 * Strips leading article ("The ", "A ", "An ") from a card name.
 */
export function stripLeadingArticle(cardName: string): string {
    if (!cardName) return '';
    return cardName.replace(/^(the|a|an)\s+/i, '').trim();
}

/**
 * Single source of truth: computes the personal daily number (1–9).
 */
export function getDailyPersonalNumber(birthdate?: string | null): number {
    const clean = (birthdate || '').trim();
    if (!clean) return 1;
    return calculatePersonalDailyNumber(clean);
}

/**
 * Single source of truth: deterministically draws today's tarot card.
 */
export function getDailyTarotCard(birthdate?: string | null, name?: string | null, dateKey?: string): TarotCard {
    const cleanBirthdate = (birthdate || '').trim();
    const cleanName = (name || '').trim();
    const resolvedDateKey = dateKey || getTodayLocalDateKey();
    const userId = cleanBirthdate ? `${cleanBirthdate}|${cleanName || 'seeker'}` : 'seeker';
    return drawDailyCard(userId, resolvedDateKey);
}

export type DailyCosmicSnapshot = {
    dateKey: string;
    personalDailyNumber: number;
    tarotCardName: string;
    tarotCard: TarotCard;
    zodiacSign: string;
};

/**
 * Synchronous calculation of today's cosmic data (for instant initial state).
 */
export function getDeterministicDailyCosmic(birthdate?: string | null, name?: string | null): DailyCosmicSnapshot {
    const todayKey = getTodayLocalDateKey();
    const cleanBirthdate = (birthdate || '').trim();
    const card = getDailyTarotCard(cleanBirthdate, name, todayKey);
    const personalDailyNumber = getDailyPersonalNumber(cleanBirthdate);
    const zodiacSign = cleanBirthdate ? getWesternSunSign(cleanBirthdate) : '—';

    return {
        dateKey: todayKey,
        personalDailyNumber,
        tarotCardName: card.name,
        tarotCard: card,
        zodiacSign,
    };
}

/**
 * Asynchronous retrieval of today's cosmic data:
 * 1. Checks if today's blueprint has already been cached by HomeScreen for `todayKey`.
 *    If valid and for today, returns the exact cached tarotCardName and personalDailyNumber.
 * 2. If no valid today-cache exists (e.g. first load or stale yesterday-cache),
 *    computes deterministically for today's date so stale data is NEVER returned.
 */
export async function getDailyCosmicSnapshot(
    userProfile: { birthdate?: string; name?: string } | null
): Promise<DailyCosmicSnapshot> {
    const todayKey = getTodayLocalDateKey();
    const birthdate = (userProfile?.birthdate || '').trim();
    const name = (userProfile?.name || '').trim();

    try {
        const [lastDate, cached] = await Promise.all([
            getStoredLastFetchedDate(),
            loadDailyBlueprint(),
        ]);

        // Strictly verify that the cached blueprint is for TODAY's local date
        if (
            lastDate === todayKey &&
            cached &&
            birthdate.length > 0 &&
            cached.birthdate === birthdate
        ) {
            return {
                dateKey: todayKey,
                personalDailyNumber: cached.personalDailyNumber,
                tarotCardName: cached.tarotCardName,
                tarotCard: {
                    id: cached.tarotCardId,
                    name: cached.tarotCardName,
                    type: 'major',
                    imagePlaceholder: '',
                },
                zodiacSign: cached.zodiacSign,
            };
        }
    } catch (e) {
        console.warn('[dailyCosmic] Error reading cached blueprint:', e);
    }

    return getDeterministicDailyCosmic(birthdate, name);
}
