import { getWesternSunSign } from './numerology';

/** Rider–Waite Major Arcana names for deterministic “drawn card” hero badge. */
const MAJOR_ARCANA = [
    'The Fool',
    'The Magician',
    'The High Priestess',
    'The Empress',
    'The Emperor',
    'The Hierophant',
    'The Lovers',
    'The Chariot',
    'Strength',
    'The Hermit',
    'Wheel of Fortune',
    'Justice',
    'The Hanged Man',
    'Death',
    'Temperance',
    'The Devil',
    'The Tower',
    'The Star',
    'The Moon',
    'The Sun',
    'Judgement',
    'The World',
] as const;

const ZODIAC_GLYPH: Record<string, string> = {
    Aries: '♈',
    Taurus: '♉',
    Gemini: '♊',
    Cancer: '♋',
    Leo: '♌',
    Virgo: '♍',
    Libra: '♎',
    Scorpio: '♏',
    Sagittarius: '♐',
    Capricorn: '♑',
    Aquarius: '♒',
    Pisces: '♓',
};

function hashSeed(birthDate: string, lifePath: number): number {
    const s = `${birthDate}:${lifePath}`;
    let h = 0;
    for (let i = 0; i < s.length; i++) {
        h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
}

export function zodiacGlyphForBirthdate(birthDate: string): { sign: string; glyph: string } {
    const sign = getWesternSunSign(birthDate);
    return { sign, glyph: ZODIAC_GLYPH[sign] ?? '✦' };
}

/** Stable “drawn” Major Arcana for hero strip (local only). */
export function heroTarotMajorArcana(birthDate: string, lifePath: number): string {
    const idx = hashSeed(birthDate, lifePath) % MAJOR_ARCANA.length;
    return MAJOR_ARCANA[idx];
}

const ROMAN_MAJOR: readonly string[] = [
    '0',
    'I',
    'II',
    'III',
    'IV',
    'V',
    'VI',
    'VII',
    'VIII',
    'IX',
    'X',
    'XI',
    'XII',
    'XIII',
    'XIV',
    'XV',
    'XVI',
    'XVII',
    'XVIII',
    'XIX',
    'XX',
    'XXI',
];

/** Index in the canonical Major Arcana list, or -1 if unknown. */
export function majorArcanaIndexByName(cardName: string): number {
    const t = cardName.trim().toLowerCase();
    return MAJOR_ARCANA.findIndex((n) => n.toLowerCase() === t);
}

/** Roman numeral (or “0” for The Fool) for mini art / deck styling. */
export function romanNumeralForMajorArcana(cardName: string): string {
    const i = majorArcanaIndexByName(cardName);
    if (i < 0) return '—';
    return ROMAN_MAJOR[i] ?? '—';
}
