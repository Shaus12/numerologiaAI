// English vowels (Pythagorean: used for Soul Urge = vowels, Personality = consonants)
const ENGLISH_VOWELS = ['A', 'E', 'I', 'O', 'U'];

// Hebrew vowels for Soul Urge / Personality: Aleph, Hey, Vav, Yod (א, ה, ו, י). All other Hebrew letters = consonants.
const HEBREW_VOWELS = ['א', 'ה', 'ו', 'י'];

// Hebrew Mispar Katan (Reduced Gematria) mapping
const HEBREW_LETTER_MAP: Record<string, number> = {};
[
    ['א', 'י', 'ק'],
    ['ב', 'כ', 'ך', 'ר'],
    ['ג', 'ל', 'ש'],
    ['ד', 'מ', 'ם', 'ת'],
    ['ה', 'נ', 'ן'],
    ['ו', 'ס'],
    ['ז', 'ע'],
    ['ח', 'פ', 'ף'],
    ['ט', 'צ', 'ץ'],
].forEach((letters, i) => {
    const value = i + 1;
    letters.forEach((c) => { HEBREW_LETTER_MAP[c] = value; });
});

/**
 * Returns calendar day, month, year for a birthdate without timezone shift.
 * ISO strings like "1990-05-15T00:00:00.000Z" are interpreted as the calendar date in the string (YYYY-MM-DD), not UTC.
 */
export function getBirthdateLocalParts(birthdate: string | Date): { year: number; month: number; day: number } {
    if (birthdate instanceof Date) {
        return { year: birthdate.getFullYear(), month: birthdate.getMonth() + 1, day: birthdate.getDate() };
    }
    const s = String(birthdate).trim();
    const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
        return {
            year: parseInt(match[1], 10),
            month: parseInt(match[2], 10),
            day: parseInt(match[3], 10),
        };
    }
    const fallback = new Date(birthdate);
    return { year: fallback.getFullYear(), month: fallback.getMonth() + 1, day: fallback.getDate() };
}

/** Tropical (Western) sun sign from calendar month/day — for prompts / copy (not full chart astrology). */
export function getWesternSunSign(birthdate: string | Date): string {
    const { month, day } = getBirthdateLocalParts(birthdate);
    const md = month * 100 + day;
    if (md >= 1222 || md <= 119) return 'Capricorn';
    if (md <= 218) return 'Aquarius';
    if (md <= 320) return 'Pisces';
    if (md <= 419) return 'Aries';
    if (md <= 520) return 'Taurus';
    if (md <= 620) return 'Gemini';
    if (md <= 722) return 'Cancer';
    if (md <= 822) return 'Leo';
    if (md <= 922) return 'Virgo';
    if (md <= 1022) return 'Libra';
    if (md <= 1121) return 'Scorpio';
    if (md <= 1221) return 'Sagittarius';
    return 'Capricorn';
}

/**
 * Personal Daily Number (1–9): birth month+day and today's date, reduced—matches Daily Action Guide / Home daily engine.
 */
export function calculatePersonalDailyNumber(birthdate: string): number {
    const { month: birthMonth, day: birthDay } = getBirthdateLocalParts(birthdate);
    const today = new Date();
    const todayDay = today.getDate();
    const todayMonth = today.getMonth() + 1;
    const todayYear = today.getFullYear();

    const reduceToSingleDigit = (n: number): number => {
        while (n > 9) n = String(n).split('').reduce((a, d) => a + parseInt(d, 10), 0);
        return n;
    };
    const birthPart = reduceToSingleDigit(birthMonth + birthDay);
    const todayPart = reduceToSingleDigit(todayDay + todayMonth + todayYear);
    return reduceToSingleDigit(birthPart + todayPart);
}

export const NumerologyEngine = {
    /**
     * Calculates the Life Path Number (Sum of all digits in birthdate)
     */
    calculateLifePath: (birthdate: string | Date): number => {
        const { day, month, year } = getBirthdateLocalParts(birthdate);

        const sumDigits = (num: number): number => {
            let sum = String(num)
                .split('')
                .reduce((acc, digit) => acc + parseInt(digit), 0);

            if (sum > 9 && sum !== 11 && sum !== 22 && sum !== 33) {
                return sumDigits(sum);
            }
            return sum;
        };

        const finalSum = sumDigits(sumDigits(day) + sumDigits(month) + sumDigits(year));
        return finalSum;
    },

    /**
     * Pythagorean mapping for English letters (A–Z). Unchanged.
     */
    letterMap: {
        A: 1, J: 1, S: 1,
        B: 2, K: 2, T: 2,
        C: 3, L: 3, U: 3,
        D: 4, M: 4, V: 4,
        E: 5, N: 5, W: 5,
        F: 6, O: 6, X: 6,
        G: 7, P: 7, Y: 7,
        H: 8, Q: 8, Z: 8,
        I: 9, R: 9,
    } as Record<string, number>,

    /**
     * Hebrew Mispar Katan (Reduced Gematria) mapping. Used for Hebrew letters only.
     */
    hebrewMap: HEBREW_LETTER_MAP,

    /**
     * Reduces to a single digit or master number (11, 22, 33).
     */
    reduceToDigit: (num: number): number => {
        if (num <= 9 || num === 11 || num === 22 || num === 33) return num;
        return NumerologyEngine.reduceToDigit(
            String(num).split('').reduce((acc, d) => acc + parseInt(d, 10), 0)
        );
    },

    /**
     * Calculates name number (Destiny = all, Soul Urge = vowels, Personality = consonants).
     * Supports both English (Pythagorean) and Hebrew (Mispar Katan) in the same string.
     * Ignores any character not in the English or Hebrew alphabet (spaces, numbers, punctuation).
     */
    calculateNameNumber: (name: string, type: 'all' | 'vowels' | 'consonants'): number => {
        let sum = 0;

        for (const char of name) {
            const upper = char.toUpperCase();
            const isEnglish = NumerologyEngine.letterMap[upper] !== undefined;
            const isHebrew = HEBREW_LETTER_MAP[char] !== undefined;

            if (!isEnglish && !isHebrew) continue;

            const value = isEnglish ? NumerologyEngine.letterMap[upper]! : HEBREW_LETTER_MAP[char]!;
            const isVowel = isEnglish
                ? ENGLISH_VOWELS.includes(upper)
                : HEBREW_VOWELS.includes(char);

            if (type === 'all' || (type === 'vowels' && isVowel) || (type === 'consonants' && !isVowel)) {
                sum += value;
            }
        }

        return NumerologyEngine.reduceToDigit(sum);
    },

    calculateDestiny: (name: string) => NumerologyEngine.calculateNameNumber(name, 'all'),
    calculateSoulUrge: (name: string) => NumerologyEngine.calculateNameNumber(name, 'vowels'),
    calculatePersonality: (name: string) => NumerologyEngine.calculateNameNumber(name, 'consonants'),

    /**
     * Calculates Personal Year Number
     */
    calculatePersonalYear: (birthdate: string | Date, currentYear: number = new Date().getFullYear()): number => {
        const { day, month } = getBirthdateLocalParts(birthdate);

        // Sum reduced parts
        const sum = NumerologyEngine.reduceToSingleDigit(day) + 
                    NumerologyEngine.reduceToSingleDigit(month) + 
                    NumerologyEngine.reduceToSingleDigit(currentYear);
                    
        return NumerologyEngine.reduceToSingleDigit(sum);
    },

    /**
     * Calculates Personal Year strictly for the Cosmic Roadmap based on Life Path + Year
     */
    calculateRoadmapPersonalYear: (lifePath: number, year: number): number => {
        const yearSum = NumerologyEngine.reduceToSingleDigit(year);
        return NumerologyEngine.reduceToSingleDigit(lifePath + yearSum);
    },

    /**
     * Returns a Harmony Score (0-100) representing how well a Personal Year matches a Life Path
     */
    getHarmonyScore: (lifePath: number, personalYear: number): number => {
        const excellentPairs: Record<number, number[]> = {
            1: [1, 5, 7, 8], 2: [1, 2, 4, 6, 8], 3: [3, 5, 6, 9],
            4: [2, 4, 6, 8], 5: [1, 3, 5, 7], 6: [2, 3, 4, 6, 9],
            7: [1, 5, 7, 9], 8: [1, 2, 4, 8], 9: [3, 6, 7, 9]
        };
        
        const challengingPairs: Record<number, number[]> = {
            1: [2, 4, 6], 2: [5, 7, 9], 3: [4, 8],
            4: [1, 3, 5, 9], 5: [2, 4, 6], 6: [1, 5, 7],
            7: [2, 6, 8], 8: [3, 7, 9], 9: [2, 4, 8]
        };
        
        const lpRaw = NumerologyEngine.reduceToSingleDigit(lifePath);
        const pyRaw = NumerologyEngine.reduceToSingleDigit(personalYear);
        
        let baseScore = 65; // Default neutral
        if (excellentPairs[lpRaw]?.includes(pyRaw)) baseScore = 90;
        else if (challengingPairs[lpRaw]?.includes(pyRaw)) baseScore = 40;
        
        // Add a deterministic semi-random fluctuation based on the numbers themselves to make it feel organic without Math.random() jumping on re-renders
        return Math.min(100, Math.max(0, baseScore + ((lpRaw * pyRaw) % 10) - 5));
    },

    /**
     * Calculates Personal Month Number
     */
    calculatePersonalMonth: (personalYear: number, currentMonth: number = new Date().getMonth() + 1): number => {
        // Reduced Personal Year + Reduced Calendar Month
        const sum = NumerologyEngine.reduceToSingleDigit(personalYear) + 
                    NumerologyEngine.reduceToSingleDigit(currentMonth);
                    
        return NumerologyEngine.reduceToSingleDigit(sum);
    },

    /**
     * Calculates Daily Number
     */
    calculateDailyNumber: (personalYear: number, date: Date = new Date()): number => {
        const day = date.getDate();
        const month = date.getMonth() + 1;

        const sum = NumerologyEngine.reduceToSingleDigit(personalYear) + 
                    NumerologyEngine.reduceToSingleDigit(day) + 
                    NumerologyEngine.reduceToSingleDigit(month);
                    
        return NumerologyEngine.reduceToSingleDigit(sum);
    },

    /**
     * Reduces a number to a single digit 1–9 (for toolkit features e.g. phone number energy).
     * 11 → 2, 22 → 4, 33 → 6, 0 → 9.
     */
    reduceToSingleDigit: (num: number): number => {
        if (!Number.isFinite(num) || num < 0) return 0;
        let n = Math.floor(num);
        while (n > 9) {
            let sum = 0;
            while (n > 0) {
                sum += n % 10;
                n = Math.floor(n / 10);
            }
            n = sum;
        }
        return n === 0 ? 9 : n;
    },

    /**
     * Phone number energy: extract digits only, sum them, reduce to 1–9.
     */
    getPhoneNumberEnergy: (phoneString: string): number => {
        const digits = (phoneString || '').replace(/\D/g, '');
        if (digits.length === 0) return 0;
        const sum = digits.split('').reduce((acc, d) => acc + parseInt(d, 10), 0);
        return NumerologyEngine.reduceToSingleDigit(sum);
    },

    /**
     * Name/Brand destiny number: A–Z only (Pythagorean), sum, reduce to 1–9.
     * Ignores numbers, spaces, and special characters.
     */
    getNameDestinyNumber: (name: string): number => {
        const upper = (name || '').toUpperCase().replace(/[^A-Z]/g, '');
        if (upper.length === 0) return 0;
        let sum = 0;
        for (const char of upper) {
            const v = NumerologyEngine.letterMap[char];
            if (v !== undefined) sum += v;
        }
        return NumerologyEngine.reduceToSingleDigit(sum);
    },

    /**
     * Universal Day Energy: sum all digits of day, month, year; reduce to 1–9.
     * e.g. 25/12/2026 → 2+5+1+2+2+0+2+6 = 20 → 2.
     */
    getDateEnergy: (date: Date): number => {
        const d = date.getDate();
        const m = date.getMonth() + 1;
        const y = date.getFullYear();
        const digits = `${d}${m}${y}`.split('').map((c) => parseInt(c, 10));
        const sum = digits.reduce((acc, n) => acc + n, 0);
        return NumerologyEngine.reduceToSingleDigit(sum);
    },

    /**
     * Home/Real Estate energy: alphanumeric. Digits 0-9 add their value; letters A-Z use Pythagorean letterMap.
     * Strip spaces and symbols, then sum and reduce to 1-9. e.g. "12B" -> 1+2+2 = 5.
     */
    getHomeEnergy: (input: string): number => {
        const cleaned = (input || '').toUpperCase().replace(/[\s\W]/g, '');
        if (cleaned.length === 0) return 0;
        let sum = 0;
        for (const char of cleaned) {
            if (char >= '0' && char <= '9') {
                sum += parseInt(char, 10);
            } else if (char >= 'A' && char <= 'Z') {
                const v = NumerologyEngine.letterMap[char];
                if (v !== undefined) sum += v;
            }
        }
        return NumerologyEngine.reduceToSingleDigit(sum);
    },

    /**
     * Legacy synergy formula used for connections created before the dynamic spread calibration.
     * Preserves exact scores for existing connections (30–95%).
     */
    calculateLegacySynergy: (userLifePath: number, connectionName: string, connectionBirthdate: string): number => {
        const connLifePath = NumerologyEngine.reduceToSingleDigit(
            NumerologyEngine.calculateLifePath(connectionBirthdate)
        );
        const uLP = NumerologyEngine.reduceToSingleDigit(userLifePath || 1);

        const SCORE_TABLE: Record<number, Record<number, number>> = {
            1: { 1: 65, 2: 45, 3: 75, 4: 40, 5: 90, 6: 50, 7: 88, 8: 80, 9: 55 },
            2: { 1: 45, 2: 72, 3: 60, 4: 88, 5: 42, 6: 90, 7: 50, 8: 85, 9: 65 },
            3: { 1: 75, 2: 60, 3: 68, 4: 38, 5: 80, 6: 88, 7: 55, 8: 42, 9: 90 },
            4: { 1: 40, 2: 88, 3: 38, 4: 75, 5: 35, 6: 80, 7: 60, 8: 90, 9: 45 },
            5: { 1: 90, 2: 42, 3: 80, 4: 35, 5: 65, 6: 45, 7: 88, 8: 50, 9: 72 },
            6: { 1: 50, 2: 90, 3: 88, 4: 80, 5: 45, 6: 70, 7: 40, 8: 60, 9: 85 },
            7: { 1: 88, 2: 50, 3: 55, 4: 60, 5: 88, 6: 40, 7: 75, 8: 38, 9: 80 },
            8: { 1: 80, 2: 85, 3: 42, 4: 90, 5: 50, 6: 60, 7: 38, 8: 68, 9: 45 },
            9: { 1: 55, 2: 65, 3: 90, 4: 45, 5: 72, 6: 85, 7: 80, 8: 45, 9: 70 },
        };

        const baseScore = SCORE_TABLE[uLP]?.[connLifePath] ?? 55;
        const connDestiny = NumerologyEngine.reduceToSingleDigit(
            NumerologyEngine.calculateDestiny(connectionName)
        );
        const destinyModifier = ((uLP + connDestiny) % 5) - 2;

        let h = 0;
        const seed = `${connectionName}:${connectionBirthdate}:${uLP}`;
        for (let i = 0; i < seed.length; i++) {
            h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
        }
        const fineTune = (Math.abs(h) % 15) - 7;

        const raw = baseScore + destinyModifier * 2 + fineTune;
        return Math.min(95, Math.max(30, Math.round(raw)));
    },

    /**
     * Calculates deterministic compatibility score (25–98%) based on real numerological Life Path
     * compatibility between the user and a connection. Applied to connections added from now on.
     *
     * @param userLifePath  - The user's own Life Path number (pass 0 if unknown; falls back to name-hash).
     * @param connectionName - The connection's full name (used to derive their Destiny number).
     * @param connectionBirthdate - ISO date string for the connection (used to derive their Life Path).
     */
    calculateSynergy: (userLifePath: number, connectionName: string, connectionBirthdate: string): number => {
        // --- Life Path for the connection ---
        const connLifePath = NumerologyEngine.reduceToSingleDigit(
            NumerologyEngine.calculateLifePath(connectionBirthdate)
        );
        const uLP = NumerologyEngine.reduceToSingleDigit(userLifePath || 1);

        // Classic numerology Life Path compatibility table.
        // Each entry is [score, compatibleWith[]] where score is the BASE for that pairing.
        // Pairs not listed default to 55 (neutral).
        const COMPATIBLE: Array<[number, number[]]> = [
            [90, [1, 5, 7]],
            [90, [2, 4, 8]],
            [90, [3, 6, 9]],
            [90, [4, 2, 8]],
            [90, [5, 1, 7]],
            [90, [6, 3, 9]],
            [90, [7, 1, 5]],
            [90, [8, 2, 4]],
            [90, [9, 3, 6]],
        ];

        // Lookup table: [userLP][connLP] → base score
        const SCORE_TABLE: Record<number, Record<number, number>> = {
            1: { 1: 65, 2: 45, 3: 75, 4: 40, 5: 90, 6: 50, 7: 88, 8: 80, 9: 55 },
            2: { 1: 45, 2: 72, 3: 60, 4: 88, 5: 42, 6: 90, 7: 50, 8: 85, 9: 65 },
            3: { 1: 75, 2: 60, 3: 68, 4: 38, 5: 80, 6: 88, 7: 55, 8: 42, 9: 90 },
            4: { 1: 40, 2: 88, 3: 38, 4: 75, 5: 35, 6: 80, 7: 60, 8: 90, 9: 45 },
            5: { 1: 90, 2: 42, 3: 80, 4: 35, 5: 65, 6: 45, 7: 88, 8: 50, 9: 72 },
            6: { 1: 50, 2: 90, 3: 88, 4: 80, 5: 45, 6: 70, 7: 40, 8: 60, 9: 85 },
            7: { 1: 88, 2: 50, 3: 55, 4: 60, 5: 88, 6: 40, 7: 75, 8: 38, 9: 80 },
            8: { 1: 80, 2: 85, 3: 42, 4: 90, 5: 50, 6: 60, 7: 38, 8: 68, 9: 45 },
            9: { 1: 55, 2: 65, 3: 90, 4: 45, 5: 72, 6: 85, 7: 80, 8: 45, 9: 70 },
        };

        const baseScore = SCORE_TABLE[uLP]?.[connLifePath] ?? 55;

        // Secondary influence: Destiny number blend (±8 modifier)
        const connDestiny = NumerologyEngine.reduceToSingleDigit(
            NumerologyEngine.calculateDestiny(connectionName)
        );
        const destinyModifier = ((uLP + connDestiny) % 5) - 2; // −2 to +2, deterministic

        // Fine-tune: deterministic hash of name+date so the same pair always gets the same score
        let h = 0;
        const seed = `${connectionName}:${connectionBirthdate}:${uLP}`;
        for (let i = 0; i < seed.length; i++) {
            h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
        }
        const fineTune = (Math.abs(h) % 15) - 7; // −7 to +7

        const raw = baseScore + destinyModifier * 2.5 + fineTune * 1.1;
        return Math.min(98, Math.max(25, Math.round(raw)));
    },

    /**
     * Returns detailed deterministic breakdown for Year Harmony (Life Path x Personal Year).
     */
    getHarmonyScoreBreakdown: (
        lifePath: number,
        personalYear: number,
        t?: (key: string) => string
    ): HarmonyScoreBreakdown => {
        const excellentPairs: Record<number, number[]> = {
            1: [1, 5, 7, 8], 2: [1, 2, 4, 6, 8], 3: [3, 5, 6, 9],
            4: [2, 4, 6, 8], 5: [1, 3, 5, 7], 6: [2, 3, 4, 6, 9],
            7: [1, 5, 7, 9], 8: [1, 2, 4, 8], 9: [3, 6, 7, 9]
        };
        const challengingPairs: Record<number, number[]> = {
            1: [2, 4, 6], 2: [5, 7, 9], 3: [4, 8],
            4: [1, 3, 5, 9], 5: [2, 4, 6], 6: [1, 5, 7],
            7: [2, 6, 8], 8: [3, 7, 9], 9: [2, 4, 8]
        };

        const lpRaw = NumerologyEngine.reduceToSingleDigit(lifePath || 1);
        const pyRaw = NumerologyEngine.reduceToSingleDigit(personalYear || 1);

        let relationshipType: 'harmonic' | 'neutral' | 'challenging' = 'neutral';
        let baseScore = 65;
        if (excellentPairs[lpRaw]?.includes(pyRaw)) {
            relationshipType = 'harmonic';
            baseScore = 90;
        } else if (challengingPairs[lpRaw]?.includes(pyRaw)) {
            relationshipType = 'challenging';
            baseScore = 40;
        }

        const harmonicOffset = ((lpRaw * pyRaw) % 10) - 5;
        const score = Math.min(100, Math.max(0, baseScore + harmonicOffset));

        let tierLabel = t ? t('scoreTierBalanced') : 'Steady Ground';
        let explanation = '';

        if (relationshipType === 'harmonic') {
            tierLabel = t ? (t('scoreTierDeepResonance') || t('scoreTierSoulmate')) : 'Deep Resonance';
            explanation = t
                ? `${t('scoreExplainLifePath')} ${lpRaw} & ${t('scoreExplainPersonalYear')} ${pyRaw}: ${t('scoreTierFlow')}. (${harmonicOffset >= 0 ? `+${harmonicOffset}%` : `${harmonicOffset}%`})`
                : `Life Path ${lpRaw} thrives in the rhythm of Personal Year ${pyRaw}. This pairing provides organic acceleration and clear opportunities with minimal friction (${harmonicOffset >= 0 ? `+${harmonicOffset}%` : `${harmonicOffset}%`} offset).`;
        } else if (relationshipType === 'challenging') {
            tierLabel = t ? t('scoreTierGrowth') : 'Growth Dynamic';
            explanation = t
                ? `${t('scoreExplainLifePath')} ${lpRaw} & ${t('scoreExplainPersonalYear')} ${pyRaw}: ${t('scoreTierGrowth')}. (${harmonicOffset >= 0 ? `+${harmonicOffset}%` : `${harmonicOffset}%`})`
                : `Life Path ${lpRaw} encounters valuable developmental tension in Personal Year ${pyRaw}. This year demands discipline and intentional boundaries (${harmonicOffset >= 0 ? `+${harmonicOffset}%` : `${harmonicOffset}%`} offset).`;
        } else {
            tierLabel = t ? t('scoreTierBalanced') : 'Steady Ground';
            explanation = t
                ? `${t('scoreExplainLifePath')} ${lpRaw} & ${t('scoreExplainPersonalYear')} ${pyRaw}: ${t('scoreTierBalanced')}. (${harmonicOffset >= 0 ? `+${harmonicOffset}%` : `${harmonicOffset}%`})`
                : `Life Path ${lpRaw} and Personal Year ${pyRaw} maintain a balanced, stable cadence. Success comes from steady, conscious application (${harmonicOffset >= 0 ? `+${harmonicOffset}%` : `${harmonicOffset}%`} offset).`;
        }

        return {
            score,
            lifePath: lpRaw,
            personalYear: pyRaw,
            relationshipType,
            baseScore,
            harmonicOffset,
            tierLabel,
            explanation,
        };
    },

    /**
     * Returns detailed deterministic breakdown for Synergy/Compatibility.
     */
    getSynergyBreakdown: (
        userLifePath: number,
        connectionName: string,
        connectionBirthdate: string,
        t?: (key: string) => string,
        existingScore?: number
    ): SynergyBreakdown => {
        const SCORE_TABLE: Record<number, Record<number, number>> = {
            1: { 1: 65, 2: 45, 3: 75, 4: 40, 5: 90, 6: 50, 7: 88, 8: 80, 9: 55 },
            2: { 1: 45, 2: 72, 3: 60, 4: 88, 5: 42, 6: 90, 7: 50, 8: 85, 9: 65 },
            3: { 1: 75, 2: 60, 3: 68, 4: 38, 5: 80, 6: 88, 7: 55, 8: 42, 9: 90 },
            4: { 1: 40, 2: 88, 3: 38, 4: 75, 5: 35, 6: 80, 7: 60, 8: 90, 9: 45 },
            5: { 1: 90, 2: 42, 3: 80, 4: 35, 5: 65, 6: 45, 7: 88, 8: 50, 9: 72 },
            6: { 1: 50, 2: 90, 3: 88, 4: 80, 5: 45, 6: 70, 7: 40, 8: 60, 9: 85 },
            7: { 1: 88, 2: 50, 3: 55, 4: 60, 5: 88, 6: 40, 7: 75, 8: 38, 9: 80 },
            8: { 1: 80, 2: 85, 3: 42, 4: 90, 5: 50, 6: 60, 7: 38, 8: 68, 9: 45 },
            9: { 1: 55, 2: 65, 3: 90, 4: 45, 5: 72, 6: 85, 7: 80, 8: 45, 9: 70 },
        };

        const connLifePath = NumerologyEngine.reduceToSingleDigit(
            NumerologyEngine.calculateLifePath(connectionBirthdate)
        );
        const uLP = NumerologyEngine.reduceToSingleDigit(userLifePath || 1);
        const baseScore = SCORE_TABLE[uLP]?.[connLifePath] ?? 55;

        const connDestiny = NumerologyEngine.reduceToSingleDigit(
            NumerologyEngine.calculateDestiny(connectionName)
        );
        const rawDestinyMod = ((uLP + connDestiny) % 5) - 2;

        let h = 0;
        const seed = `${connectionName}:${connectionBirthdate}:${uLP}`;
        for (let i = 0; i < seed.length; i++) {
            h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
        }
        const rawFineTune = (Math.abs(h) % 15) - 7;

        const destinyModifier = Math.round(rawDestinyMod * 2.5);
        const fineTune = Math.round(rawFineTune * 1.1);

        const raw = baseScore + destinyModifier + fineTune;
        const score = typeof existingScore === 'number' && existingScore >= 1 && existingScore <= 100
            ? Math.round(existingScore)
            : Math.min(98, Math.max(25, Math.round(raw)));

        let tierLabel = t ? t('scoreTierBalanced') : 'Steady Ground';
        let explanation = '';

        if (score >= 85) {
            tierLabel = t ? (t('scoreTierDeepResonance') || t('scoreTierSoulmate')) : 'Deep Resonance';
            explanation = t
                ? `${t('scoreExplainBaseResonance')}: ${baseScore}% (LP ${uLP} + LP ${connLifePath}). ${t('scoreExplainModulation')}: ${destinyModifier >= 0 ? '+' : ''}${destinyModifier}%. ${t('scoreExplainFineTune')}: ${fineTune >= 0 ? '+' : ''}${fineTune}%.`
                : `Deep soul resonance. Life Paths (${uLP} & ${connLifePath}) share high affinity (${baseScore}% base). Their Destiny ${connDestiny} adds harmonious expression (${destinyModifier >= 0 ? '+' : ''}${destinyModifier}%).`;
        } else if (score >= 70) {
            tierLabel = t ? t('scoreTierFlow') : 'Natural Flow';
            explanation = t
                ? `${t('scoreExplainBaseResonance')}: ${baseScore}% (LP ${uLP} + LP ${connLifePath}). ${t('scoreExplainModulation')}: ${destinyModifier >= 0 ? '+' : ''}${destinyModifier}%. ${t('scoreExplainFineTune')}: ${fineTune >= 0 ? '+' : ''}${fineTune}%.`
                : `Harmonious partnership. Core Life Paths (${uLP} & ${connLifePath}) support mutual goals (${baseScore}% base), moderated by Destiny ${connDestiny} (${destinyModifier >= 0 ? '+' : ''}${destinyModifier}%).`;
        } else if (score >= 50) {
            tierLabel = t ? t('scoreTierBalanced') : 'Steady Ground';
            explanation = t
                ? `${t('scoreExplainBaseResonance')}: ${baseScore}% (LP ${uLP} + LP ${connLifePath}). ${t('scoreExplainModulation')}: ${destinyModifier >= 0 ? '+' : ''}${destinyModifier}%. ${t('scoreExplainFineTune')}: ${fineTune >= 0 ? '+' : ''}${fineTune}%.`
                : `Balanced polarity. Different rhythms offer complementary strengths (${baseScore}% base, ${destinyModifier >= 0 ? '+' : ''}${destinyModifier}% Destiny modulation).`;
        } else {
            tierLabel = t ? t('scoreTierGrowth') : 'Growth Dynamic';
            explanation = t
                ? `${t('scoreExplainBaseResonance')}: ${baseScore}% (LP ${uLP} + LP ${connLifePath}). ${t('scoreExplainModulation')}: ${destinyModifier >= 0 ? '+' : ''}${destinyModifier}%. ${t('scoreExplainLowScoreFraming') || 'Distinct complementary strengths that flourish with conscious communication and patience.'}`
                : `A dynamic growth pairing: distinct complementary strengths alongside areas that flourish with conscious communication and patience (${baseScore}% base, ${destinyModifier >= 0 ? '+' : ''}${destinyModifier}% modulation).`;
        }

        return {
            score,
            userLifePath: uLP,
            connLifePath,
            connDestiny,
            baseScore,
            destinyModifier,
            fineTune,
            tierLabel,
            explanation,
        };
    },

    /**
     * Calculates deterministic daily energy score (35–98%).
     */
    calculateDailyEnergyScore: (
        lifePath: number,
        personalDailyNumber: number,
        date: Date = new Date()
    ): number => {
        const lp = NumerologyEngine.reduceToSingleDigit(lifePath || 1);
        const pdn = NumerologyEngine.reduceToSingleDigit(personalDailyNumber || 1);
        const uDay = NumerologyEngine.getDateEnergy(date);

        const excellentPairs: Record<number, number[]> = {
            1: [1, 5, 7, 8], 2: [1, 2, 4, 6, 8], 3: [3, 5, 6, 9],
            4: [2, 4, 6, 8], 5: [1, 3, 5, 7], 6: [2, 3, 4, 6, 9],
            7: [1, 5, 7, 9], 8: [1, 2, 4, 8], 9: [3, 6, 7, 9]
        };
        const challengingPairs: Record<number, number[]> = {
            1: [2, 4, 6], 2: [5, 7, 9], 3: [4, 8],
            4: [1, 3, 5, 9], 5: [2, 4, 6], 6: [1, 5, 7],
            7: [2, 6, 8], 8: [3, 7, 9], 9: [2, 4, 8]
        };

        let base = 70;
        if (excellentPairs[lp]?.includes(pdn)) base = 88;
        else if (challengingPairs[lp]?.includes(pdn)) base = 52;

        const universalMod = ((uDay + pdn) % 7) - 3; // -3 to +3
        const daySeed = ((date.getDate() * 7 + (date.getMonth() + 1) * 13 + lp * 3) % 9) - 4; // -4 to +4

        return Math.min(98, Math.max(35, Math.round(base + universalMod + daySeed)));
    },

    /**
     * Returns detailed deterministic breakdown for Daily Energy score.
     */
    getDailyEnergyBreakdown: (
        lifePath: number,
        personalDailyNumber: number,
        date: Date = new Date(),
        existingScore?: number,
        t?: (key: string) => string
    ): DailyEnergyBreakdown => {
        const lp = NumerologyEngine.reduceToSingleDigit(lifePath || 1);
        const pdn = NumerologyEngine.reduceToSingleDigit(personalDailyNumber || 1);
        const uDay = NumerologyEngine.getDateEnergy(date);

        const score = typeof existingScore === 'number' && existingScore >= 1 && existingScore <= 100
            ? Math.round(existingScore)
            : NumerologyEngine.calculateDailyEnergyScore(lp, pdn, date);

        const excellentPairs: Record<number, number[]> = {
            1: [1, 5, 7, 8], 2: [1, 2, 4, 6, 8], 3: [3, 5, 6, 9],
            4: [2, 4, 6, 8], 5: [1, 3, 5, 7], 6: [2, 3, 4, 6, 9],
            7: [1, 5, 7, 9], 8: [1, 2, 4, 8], 9: [3, 6, 7, 9]
        };
        const challengingPairs: Record<number, number[]> = {
            1: [2, 4, 6], 2: [5, 7, 9], 3: [4, 8],
            4: [1, 3, 5, 9], 5: [2, 4, 6], 6: [1, 5, 7],
            7: [2, 6, 8], 8: [3, 7, 9], 9: [2, 4, 8]
        };

        let resonanceType: 'harmonic' | 'balanced' | 'introspective' = 'balanced';
        if (excellentPairs[lp]?.includes(pdn)) resonanceType = 'harmonic';
        else if (challengingPairs[lp]?.includes(pdn)) resonanceType = 'introspective';

        let tierLabel = t ? t('scoreTierBalanced') : 'Steady Ground';
        let explanation = '';

        if (score >= 80 || resonanceType === 'harmonic') {
            tierLabel = t ? (t('scoreTierDeepResonance') || t('scoreTierSoulmate')) : 'Deep Resonance';
            explanation = t
                ? `${t('scoreExplainLifePath')} ${lp} × ${t('scoreExplainPersonalDay')} ${pdn}: ${t('scoreTierFlow')}. ${t('scoreExplainUniversalDay')}: ${uDay}.`
                : `Your Life Path ${lp} resonates with today's Personal Day ${pdn} vibration, supported by Universal Day ${uDay}. A peak window for initiative and creative execution.`;
        } else if (score >= 50 || resonanceType === 'balanced') {
            tierLabel = t ? t('scoreTierBalanced') : 'Steady Ground';
            explanation = t
                ? `${t('scoreExplainLifePath')} ${lp} × ${t('scoreExplainPersonalDay')} ${pdn}: ${t('scoreTierBalanced')}. ${t('scoreExplainUniversalDay')}: ${uDay}.`
                : `A grounded, sustainable rhythm. Life Path ${lp} and Personal Day ${pdn} favor steady progress and thoughtful execution under Universal Day ${uDay}.`;
        } else {
            tierLabel = t ? t('scoreTierGrowth') : 'Growth Dynamic';
            explanation = t
                ? `${t('scoreExplainLifePath')} ${lp} × ${t('scoreExplainPersonalDay')} ${pdn}: ${t('scoreTierGrowth')}. ${t('scoreExplainUniversalDay')}: ${uDay}.`
                : `Internal recalibration energy. Personal Day ${pdn} introduces reflection for Life Path ${lp}. Best utilized for planning and focused depth.`;
        }

        return {
            score,
            lifePath: lp,
            personalDailyNumber: pdn,
            universalDay: uDay,
            resonanceType,
            tierLabel,
            explanation,
        };
    },
};

export interface HarmonyScoreBreakdown {
    score: number;
    lifePath: number;
    personalYear: number;
    relationshipType: 'harmonic' | 'neutral' | 'challenging';
    baseScore: number;
    harmonicOffset: number;
    tierLabel: string;
    explanation: string;
}

export interface SynergyBreakdown {
    score: number;
    userLifePath: number;
    connLifePath: number;
    connDestiny: number;
    baseScore: number;
    destinyModifier: number;
    fineTune: number;
    tierLabel: string;
    explanation: string;
}

export interface DailyEnergyBreakdown {
    score: number;
    lifePath: number;
    personalDailyNumber: number;
    universalDay: number;
    resonanceType: 'harmonic' | 'balanced' | 'introspective';
    tierLabel: string;
    explanation: string;
}
